/**
 * Filing — Command Center
 * Interview prep: auto-generates prep sheets from an application's logged accomplishments when its status moves to Interview.
 */

// ---------- Interview Prep ----------
document.getElementById('prep-date').value = todayStr();
document.getElementById('add-prep-btn').addEventListener('click', async ()=>{
  const company = document.getElementById('prep-company').value.trim();
  const role = document.getElementById('prep-role').value.trim();
  const date = document.getElementById('prep-date').value || todayStr();
  const answers = document.getElementById('prep-answers').value.trim();
  const questions = document.getElementById('prep-questions').value.trim();
  if(!company){ showToast('Add a company first'); return; }
  preps.push({id: Date.now().toString(36)+Math.random().toString(36).slice(2,5), company, role, date, answers, questions});
  await savePreps();
  ['prep-company','prep-role','prep-answers','prep-questions'].forEach(id=>document.getElementById(id).value='');
  renderPreps();
  showToast('Prep sheet saved');
});
window.deletePrep = async function(id){
  if(!confirmDelete('prep:'+id)) return;
  preps = preps.filter(p=>p.id!==id);
  await savePreps(); renderPreps();
  showToast('Removed');
};

async function generatePrepForApp(app, status){
  const roundLabel = status === 'interview2' ? '2nd round' : '1st round';
  const placeholderId = 'gen-' + Date.now().toString(36);
  preps.push({id: placeholderId, company: app.company, role: app.role, date: todayStr(), answers: '', questions: '', appId: app.id, generating: true});
  renderPreps();
  showToast(`Generating interview prep for ${app.company}…`);

  const resumeBullets = bullets.filter(b=>b.type==='resume').map(b=>b.text).join('\n');
  const strengths = bullets.filter(b=>b.type==='positive').map(b=>b.text).join('\n');
  const growthAreas = bullets.filter(b=>b.type==='negative').map(b=>b.text).join('\n');
  const skills = bullets.filter(b=>b.type==='qualification').map(b=>b.text).join('\n');
  const context = `Company: ${app.company}\nRole: ${app.role}\nJob type: ${app.jobType || 'n/a'}\nNotes on this application: ${app.notes || 'none'}\nInterview round: ${roundLabel}\n\nCandidate's actual accomplishments (resume bullets):\n${resumeBullets || 'none logged yet'}\n\nPositive feedback candidate has received:\n${strengths || 'none logged yet'}\n\nAreas the candidate is working on:\n${growthAreas || 'none logged yet'}\n\nNew skills/qualifications the candidate has:\n${skills || 'none logged yet'}`;

  try{
    const raw = await callClaude(`You are helping a candidate prepare for a real job interview. Using ONLY the background info given (do not invent facts about the candidate), produce interview prep. Return ONLY JSON, no markdown fences, in this exact shape:\n{"questions": "5-6 likely interview questions for this role, each followed by a suggested answer approach that uses the candidate's actual logged accomplishments where relevant, formatted as readable text with line breaks between each Q&A", "askThem": "3-4 smart questions the candidate should ask the interviewer, formatted as a readable list"}\n\nBackground:\n${context}`);
    const clean = raw.replace(/^```json|```$/g,'').trim();
    let parsed;
    try{ parsed = JSON.parse(clean); }catch(e){ parsed = {questions: clean, askThem: ''}; }
    const p = preps.find(x=>x.id===placeholderId);
    if(p){
      p.answers = parsed.questions || '';
      p.questions = parsed.askThem || '';
      p.generating = false;
      p.aiGenerated = true;
    }
    await savePreps();
    renderPreps();
    showToast(`Prep sheet ready for ${app.company}`);
  }catch(e){
    const p = preps.find(x=>x.id===placeholderId);
    if(p){
      p.generating = false;
      p.answers = e.code === 'NO_KEY'
        ? 'No API key set (Settings tab) \u2014 add one to auto-generate prep, or add your own notes here.'
        : 'Could not auto-generate \u2014 add your own notes, or try Regenerate below.';
    }
    renderPreps();
  }
}
window.regeneratePrep = async function(id){
  const p = preps.find(x=>x.id===id);
  if(!p) return;
  const app = applications.find(a=>a.id===p.appId) || {company:p.company, role:p.role, jobType:'', notes:''};
  preps = preps.filter(x=>x.id!==id);
  await savePreps();
  await generatePrepForApp(app, app.status);
};

