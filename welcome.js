(function () {
  const projectDescription = document.getElementById('projectDescription');
  const apiKeyInput = document.getElementById('apiKey');
  const generateBtn = document.getElementById('generateBtn');
  const status = document.getElementById('status');

  function showStatus(text, type = 'info') {
    status.textContent = text;
    status.className = `status ${type}`;
    status.hidden = false;
  }

  function hideStatus() {
    status.hidden = true;
  }

  function setBusy(isBusy) {
    generateBtn.disabled = isBusy;
    if (isBusy) {
      generateBtn.textContent = 'Generating...';
    } else {
      generateBtn.textContent = 'Generate Checklist & Start';
    }
  }

  async function checkExistingProject() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['projectDescription'], function (res) {
        resolve(res.projectDescription);
      });
    });
  }

  async function saveProjectData(description, apiKey, checklist) {
    return new Promise((resolve) => {
      const data = {
        projectDescription: description,
        apiKey: apiKey || null,
        checklist: checklist || [],
        changes: [],
        initialized: true
      };
      chrome.storage.local.set(data, function () {
        resolve();
      });
    });
  }

  async function generateChecklistWithLLM(description, apiKey) {
    if (!apiKey) {
      // Return a default checklist if no API key
      return [
        'Document prompt changes and their impact',
        'Track temperature settings and model variations',
        'Record model performance metrics',
        'Note any unexpected behaviors or edge cases',
        'Compare results across different configurations'
      ];
    }

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': chrome.runtime.getURL(''),
          'X-Title': 'LLM Research Tracker'
        },
        body: JSON.stringify({
          model: 'openai/gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a research assistant helping to create a checklist for tracking LLM usage in academic research. Generate a concise, actionable checklist based on the project description. Return only a JSON array of strings, each string being a checklist item. No explanations, just the array.'
            },
            {
              role: 'user',
              content: `Based on this research project description, generate a checklist of items to track when using LLMs:\n\n${description}\n\nReturn a JSON array of 5-8 checklist items as strings.`
            }
          ],
          temperature: 0.7
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content?.trim();
      
      // Try to parse JSON array from response
      let checklist = [];
      try {
        // Remove markdown code blocks if present
        const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        checklist = JSON.parse(cleaned);
        if (!Array.isArray(checklist)) {
          throw new Error('Response is not an array');
        }
      } catch (e) {
        // Fallback: try to extract array items from text
        const lines = content.split('\n').filter(line => line.trim());
        checklist = lines.map(line => line.replace(/^[-*]\s*/, '').replace(/^"\s*|"\s*$/g, '').trim()).filter(Boolean);
      }

      return checklist.length > 0 ? checklist : [
        'Document prompt changes and their impact',
        'Track temperature settings and model variations',
        'Record model performance metrics'
      ];
    } catch (error) {
      console.error('LLM generation error:', error);
      // Return default checklist on error
      return [
        'Document prompt changes and their impact',
        'Track temperature settings and model variations',
        'Record model performance metrics',
        'Note any unexpected behaviors or edge cases'
      ];
    }
  }

  generateBtn.addEventListener('click', async function () {
    const description = (projectDescription.value || '').trim();
    const apiKey = (apiKeyInput.value || '').trim();

    if (!description) {
      showStatus('Please enter a project description.', 'error');
      return;
    }

    setBusy(true);
    hideStatus();
    showStatus('Generating personalized checklist...', 'info');

    try {
      const checklistStrings = await generateChecklistWithLLM(description, apiKey);
      // Convert string array to object array with { text, checked }
      const checklist = checklistStrings.map(text => ({ text, checked: false }));
      await saveProjectData(description, apiKey, checklist);
      
      showStatus('Project setup complete! You can now use the extension.', 'success');
      
      // Redirect to dashboard after a short delay
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1500);
    } catch (e) {
      showStatus('Failed to generate checklist. Using default checklist.', 'error');
      // Still save with default checklist
      const defaultChecklistStrings = [
        'Document prompt changes and their impact',
        'Track temperature settings and model variations',
        'Record model performance metrics'
      ];
      const defaultChecklist = defaultChecklistStrings.map(text => ({ text, checked: false }));
      await saveProjectData(description, apiKey, defaultChecklist);
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 2000);
    } finally {
      setBusy(false);
    }
  });

  // Check if project already exists
  (async function () {
    const existing = await checkExistingProject();
    if (existing) {
      projectDescription.value = existing;
      showStatus('You already have a project. You can update it or proceed to dashboard.', 'info');
    }
  })();
})();

