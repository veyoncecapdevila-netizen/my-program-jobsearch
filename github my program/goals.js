/**
 * Filing — Command Center
 * Weekly goals: application targets, task checklist, and progress tracking.
 */

// ---------- Goals ----------
document.getElementById('save-goal-btn').addEventListener('click', async ()=>{
  const wk = mondayOfWeek(todayStr());
  const val = parseInt(document.getElementById('goal-target').value, 10);
  if(isNaN(val) || val < 0){ showToast('Enter a valid number'); return; }
  weeklyGoals[wk] = val;
  await saveWeeklyGoals();
  renderGoals();
  showToast('Goal set for this week');
});
document.getElementById('add-task-btn').addEventListener('click', async ()=>{
  const text = document.getElementById('task-text').value.trim();
  if(!text){ showToast('Write a task first'); return; }
  const wk = mondayOfWeek(todayStr());
  weeklyTasks.push({id: Date.now().toString(36)+Math.random().toString(36).slice(2,5), week:wk, text, done:false});
  await saveWeeklyTasks();
  document.getElementById('task-text').value = '';
  renderGoals();
  showToast('Task added');
});

document.getElementById('email-goals-btn').addEventListener('click', ()=>{
  const wk = mondayOfWeek(todayStr());
  const goal = weeklyGoals[wk] || 0;
  const thisWeekTasks = weeklyTasks.filter(t=>t.week===wk);
  let body = `My goals this week (${wk}):\n\n`;
  body += `Application target: ${goal || 'not set'}\n\n`;
  body += `Tasks:\n`;
  if(thisWeekTasks.length === 0){
    body += `(none added yet)\n`;
  } else {
    thisWeekTasks.forEach(t=>{ body += `- [${t.done ? 'x' : ' '}] ${t.text}\n`; });
  }
  const subject = encodeURIComponent(`My goals for the week of ${wk}`);
  const mailBody = encodeURIComponent(body);
  window.location.href = `mailto:?subject=${subject}&body=${mailBody}`;
});

window.toggleTaskDone = async function(id){
  const t = weeklyTasks.find(x=>x.id===id);
  if(!t) return;
  t.done = !t.done;
  await saveWeeklyTasks(); renderGoals();
};
window.deleteTask = async function(id){
  if(!confirmDelete('task:'+id)) return;
  weeklyTasks = weeklyTasks.filter(t=>t.id!==id);
  await saveWeeklyTasks(); renderGoals();
};
window.removeTaskNow = async function(id){
  weeklyTasks = weeklyTasks.filter(t=>t.id!==id);
  await saveWeeklyTasks(); renderGoals();
  showToast('Task removed');
};
window.toggleTaskWeek = function(wk){
  if(openTaskWeeks.has(wk)) openTaskWeeks.delete(wk); else openTaskWeeks.add(wk);
  renderGoals();
};
function renderGoals(){
  const wk = mondayOfWeek(todayStr());
  const goal = weeklyGoals[wk] || 0;
  document.getElementById('goal-target').value = goal || '';
  const appsThisWeek = applications.filter(a => mondayOfWeek(a.date || todayStr()) === wk).length;
  const pct = goal > 0 ? Math.min(100, Math.round((appsThisWeek/goal)*100)) : 0;
  document.getElementById('goal-progress').innerHTML = goal > 0 ? `
    <div style="margin-top:14px;">
      <div style="font-size:13px;color:var(--ink-soft);margin-bottom:6px;">${appsThisWeek} of ${goal} applications this week</div>
      <div style="background:var(--paper-dark);border-radius:20px;height:10px;overflow:hidden;">
        <div style="width:${pct}%;background:var(--navy);height:100%;"></div>
      </div>
    </div>` : '<div class="subline" style="margin-top:10px;">Set a target above to track progress.</div>';

  const thisWeekTasks = weeklyTasks.filter(t=>t.week===wk);
  const taskListEl = document.getElementById('task-list');
  taskListEl.innerHTML = thisWeekTasks.length === 0 ? '<div class="empty">No tasks yet this week.</div>' :
    thisWeekTasks.map(t=>`
      <div class="deadline-row ${t.done?'done':''}">
        <input type="checkbox" ${t.done?'checked':''} onchange="toggleTaskDone('${t.id}')" style="margin-right:12px;width:20px;height:20px;">
        <div class="dtitle">${escapeHtml(t.text)}</div>
        <button class="danger" onclick="removeTaskNow('${t.id}')" title="Remove task" style="padding:2px 9px;font-size:13px;line-height:1;font-weight:700;">\u00d7</button>
      </div>
    `).join('');

  const pastWeeks = [...new Set(weeklyTasks.filter(t=>t.week!==wk).map(t=>t.week))].sort((a,b)=>b.localeCompare(a));
  const histEl = document.getElementById('task-history');
  histEl.innerHTML = pastWeeks.length===0 ? '<div class="empty">Nothing here yet.</div>' :
    pastWeeks.map(w=>{
      const items = weeklyTasks.filter(t=>t.week===w);
      const open = openTaskWeeks.has(w);
      const done = items.filter(t=>t.done).length;
      return `
        <div class="group ${open?'open':''}">
          <div class="group-head" onclick="toggleTaskWeek('${w}')">
            <span><span class="arrow">&#9656;</span> Week of ${w}</span>
            <span class="count">${done}/${items.length}</span>
          </div>
          <div class="group-body">${items.map(t=>`
            <div class="deadline-row ${t.done?'done':''}">
              <div class="dtitle">${escapeHtml(t.text)}</div>
              <button class="danger" onclick="deleteTask('${t.id}')" style="padding:4px 10px;font-size:9px;">Remove</button>
            </div>`).join('')}</div>
        </div>`;
    }).join('');
}