let editingPrepId = null;
function renderPreps(){
  const list = document.getElementById('prep-list');
  if(preps.length===0){ list.innerHTML = '<div class="empty">No prep sheets yet \u2014 move an application to Interview status and one will be generated automatically.</div>'; return; }
  const sorted = [...preps].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  list.innerHTML = sorted.map(p=>{
    if(editingPrepId === p.id){
      return `
      <div class="app-card" style="grid-template-columns:1fr;">
        <div class="form-grid three">
          <div><label>Company</label><input id="edit-prep-company-${p.id}" value="${escapeHtml(p.company)}"></div>
          <div><label>Role</label><input id="edit-prep-role-${p.id}" value="${escapeHtml(p.role||'')}"></div>
          <div><label>Date</label><input id="edit-prep-date-${p.id}" type="date" value="${p.date||''}"></div>
        </div>
        <div class="form-grid full"><div><label>Likely questions & answers</label><textarea id="edit-prep-answers-${p.id}" style="min-height:90px">${escapeHtml(p.answers||'')}</textarea></div></div>
        <div class="form-grid full"><div><label>Questions to ask them</label><textarea id="edit-prep-questions-${p.id}">${escapeHtml(p.questions||'')}</textarea></div></div>
        <div style="display:flex;gap:8px;"><button onclick="savePrepEdit('${p.id}')">Save</button><button class="secondary" onclick="cancelPrepEdit()">Cancel</button></div>
      </div>`;
    }
    return `
    <div class="app-card" style="grid-template-columns:1fr auto;">
      <div>
        <div class="company">${escapeHtml(p.company)} ${p.aiGenerated ? '<span class="tagpill">AI-Generated</span>' : ''}</div>
        <div class="role">${escapeHtml(p.role)} \u00b7 Interview ${p.date}</div>
        ${p.generating ? '<div class="loading">Generating prep sheet…</div>' : `
          ${p.answers ? `<div class="notes" style="font-style:normal;margin-top:8px;white-space:pre-wrap;"><b>Likely questions & how to answer:</b><br>${escapeHtml(p.answers)}</div>` : ''}
          ${p.questions ? `<div class="notes" style="font-style:normal;margin-top:6px;white-space:pre-wrap;"><b>Ask them:</b><br>${escapeHtml(p.questions)}</div>` : ''}
        `}
      </div>
      <div class="card-actions">
        <div style="display:flex;gap:4px;">
          <button class="secondary" onclick="startPrepEdit('${p.id}')" style="padding:5px 10px;font-size:9px;">Edit</button>
          <button class="secondary" onclick="regeneratePrep('${p.id}')" style="padding:5px 10px;font-size:9px;">Regenerate</button>
          <button class="danger" onclick="deletePrep('${p.id}')" style="padding:5px 10px;font-size:9px;">Remove</button>
        </div>
      </div>
    </div>`;
  }).join('');
}
window.startPrepEdit = function(id){ editingPrepId = id; renderPreps(); };
window.cancelPrepEdit = function(){ editingPrepId = null; renderPreps(); };
window.savePrepEdit = async function(id){
  const p = preps.find(x=>x.id===id);
  if(!p) return;
  p.company = document.getElementById(`edit-prep-company-${id}`).value.trim() || p.company;
  p.role = document.getElementById(`edit-prep-role-${id}`).value.trim();
  p.date = document.getElementById(`edit-prep-date-${id}`).value || p.date;
  p.answers = document.getElementById(`edit-prep-answers-${id}`).value.trim();
  p.questions = document.getElementById(`edit-prep-questions-${id}`).value.trim();
  editingPrepId = null;
  await savePreps(); renderPreps();
  showToast('Prep sheet updated');
};

