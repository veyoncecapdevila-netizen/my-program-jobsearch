/**
 * Filing — Command Center
 * Bullet Bank: AI-categorized resume bullets, feedback, and qualifications pulled from the daily log.
 */

// ---------- Bullet bank ----------
const BULLET_TYPE_LABEL = {resume:'Resume', positive:'Positive Feedback', negative:'Area to Improve', qualification:'New Qualification'};
const BULLET_TYPE_COLOR = {resume:'var(--stamp-gold)', positive:'var(--stamp-green)', negative:'var(--stamp-red)', qualification:'var(--stamp-blue)'};

let editingBulletId = null;
function renderBullets(){
  const list = document.getElementById('bullet-list');
  const filtered = bulletFilter === 'all' ? bullets : bullets.filter(b=>b.type===bulletFilter);
  if(filtered.length===0){ list.innerHTML = '<div class="empty">Nothing here yet.</div>'; return; }
  const sorted = [...filtered].sort((a,b)=> (b.source||'').localeCompare(a.source||''));
  list.innerHTML = sorted.map(b=>{
    if(editingBulletId === b.id){
      return `
      <div class="bullet-item" style="display:block;border-left-color:${BULLET_TYPE_COLOR[b.type]||'var(--stamp-gold)'};">
        <div class="form-grid three" style="margin-bottom:8px;">
          <div style="grid-column:span 2;"><label>Text</label><input id="edit-bullet-text-${b.id}" value="${escapeHtml(b.text)}"></div>
          <div><label>Type</label>
            <select id="edit-bullet-type-${b.id}">
              <option value="resume" ${b.type==='resume'?'selected':''}>Resume Bullet</option>
              <option value="positive" ${b.type==='positive'?'selected':''}>Positive Feedback</option>
              <option value="negative" ${b.type==='negative'?'selected':''}>Area to Improve</option>
              <option value="qualification" ${b.type==='qualification'?'selected':''}>New Qualification</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;"><button onclick="saveBulletEdit('${b.id}')">Save</button><button class="secondary" onclick="cancelBulletEdit()">Cancel</button></div>
      </div>`;
    }
    return `
    <div class="bullet-item" style="border-left-color:${BULLET_TYPE_COLOR[b.type]||'var(--stamp-gold)'};">
      <div>
        <span class="txt">${escapeHtml(b.text)}</span>
        <span class="src">${BULLET_TYPE_LABEL[b.type]||'Resume'} \u00b7 Logged ${b.source}</span>
      </div>
      <div style="display:flex;gap:6px;">
        <button class="copy-btn" onclick="copyBullet('${b.id}')">Copy</button>
        <button class="copy-btn" onclick="startBulletEdit('${b.id}')">Edit</button>
        <button class="copy-btn" onclick="deleteBullet('${b.id}')">Remove</button>
      </div>
    </div>`;
  }).join('');
}
window.startBulletEdit = function(id){ editingBulletId = id; renderBullets(); };
window.cancelBulletEdit = function(){ editingBulletId = null; renderBullets(); };
window.saveBulletEdit = async function(id){
  const b = bullets.find(x=>x.id===id);
  if(!b) return;
  const newText = document.getElementById(`edit-bullet-text-${id}`).value.trim();
  if(newText) b.text = newText;
  b.type = document.getElementById(`edit-bullet-type-${id}`).value;
  editingBulletId = null;
  await saveBullets(); renderBullets();
  showToast('Updated');
};
window.copyBullet = function(id){
  const b = bullets.find(x=>x.id===id);
  if(!b) return;
  const ta = document.createElement('textarea');
  ta.value = b.text;
  document.body.appendChild(ta);
  ta.select();
  try{ document.execCommand('copy'); showToast('Copied to clipboard'); }
  catch(e){ showToast('Could not copy — select manually'); }
  document.body.removeChild(ta);
};
window.deleteBullet = async function(id){
  if(!confirmDelete('bullet:'+id)) return;
  bullets = bullets.filter(b=>b.id!==id);
  await saveBullets(); renderBullets(); renderDashboard();
  showToast('Removed');
};

