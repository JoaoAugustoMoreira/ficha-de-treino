/* Só para desenvolvimento: na página local, carregue com <script src> e chame auditar(): mede todas as telas na largura atual. */
window.auditar=()=>{ const r=[]; const telas=["inicio",...state.plan.days.map(d=>d.key),"cardio","plano","hist","perfil","guia","faq"];
  for(const t of telas){ state.current=t; render(); document.querySelectorAll("#day details").forEach(d=>d.open=true); const W=document.documentElement.clientWidth;
    if(document.documentElement.scrollWidth>W) r.push(t+": rola para o lado");
    document.querySelectorAll(".wrap *,#saveBar *").forEach(e=>{ if(e.closest("svg")&&e.tagName!=="svg") return; const b=e.getBoundingClientRect(); if(!b.width||!b.height) return; let p=e.parentElement; while(p&&p!==document.body){ const o=getComputedStyle(p).overflowX; if(o==="auto"||o==="scroll"||o==="hidden") return; p=p.parentElement; }
      if(b.right>W+1||b.left<-1) r.push(t+": fora da tela "+e.tagName+"."+String(e.className.baseVal??e.className).slice(0,20)); });
    document.querySelectorAll(".wrap button,#saveBar button,.wrap input:not([type=hidden])").forEach(e=>{ if(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&getComputedStyle(e).overflow!=="visible"&&e.tagName==="BUTTON") r.push(t+": texto cortado "+e.innerText.slice(0,20)); }); }
  state.current="inicio"; render(); return innerWidth+"px "+telas.length+" telas: "+(r.length?[...new Set(r)].slice(0,12).join(" | "):"ok"); };
