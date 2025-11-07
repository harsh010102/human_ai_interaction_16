(function () {
  const setupPrompt = document.getElementById('setupPrompt');
  const projectInfo = document.getElementById('projectInfo');
  const projectDescription = document.getElementById('projectDescription');
  const timelineSection = document.getElementById('timelineSection');
  const timeline = document.getElementById('timeline');
  const empty = document.getElementById('empty');
  const refreshBtn = document.getElementById('refreshBtn');
  const clearAllBtn = document.getElementById('clearAllBtn');
  const setupBtn = document.getElementById('setupBtn');
  const setupBtn2 = document.getElementById('setupBtn2');

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatDateOnly(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric'
    });
  }

  function getChangeTypeLabel(type) {
    const labels = {
      'prompt': 'Prompt Change',
      'temperature': 'Temperature Setting',
      'model': 'Model Change',
      'other': 'Other'
    };
    return labels[type] || type;
  }

  function getChangeTypeColor(type) {
    const colors = {
      'prompt': '#667eea',
      'temperature': '#f59e0b',
      'model': '#10b981',
      'other': '#6b7280'
    };
    return colors[type] || '#6b7280';
  }

  async function loadProjectData() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['initialized', 'projectDescription', 'changes', 'checklist'], function (res) {
        resolve({
          initialized: res.initialized || false,
          projectDescription: res.projectDescription || '',
          changes: res.changes || [],
          checklist: res.checklist || []
        });
      });
    });
  }

  function groupChangesByDate(changes) {
    const groups = new Map();
    for (const change of changes) {
      const dateKey = formatDateOnly(change.timestamp);
      if (!groups.has(dateKey)) {
        groups.set(dateKey, []);
      }
      groups.get(dateKey).push(change);
    }
    return Array.from(groups.entries())
      .sort((a, b) => {
        const dateA = new Date(a[1][0].timestamp);
        const dateB = new Date(b[1][0].timestamp);
        return dateB - dateA; // newest first
      });
  }

  function renderTimeline(changes) {
    timeline.innerHTML = '';
    
    if (changes.length === 0) {
      empty.hidden = false;
      timelineSection.hidden = true;
      return;
    }

    empty.hidden = true;
    timelineSection.hidden = false;

    const groups = groupChangesByDate(changes);

    groups.forEach(([dateKey, dateChanges]) => {
      // Date header
      const dateHeader = document.createElement('div');
      dateHeader.className = 'timeline-date-header';
      dateHeader.textContent = dateKey;
      timeline.appendChild(dateHeader);

      // Changes for this date
      dateChanges.forEach((change) => {
        const changeEl = document.createElement('div');
        changeEl.className = 'timeline-item';
        
        const typeColor = getChangeTypeColor(change.type);
        
        changeEl.innerHTML = `
          <div class="timeline-marker" style="background-color: ${typeColor}"></div>
          <div class="timeline-content">
            <div class="timeline-header">
              <span class="timeline-type" style="background-color: ${typeColor}20; color: ${typeColor}">
                ${getChangeTypeLabel(change.type)}
              </span>
              <span class="timeline-time">${formatDate(change.timestamp)}</span>
            </div>
            <div class="timeline-description">${change.description}</div>
            ${change.checklistItemAdded ? `<div class="timeline-checklist-note">✓ Added checklist item: "${change.checklistItemAdded}"</div>` : ''}
          </div>
        `;
        
        timeline.appendChild(changeEl);
      });
    });
  }

  async function render() {
    const data = await loadProjectData();

    if (!data.initialized) {
      setupPrompt.hidden = false;
      projectInfo.hidden = true;
      timelineSection.hidden = true;
      empty.hidden = true;
      return;
    }

    setupPrompt.hidden = true;
    projectInfo.hidden = false;
    
    if (data.projectDescription) {
      projectDescription.textContent = data.projectDescription;
    } else {
      projectDescription.textContent = 'No project description set.';
    }

    renderTimeline(data.changes);
  }

  refreshBtn.addEventListener('click', render);
  
  clearAllBtn.addEventListener('click', function () {
    if (!confirm('Clear all changes? This cannot be undone.')) return;
    chrome.storage.local.set({ changes: [] }, function () {
      render();
    });
  });

  setupBtn.addEventListener('click', function () {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  });

  setupBtn2.addEventListener('click', function () {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  });

  // Initial render
  render();
})();
