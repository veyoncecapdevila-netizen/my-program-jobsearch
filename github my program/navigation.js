/**
 * Filing — Command Center
 * Tab navigation: switching between panels and handling the dropdown menus.
 */

function activateTab(targetTab){
  document.querySelectorAll('#main-tabs .tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('#main-tabs .tab-dropdown-item').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('#main-tabs .tab-dropdown-btn').forEach(b=>b.classList.remove('has-active'));
  document.querySelectorAll('.panel').forEach(p=>p.setAttribute('data-active','false'));

  const plainTab = document.querySelector(`#main-tabs .tab[data-tab="${targetTab}"]`);
  const dropdownItem = document.querySelector(`#main-tabs .tab-dropdown-item[data-tab="${targetTab}"]`);
  if(plainTab) plainTab.classList.add('active');
  if(dropdownItem){
    dropdownItem.classList.add('active');
    const parentBtn = dropdownItem.closest('.tab-dropdown').querySelector('.tab-dropdown-btn');
    parentBtn.classList.add('has-active');
  }
  document.querySelector(`.panel[data-panel="${targetTab}"]`).setAttribute('data-active','true');
  if(targetTab==='dashboard') renderDashboard();
  if(targetTab==='goals') renderGoals();
}

document.querySelectorAll('#main-tabs .tab').forEach(tab=>{
  tab.addEventListener('click', ()=>{
    closeAllDropdowns();
    activateTab(tab.dataset.tab);
  });
});

document.querySelectorAll('#main-tabs .tab-dropdown-item').forEach(item=>{
  item.addEventListener('click', ()=>{
    closeAllDropdowns();
    activateTab(item.dataset.tab);
  });
});

function closeAllDropdowns(){
  document.querySelectorAll('.tab-dropdown').forEach(d=>d.classList.remove('open'));
}
document.querySelectorAll('.tab-dropdown-btn').forEach(btn=>{
  btn.addEventListener('click', (e)=>{
    e.stopPropagation();
    const dropdown = btn.closest('.tab-dropdown');
    const wasOpen = dropdown.classList.contains('open');
    closeAllDropdowns();
    if(!wasOpen) dropdown.classList.add('open');
  });
});
document.addEventListener('click', ()=>{ closeAllDropdowns(); });

document.querySelectorAll('#bullet-filters .tab').forEach(tab=>{
  tab.addEventListener('click', ()=>{
    document.querySelectorAll('#bullet-filters .tab').forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');
    bulletFilter = tab.dataset.filter;
    renderBullets();
  });
});
