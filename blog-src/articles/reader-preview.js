(() => {
  const root = document.querySelector('.workflow');
  if (!root) return;
  const panels = [...root.querySelectorAll('.flow-panel')];
  const tabs = [...root.querySelectorAll('[data-flow]')];
  const progress = document.getElementById('flow-progress');
  let active = 'notes', selected = -1, used = false;
  const panel = () => document.getElementById(`flow-${active}`);
  function select(index, moveFocus = false) {
    const nodes = [...panel().querySelectorAll('.flow-node')];
    selected = index;
    nodes.forEach((node,i) => {
      const isSelected = i === index;
      node.setAttribute('aria-pressed', String(isSelected));
      node.setAttribute('aria-expanded', String(isSelected));
      document.getElementById(`step-${node.dataset.step}`).hidden = !isSelected;
      node.querySelector('.step-expand').textContent = isSelected ? '−' : '+';
    });
    progress.textContent = index < 0 ? 'Select a step to inspect it.' : `Step ${index+1} of ${nodes.length}: ${nodes[index].querySelector('strong').textContent}`;
    document.getElementById('flow-next').textContent = index === nodes.length-1 ? 'Start again ↺' : 'Next step →';
    if (moveFocus && index >= 0) nodes[index].focus({preventScroll:true});
  }
  function choose(id) {
    active = id;
    tabs.forEach(tab => tab.setAttribute('aria-pressed',String(tab.dataset.flow===id)));
    panels.forEach(p => p.hidden = p.id !== `flow-${id}`);
    select(-1);
  }
  function trackUse() {
    if (!used) { window.vibeTrack?.('Use interactive',{interactive:'ai-workflow'}); used=true; }
  }
  root.querySelectorAll('.flow-node').forEach(node => {
    node.disabled=false;
    node.setAttribute('aria-controls',`step-${node.dataset.step}`);
    node.addEventListener('click',()=>{
      const index=[...panel().querySelectorAll('.flow-node')].indexOf(node);
      select(selected===index ? -1 : index);trackUse();
    });
  });
  tabs.forEach(tab=>tab.addEventListener('click',()=>{choose(tab.dataset.flow);trackUse();}));
  document.getElementById('flow-next').addEventListener('click',()=>{
    select((selected+1)%panel().querySelectorAll('.flow-node').length,true);trackUse();
  });
  document.getElementById('flow-reset').addEventListener('click',()=>select(-1));
  root.classList.add('is-interactive');
  choose('notes');
})();
