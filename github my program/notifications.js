/**
 * Filing — Command Center
 * Self-checking browser notifications for deadlines, follow-ups, and goal progress.
 */

// ---------- Self-checking notifications ----------
(function(){
  const enableBtn = document.getElementById('enable-notif-btn');
  const statusEl = document.getElementById('notif-status');

  function refreshNotifStatus(){
    if(!('Notification' in window)){
      statusEl.textContent = 'Notifications aren\'t supported in this browser.';
      enableBtn.disabled = true;
      return;
    }
    if(Notification.permission === 'granted'){
      statusEl.textContent = 'Notifications are on. This app will check itself while open.';
      enableBtn.textContent = 'Notifications enabled';
      enableBtn.disabled = true;
    } else if(Notification.permission === 'denied'){
      statusEl.textContent = 'Notifications are blocked in your browser settings. Enable them there to use this.';
    } else {
      statusEl.textContent = 'Not enabled yet.';
    }
  }
  refreshNotifStatus();

  enableBtn.addEventListener('click', async ()=>{
    if(!('Notification' in window)){ showToast('Not supported in this browser'); return; }
    const perm = await Notification.requestPermission();
    refreshNotifStatus();
    if(perm === 'granted'){
      showToast('Notifications enabled');
      runSelfCheck(true);
    }
  });

  function notify(title, body){
    if('Notification' in window && Notification.permission === 'granted'){
      try{ new Notification(title, { body, icon: 'icon-192.png' }); }catch(e){}
    }
  }

  function runSelfCheck(force){
    if(!('Notification' in window) || Notification.permission !== 'granted') return;
    const today = todayStr();
    const lastCheck = localStorage.getItem('filing_last_notify_date');
    if(!force && lastCheck === today) return; // already notified today

    const urgentDeadlines = deadlines.filter(d => !d.done && d.date && d.date <= addDays(today, 3));
    const overdueContacts = contacts.filter(c => c.followup && c.followup <= today);
    const wk = mondayOfWeek(today);
    const goal = weeklyGoals[wk] || 0;
    const appsThisWeek = applications.filter(a => mondayOfWeek(a.date || today) === wk).length;

    let notified = false;
    if(urgentDeadlines.length > 0){
      notify('Deadlines coming up', urgentDeadlines.map(d=>`${d.title} (${d.date})`).join(', '));
      notified = true;
    }
    if(overdueContacts.length > 0){
      notify('Follow-ups due', overdueContacts.map(c=>c.name).join(', '));
      notified = true;
    }
    if(goal > 0 && appsThisWeek < goal){
      notify('Weekly goal check-in', `You're at ${appsThisWeek} of ${goal} applications this week.`);
      notified = true;
    }
    if(notified || force) localStorage.setItem('filing_last_notify_date', today);
  }

  // Check on load, and every 30 minutes while the app stays open
  setTimeout(()=>runSelfCheck(false), 3000);
  setInterval(()=>runSelfCheck(false), 30*60*1000);
})();

