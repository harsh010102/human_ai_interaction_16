(function () {
  const setupPrompt = document.getElementById('setupPrompt');
  const mainContent = document.getElementById('mainContent');
  const setupBtn = document.getElementById('setupBtn');
  const checklist = document.getElementById('checklist');
  const changeType = document.getElementById('changeType');
  const changeDescription = document.getElementById('changeDescription');
  const checklistItem = document.getElementById('checklistItem');
  const addChangeBtn = document.getElementById('addChangeBtn');
  const status = document.getElementById('status');
  const openDashboard = document.getElementById('openDashboard');

  function showStatus(text, type = 'info') {
    status.textContent = text;
    status.className = `status ${type}`;
    status.hidden = false;
    setTimeout(() => {
      status.hidden = true;
    }, 3000);
  }

  function setBusy(isBusy) {
    addChangeBtn.disabled = isBusy;
  }

  async function loadProjectData() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['initialized', 'checklist', 'projectDescription'], function (res) {
        resolve({
          initialized: res.initialized || false,
          checklist: res.checklist || [],
          projectDescription: res.projectDescription || ''
        });
      });
    });
  }

  async function saveProjectData(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, function () {
        resolve();
      });
    });
  }

  async function loadChanges() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['changes'], function (res) {
        resolve(res.changes || []);
      });
    });
  }

  function renderChecklist(items) {
    checklist.innerHTML = '';
    if (items.length === 0) {
      checklist.innerHTML = '<div class="empty-checklist">No checklist items yet.</div>';
      return;
    }
    items.forEach((item, index) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'checklist-item';
      itemEl.innerHTML = `
        <input type="checkbox" id="check-${index}" ${item.checked ? 'checked' : ''}>
        <label for="check-${index}">${item.text}</label>
      `;
      const checkbox = itemEl.querySelector('input[type="checkbox"]');
      checkbox.addEventListener('change', async function () {
        const data = await loadProjectData();
        data.checklist[index].checked = checkbox.checked;
        await saveProjectData({ checklist: data.checklist });
      });
      checklist.appendChild(itemEl);
    });
  }

  async function initialize() {
    const data = await loadProjectData();
    
    if (!data.initialized) {
      setupPrompt.hidden = false;
      mainContent.hidden = true;
      return;
    }

    setupPrompt.hidden = true;
    mainContent.hidden = false;
    renderChecklist(data.checklist);
  }

  setupBtn.addEventListener('click', function () {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
    window.close();
  });

  addChangeBtn.addEventListener('click', async function () {
    const desc = (changeDescription.value || '').trim();
    const newItem = (checklistItem.value || '').trim();
    const type = changeType.value;

    if (!desc) {
      showStatus('Please enter a description.', 'error');
      return;
    }

    setBusy(true);
    try {
      const projectData = await loadProjectData();
      const changes = await loadChanges();

      // Add new checklist item if provided
      if (newItem) {
        if (!projectData.checklist) {
          projectData.checklist = [];
        }
        projectData.checklist.push({
          text: newItem,
          checked: false
        });
        await saveProjectData({ checklist: projectData.checklist });
        renderChecklist(projectData.checklist);
      }

      // Record the change
      const change = {
        id: Math.random().toString(36).slice(2) + Date.now().toString(36),
        type: type,
        description: desc,
        timestamp: new Date().toISOString(),
        checklistItemAdded: newItem || null
      };

      changes.push(change);
      await saveProjectData({ changes: changes });

      changeDescription.value = '';
      checklistItem.value = '';
      showStatus('Change recorded!', 'success');
    } catch (e) {
      showStatus('Failed to save change.', 'error');
    } finally {
      setBusy(false);
    }
  });

  openDashboard.addEventListener('click', function (e) {
    e.preventDefault();
    if (chrome && chrome.runtime && chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    }
  });

  // Initialize on load
  initialize();
})();
