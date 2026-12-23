'use strict';
const $=s=>document.getElementById(s),v=$('movie'),still=$('still'),storageKey='dmb.cuedemo.11.v1';
let index=0,d,position=0,notes={};
try{notes=JSON.parse(localStorage.getItem(storageKey)||'{}')}catch(e){}
let compatible=!!window.standalone || new URLSearchParams(location.search).get('mode')!=='mp4';
function asset(path){return window.embedded?.[path]||path}
if(window.standalone){
 for(const el of document.querySelectorAll('header a,#mode,#download'))el.hidden=true;
}
const buttons=cases.map((r,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<b>'+r.n+'<small></small></b><span>'+r.a.toFixed(1)+'</span><span>'+r.b.toFixed(1)+'</span>';
 b.onclick=()=>select(i);$('menu').append(b);return b;
});
function progress(){
 let done=0;
 buttons.forEach((b,i)=>{const val=notes[cases[i].id]?.vote,mark=val&&val!=='未检查';if(mark)done++;
 b.querySelector('small').textContent=mark?(val==='通过'?' ✓':' •'):''});
 $('progress').textContent='已检查 '+done+' / '+cases.length;
}
function save(){
 notes[d.id]={vote:$('vote').value,memo:$('memo').value};progress();
 try{localStorage.setItem(storageKey,JSON.stringify(notes))}catch(e){$('msg').textContent='浏览器未允许本地存储，请在离开前导出复核记录。'}
}
$('vote').onchange=$('memo').oninput=save;
$('export').onclick=()=>{
 const a=document.createElement('a');
 a.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(cases.map(r=>({n:r.n,id:r.id,q1:r.a,q2:r.b,...(notes[r.id]||{vote:'未检查',memo:''})})),null,2));
 a.download='dmb-check.json';a.click();
};
function select(i){
 if(!cases[i])return;
 v.pause();$('msg').textContent='时间按当前片段计算。点 Q1 或 Q2 定格到提问帧。Q2 出现后留 10 秒读题。';index=i;d=cases[i];$('case').textContent=d.n+' / 11';
 $('refs').open=false;still.hidden=true;v.hidden=false;$('resume').hidden=true;
 $('prev').disabled=i===0;$('next').disabled=i===cases.length-1;
 buttons.forEach((b,j)=>b.classList.toggle('active',i===j));
 $('download').href=d.n+'.mp4';
 $('a').textContent='Q1 · '+d.a.toFixed(1)+' s';$('b').textContent='Q2 · '+d.b.toFixed(1)+' s';
 $('memo').value=notes[d.id]?.memo||'';$('vote').value=notes[d.id]?.vote||'未检查';
 $('answers').replaceChildren();
 d.gt.forEach((t,j)=>{let line=document.createElement('div');line.className=j?'yellow':'green';line.textContent='Q'+(j+1)+'　'+t;$('answers').append(line)});
 $('meta').textContent='原文件 '+d.source.join(' – ')+' s　原时间轴 Q1 '+d.q1.toFixed(1)+' s，Q2 '+d.q2.toFixed(1)+' s。下图按片段时间排列，金色表示复核匹配。点击可放大。';
 $('photos').replaceChildren();
 $('refs').ontoggle=()=>{
  if(!$('refs').open || $('photos').childElementCount)return;
  for(let j=d.k-1;j<d.lo+d.b*2;j++){
  let a=document.createElement('a'),img=new Image();a.href=img.src=asset('frames/'+d.n+'-'+j+'.jpg');a.target='_blank';
  if(d.ids.includes(j))a.className='hit';
  a.append(img,((j-d.lo)/2).toFixed(1)+' s · 帧 '+j+(j<d.k?' · 提问前':j===d.k?' · 保护起点':''));$('photos').append(a);
 }
 };
 showPlayer(0,false);
 progress();
 try{history.replaceState(null,'','#'+d.n)}catch(e){}
}
function showPlayer(t,run){
 clearTimeout(waitTimer);
 v.pause();v.hidden=compatible;still.hidden=true;$('resume').hidden=true;
 $('mode').textContent=compatible?'切换到 MP4':'兼容播放';
 if(compatible){
  if(v.hasAttribute('src')){v.removeAttribute('src');v.load()}
  sequence.open(d,t,run);
 }else{
  sequence.close();v.poster='frames/'+d.n+'-poster.jpg';
  setSource(d.n+'.mp4',0);
  v.currentTime=t;
  $('msg').textContent='MP4 模式。如果视频不动，请点击兼容播放。';
  if(run)v.play().catch(failure);
 }
}
$('mode').onclick=()=>{
 const t=compatible?sequence.time():still.hidden?offset+v.currentTime:position;
 const run=compatible?sequence.playing():!v.paused;
 compatible=!compatible;showPlayer(t,run);
};
function stop(which){
 if(compatible){sequence.go(d[which],false);return}
 clearTimeout(waitTimer);v.pause();position=d[which];still.src='frames/'+d.n+(which==='a'?'-q1.jpg':'-q2.jpg');
 still.hidden=false;v.hidden=true;$('resume').hidden=false;
}
let waitTimer,offset=0;
function setSource(file,base){
 clearTimeout(waitTimer);offset=base;
 if(v.getAttribute('src')!==file || v.error) v.src=file;
 v.defaultPlaybackRate=v.playbackRate=+$('rate').value;
}
function hint(){
 const t=v.currentTime+offset;
 if(t>=d.b)return '画面已结束。两道题在片尾停留 10 秒，可直接切到下一题。';
 return offset?'已从片段第 '+offset.toFixed(1)+' 秒起播。请以画面底部的片段时钟为准。':'点 Q1 或 Q2 可定格到提问帧。Q2 出现后留 10 秒读题。';
}
function failure(){
 if(compatible)return;
 clearTimeout(waitTimer);
 const code=v.error?.code;
 $('msg').textContent=code===4||code===3?'当前浏览器无法解码此视频。请用系统浏览器打开，或下载本题。':'视频加载中断。请切换到兼容播放或下载本题。';
}
v.addEventListener('error',failure);
v.addEventListener('playing',()=>{if(compatible)return;clearTimeout(waitTimer);$('msg').textContent=hint()});
v.addEventListener('timeupdate',()=>{if(!v.paused&&!v.seeking&&v.readyState>=3&&v.currentTime+offset>=d.b)$('msg').textContent=hint()});
v.addEventListener('seeked',()=>{if(!compatible&&!v.error)$('msg').textContent=hint()});
v.addEventListener('waiting',()=>{
 if(compatible)return;
 clearTimeout(waitTimer);
 waitTimer=setTimeout(()=>{if(!v.paused&&v.readyState<3)$('msg').textContent='正在缓冲。若长时间没有进度，可切换到兼容播放。'},3000);
});
function play(t){
 if(compatible){sequence.go(t,true);return}
 still.hidden=true;v.hidden=false;$('resume').hidden=true;
 setSource(d.n+'.mp4',0);
 v.currentTime=t;
 $('msg').textContent='正在从第 '+t.toFixed(1)+' 秒播放…';
 v.play().catch(e=>{if(e.name==='NotAllowedError')$('msg').textContent='请点击画面上的播放按钮。';
  else if(e.name!=='AbortError')failure()});
}
$('rate').onchange=()=>v.playbackRate=+$('rate').value;
$('start').onclick=()=>play(0);$('lead').onclick=()=>play(d.a-2);
$('a').onclick=()=>stop('a');$('b').onclick=()=>stop('b');
$('resume').onclick=still.onclick=()=>play(position);
$('prev').onclick=()=>select(index-1);$('next').onclick=()=>select(index+1);
function fromHash(){
 const i=cases.findIndex(c=>c.n===location.hash.slice(1));
 if(i!==index||!d)select(i<0?0:i);
}
window.addEventListener('hashchange',fromHash);
fromHash();


function playNext(){
 if(!$('auto').checked || index+1>=cases.length)return;
 select(index+1);play(0);
}
v.addEventListener('ended',()=>{if(!compatible)playNext()});
document.addEventListener('cue-end',()=>{if(compatible)playNext()});
