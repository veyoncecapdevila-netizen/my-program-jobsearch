/**
 * Filing — Command Center
 * Daily log: free-form journaling (typed or voice-dictated), auto grammar
 * cleanup, and voice dictation via the Web Speech API.
 */

// ---------- Daily log ----------
document.getElementById('log-date').value = todayStr();
document.getElementById('dl-date').value = todayStr();
document.getElementById('app-date').value = todayStr();
document.getElementById('lg-date').value = todayStr();

function mondayOf(dateStr){
  const d = new Date(dateStr+'T00:00:00');
  const day = d.getDay();
  const diff = (day===0?-6:1-day);
  d.setDate(d.getDate()+diff);
  return d.toISOString().split('T')[0];
}
function formatMonthLabel(ym){
  const [y,m] = ym.split('-').map(Number);
  return new Date(y, m-1, 1).toLocaleDateString('en-US',{month:'long', year:'numeric'});
}
function formatWeekLabel(mondayStr){
  const start = new Date(mondayStr+'T00:00:00');
  const end = new Date(start); end.setDate(end.getDate()+6);
  const opts = {month:'short', day:'numeric'};
  return `Week of ${start.toLocaleDateString('en-US',opts)} – ${end.toLocaleDateString('en-US',opts)}`;
}

function renderLogs(){
  const list = document.getElementById('log-list');
  if(logs.length===0){ list.innerHTML = '<div class="empty">No entries yet. Log today above.</div>'; updateGenerateBtn(); return; }

  const months = {};
  logs.forEach(l=>{
    const ym = (l.date||todayStr()).slice(0,7);
    const monday = mondayOf(l.date||todayStr());
    if(!months[ym]) months[ym] = {};
    if(!months[ym][monday]) months[ym][monday] = [];
    months[ym][monday].push(l);
  });
  const sortedYm = Object.keys(months).sort((a,b)=> b.localeCompare(a));
  const newestYm = sortedYm[0];

  list.innerHTML = sortedYm.map(ym=>{
    const weeks = months[ym];
    const sortedWeeks = Object.keys(weeks).sort((a,b)=> b.localeCompare(a));
    const newestWeek = sortedWeeks[0];
    const monthOpen = logManualMode ? openLogMonths.has(ym) : (ym === newestYm);
    const totalInMonth = Object.values(weeks).reduce((s,arr)=>s+arr.length,0);

    const weekHtml = sortedWeeks.map(wk=>{
      const entries = weeks[wk].sort((a,b)=> (b.date||'').localeCompare(a.date||''));
      const weekKey = ym+'_'+wk;
      const weekOpen = logManualMode ? openLogWeeks.has(weekKey) : (ym === newestYm && wk === newestWeek);
      const entryHtml = entries.map(l=>`
        <div class="log-entry" style="display:flex;gap:10px;align-items:flex-start;">
          <input type="checkbox" style="margin-top:4px;" ${selectedLogIds.has(l.id)?'checked':''} onchange="toggleLogSelect('${l.id}')">
          <div style="flex:1;">
            <div class="date">${l.date}</div>
            <div class="text">${escapeHtml(l.text)}</div>
          </div>
        </div>
      `).join('');
      return `
        <div class="group ${weekOpen?'open':''}" style="margin-bottom:8px;">
          <div class="group-head" onclick="toggleLogWeek('${weekKey}')" style="padding:8px 12px;font-size:10.5px;background:var(--paper);">
            <span><span class="arrow">&#9656;</span> ${formatWeekLabel(wk)}</span>
            <span class="count">${entries.length}</span>
          </div>
          <div class="group-body">${entryHtml}</div>
        </div>`;
    }).join('');

    return `
      <div class="group ${monthOpen?'open':''}">
        <div class="group-head" onclick="toggleLogMonth('${ym}')">
          <span><span class="arrow">&#9656;</span> ${formatMonthLabel(ym)}</span>
          <span class="count">${totalInMonth}</span>
        </div>
        <div class="group-body" style="padding-left:8px;">${weekHtml}</div>
      </div>`;
  }).join('');
  updateGenerateBtn();
}
window.toggleLogMonth = function(ym){
  logManualMode = true;
  if(openLogMonths.has(ym)) openLogMonths.delete(ym); else openLogMonths.add(ym);
  renderLogs();
};
window.toggleLogWeek = function(key){
  logManualMode = true;
  if(openLogWeeks.has(key)) openLogWeeks.delete(key); else openLogWeeks.add(key);
  renderLogs();
};
window.toggleLogSelect = function(id){
  if(selectedLogIds.has(id)) selectedLogIds.delete(id); else selectedLogIds.add(id);
  updateGenerateBtn();
};
function updateGenerateBtn(){
  const btn = document.getElementById('generate-bullets-btn');
  btn.disabled = selectedLogIds.size === 0;
  btn.textContent = selectedLogIds.size > 0 ? `Turn ${selectedLogIds.size} selected into resume bullets` : 'Turn selected into resume bullets';
}

