const $=s=>document.querySelector(s), esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pct=(n,d)=>(n*100/d).toFixed(1)+'%';
const names={dpsk:'DeepSeek V4.1 Flash',kimi:'Kimi K3',qwen:'Qwen3.5'};
const models=Object.keys(names), dlg=$('dialog');
function init({groups,items}){
 const total=items.reduce((a,x)=>a+x.hits,0);
 const bar=(a,b)=>'<div>'+a+'<b>'+b+'</b></div>';
 $('#stats').innerHTML=bar('筛选后正确率',pct(total,450))+bar('正确回答',total+' / 450')+bar('低于 50% 的分支',groups.filter(g=>g.score<15).length+' / 15')+bar('独立视频',new Set(items.map(t=>t.clip)).size+' 段');
 $('#matrix').innerHTML=groups.map(g=>'<tr id="row-'+g.id.replace('.','-')+'"><td><a href="#'+g.id+'"><b>'+g.id+'</b>'+esc(g.title)+'</a></td>'+g.rounds.map(x=>'<td>'+(x||'—')+'</td>').join('')+models.map(m=>'<td>'+items.filter(t=>t.branch===g.id&&t.ans[m].pred===t.gt).length+'/10</td>').join('')+'<td class="'+(g.score<15?'low':'high')+'">'+g.score+'/30 · '+pct(g.score,30)+'</td></tr>').join('');
 let subset=[],pos=0,branch='';
 function clear(){if(dlg.open)dlg.close()}
 function grid(b,scroll){
  branch=b;
  const g=groups.find(g=>g.id===b);
  const hits=$('#hits').value;
  subset=items.filter(t=>(!g||t.branch===b)&&(hits===''||+hits===t.hits));
  $('#heading').textContent=(g?b+' '+g.title:'全部题目')+' · '+subset.length;
  $('#desc').textContent=g?g.definition:'点击题目查看题面、证据帧、参考答案及三模型原答。';
  document.querySelectorAll('#matrix tr').forEach(tr=>tr.classList.toggle('active',tr.id==='row-'+b.replace('.','-')));
  $('#cards').innerHTML=subset.map(t=>'<a class="card" href="#case='+t.id+'"><span>'+t.code+' · '+esc(t.country)+'<strong>'+t.hits+' / 3 正确</strong></span><b>'+esc(t.query.split('\n')[0])+'</b><i>'+t.clip+' · '+(t.round?'第 '+t.round+' 轮':t.source)+'　查看详情 ↗</i></a>').join('')||'<p>当前筛选下没有题目。</p>';
  if(scroll)$('#list').scrollIntoView();
 }
 function show(t){
  if(!subset.includes(t)){$('#hits').value='';grid(t.branch,false)}
  pos=subset.indexOf(t);
  const answer=t.query.split('\n').find(x=>x.startsWith(t.gt+'.'))||t.gt;
  $('article').innerHTML='<small>'+t.code+' · '+esc(t.country)+' · '+t.clip+' · 60 秒 · '+(t.round?'第 '+t.round+' 轮':t.source)+'</small>'+
  (t.rule?'<h3>起始语境</h3><div class="prompt">'+esc(t.rule)+'</div>':'')+
  '<h3>行驶证据摘录</h3><a href="frames/'+t.id+'.jpg" target="_blank" rel="noopener"><img src="frames/'+t.id+'.jpg" alt="按时间排列的证据帧"></a>'+
  '<h3>后续问题</h3><div class="prompt">'+esc(t.query)+'</div><div class="answer"><b>参考答案　'+esc(answer)+'</b><p>'+esc(t.proof)+'</p></div><h3>实际回答 · '+t.hits+'/3 正确</h3>'+
  models.map(m=>'<details open><summary>'+names[m]+'　'+esc(t.ans[m].pred)+' · '+(t.ans[m].pred===t.gt?'正确':'错误')+'</summary><div class="prompt">'+esc(t.ans[m].text)+'</div></details>').join('');
  if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
 }
 function route(){
  const h=location.hash.slice(1);
  const t=items.find(t=>'case='+t.id===h);
  if(t){show(t);return}
  clear();
  if(h!==branch)$('#hits').value='';
  grid(groups.some(g=>g.id===h)?h:'',!!h);
  if(!h)window.scrollTo(0,0);
 }
 const close=()=>{clear();history.replaceState(null,'',location.pathname+location.search+(branch?'#'+branch:''))};
 $('#close').onclick=close;dlg.oncancel=close;
 for(const [id,n] of [['prev',-1],['next',1]])$('#'+id).onclick=()=>{
  const t=subset[(pos+n+subset.length)%subset.length];history.replaceState(null,'','#case='+t.id);show(t);
 };
 $('#hits').onchange=()=>grid(branch,false);
 $('#all').onclick=()=>{history.replaceState(null,'',location.pathname+location.search);$('#hits').value='';grid('',true)};
 window.onhashchange=route;route();
}
fetch('data.json?v=150a').then(r=>r.json()).then(init).catch(()=>$('#cards').textContent='载入失败，请刷新页面。');
