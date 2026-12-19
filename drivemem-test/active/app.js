'use strict';
const $=id=>document.getElementById(id),v=$('v'),ctx=$('screen').getContext('2d'),pick=$('pick'),mode=$('mode');
const names=['front','left','rear','right'];
let item,id,active=false,phase,view,until,run,epoch,frame,choice,done=false;
for (const k of Object.keys(bank))pick.add(new Option(k+' · '+(bank[k].mirror?'Mirrors':'Concurrent'),k));
const stamp=()=>({t:+v.currentTime.toFixed(4),wall_ms:Math.round(performance.now()-epoch)});
function log(type,extra={}){run.events.push({type,...stamp(),...extra})}
function buttons(){
 $('views').hidden=!item.mirror||mode.value!=='active';
 [...$('views').children].forEach((b,i)=>{b.disabled=!active;b.setAttribute('aria-pressed',i===view)});
 $('angle').textContent=(mode.value==='all'?'Front · Left / Rear · Right':names[view]+(view?' · rear-facing':'')).toUpperCase()
}
function show(i,reason){
 view=i;until=i?v.currentTime+2:Infinity;
 log('view',{view:names[i],reason});buttons()
}
names.forEach((name,i)=>{
 const b=document.createElement('button');b.textContent=['Front','Left mirror','Rear','Right mirror'][i];
 b.onclick=()=>{if(active&&view!==i&&mode.value==='active')show(i,'click')};$('views').append(b)
});
let url,controller,deadline,previous,limit;
const media=new Map();
function panel(title,text){
 $('phase').textContent=title;$('text').textContent=text;$('answers').replaceChildren();$('left').textContent='';
}
function select(){
 mode.replaceChildren();
 const opts=bank[pick.value].mirror?{active:'Active mirrors',all:'All views',front:'Front only'}:{live:'Live',quiet:'Quiet',masked:'Masked'};
 for(const [key,title] of Object.entries(opts))mode.add(new Option(title,key));
 load()
}
async function load(){
 if(active)return;
 controller?.abort();controller=new AbortController();
 const signal=controller.signal;
 v.onloadeddata=v.onerror=null;v.removeAttribute('src');v.load();if(url)URL.revokeObjectURL(url);
 id=pick.value;item=bank[id];phase=0;view=0;choice=null;done=false;previous=-1;
 panel('01 / INITIAL REQUEST',item.first);
 $('local').hidden=!item.mirror;$('files').disabled=false;
 $('save').hidden=true;$('start').hidden=false;$('start').disabled=true;
 $('clock').textContent='';$('progress').style.width='0%';
 $('hint').textContent=({active:'Choose a mirror for 2 seconds. Front returns early. Playback continues.',all:'Top: front and left rear. Bottom: center rear and right rear.',front:'Forward view only.',live:'Two timed questions. Keep watching while you answer. The first click locks each answer.',quiet:'Only the later question will appear. Keep watching.',masked:'Two timed questions. Part of the video will be hidden. Keep watching.'})[mode.value];
 buttons();ctx.clearRect(0,0,1536,864);
 $('status').textContent='Loading the full clip before playback…';
 function fail(){if(signal.aborted)return;if(active)finish('error');$('status').textContent='Unable to load this video. Check the file or connection and reload.'}
 try{
  let blob=media.get(item.file);
  if(item.mirror&&!blob){$('status').textContent='Choose '+item.file+' from your authorized local set. No upload.';return}
  if(!blob){
   const res=await fetch('../shadow/'+item.file,{signal});
   if(!res.ok)throw Error();blob=await res.blob()
  }
  if(signal.aborted)return;
  v.onerror=fail;v.onloadeddata=()=>{
   if(v.duration<item.end)return fail();
   $('start').disabled=false;$('status').textContent='Read the opening request before starting. It will disappear.'
  };
  v.src=url=URL.createObjectURL(blob)
 }catch{fail()}
}
$('files').onchange=e=>{for(const f of e.target.files)if(/^m[025]\.mp4$/.test(f.name))media.set(f.name,f);load()};
pick.onchange=select;mode.onchange=load;
function ask(n){
 phase=n;deadline=n===1?item.close:item.end;
 log(item.mirror?'update':'q'+n);
 panel(n===1?'02 / CHECKPOINT':item.mirror?'02 / CHANGE OF PLAN':'03 / PASSENGER UPDATE',n===1?item.one:item.second);
 (n===1?item.labels:item.options).forEach((label,i)=>{
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>{
   if(!active||phase!==n||v.currentTime>=deadline)return;
   log('answer',{q:n,choice:i,label});
   if(n===1)between(true);else{choice=i;finish('submitted')}
  };$('answers').append(b)
 })
}
function between(ok){
 if(!ok)log('q1_timeout');
 phase=3;panel(ok?'ANSWER LOCKED':'TIME EXPIRED','Keep watching for the passenger update.')
}
function tick(now,meta){
 if(!active)return;
 const t=v.currentTime,pts=meta?.mediaTime??t;
 if(t>=until)show(0,'auto');
 const masked=mode.value==='masked'&&pts>=item.mask[0]&&pts<item.mask[1];
 if(masked){ctx.fillStyle='#263746';ctx.fillRect(0,0,1536,864)}
 else if(item.mirror&&mode.value!=='all')ctx.drawImage(v,(view%2)*768,Math.floor(view/2)*432,768,432,0,0,1536,864);
 else {const w=Math.min(1536,864*v.videoWidth/v.videoHeight);ctx.drawImage(v,(1536-w)/2,0,w,864)}
 if(!item.mirror&&!phase&&t>=item.q&&mode.value!=='quiet')ask(1);
 if(phase===1&&t>=item.close)between(false);
 if(phase!==2&&t>=item.t)ask(2);
 if(!item.mirror&&pts>=item.mask[0]-1&&pts<=item.mask[1]+1&&pts!==previous)
  run.frames.push([+pts.toFixed(4),Math.round(performance.now()-epoch),phase===1,!masked]);
 previous=pts;
 $('clock').textContent=t.toFixed(1)+' s';$('progress').style.width=100*Math.min(1,t/item.end)+'%';
 if(phase===1||phase===2)$('left').textContent=Math.max(0,deadline-t).toFixed(1)+' s';
 if(t>=item.end)return finish('timeout');
 frame=v.requestVideoFrameCallback?v.requestVideoFrameCallback(tick):requestAnimationFrame(tick)
}
function finish(reason){
 if(!active)return;
 active=false;done=true;clearTimeout(limit);log(reason);v.pause();run.result=reason;
 panel(reason.toUpperCase(),run.events.filter(e=>e.type==='answer').map(e=>(item.mirror?'':'Q'+e.q+' · ')+e.label).join(' / ')||'No answer recorded.');
 $('save').hidden=false;$('status').textContent='Export this run before selecting another drive.';buttons()
}
$('start').onclick=async()=>{
 if(active||done)return;active=true;pick.disabled=mode.disabled=$('files').disabled=true;$('start').hidden=true;
 run={protocol:item.mirror?'active-memory-v1':'concurrent-v2',id,mode:mode.value,events:[],frames:[],clock:v.requestVideoFrameCallback?'video':'raf'};
 epoch=performance.now();until=Infinity;
 limit=setTimeout(()=>finish('error'),(item.end+8)*1000);
 try{await v.play();log('start');show(0,'start');$('status').textContent='Playback continues during every question.';tick()}catch{finish('error')}
};
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(run,null,2)],{type:'application/json'}));a.download=id+'-'+run.mode+'-'+Date.now()+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),15000);pick.disabled=false;mode.disabled=false
};
for(const k of ['waiting','playing','seeking','ratechange','stalled','pause','ended'])v.addEventListener(k,()=>{if(active)log(k)});
document.onvisibilitychange=()=>{if(active)log(document.visibilityState)};
select();
