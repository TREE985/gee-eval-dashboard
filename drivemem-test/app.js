'use strict';
const el=id=>document.getElementById(id), ctx=el('road').getContext('2d');
const modes={live:'Live · Dual task',quiet:'Quiet · Q2 only',masked:'Masked','masked-wide':'Masked · Wide','masked-tail':'Masked · Tail'};
function fill(id,values,preferred){
 const s=el(id);s.replaceChildren(...values.map(v=>new Option(modes[v]||v+(typeof v==='number'?' s':''),v)));
 if(values.includes(preferred))s.value=preferred;
}
fill('scene',Object.keys(bank),'CC06');
fill('w1',[5,8,10,12,15],12);fill('w2',[3,5,8,10,12,15],5);
const selected=()=>bank[el('scene').value][el('version').value];
let pictures=[],loadId=0;
function condition(){el('w1').disabled=el('arm').value==='quiet'}
function version(){
 fill('arm',Object.keys(selected()),el('arm').value||'live');condition();
}
async function scene(){
 const cid=el('scene').value,token=++loadId;
 fill('version',Object.keys(bank[cid]).sort().reverse(),'V3');version();
 el('start').disabled=true;el('note').textContent='Preparing video…';
 try{
  const pic=await new Promise((resolve,reject)=>{
   const tag=document.createElement('script');tag.src='assets/'+cid+'.js';
   tag.onload=()=>{resolve(window.framesData);tag.remove()};tag.onerror=reject;document.head.append(tag)
  });
  const imgs=pic.map(src=>{const i=new Image();i.src=src;return i});
  await Promise.all(imgs.map(i=>i.decode()));
  if(token!==loadId)return;
  pictures=imgs;el('start').disabled=false;el('note').textContent='60 s  ·  1 FPS  ·  No pause or replay';
 }catch{if(token===loadId)el('note').textContent='Video unavailable. Extract the entire ZIP and reopen index.html.'}
}
el('scene').onchange=scene;el('version').onchange=version;el('arm').onchange=condition;
let data,job,origin,last,active,queue,playing;
const now=()=>Math.round((performance.now()-origin)*1000)/1e6;
const storageKey='drivemem-choice-v1';
function saved(){try{return JSON.parse(localStorage.getItem(storageKey)||'[]')}catch{return []}}
function download(name,obj){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));
 a.download=name+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
el('save').onclick=()=>download(data.id,data);
el('export').onclick=()=>download('DriveMem',saved());
el('export').hidden=!saved().length;
el('again').onclick=()=>location.reload();
function clearPanel(message){
 el('phase').textContent='OBSERVE';el('stem').textContent=message;el('choices').replaceChildren();
 el('limit').hidden=true;el('timer').textContent='';
}
function closeWindow(status,t){
 active.status=status;active.closed=t;active=null;clearPanel('Keep watching the road.');
}
function choose(q,row,value,b){
 const t=now();
 if(!playing||active!==q||t>=q.deadline||t<q.at)return;
 q.clicks.push({t,row,value});q.answers[row]=value;
 if(q.answers.every(Boolean)){closeWindow('submitted',t);return}
 for(const btn of b.parentElement.children)btn.classList.toggle('picked',btn===b)
}
function openWindow(q,t){
 active=q;q.shown=t;
 const item=job[q.name],box=el('choices');box.replaceChildren();
 el('phase').textContent=q.name==='q1'?'Q1  /  SELECT ONE PER ROW':'Q2  /  SELECT ONE';
 el('limit').hidden=false;el('stem').textContent=item.stem;
 function button(group,row,value,label){
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>choose(q,row,value,b);group.append(b);return b
 }
 if(item.fields){
  item.fields.forEach(([field,...values],row)=>{
   const line=document.createElement('div'),label=document.createElement('span'),pair=document.createElement('div');
   line.className='row';pair.className='pair';label.textContent=field;
   values.forEach(v=>button(pair,row,v,v));line.append(label,pair);box.append(line);
  })
 }else item.opts.forEach((label,i)=>{
  const letter='ABCD'[i],b=button(box,0,letter,label),badge=document.createElement('b');
  b.className='option';badge.textContent=letter;b.prepend(badge);
 });
 if(box.getBoundingClientRect().bottom>innerHeight)data.flags.push(q.name+'-overflow');
}
function tick(){
 const t=now();
 if(active&&t>=active.deadline)closeWindow('timeout',t);
 if(queue.length&&t>=queue[0].at){
  const q=queue.shift();openWindow(q,t);
  if(t>=q.deadline)closeWindow('timeout',t);
 }
 if(active){
  const left=active.deadline-t;
  el('timer').textContent=left.toFixed(1)+' s';
  el('remaining').style.width=100*left/(active.deadline-active.at)+'%';
  el('remaining').style.background=left<2?'#ff9366':'#ffce81';
 }
 const i=t>=60?60:Math.floor(t-.75);
 if(i!==last){
  last=i;
  if(i===60){ctx.clearRect(0,0,576,432);el('fps').textContent='VIDEO ENDED';data.videoEnd=t}
  else{
   if(job.mask.includes(i)){ctx.fillStyle='#808080';ctx.fillRect(0,0,576,432)}
   else ctx.drawImage(pictures[i],0,0,576,432);
   data.frames.push({i,t});
  }
 }
 el('progress').style.width=Math.min(t/60*100,100)+'%';el('clock').textContent=Math.min(t,60).toFixed(1)+' / 60 s';
 if(t<60||active||queue.length)requestAnimationFrame(tick);else finish()
}
function finish(){
 playing=false;
 if(data.frames.length!==60)data.flags.push('dropped-frames');
 if(data.windows.some(q=>q.shown-q.at>.1)||data.frames.some(f=>f.t-f.i-.75>.1))data.flags.push('display-delay');
 try{localStorage.setItem(storageKey,JSON.stringify([...saved(),data].slice(-200)))}catch{data.storageUnavailable=true}
 clearPanel(data.windows.map(q=>q.name.toUpperCase()+'   '+(q.status==='submitted'?'Submitted · '+(q.closed-q.at).toFixed(2)+' s':'Timed out')).join('\n')+(data.flags.length?'\nCheck replay: '+data.flags.join(', '):''));
 el('phase').textContent='RUN COMPLETE';el('end').hidden=false
}
document.onvisibilitychange=()=>{if(playing&&document.hidden)data.flags.push('hidden')};
el('start').onclick=()=>{
 if(playing)return;
 const arm=el('arm').value;job=selected()[arm];
 const windows=Object.keys(job).filter(k=>k.startsWith('q')).sort().map(name=>{
  const item=job[name],at=item.at;
  return {name,at,deadline:at+Number(el('w'+name[1]).value),answers:Array(item.fields?.length||1).fill(null),clicks:[]}
 });
 data={protocol:'timed-choice-v1',id:[el('version').value,el('scene').value,arm].join('-'),started:new Date().toISOString(),windows,frames:[],flags:[]};
 queue=windows.slice();last=-1;playing=true;active=null;
 el('setup').hidden=true;el('run').hidden=false;clearPanel('Watch the road.');origin=performance.now();tick()
};
const query=new URLSearchParams(location.search);
function preset(id){const val=query.get(id);if([...el(id).options].some(o=>o.value===val))el(id).value=val}
preset("scene");scene();preset("version");version();preset("arm");condition();preset("w1");preset("w2");
