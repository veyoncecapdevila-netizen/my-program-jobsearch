/**
 * Filing — Command Center
 * Direct Google Calendar & Gmail integration via OAuth — no AI involved.
 */

// ---------- Google Calendar & Gmail (direct, no AI) ----------
let googleAccessToken = null;
let googleTokenClient = null;

function getGoogleClientId(){ return localStorage.getItem('filing_google_client_id') || ''; }

function refreshGoogleStatus(){
  const el = document.getElementById('google-status');
  if(!el) return;
  if(googleAccessToken){
    el.textContent = 'Connected for this session. Calendar and Gmail data will load on the dashboard.';
  } else if(getGoogleClientId()){
    el.textContent = 'Client ID saved. Click "Connect Google Account" to sign in.';
  } else {
    el.textContent = 'No Client ID saved yet.';
  }
}

document.getElementById('save-google-id-btn').addEventListener('click', ()=>{
  const val = document.getElementById('google-client-id-input').value.trim();
  if(!val){ showToast('Enter a Client ID first'); return; }
  localStorage.setItem('filing_google_client_id', val);
  refreshGoogleStatus();
  showToast('Client ID saved');
});

document.getElementById('connect-google-btn').addEventListener('click', ()=>{
  const clientId = getGoogleClientId();
  if(!clientId){ showToast('Save your Google Client ID first'); return; }
  if(typeof google === 'undefined' || !google.accounts){
    showToast('Google sign-in library did not load \u2014 check your internet connection');
    return;
  }
  googleTokenClient = google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/gmail.readonly',
    callback: (response) => {
      if(response && response.access_token){
        googleAccessToken = response.access_token;
        refreshGoogleStatus();
        showToast('Google connected');
        loadGoogleCalendarPreview();
        loadGoogleMailPreview();
      }
    }
  });
  googleTokenClient.requestAccessToken();
});

async function loadGoogleCalendarPreview(){
  const el = document.getElementById('dash-google-calendar');
  if(!googleAccessToken){ el.innerHTML = '<div class="empty">Connect Google in Settings to see this.</div>'; return; }
  el.innerHTML = '<div class="loading">Loading…</div>';
  try{
    const now = new Date().toISOString();
    const later = new Date(Date.now() + 7*24*60*60*1000).toISOString();
    const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(now)}&timeMax=${encodeURIComponent(later)}&singleEvents=true&orderBy=startTime&maxResults=8`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${googleAccessToken}` } });
    if(!res.ok) throw new Error('fetch failed');
    const data = await res.json();
    const events = data.items || [];
    if(events.length === 0){ el.innerHTML = '<div class="empty">Nothing on your calendar this week.</div>'; return; }
    el.innerHTML = events.map(ev=>{
      const start = ev.start?.dateTime || ev.start?.date || '';
      const when = start ? new Date(start).toLocaleString('en-US', {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'}) : '';
      return `<div class="deadline-row"><div class="ddate">${when}</div><div class="dtitle">${escapeHtml(ev.summary || '(no title)')}</div></div>`;
    }).join('');
  }catch(e){
    el.innerHTML = '<div class="empty">Could not load calendar \u2014 try reconnecting in Settings.</div>';
  }
}

async function loadGoogleMailPreview(){
  const el = document.getElementById('dash-google-mail');
  if(!googleAccessToken){ el.innerHTML = '<div class="empty">Connect Google in Settings to see this.</div>'; return; }
  el.innerHTML = '<div class="loading">Loading…</div>';
  try{
    const listRes = await fetch('https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=5&labelIds=INBOX', {
      headers: { Authorization: `Bearer ${googleAccessToken}` }
    });
    if(!listRes.ok) throw new Error('fetch failed');
    const listData = await listRes.json();
    const ids = (listData.messages || []).map(m=>m.id);
    if(ids.length === 0){ el.innerHTML = '<div class="empty">Nothing in your inbox.</div>'; return; }
    const details = await Promise.all(ids.map(id =>
      fetch(`https://www.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`, {
        headers: { Authorization: `Bearer ${googleAccessToken}` }
      }).then(r=>r.json())
    ));
    el.innerHTML = details.map(msg=>{
      const headers = msg.payload?.headers || [];
      const subject = headers.find(h=>h.name==='Subject')?.value || '(no subject)';
      const from = headers.find(h=>h.name==='From')?.value || '';
      const fromShort = from.split('<')[0].trim();
      return `<div class="deadline-row"><div class="dtitle"><b>${escapeHtml(fromShort)}</b> \u2014 ${escapeHtml(subject)}</div></div>`;
    }).join('');
  }catch(e){
    el.innerHTML = '<div class="empty">Could not load email \u2014 try reconnecting in Settings.</div>';
  }
}

window.addDeadlineToGoogleCalendar = async function(id){
  const d = deadlines.find(x=>x.id===id);
  if(!d) return;
  if(!googleAccessToken){ showToast('Connect Google in Settings first'); return; }
  try{
    const event = {
      summary: d.title,
      start: { date: d.date },
      end: { date: d.date },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 3*24*60 },
          { method: 'email', minutes: 3*24*60 },
          { method: 'popup', minutes: 24*60 },
          { method: 'email', minutes: 24*60 }
        ]
      }
    };
    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: { Authorization: `Bearer ${googleAccessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(event)
    });
    if(!res.ok) throw new Error('create failed');
    showToast('Added to Google Calendar with reminders');
    loadGoogleCalendarPreview();
  }catch(e){
    showToast('Could not add to calendar \u2014 try reconnecting in Settings');
  }
};

document.getElementById('google-client-id-input').value = getGoogleClientId();
refreshGoogleStatus();

