/**
 * Filing — Command Center
 * Settings tab wiring: Anthropic API key, Google Client ID, and data export.
 */

// ---------- Settings: API key + export ----------
(function(){
  const input = document.getElementById('api-key-input');
  const status = document.getElementById('key-status');
  const existing = getApiKey();
  function refreshStatus(){
    status.textContent = getApiKey()
      ? 'A key is saved. AI features are active.'
      : 'No key saved. AI features will be limited or copy text to your clipboard instead.';
  }
  if(existing) input.value = existing;
  refreshStatus();

  document.getElementById('save-key-btn').addEventListener('click', ()=>{
    const val = input.value.trim();
    if(!val){ showToast('Enter a key first'); return; }
    localStorage.setItem('filing_api_key', val);
    refreshStatus();
    showToast('Key saved');
  });
  document.getElementById('clear-key-btn').addEventListener('click', ()=>{
    localStorage.removeItem('filing_api_key');
    input.value = '';
    refreshStatus();
    showToast('Key cleared');
  });
  document.getElementById('export-app-data-btn').addEventListener('click', ()=>{
    const payload = { applications, logs, bullets, deadlines, ledger, preps, contacts, weeklyGoals, weeklyTasks, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `filing-backup-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup downloaded');
  });
})();

if('serviceWorker' in navigator){
  window.addEventListener('load', ()=>{
    navigator.serviceWorker.register('service-worker.js').catch(()=>{});
  });
}

