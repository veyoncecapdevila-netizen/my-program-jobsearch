/**
 * Filing — Command Center
 * The Today dashboard: at-a-glance stats, needs-attention alerts, and the Copy Summary / export tools.
 */

// ---------- Dashboard ----------
function renderDashboard(){
  const counts = {applied:0, interview1:0, interview2:0, offer:0, denied:0};
  applications.forEach(a=>counts[a.status]=(counts[a.status]||0)+1);
  const netLedger = ledger.filter(l=>l.type==='income').reduce((s,l)=>s+l.amount,0) - ledger.filter(l=>l.type==='expense').reduce((s,l)=>s+l.amount,0);
  document.getElementById('dash-stats').innerHTML = `
    <div class="stat"><span class="num">${applications.length}</span><span class="lbl">Applications</span></div>
    <div class="stat"><span class="num">${counts.interview1+counts.interview2}</span><span class="lbl">Interviews</span></div>
    <div class="stat"><span class="num">${counts.offer}</span><span class="lbl">Offers</span></div>
    <div class="stat"><span class="num">${deadlines.filter(d=>!d.done).length}</span><span class="lbl">Open Deadlines</span></div>
    <div class="stat"><span class="num">$${netLedger.toFixed(0)}</span><span class="lbl">Ledger Net</span></div>
  `;
  const today = todayStr();

  // Needs Attention
  const overdueContacts = contacts.filter(c => c.followup && c.followup <= today);
  const urgentDeadlines = deadlines.filter(d => !d.done && d.date && d.date <= addDays(today, 3));
  const staleApps = applications.filter(a => isStale(a));
  const attentionItems = [];
  overdueContacts.forEach(c => attentionItems.push({type:'Follow up', text:`${c.name}${c.company ? ' at ' + c.company : ''}`, color:'var(--stamp-red)'}));
  urgentDeadlines.forEach(d => attentionItems.push({type:'Due soon', text:`${d.title} (${d.date})`, color:'var(--stamp-gold)'}));
  if(staleApps.length > 0) attentionItems.push({type:'No response', text:`${staleApps.length} application${staleApps.length>1?'s':''} with no response in 2+ weeks`, color:'var(--stamp-blue)'});

  const attnEl = document.getElementById('dash-attention');
  if(attentionItems.length === 0){
    attnEl.innerHTML = '';
  } else {
    attnEl.innerHTML = `
      <h2 class="section" style="margin-top:18px;">Needs attention</h2>
      <div style="margin-bottom:6px;">
        ${attentionItems.map(item=>`
          <div class="deadline-row" style="border-left-color:${item.color};">
            <div class="dtitle"><b>${item.type}:</b> ${escapeHtml(item.text)}</div>
          </div>
        `).join('')}
      </div>`;
  }

  const upcoming = deadlines.filter(d=>!d.done).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).slice(0,5);
  document.getElementById('dash-deadlines').innerHTML = upcoming.length===0 ? '<div class="empty">Nothing on the horizon.</div>' :
    upcoming.map(d=>{
      const soon = d.date <= addDays(today,7);
      return `<div class="deadline-row ${soon?'soon':''}"><div class="ddate">${d.date}</div><div class="dtitle">${escapeHtml(d.title)}</div></div>`;
    }).join('');

  const recentApps = [...applications].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,3);
  document.getElementById('dash-recent').innerHTML = recentApps.length===0 ? '<div class="empty">No applications filed yet.</div>' :
    recentApps.map(a=>`<div class="deadline-row"><div class="ddate">${a.date}</div><div class="dtitle">${escapeHtml(a.company)} — ${escapeHtml(a.role)}</div></div>`).join('');
}

document.getElementById('copy-summary-btn').addEventListener('click', ()=>{
  const today = todayStr();
  const wk = mondayOfWeek(today);
  let summary = `FILING SUMMARY \u2014 ${today}\n${'='.repeat(30)}\n\n`;

  // Applications filed today
  const appsToday = applications.filter(a => a.date === today);
  summary += `APPLICATIONS FILED TODAY (${appsToday.length}):\n`;
  if(appsToday.length === 0){
    summary += `(none logged today)\n`;
  } else {
    appsToday.forEach(a => { summary += `- ${a.company} \u2014 ${a.role} [${a.jobType || 'Other'}]\n`; });
  }

  // Interviews currently set
  const interviews = applications.filter(a => a.status === 'interview1' || a.status === 'interview2');
  summary += `\nINTERVIEWS SET (${interviews.length}):\n`;
  if(interviews.length === 0){
    summary += `(none currently)\n`;
  } else {
    interviews.forEach(a => {
      const label = a.status === 'interview2' ? '2nd Interview' : 'Interview';
      summary += `- ${a.company} \u2014 ${a.role} (${label})\n`;
    });
  }

  // Open deadlines
  const openDeadlines = deadlines.filter(d => !d.done).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  summary += `\nOPEN DEADLINES (${openDeadlines.length}):\n`;
  if(openDeadlines.length === 0){
    summary += `(none right now)\n`;
  } else {
    openDeadlines.forEach(d => { summary += `- ${d.date} \u2014 ${d.title} [${d.category}]\n`; });
  }

  // This week's goal + tasks
  const goal = weeklyGoals[wk] || 0;
  const appsThisWeek = applications.filter(a => mondayOfWeek(a.date || today) === wk).length;
  const thisWeekTasks = weeklyTasks.filter(t => t.week === wk);
  summary += `\nTHIS WEEK'S GOAL:\n`;
  summary += `- Applications: ${appsThisWeek} of ${goal || 'not set'}\n`;
  summary += `- Tasks:\n`;
  if(thisWeekTasks.length === 0){
    summary += `  (none added)\n`;
  } else {
    thisWeekTasks.forEach(t => { summary += `  [${t.done ? 'x' : ' '}] ${t.text}\n`; });
  }

  // Interview prep sheets on file
  summary += `\nINTERVIEW PREP ON FILE (${preps.length}):\n`;
  if(preps.length === 0){
    summary += `(none yet)\n`;
  } else {
    preps.forEach(p => { summary += `- ${p.company} \u2014 ${p.role || 'n/a'} (prepped ${p.date})\n`; });
  }

  // Ledger snapshot
  const totalIncome = ledger.filter(l=>l.type==='income').reduce((s,l)=>s+l.amount,0);
  const totalExpense = ledger.filter(l=>l.type==='expense').reduce((s,l)=>s+l.amount,0);
  summary += `\nLEDGER SNAPSHOT:\n`;
  summary += `- Income: $${totalIncome.toFixed(2)}\n`;
  summary += `- Expenses: $${totalExpense.toFixed(2)}\n`;
  summary += `- Net: $${(totalIncome-totalExpense).toFixed(2)}\n`;

  summary += `\n${'='.repeat(30)}\n`;

  const ta = document.createElement('textarea');
  ta.value = summary;
  document.body.appendChild(ta);
  ta.select();
  try{ document.execCommand('copy'); showToast('Summary copied to clipboard'); }
  catch(e){ showToast('Could not copy \u2014 try again'); }
  document.body.removeChild(ta);
});

document.getElementById('export-data-btn').addEventListener('click', ()=>{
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

