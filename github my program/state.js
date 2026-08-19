/**
 * Filing — Command Center
 * Shared state (in-memory data arrays) and small utility helpers used across every module.
 */

let applications = [];
let logs = [];
let bullets = [];
let deadlines = [];
let ledger = [];
let preps = [];
let contacts = [];
let weeklyGoals = {};
let weeklyTasks = [];
let selectedLogIds = new Set();
let openGroups = new Set(['noresponse','interview1','interview2']);
let openLogMonths = new Set();
let openLogWeeks = new Set();
let logManualMode = false;
let bulletFilter = 'all';
let openTaskWeeks = new Set();

function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'), 2200);
}
let armedDeletes = new Set();
function confirmDelete(key){
  if(armedDeletes.has(key)){
    armedDeletes.delete(key);
    return true;
  }
  armedDeletes.add(key);
  showToast('Click Remove again to confirm');
  setTimeout(()=>{ armedDeletes.delete(key); }, 4000);
  return false;
}
function todayStr(){ return new Date().toISOString().split('T')[0]; }
function escapeHtml(str){
  const d = document.createElement('div');
  d.textContent = str || '';
  return d.innerHTML;
}
function addDays(dateStr, n){
  const d = new Date(dateStr+'T00:00:00');
  d.setDate(d.getDate()+n);
  return d.toISOString().split('T')[0];
}
function mondayOfWeek(dateStr){
  const d = new Date(dateStr+'T00:00:00');
  const day = d.getDay();
  const diff = (day===0?-6:1-day);
  d.setDate(d.getDate()+diff);
  return d.toISOString().split('T')[0];
}
