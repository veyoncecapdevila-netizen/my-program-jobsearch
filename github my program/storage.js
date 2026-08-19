/**
 * Filing — Command Center
 * localStorage persistence: loading all data on startup and saving each data type.
 */

async function loadAll(){
  try{ applications = JSON.parse(localStorage.getItem('filing_applications') || '[]'); }catch(e){ applications = []; }
  try{ logs = JSON.parse(localStorage.getItem('filing_logs') || '[]'); }catch(e){ logs = []; }
  try{ bullets = JSON.parse(localStorage.getItem('filing_bullets') || '[]'); }catch(e){ bullets = []; }
  try{ deadlines = JSON.parse(localStorage.getItem('filing_deadlines') || '[]'); }catch(e){ deadlines = []; }
  try{ ledger = JSON.parse(localStorage.getItem('filing_ledger') || '[]'); }catch(e){ ledger = []; }
  try{ preps = JSON.parse(localStorage.getItem('filing_preps') || '[]'); }catch(e){ preps = []; }
  try{ contacts = JSON.parse(localStorage.getItem('filing_contacts') || '[]'); }catch(e){ contacts = []; }
  try{ weeklyGoals = JSON.parse(localStorage.getItem('filing_weeklyGoals') || '{}'); }catch(e){ weeklyGoals = {}; }
  try{ weeklyTasks = JSON.parse(localStorage.getItem('filing_weeklyTasks') || '[]'); }catch(e){ weeklyTasks = []; }
  bullets.forEach(b=>{ if(!b.type) b.type = 'resume'; });
  renderApps(); renderLogs(); renderBullets(); renderDeadlines(); renderLedger(); renderPreps(); renderContacts(); renderGoals(); renderDashboard();
}
async function saveApplications(){ try{ localStorage.setItem('filing_applications', JSON.stringify(applications)); }catch(e){ showToast('Could not save'); } }
async function saveLogs(){ try{ localStorage.setItem('filing_logs', JSON.stringify(logs)); }catch(e){ showToast('Could not save'); } }
async function saveBullets(){ try{ localStorage.setItem('filing_bullets', JSON.stringify(bullets)); }catch(e){ showToast('Could not save'); } }
async function saveDeadlines(){ try{ localStorage.setItem('filing_deadlines', JSON.stringify(deadlines)); }catch(e){ showToast('Could not save'); } }
async function saveLedger(){ try{ localStorage.setItem('filing_ledger', JSON.stringify(ledger)); }catch(e){ showToast('Could not save'); } }
async function savePreps(){ try{ localStorage.setItem('filing_preps', JSON.stringify(preps)); }catch(e){ showToast('Could not save'); } }
async function saveContacts(){ try{ localStorage.setItem('filing_contacts', JSON.stringify(contacts)); }catch(e){ showToast('Could not save'); } }
async function saveWeeklyGoals(){ try{ localStorage.setItem('filing_weeklyGoals', JSON.stringify(weeklyGoals)); }catch(e){ showToast('Could not save'); } }
async function saveWeeklyTasks(){ try{ localStorage.setItem('filing_weeklyTasks', JSON.stringify(weeklyTasks)); }catch(e){ showToast('Could not save'); } }