function getApiKey(){ return localStorage.getItem('filing_api_key') || ''; }

async function callClaude(prompt){
  const key = getApiKey();
  if(!key){ const err = new Error('NO_KEY'); err.code = 'NO_KEY'; throw err; }
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      messages: [{role:"user", content: prompt}]
    })
  });
  if(!response.ok){ const err = new Error('API_ERROR'); err.code = 'API_ERROR'; throw err; }
  const data = await response.json();
  return data.content.map(c=>c.text||'').join('').trim();
}

function copyToClipboardHelper(text){
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try{ document.execCommand('copy'); }catch(e){}
  document.body.removeChild(ta);
}

document.getElementById('save-log-btn').addEventListener('click', async ()=>{
  const date = document.getElementById('log-date').value || todayStr();
  let text = document.getElementById('log-text').value.trim();
  if(!text){ showToast('Write something first'); return; }
  const autoClean = document.getElementById('auto-clean').checked;
  const statusEl = document.getElementById('gen-status');
  const saveBtn = document.getElementById('save-log-btn');
  if(autoClean){
    saveBtn.disabled = true;
    statusEl.innerHTML = '<div class="loading">Cleaning up grammar…</div>';
    try{
      const cleaned = await callClaude(`Fix only the grammar, spelling, and punctuation of this personal log entry. Do NOT remove, summarize, or add any facts or details — keep every detail the person mentioned. Return ONLY the corrected text, nothing else.\n\nText:\n${text}`);
      if(cleaned) text = cleaned;
    }catch(e){ /* fall back to raw text if cleanup fails */ }
    statusEl.innerHTML = '';
    saveBtn.disabled = false;
  }
  logs.push({id: Date.now().toString(36)+Math.random().toString(36).slice(2,6), date, text});
  await saveLogs();
  document.getElementById('log-text').value = '';
  renderLogs(); renderDashboard();
  showToast('Entry saved');
});

