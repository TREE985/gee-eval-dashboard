(()=>{
  const find=id=>document.getElementById(id);
  function display(){
    const legacy=/^#(archive|low|concepts|q=|branch=|type=)/.test(location.hash);
    find('stream').hidden=legacy;
    find('archive').hidden=!legacy;
    const key=location.hash.slice(1);
    if(/^[WU][123]$/.test(key))find(key).open=true;
    if(key==='archive'||!legacy&&key!=='trace'&&!/^[WU]/.test(key))window.scrollTo(0,0);
    else if(!legacy&&find(key))find(key).scrollIntoView();
  }
  display();window.addEventListener('hashchange',display);
  function draw(){
    const [q,start,end,lo,hi,hits]=records[find('sample').value][find('agent').value];
    const min=q-0.6,max=Math.max(end,hi)+.6,pct=t=>100*(t-min)/(max-min);
    const overlap=Math.max(0,Math.min(end,hi)-Math.max(start,lo))/(hi-lo);
    const lane=(title,a,b,color)=>`<div style="--c:${color}"><div class="timing"><b>${title}</b><span>${a.toFixed(2)} – ${b.toFixed(2)} s</span></div>
      <div class="lane" style="--open:${pct(q)}%"><i style="left:${pct(a)}%;width:${pct(b)-pct(a)}%"></i></div></div>`;
    find('traceBody').innerHTML=lane('Q1 请求进行中',start,end,'#275a93')+lane('Q2 核心画面',lo,hi,'#b05313')+
      `<div class="outcome"><span>Q1 开放 ${q.toFixed(1)} s</span><strong>重叠 ${+(overlap*100).toFixed(1)}%</strong><span>核心区间实收 ${hits} 帧</span></div>`;
  }
  const records={"C1": {"dpsk": [43.4, 43.85952489078045, 44.94067546725273, 44.3, 45.2, 1.0], "gemini": [43.4, 49.21989095956087, 56.690929874777794, 44.3, 45.2, 0.0], "kimi": [43.4, 49.221721179783344, 51.00292664766312, 44.3, 45.2, 0.0]}, "C2": {"dpsk": [28.8, 29.153728641569614, 30.27269745618105, 29.45, 30.15, 0.0], "gemini": [28.8, 30.757519342005253, 38.42645427584648, 29.45, 30.15, 0.0], "kimi": [28.8, 30.768370158970356, 32.716565147042274, 29.45, 30.15, 0.0]}, "C3": {"dpsk": [32.6, 33.2176423445344, 34.32070252299309, 34.0, 35.2, 1.0], "gemini": [32.6, 37.04917320609093, 46.85364532470703, 34.0, 35.2, 0.0], "kimi": [32.6, 36.92433251440525, 39.60667057335377, 34.0, 35.2, 0.0]}};
  find('agent').onchange=find('sample').onchange=draw;draw();
})();
