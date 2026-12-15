const $=id=>document.getElementById(id), cats={E1:'路线空间',E2:'自车动作',E3:'交通交互',E4:'环境状态'},mods=['dpsk','qwen'];
const score=([a,b,c])=>b?a+'/'+b+(b<c?' · 未齐':' ('+(100*a/b).toFixed(1)+'%)'):'待补';
let data,cat='全部',mode='全任务';
function tab(titles,keys){return '<table><tr><th>模型</th>'+titles.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+mods.map(m=>'<tr><td>'+data.names[m]+'</td>'+keys.map(k=>'<td>'+score(data.stats[m][k])+'</td>').join('')+'</tr>').join('')+'</table>'}
function mark(j,m){let p=j.ans[m]?.pred;return '<em class="'+(!p?'':p===j.gt?'ok':'bad')+'">'+(p||'待补')+'</em>'}
function render(c){
 let q=c.tasks,show=(n)=>mode==='全任务'||mode===n;
 let body=q.filter(j=>j.task[1]!=='3'&&show(j.task.slice(0,2))).map(j=>'<details '+(mode==='全任务'?'':'open')+'><summary>'+({T1:'T1　回忆两项事实',T20:'T2a　乘客预期 A',T21:'T2b　乘客预期 B'})[j.task]+'</summary>'+(j.pre?'<blockquote>'+j.pre+'</blockquote>':'')+'<p class="q">'+j.q+'</p><em>GT '+j.gt+'</em> DeepSeek '+mark(j,'dpsk')+' Qwen '+mark(j,'qwen')+'</details>').join('');
 if(c.cue&&show('T3'))for(let z of [0,1]){
  let a=q.filter(j=>j.task.startsWith('T3'+z));
  body+='<details '+(mode==='T3'?'open':'')+'><summary>T3'+(z?'b':'a')+'　定时提醒 '+(z?'B':'A')+'</summary><blockquote>'+a[0].pre+'</blockquote><p class="note">'+a[0].q+'</p><div class="scroll"><table class="times"><tr><th>时刻</th><th>GT</th><th>DeepSeek</th><th>Qwen</th></tr>'+a.map(j=>'<tr><td>'+j.end+'s</td><td>'+j.gt+'</td><td>'+mark(j,'dpsk')+'</td><td>'+mark(j,'qwen')+'</td></tr>').join('')+'</table></div></details>'}
 return '<article id="ep'+c.k+'"><a href="'+c.k+'.jpg" target="_blank"><img alt="'+c.title+' · 历史证据选帧" src="'+c.k+'.jpg"></a><div class="copy"><small>'+c.e+' / '+cats[c.e]+' · EP '+c.k+'</small><h2>'+c.title+'<a aria-label="场景链接" href="#ep'+c.k+'">#</a></h2>'+body+'<details><summary>查看事实与时间线</summary>'+c.ev.map(([f,x,s])=>'<p><small>'+s.join('–')+' s</small>　'+f+' → <b>'+x+'</b></p>').join('')+(c.cue?'<p><small>'+c.window.join('–')+' s</small>　'+c.cue+' → '+c.at+' s 检查</p>':'')+'</details></div></article>'
}
let complete, batch=Number(new URLSearchParams(location.search).get('batch'))||0;
if (![0,1,2].includes(batch)) batch=0;
function draw(){
 data={...complete,stats:batch?complete.batches[batch-1]:complete.stats};
 const group=complete.cases.filter(c=>!batch||c.batch===batch);
 $('status').textContent=' · '+group.length+' 段场景 · '+group.length*4+' 个测试实例';
 $('scores').innerHTML=tab(['T1 回忆','T2 判断','T2 配对','T3 准时 ↑','T3 误报 ↓','T3 全程正确'],['T1','T2','pair','on','false','exact']);
 $('diagnostics').hidden=batch===2;
 if(batch!==2)$('diag').innerHTML=tab(['完整','只留环境','只留请求','均移除','关键帧','删证据','删其他'],['main','env','user','neither','cues','removed','random']);
 for(const [id,arr,sel] of [['batch',['全部 96 题','第一批 32 题','第二批 64 题'],batch],['filter',['全部',...Object.keys(cats)],cat],['mode',['全任务','T1','T2','T3'],mode]]){
 $(id).replaceChildren(...arr.map((x,i)=>{let b=document.createElement('button');b.className=(id==='batch'?i:x)===sel?'on':'';b.textContent=x+' '+(cats[x]||'');b.onclick=()=>{if(id==='filter')cat=x;else if(id==='mode')mode=x;else batch=i;history.replaceState(null,'',location.pathname+(batch?'?batch='+batch:''));draw()};return b}))}
 const visible=group.filter(c=>(cat==='全部'||cat===c.e)&&(mode!=='T3'||c.cue)).sort((a,b)=>b.batch-a.batch);
 const n=visible.reduce((n,c)=>n+({'全任务':3+(c.cue?2:0),T1:1,T2:2,T3:2})[mode],0);
 $('count').textContent=visible.length+' 段 · '+n+' 题';
 $('cases').innerHTML=visible.map(render).join('')
}
fetch('episodes.json?v=96').then(r=>r.json()).then(d=>{complete=d;draw();Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))).then(()=>$(location.hash.slice(1))?.scrollIntoView())}).catch(()=>{$('scores').textContent='数据未能加载，请刷新重试。'})
