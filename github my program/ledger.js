/**
 * Filing — Command Center
 * Personal finance ledger: income/expense entries with a running balance, grouped by month.
 */

// ---------- Ledger ----------
document.getElementById('add-lg-btn').addEventListener('click', async ()=>{
  const date = document.getElementById('lg-date').value || todayStr();
  const desc = document.getElementById('lg-desc').value.trim();
  const category = document.getElementById('lg-category').value;
  const type = document.getElementById('lg-type').value;
  const amount = parseFloat(document.getElementById('lg-amount').value);
  if(!desc || isNaN(amount) || amount <= 0){ showToast('Add a description and a valid amount'); return; }
  ledger.push({id: Date.now().toString(36)+Math.random().toString(36).slice(2,5), date, desc, category, type, amount});
  await saveLedger();
  document.getElementById('lg-desc').value=''; document.getElementById('lg-amount').value='';
  renderLedger(); renderDashboard();
  showToast('Entry added');
});
window.deleteLedger = async function(id){
  if(!confirmDelete('ledger:'+id)) return;
  ledger = ledger.filter(l=>l.id!==id);
  await saveLedger(); renderLedger(); renderDashboard();
  showToast('Removed');
};
let editingLedgerId = null;
let openLedgerMonths = new Set();

function renderLedger(){
  const totalIncome = ledger.filter(l=>l.type==='income').reduce((s,l)=>s+l.amount,0);
  const totalExpense = ledger.filter(l=>l.type==='expense').reduce((s,l)=>s+l.amount,0);
  document.getElementById('ledger-stats').innerHTML = `
    <div class="stat"><span class="num">$${totalIncome.toFixed(2)}</span><span class="lbl">Income</span></div>
    <div class="stat"><span class="num">$${totalExpense.toFixed(2)}</span><span class="lbl">Expenses</span></div>
    <div class="stat"><span class="num">$${(totalIncome-totalExpense).toFixed(2)}</span><span class="lbl">Net</span></div>
  `;
  const list = document.getElementById('ledger-list');
  if(ledger.length===0){ list.innerHTML = '<div class="empty">No transactions yet. Add one above.</div>'; return; }

  const chrono = [...ledger].sort((a,b)=>(a.date||'').localeCompare(b.date||'') || a.id.localeCompare(b.id));
  let running = 0;
  const balanceMap = {};
  chrono.forEach(l=>{ running += (l.type==='income'? l.amount : -l.amount); balanceMap[l.id] = running; });

  const months = {};
  ledger.forEach(l=>{
    const ym = (l.date||todayStr()).slice(0,7);
    if(!months[ym]) months[ym] = [];
    months[ym].push(l);
  });
  const sortedYm = Object.keys(months).sort((a,b)=> b.localeCompare(a));
  const newestYm = sortedYm[0];

  const rowHtml = (l) => {
    if(editingLedgerId === l.id){
      return `
      <div class="ledger-row" style="grid-template-columns:1fr;display:block;padding:12px;">
        <div class="form-grid four">
          <div><label>Date</label><input id="edit-lg-date-${l.id}" type="date" value="${l.date||''}"></div>
          <div><label>Description</label><input id="edit-lg-desc-${l.id}" value="${escapeHtml(l.desc)}"></div>
          <div><label>Category</label>
            <select id="edit-lg-category-${l.id}">
              ${['Income','School','Job Search','Living Expenses','Transportation','Other'].map(c=>`<option ${l.category===c?'selected':''}>${c}</option>`).join('')}
            </select>
          </div>
          <div><label>Amount</label><input id="edit-lg-amount-${l.id}" type="number" step="0.01" value="${l.amount}"></div>
        </div>
        <div class="form-grid full">
          <div><label>Type</label>
            <select id="edit-lg-type-${l.id}">
              <option value="income" ${l.type==='income'?'selected':''}>Income (+)</option>
              <option value="expense" ${l.type==='expense'?'selected':''}>Expense (\u2212)</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;"><button onclick="saveLedgerEdit('${l.id}')">Save</button><button class="secondary" onclick="cancelLedgerEdit()">Cancel</button></div>
      </div>`;
    }
    return `
    <div class="ledger-row">
      <div>${l.date}</div>
      <div>${escapeHtml(l.desc)}</div>
      <div class="lg-cat"><span class="tagpill">${escapeHtml(l.category)}</span></div>
      <div class="ledger-amt ${l.type}">${l.type==='income'?'+':'\u2212'}$${l.amount.toFixed(2)}</div>
      <div class="lg-actions" style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
        $${balanceMap[l.id].toFixed(2)}
        <button class="secondary" onclick="startLedgerEdit('${l.id}')" style="padding:2px 6px;font-size:9px;">Edit</button>
        <button class="danger" onclick="deleteLedger('${l.id}')" style="padding:2px 6px;">x</button>
      </div>
    </div>`;
  };

  list.innerHTML = sortedYm.map(ym=>{
    const items = [...months[ym]].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    const open = openLedgerMonths.has(ym) || ym === newestYm;
    return `
      <div class="group ${open?'open':''}">
        <div class="group-head" onclick="toggleLedgerMonth('${ym}')">
          <span><span class="arrow">&#9656;</span> ${formatMonthLabel(ym)}</span>
          <span class="count">${items.length}</span>
        </div>
        <div class="group-body">
          <div class="ledger-row head"><div>Date</div><div>Description</div><div class="lg-cat">Category</div><div>Amount</div><div class="lg-actions">Balance</div></div>
          ${items.map(rowHtml).join('')}
        </div>
      </div>`;
  }).join('');
}
window.toggleLedgerMonth = function(ym){
  if(openLedgerMonths.has(ym)) openLedgerMonths.delete(ym); else openLedgerMonths.add(ym);
  renderLedger();
};
window.startLedgerEdit = function(id){ editingLedgerId = id; renderLedger(); };
window.cancelLedgerEdit = function(){ editingLedgerId = null; renderLedger(); };
window.saveLedgerEdit = async function(id){
  const l = ledger.find(x=>x.id===id);
  if(!l) return;
  l.date = document.getElementById(`edit-lg-date-${id}`).value || l.date;
  l.desc = document.getElementById(`edit-lg-desc-${id}`).value.trim() || l.desc;
  l.category = document.getElementById(`edit-lg-category-${id}`).value;
  l.type = document.getElementById(`edit-lg-type-${id}`).value;
  const newAmount = parseFloat(document.getElementById(`edit-lg-amount-${id}`).value);
  if(!isNaN(newAmount) && newAmount > 0) l.amount = newAmount;
  editingLedgerId = null;
  await saveLedger(); renderLedger(); renderDashboard();
  showToast('Entry updated');
};

