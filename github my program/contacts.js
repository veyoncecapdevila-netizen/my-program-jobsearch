/**
 * Filing — Command Center
 * Professional contacts: add, edit, delete, and follow-up tracking.
 */

// ---------- Contacts ----------
let editingContactId = null;
document.getElementById('add-ct-btn').addEventListener('click', async ()=>{
  const name = document.getElementById('ct-name').value.trim();
  const company = document.getElementById('ct-company').value.trim();
  const met = document.getElementById('ct-met').value.trim();
  const info = document.getElementById('ct-contact-info').value.trim();
  const followup = document.getElementById('ct-followup').value;
  const notes = document.getElementById('ct-notes').value.trim();
  if(!name){ showToast('Add a name first'); return; }
  contacts.push({id: Date.now().toString(36)+Math.random().toString(36).slice(2,5), name, company, met, info, followup, notes});
  await saveContacts();
  ['ct-name','ct-company','ct-met','ct-contact-info','ct-followup','ct-notes'].forEach(id=>document.getElementById(id).value='');
  renderContacts();
  showToast('Contact saved');
});
window.deleteContact = async function(id){
  if(!confirmDelete('contact:'+id)) return;
  contacts = contacts.filter(c=>c.id!==id);
  await saveContacts(); renderContacts();
  showToast('Removed');
};
window.snoozeContact = async function(id){
  const c = contacts.find(x=>x.id===id);
  if(!c) return;
  c.followup = addDays(c.followup || todayStr(), 14);
  await saveContacts(); renderContacts();
  showToast('Follow-up moved out 2 weeks');
};
window.startContactEdit = function(id){ editingContactId = id; renderContacts(); };
window.cancelContactEdit = function(){ editingContactId = null; renderContacts(); };
window.saveContactEdit = async function(id){
  const c = contacts.find(x=>x.id===id);
  if(!c) return;
  c.name = document.getElementById(`edit-ct-name-${id}`).value.trim() || c.name;
  c.company = document.getElementById(`edit-ct-company-${id}`).value.trim();
  c.met = document.getElementById(`edit-ct-met-${id}`).value.trim();
  c.info = document.getElementById(`edit-ct-info-${id}`).value.trim();
  c.followup = document.getElementById(`edit-ct-followup-${id}`).value;
  c.notes = document.getElementById(`edit-ct-notes-${id}`).value.trim();
  editingContactId = null;
  await saveContacts(); renderContacts();
  showToast('Contact updated');
};
function renderContacts(){
  const list = document.getElementById('ct-list');
  if(contacts.length===0){ list.innerHTML = '<div class="empty">No contacts yet.</div>'; return; }
  const sorted = [...contacts].sort((a,b)=>(a.followup||'9999').localeCompare(b.followup||'9999'));
  const today = todayStr();
  list.innerHTML = sorted.map(c=>{
    if(editingContactId === c.id){
      return `
      <div class="app-card" style="grid-template-columns:1fr;">
        <div class="form-grid three">
          <div><label>Name</label><input id="edit-ct-name-${c.id}" value="${escapeHtml(c.name)}"></div>
          <div><label>Company</label><input id="edit-ct-company-${c.id}" value="${escapeHtml(c.company||'')}"></div>
          <div><label>How met</label><input id="edit-ct-met-${c.id}" value="${escapeHtml(c.met||'')}"></div>
        </div>
        <div class="form-grid three">
          <div><label>Contact info</label><input id="edit-ct-info-${c.id}" value="${escapeHtml(c.info||'')}"></div>
          <div><label>Follow up by</label><input id="edit-ct-followup-${c.id}" type="date" value="${c.followup||''}"></div>
          <div></div>
        </div>
        <div class="form-grid full"><div><label>Notes</label><textarea id="edit-ct-notes-${c.id}">${escapeHtml(c.notes||'')}</textarea></div></div>
        <div style="display:flex;gap:8px;"><button onclick="saveContactEdit('${c.id}')">Save</button><button class="secondary" onclick="cancelContactEdit()">Cancel</button></div>
      </div>`;
    }
    const overdue = c.followup && c.followup <= today;
    return `
    <div class="app-card" style="grid-template-columns:1fr auto;">
      <div>
        <div class="company">${escapeHtml(c.name)}</div>
        <div class="role">${escapeHtml(c.company)}${c.met ? ' \u00b7 ' + escapeHtml(c.met) : ''}</div>
        <div class="meta">${c.info ? escapeHtml(c.info) + ' \u00b7 ' : ''}${c.followup ? 'Follow up by ' + c.followup : 'No follow-up set'}</div>
        ${c.notes ? `<div class="notes">${escapeHtml(c.notes)}</div>` : ''}
      </div>
      <div class="card-actions">
        ${overdue ? '<span class="stamp denied">Follow Up</span>' : ''}
        <div style="display:flex;gap:4px;">
          <button class="secondary" onclick="startContactEdit('${c.id}')" style="padding:5px 10px;font-size:9px;">Edit</button>
          <button class="secondary" onclick="snoozeContact('${c.id}')" style="padding:5px 10px;font-size:9px;">+2 weeks</button>
          <button class="danger" onclick="deleteContact('${c.id}')" style="padding:5px 10px;font-size:9px;">Remove</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

