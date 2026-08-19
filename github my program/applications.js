/**
 * Filing — Command Center
 * Job application tracking: add, edit, delete, status changes, search, and grouped rendering.
 */

// ---------- Applications ----------
const STATUS_LABEL = {applied:'Applied', interview1:'Interview', interview2:'2nd Interview', offer:'Offer', denied:'Denied'};
let editingAppId = null;
let appSearchTerm = '';

function isStale(app){
  return app.status === 'applied' && app.date && app.date <= addDays(todayStr(), -14);
}

function renderApps(){
  const wrap = document.getElementById('app-groups');
  let list = applications;
  if(appSearchTerm.trim()){
    const q = appSearchTerm.trim().toLowerCase();
    list = applications.filter(a => (a.company||'').toLowerCase().includes(q) || (a.role||'').toLowerCase().includes(q));
  }
  if(applications.length===0){ wrap.innerHTML = '<div class="empty">No cases filed yet. Add your first application above.</div>'; return; }
  if(list.length===0){ wrap.innerHTML = '<div class="empty">No applications match your search.</div>'; return; }

  const groups = {
    noresponse: {label:'No Response — 2+ Weeks', items:[]},
    applied: {label:'Applied (Recent)', items:[]},
    interview1: {label:'Interviews (1st Round)', items:[]},
    interview2: {label:'2nd Interviews', items:[]},
    offer: {label:'Offers', items:[]},
    denied: {label:'Denied', items:[]},
  };
  list.forEach(a=>{
    if(isStale(a)) groups.noresponse.items.push(a);
    else if(groups[a.status]) groups[a.status].items.push(a);
    else groups.applied.items.push(a);
  });
  Object.values(groups).forEach(g=> g.items.sort((x,y)=> x.company.localeCompare(y.company)));

  wrap.innerHTML = Object.entries(groups).map(([key,g])=>{
    if(g.items.length===0) return '';
    const open = openGroups.has(key) || !!appSearchTerm.trim();
    const cards = g.items.map(app=>{
      if(editingAppId === app.id){
        return `
        <div class="app-card" style="grid-template-columns:1fr;">
          <div class="form-grid three">
            <div><label>Company</label><input id="edit-company-${app.id}" value="${escapeHtml(app.company)}"></div>
            <div><label>Role</label><input id="edit-role-${app.id}" value="${escapeHtml(app.role)}"></div>
            <div><label>Job Type</label>
              <select id="edit-jobtype-${app.id}">
                ${['Underwriting','Finance / Accounting','Data Analytics','Operations Coordinator','Logistics / Supply Chain','Procurement','Other'].map(t=>`<option ${app.jobType===t?'selected':''}>${t}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-grid three">
            <div><label>Date applied</label><input id="edit-date-${app.id}" type="date" value="${app.date||''}"></div>
            <div><label>Contact</label><input id="edit-contact-${app.id}" value="${escapeHtml(app.contact||'')}"></div>
            <div></div>
          </div>
          <div class="form-grid full"><div><label>Notes</label><textarea id="edit-notes-${app.id}">${escapeHtml(app.notes||'')}</textarea></div></div>
          <div style="display:flex;gap:8px;">
            <button onclick="saveAppEdit('${app.id}')">Save</button>
            <button class="secondary" onclick="cancelAppEdit()">Cancel</button>
          </div>
        </div>`;
      }
      return `
      <div class="app-card">
        <div>
          <div class="company">${escapeHtml(app.company)}</div>
          <div class="role">${escapeHtml(app.role)}</div>
          <div class="meta">
            <span class="tagpill">${escapeHtml(app.jobType||'Other')}</span>
            Filed ${app.date || 'no date'}${app.contact ? ' · ' + escapeHtml(app.contact) : ''}
          </div>
          ${app.notes ? `<div class="notes">${escapeHtml(app.notes)}</div>` : ''}
        </div>
        <div class="card-actions">
          <span class="stamp ${isStale(app)?'stale':app.status}">${isStale(app)?'No Response':STATUS_LABEL[app.status]||app.status}</span>
          <select onchange="setStatus('${app.id}', this.value)">
            <option value="applied" ${app.status==='applied'?'selected':''}>Applied</option>
            <option value="interview1" ${app.status==='interview1'?'selected':''}>Interview</option>
            <option value="interview2" ${app.status==='interview2'?'selected':''}>2nd Interview</option>
            <option value="offer" ${app.status==='offer'?'selected':''}>Offer</option>
            <option value="denied" ${app.status==='denied'?'selected':''}>Denied</option>
          </select>
          <div style="display:flex;gap:4px;">
            <button class="secondary" onclick="startAppEdit('${app.id}')" style="padding:5px 10px;font-size:9px;">Edit</button>
            <button class="danger" onclick="deleteApp('${app.id}')" style="padding:5px 10px;font-size:9px;">Remove</button>
          </div>
        </div>
      </div>
    `;
    }).join('');
    return `
      <div class="group ${open?'open':''}">
        <div class="group-head" onclick="toggleGroup('${key}')">
          <span><span class="arrow">&#9656;</span> ${g.label}</span>
          <span class="count">${g.items.length}</span>
        </div>
        <div class="group-body">${cards}</div>
      </div>`;
  }).join('');
}

window.toggleGroup = function(key){
  if(openGroups.has(key)) openGroups.delete(key); else openGroups.add(key);
  renderApps();
};

window.startAppEdit = function(id){ editingAppId = id; renderApps(); };
window.cancelAppEdit = function(){ editingAppId = null; renderApps(); };
window.saveAppEdit = async function(id){
  const app = applications.find(a=>a.id===id);
  if(!app) return;
  app.company = document.getElementById(`edit-company-${id}`).value.trim() || app.company;
  app.role = document.getElementById(`edit-role-${id}`).value.trim() || app.role;
  app.jobType = document.getElementById(`edit-jobtype-${id}`).value;
  app.date = document.getElementById(`edit-date-${id}`).value || app.date;
  app.contact = document.getElementById(`edit-contact-${id}`).value.trim();
  app.notes = document.getElementById(`edit-notes-${id}`).value.trim();
  editingAppId = null;
  await saveApplications();
  renderApps(); renderDashboard();
  showToast('Application updated');
};

document.getElementById('app-search').addEventListener('input', (e)=>{
  appSearchTerm = e.target.value;
  renderApps();
});

document.getElementById('add-app-btn').addEventListener('click', async ()=>{
  const company = document.getElementById('app-company').value.trim();
  const role = document.getElementById('app-role').value.trim();
  const jobType = document.getElementById('app-jobtype').value;
  const date = document.getElementById('app-date').value || todayStr();
  const status = 'applied';
  const contact = document.getElementById('app-contact').value.trim();
  const notes = document.getElementById('app-notes').value.trim();
  if(!company || !role){ showToast('Add a company and role first'); return; }
  applications.push({id: Date.now().toString(36)+Math.random().toString(36).slice(2,5), company, role, jobType, date, status, contact, notes});
  await saveApplications();
  ['app-company','app-role','app-contact','app-notes'].forEach(id=>document.getElementById(id).value='');
  renderApps(); renderDashboard();
  showToast('Application filed');
});

window.setStatus = async function(id, status){
  const app = applications.find(a=>a.id===id);
  if(!app) return;
  const wasInterview = app.status === 'interview1' || app.status === 'interview2';
  app.status = status;
  await saveApplications(); renderApps(); renderDashboard();
  showToast('Status updated');
  const nowInterview = status === 'interview1' || status === 'interview2';
  if(nowInterview){
    const existing = preps.find(p=>p.appId===app.id);
    if(!existing){
      generatePrepForApp(app, status);
    }
  }
};
window.deleteApp = async function(id){
  if(!confirmDelete('app:'+id)) return;
  applications = applications.filter(a=>a.id!==id);
  await saveApplications(); renderApps(); renderDashboard();
  showToast('Removed');
};

