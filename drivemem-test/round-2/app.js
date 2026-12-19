'use strict';
const el=id=>document.getElementById(id), ctx=el('road').getContext('2d');

const ids=Object.keys(bank),storageKey='drivemem-round2-live-v1';
let pictures=[],results=[],index=0;
try { results=JSON.parse(localStorage.getItem(storageKey)||'[]') } catch {}
if(!Array.isArray(results)||results.some((r,i)=>r?.id!=='V3-'+ids[i]+'-live'))results=[];
index=results.length;
function loadDrive(cid){
 return new Promise((resolve,reject)=>{
  const tag=document.createElement('script');
  tag.src='assets/'+cid+'.js';
  tag.onerror=()=>{tag.remove();reject(new Error('Network error'))};
  tag.onload=async()=>{
   const frames=window.framesData;
   delete window.framesData;
   tag.remove();
   try{
    if(frames.length!==60)throw Error('Missing frames');
    resolve(await Promise.all(frames.map(async src=>{
     const img=new Image(); img.src=src; await img.decode(); return img;
    })));
   }catch(e){reject(e)}
  };
  document.head.append(tag);
 });
}
let data,job,origin,last,active,queue,playing;
const now=()=>Math.round((performance.now()-origin)*1000)/1e6;
function download(name,obj){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));
 a.download=name+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

el('save').onclick=el('export').onclick=()=>download('DriveMem-Round2',results);
let busy=false,unsaved=false;
function setup(message=''){
 el('run').hidden=true;el('setup').hidden=false;
 el('count').textContent=index+' / 8 complete';
 el('done').style.width=index*12.5+'%';
 el('export').hidden=!index;
 el('start').textContent=index?'Resume at '+ids[index]+' →':'Start 8 drives →';
 el('note').textContent=message;
}
function complete(){
 el('setup').hidden=true;el('run').hidden=false;el('end').hidden=false;
 el('batch').textContent='ROUND 02  /  FINISHED';el('clock').textContent='8 / 8';
 el('fps').textContent='SESSION ENDED';el('progress').style.width='100%';
 clearPanel('All 8 drives complete. Download the JSON to share your responses and timings.'+(unsaved?' Storage unavailable. Download before closing this page.':''));
 el('phase').textContent='SESSION COMPLETE';
}
async function next(){
 if(busy||playing)return;
 busy=true;
 el('setup').hidden=true;el('run').hidden=false;
 el('batch').textContent='ROUND 02   /   '+ids[index]+'   /   '+(index+1)+' of 8';
 el('clock').textContent='01:00';el('fps').textContent='1 FPS  /  1×';el('progress').style.width='0';
 clearPanel('Preparing '+ids[index]+'…');
 try{pictures=await loadDrive(ids[index])}
 catch{busy=false;setup('Unable to load '+ids[index]+'. Check your connection and retry.');return}
 busy=false;
 if(document.hidden){setup('Keep this tab visible to continue.');return}
 start();
}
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

 results.push(data);index++;pictures=[];
 try{localStorage.setItem(storageKey,JSON.stringify(results))}catch{unsaved=true}
 if(index===ids.length)complete();else next();
}
document.onvisibilitychange=()=>{if(playing&&document.hidden)data.flags.push('hidden')};

function start(){
 const cid=ids[index];job=bank[cid].V3.live;
 const windows=Object.keys(job).filter(k=>k.startsWith('q')).sort().map(name=>{
  const item=job[name],at=item.at;
  return {name,at,deadline:at+(name==='q1'?12:5),answers:Array(item.fields?.length||1).fill(null),clicks:[]}
 });
 data={protocol:'timed-choice-v1',id:'V3-'+cid+'-live',started:new Date().toISOString(),windows,frames:[],flags:[]};
 queue=windows.slice();last=-1;playing=true;active=null;
 el('setup').hidden=true;el('run').hidden=false;clearPanel('Watch the road.');origin=performance.now();tick()
};

el('start').onclick=next;
if(index===ids.length)complete();else setup();
