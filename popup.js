document.addEventListener('DOMContentLoaded', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const btnActivar = document.getElementById('activar');
  
  if (tab && tab.id) {
    try {
      chrome.tabs.sendMessage(tab.id, { action: 'estado-selector' }, (response) => {
        if (chrome.runtime.lastError) return;
        if (response && response.picking) {
          btnActivar.innerHTML = '<span aria-hidden="true">❌</span> Desactivar selector';
          btnActivar.dataset.activo = '1';
        }
      });
    } catch (e) { /* ignore */ }
  }

  btnActivar.addEventListener('click', () => {
    const isActivo = btnActivar.dataset.activo === '1';
    chrome.tabs.sendMessage(tab.id, { action: isActivo ? 'desactivar-selector' : 'activar-selector' }, () => {
      if (chrome.runtime.lastError) { /* ignore */ }
      window.close();
    });
  });
});

document.getElementById('ver-api').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { action: 'mostrar-panel-api' }, () => { if (chrome.runtime.lastError) { /* ignore */ } window.close(); });
});

document.getElementById('ver-analisis').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { action: 'mostrar-panel-analisis' }, () => { if (chrome.runtime.lastError) { /* ignore */ } window.close(); });
});

document.getElementById('ver-workspace').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { action: 'mostrar-panel-workspace' }, () => { if (chrome.runtime.lastError) { /* ignore */ } window.close(); });
});