document.getElementById('generate-bullets-btn').addEventListener('click', async ()=>{
  if(selectedLogIds.size === 0){ showToast('Check off at least one entry first'); return; }
  const selectedEntries = logs.filter(l=>selectedLogIds.has(l.id)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  const combinedText = selectedEntries.map(l=>`[${l.date}] ${l.text}`).join('\n');
  const sourceLabel = selectedEntries.length===1 ? selectedEntries[0].date : `${selectedEntries[0].date} \u2013 ${selectedEntries[selectedEntries.length-1].date}`;
  const statusEl = document.getElementById('gen-status');
  const btn = document.getElementById('generate-bullets-btn');
  btn.disabled = true;
  statusEl.innerHTML = '<div class="loading">Turning your notes into bullets…</div>';
  try{
    const raw = await callClaude(`You help a job-seeking student process informal daily notes into useful, categorized entries. For each distinct thing worth keeping, classify it as one of: "resume" (an accomplishment worth a polished resume bullet \u2014 use strong action verbs, quantify where implied, under 25 words), "positive" (positive feedback someone gave them), "negative" (constructive feedback or an area to improve), or "qualification" (a new skill, tool, or certification progress mentioned). Skip anything too minor or personal to be useful later. Never invent facts not implied by the notes. Return ONLY a JSON array of objects like {"text": "...", "type": "resume"}, nothing else, no markdown fences.\n\nNotes:\n${combinedText}`);
    const clean = raw.replace(/^```json|```$/g,'').trim();
    let parsed;
    try{ parsed = JSON.parse(clean); }catch(e){ parsed = []; }
    if(!Array.isArray(parsed)) parsed = [];
    parsed.forEach(item=>{
      const text = typeof item === 'string' ? item : item.text;
      const type = (item && item.type && ['resume','positive','negative','qualification'].includes(item.type)) ? item.type : 'resume';
      if(text) bullets.push({id: Date.now().toString(36)+Math.random().toString(36).slice(2,6), text, type, source:sourceLabel});
    });
    await saveBullets();
    renderBullets(); renderDashboard();
    statusEl.innerHTML = `<div class="loading">Added ${parsed.length} item(s) to your Bullet Bank.</div>`;
    selectedLogIds.clear();
    renderLogs();
  }catch(e){
    if(e.code === 'NO_KEY'){
      copyToClipboardHelper(combinedText);
      statusEl.innerHTML = '<div class="loading">No API key set (Settings tab) — copied your notes to clipboard. Paste to Claude and ask for resume bullets.</div>';
    } else {
      statusEl.innerHTML = '<div class="loading">Something went wrong generating bullets — try again.</div>';
    }
  }
  btn.disabled = false;
});

document.getElementById('add-bullet-manual-btn').addEventListener('click', async ()=>{
  const type = document.getElementById('bullet-type').value;
  const text = document.getElementById('bullet-manual-text').value.trim();
  if(!text){ showToast('Write something first'); return; }
  bullets.push({id: Date.now().toString(36)+Math.random().toString(36).slice(2,6), text, type, source: todayStr()});
  await saveBullets();
  document.getElementById('bullet-manual-text').value = '';
  renderBullets(); renderDashboard();
  showToast('Saved');
});


// ---------- Voice dictation ----------
(function(){
  const micBtn = document.getElementById('mic-btn');
  const micStatus = document.getElementById('mic-status');
  const textarea = document.getElementById('log-text');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if(!SpeechRecognition){
    micBtn.addEventListener('click', ()=>{
      micStatus.textContent = "Voice input isn't available here — try Chrome, or use Windows Voice Typing (press Win+H) and speak into the box above.";
    });
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';
  let listening = false;
  let baseText = '';

  recognition.onresult = (e)=>{
    let finalTranscript = '';
    let interim = '';
    for(let i = e.resultIndex; i < e.results.length; i++){
      const t = e.results[i][0].transcript;
      if(e.results[i].isFinal) finalTranscript += t + ' ';
      else interim += t;
    }
    if(finalTranscript) baseText += finalTranscript;
    textarea.value = (baseText + interim).trim();
  };
  recognition.onerror = (e)=>{
    micStatus.textContent = e.error === 'not-allowed'
      ? "Microphone access blocked — allow it in your browser's site settings, or use Windows Voice Typing (press Win+H) instead."
      : "Voice input hit an error — try again, or use Windows Voice Typing (press Win+H).";
    listening = false;
    micBtn.style.background = '';
  };
  recognition.onend = ()=>{ if(listening){ recognition.start(); } };

  micBtn.addEventListener('click', ()=>{
    if(!listening){
      baseText = textarea.value ? textarea.value + ' ' : '';
      try{
        recognition.start();
        listening = true;
        micBtn.style.background = 'var(--stamp-red)';
        micStatus.textContent = 'Listening… click the mic again to stop.';
      }catch(e){
        micStatus.textContent = 'Could not start voice input — use Windows Voice Typing (press Win+H) instead.';
      }
    } else {
      listening = false;
      recognition.stop();
      micBtn.style.background = '';
      micStatus.textContent = 'Stopped.';
    }
  });
})();
