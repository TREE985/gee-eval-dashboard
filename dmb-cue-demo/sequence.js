'use strict';
window.cuePacks=window.cuePacks||{};
const sequence=(()=>{
 const image=document.getElementById('seqImage'), slider=document.getElementById('seqTime');
 const toggle=document.getElementById('seqPlay'), readout=document.getElementById('seqClock');
 const help=document.getElementById('msg'),surface=document.getElementById('sequence');
 const loading=new Map();
 let row,frames,previous=-1,clock=0,started=0,handle=0,running=false,end=0;
 function pack(n){
  if(window.cuePacks[n])return Promise.resolve(window.cuePacks[n]);
  if(!loading.has(n)){
   loading.set(n,new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.onload=()=>window.cuePacks[n]?resolve(window.cuePacks[n]):reject();
    tag.onerror=reject;tag.src='sequence/'+n+'.js';
    document.head.append(tag);
   }).finally(()=>loading.delete(n)));
  }
  return loading.get(n);
 }
 function draw(){
  const tick=Math.min(Math.floor(clock*10+0.00001),Math.round(row.b*10));
  let k=tick;
  while(k>0 && !frames[k])k--;
  if(k!==previous){
   image.src=frames[k];previous=k;image.dataset.tick=k;
   help.textContent=clock>=row.b?'Q2 已显示，画面在片尾停留 10 秒。':clock>=row.a?'Q1 已显示，注意接下来的画面。':'点击画面暂停或继续，拖动进度条可逐帧检查。';
  }
  slider.value=clock;
  readout.textContent=clock.toFixed(1)+' / '+end.toFixed(1)+' s';
 }
 function pause(){
  running=false;cancelAnimationFrame(handle);toggle.textContent='播放';
 }
 function advance(now){
  if(!running||!frames)return;
  clock=Math.min(end,clock+Math.max(0,now-started)/1000*Number(document.getElementById('rate').value));
  started=now;draw();
  if(clock>=end){pause();document.dispatchEvent(new Event('cue-end'))}else handle=requestAnimationFrame(advance);
 }
 function go(t,run){
  pause();clock=Math.min(end,Math.max(0,t));running=run;
  toggle.textContent=run?'暂停':'播放';
  if(!frames)return;
  draw();started=performance.now();
  if(run)handle=requestAnimationFrame(advance);
 }
 let version=0;
 async function open(r,t=0,run=false){
  pause();const id=++version;
  row=r;frames=null;previous=-1;end=r.b+10;slider.max=end;
  surface.hidden=false;
  image.src=window.cuePacks[r.n]?.[0]||'frames/'+r.n+'-poster.jpg';
  readout.textContent='载入中';slider.value=t;
  help.textContent='正在载入第 '+r.n+' 题，完成后可断开连接继续播放。';
  go(t,run);
  try{
   const incoming=await pack(r.n);
   if(id!==version)return;
   frames=incoming;
   go(clock,running);
  }catch(e){
   if(id!==version)return;
   pause();readout.textContent='未连接';toggle.textContent='重试';
   help.textContent='画面加载失败。请点击重试或切换到 MP4。';
  }
 }
 function click(){
  if(!frames&&!loading.has(row.n)){open(row,clock,true);return}
  go(clock>=end?0:clock,!running);
 }
 toggle.onclick=image.onclick=click;
 slider.oninput=()=>go(+slider.value,false);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 return {open,go,pause,close(){pause();version++;surface.hidden=true},
         time:()=>clock,playing:()=>running};
})();

