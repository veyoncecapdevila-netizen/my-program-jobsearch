/**
 * Filing — Command Center
 * Deadline tracking: add, edit, delete, and add-to-Google-Calendar.
 */

// ---------- Deadlines ----------
let editingDeadlineId = null;
function renderDeadlines(){
  const list = document.getElementById('dl-list');
  if(deadlines.length===0){ list.innerHTML = '<div class="empty">No deadlines yet. Add one above.</div>'; return; }
  const today = todayStr();
  const sorted = [...deadlines].sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  list.innerHTML = sorted.map(d=>{
    if(editingDeadlineId === d.id){
      return `
      <div class="deadline-row" style="display:block;">
        <div class="form-grid three">
          <div><label>Date</label><input id="edit-dl-date-${d.id}" type="date" value="${d.date||''}"></div>
          <div><label>Title</label><input id="edit-dl-title-${d.id}" value="${escapeHtml(d.title)}"></div>
          <div><label>Category</label>
            <select id="edit-dl-category-${d.id}">
              ${['School','Job Follow-up','Certification','Work','Other'].map(c=>`<option ${d.category===c?'selected':''}>${c}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;"><button onclick="saveDeadlineEdit('${d.id}')">Save</button><button class="secondary" onclick="cancelDeadlineEdit()">Cancel</button></div>
      </div>`;
    }
    const soon = !d.done && d.date && d.date <= addDays(today,7);
    return `
    <div class="deadline-row ${d.done?'done':(soon?'soon':'')}">
      <div class="ddate">${d.date}</div>
      <div class="dtitle">${escapeHtml(d.title)} <span class="tagpill">${escapeHtml(d.category)}</span></div>
      <div class="dactions">
        <button class="secondary" onclick="addDeadlineToGoogleCalendar('${d.id}')">Add to Calendar</button>
        <button class="secondary" onclick="startDeadlineEdit('${d.id}')">Edit</button>
        <button class="secondary" onclick="toggleDone('${d.id}')">${d.done?'Undo':'Done'}</button>
        <button class="danger" onclick="deleteDeadline('${d.id}')">Remove</button>
      </div>
    </div>`;
  }).join('');
}
window.startDeadlineEdit = function(id){ editingDeadlineId = id; renderDeadlines(); };
window.cancelDeadlineEdit = function(){ editingDeadlineId = null; renderDeadlines(); };
window.saveDeadlineEdit = async function(id){
  const d = deadlines.find(x=>x.id===id);
  if(!d) return;
  d.date = document.getElementById(`edit-dl-date-${id}`).value || d.date;
  d.title = document.getElementById(`edit-dl-title-${id}`).value.trim() || d.title;
  d.category = document.getElementById(`edit-dl-category-${id}`).value;
  editingDeadlineId = null;
  await saveDeadlines();
  renderDeadlines(); renderDashboard();
  showToast('Deadline updated');
};
document.getElementById('add-dl-btn').addEventListener('click', async ()=>{
  const date = document.getElementById('dl-date').value;
  const title = document.getElementById('dl-title').value.trim();
  const category = document.getElementById('dl-category').value;
  if(!date || !title){ showToast('Add a date and description first'); return; }
  deadlines.push({id: Date.now().toString(36)+Math.random().toString(36).slice(2,5), date, title, category, done:false});
  await saveDeadlines();
  document.getElementById('dl-title').value='';
  renderDeadlines(); renderDashboard();
  showToast('Deadline added');
});

document.getElementById('email-deadlines-btn').addEventListener('click', ()=>{
  const openDeadlines = deadlines.filter(d=>!d.done).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  let body = `My open deadlines:\n\n`;
  if(openDeadlines.length === 0){
    body += `(none right now)\n`;
  } else {
    openDeadlines.forEach(d=>{ body += `${d.date} — ${d.title} [${d.category}]\n`; });
  }
  const subject = encodeURIComponent(`My open deadlines`);
  const mailBody = encodeURIComponent(body);
  window.location.href = `mailto:?subject=${subject}&body=${mailBody}`;
});

window.toggleDone = async function(id){
  const d = deadlines.find(x=>x.id===id);
  if(!d) return;
  d.done = !d.done;
  await saveDeadlines(); renderDeadlines(); renderDashboard();
};
window.deleteDeadline = async function(id){
  if(!confirmDelete('deadline:'+id)) return;
  deadlines = deadlines.filter(d=>d.id!==id);
  await saveDeadlines(); renderDeadlines(); renderDashboard();
  showToast('Removed');
};

