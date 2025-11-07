// OpenRouter API service
(function () {
  window.OpenRouterAPI = {
    async generateChecklist(projectDescription, apiKey) {
      if (!apiKey) {
        return null;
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
                content: 'You are a research assistant. Generate a concise checklist for tracking LLM usage. Return only a JSON array of strings.'
              },
              {
                role: 'user',
                content: `Generate a checklist for this research project: ${projectDescription}`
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
        
        try {
          const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          const checklist = JSON.parse(cleaned);
          return Array.isArray(checklist) ? checklist : null;
        } catch (e) {
          return null;
        }
      } catch (error) {
        console.error('OpenRouter API error:', error);
        return null;
      }
    }
  };
})();

