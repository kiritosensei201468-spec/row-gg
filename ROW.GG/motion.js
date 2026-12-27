/* ROW.GG motion utilities: passive scroll tracking, no external dependencies. */
(()=>{
  const progress=document.createElement("div");
  progress.className="row-motion-progress";
  progress.setAttribute("aria-hidden","true");
  const top=document.createElement("button");
  top.type="button";
  top.className="row-back-top";
  top.setAttribute("aria-label","Back to top");
  top.title="Back to top";
  top.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';
  document.body.append(progress,top);
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  let pending=false;
  const update=()=>{
    pending=false;
    const root=document.documentElement;
    const max=Math.max(0,root.scrollHeight-window.innerHeight);
    const y=Math.max(0,window.scrollY);
    progress.style.transform="scaleX("+(max ? Math.min(1,y/max) : 0)+")";
    top.classList.toggle("is-shown",y>450);
  };
  const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(update)}};
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule,{passive:true});
  window.addEventListener("pageshow",schedule);
  if("ResizeObserver" in window) new ResizeObserver(schedule).observe(document.body);
  top.addEventListener("click",()=>window.scrollTo({top:0,behavior:reduced.matches?"instant":"smooth"}));
  update();
})();
