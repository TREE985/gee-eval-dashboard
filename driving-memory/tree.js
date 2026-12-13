const el=s=>document.querySelector(s), modal=el('dialog');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const read=async file=>{const r=await fetch(file+'?v=low36');if(!r.ok)throw Error(file);return r.text()};
async function init(){
 const [data,l,q,d]=await Promise.all(['taxonomy.tsv','links.json','examples.json','concepts.json'].map(read));
 const links=JSON.parse(l), cases=JSON.parse(q), types={}, sections=['',''];
 let side=0;
 for(const row of data.trim().split(/\r?\n/)){
  const [id,title,example,tags,recipe,reject]=row.split('\t');
  if(!example){
   side=+(id==='M8');
   sections[side]+='<h3><small>'+id+'</small>'+title+'</h3>';continue;
  }
  const ids=links[id]||[];
  const count=ids.filter(k=>cases[k].pool==="low").length;
  types[id]={title,example,tags,recipe,reject,ids};
  sections[side]+='<a class="leaf" href="#type='+id+'"><small>'+id+'</small><span>'+title+'</span><em class="'+(ids.length?'done':'')+'">'+(ids.length?(count?count+' 低分':'仅对照'):side?'待流式验证':'待补样例')+'</em></a>';
 }
 el('#tree').innerHTML=sections.map((s,i)=>'<section><h2>'+['环境记忆','用户记忆'][i]+'</h2><p>'+['记住道路、动作和交互如何变化。','把乘客要求与沿途事实结合，在约定时机作答。'][i]+'</p>'+s+'</section>').join('');
 const definitions=JSON.parse(d),view=conceptTree(data,links,cases,definitions);
 const names=['DeepSeek V4.1','Kimi K3','Kimi K2.6','Gemini 3.7 Flash'];
 const review=v=>{
  if(!v.review)return '';
  const r=v.review, hold=r.status==='manual_review';
  return '<div class="review '+(hold?'hold':'')+'"><b>Gemini 3.7 Flash 独立复核 · '+(hold?'待复核':'一致')+'</b><p>盲答 '+esc(r.ans)+'，原 GT '+esc(v.answer[0])+'。'+(hold?'第二处的直行与右转存在分歧。下方保留按原 GT 得到的历史成绩，暂不纳入自动通过集。':'证据时间按原片帧率估算。')+'</p>'+
    r.evidence.map(e=>'<p><b>'+e.start_s.toFixed(2)+'–'+e.end_s.toFixed(2)+' s</b> · '+esc(e.observation)+'</p>').join('')+'</div>';
 };
 const pools={low:'低分候选',control:'对照题',hold:'GT 待复核'};
 const rate=v=>{
  const rows=v.scores.filter(Boolean).flat(), hit=rows.filter(x=>x[1]).length;
  return '<strong>'+hit+'/'+rows.length+' · '+(100*hit/rows.length).toFixed(1)+'%</strong>';
 };
 const trialBlock=v=>'<h4>'+v.sec+' 秒 · 各模型作答 '+rate(v)+'</h4>'+v.scores.map((a,i)=>!a?.length?'':'<details><summary>'+esc((v.models||names)[i])+'　'+a.filter(x=>x[1]).length+'/'+a.length+'</summary>'+a.map(([pred,ok],j)=>'<p>第 '+(j+1)+' 次 · '+(ok?'正确':pred==='无效'?'格式无效，计错':'错误')+'<br>'+esc(v.responses?.[i]?.[j]||pred)+'</p>').join('')+'</details>').join('');
 const item=k=>{
   const c=cases[k];
   return '<a class="item" href="#q='+k+'">'+esc(c.title)+' ↗<br><small>'+c.sec+' 秒</small>'+rate(c)+(c.alternate?'　<small>'+c.alternate.sec+' 秒</small>'+rate(c.alternate):'')+'</a>';
 };
 const groups=ids=>Object.entries(pools).map(([pool,name])=>{
  const keys=ids.filter(k=>cases[k].pool===pool);
  return keys.length?'<h4>'+name+' · '+keys.length+'</h4>'+keys.map(item).join(''):'';
 }).join('');
 el('#low').innerHTML='<aside><b>36 道低分候选 · 40–120 秒</b><p>每题各模型分别作答 3 次。不同轮次使用 3 或 4 个模型，正确率按该轮实际作答计算。3 道跨时长题分别展示成绩。9 道对照题和 2 道争议题另见实测题型树。</p></aside>'+Object.entries(types).map(([id,t])=>{
  const keys=t.ids.filter(k=>cases[k].pool==='low');
  return keys.length?'<div class="bucket"><h3><a href="#type='+id+'">'+id+'　'+esc(t.title)+' · '+keys.length+' 题 ↗</a></h3>'+keys.map(item).join('')+'</div>':'';
 }).join('');
 const home=()=>!el('#low').hidden?'#low':el('#concepts').hidden?'#':'#concepts';
 function render(){
  const [mode,key]=location.hash.slice(1).split('=');
  view(mode);
  el('#close').href=home();
  const v=mode==='q'&&cases[key], id=v?Object.keys(links).find(k=>links[k].includes(key)):mode==='type'?key:null;
  const t=types[id];
  if(!t){modal.close();return}
  el('#back').hidden=!v;el('#back').href='#type='+id;
  el('article').innerHTML='<small>'+id+'　'+esc(t.title)+'</small>'+(v?
   '<h2>'+esc(v.title)+'</h2><p>'+pools[v.pool]+' · '+v.sec+' 秒 · 完整视觉历史 '+rate(v)+(v.alternate?'<br>同题短窗口 · '+v.alternate.sec+' 秒 '+rate(v.alternate):'')+'</p><img alt="历史证据关键帧" src="'+v.img+'"><h4>起始语境</h4>'+esc(v.rule)+'<h4>后续问题</h4><div class="query">'+esc(v.query)+'</div><h4>参考答案　'+esc(v.answer)+'</h4>'+esc(v.fact)+(review(v)||'<p>历史题面，尚未统一复核 GT。</p>')+trialBlock(v)+(v.alternate?trialBlock(v.alternate):''):
   '<h2>'+t.title+'</h2><p>'+esc(definitions[id])+'</p><blockquote>'+t.example+'</blockquote><h4>构造与判定</h4>'+t.recipe+'<h4>排除条件</h4>'+t.reject+'<h4>依赖标签</h4><code>'+t.tags+'</code><h4>已关联的离线题面</h4>'+(groups(t.ids)||'<p>尚未挂题。上方问句是设计示意，暂无实测成绩。</p>')+(id.startsWith('M8.')?'<p>流式协议待验证，需另测触发时机、回答内容和误报。</p>':''));
  if(!modal.open)modal.showModal();modal.scrollTop=0;
 }
 modal.oncancel=()=>location.hash=home();
 window.onhashchange=render;render();
}
init().catch(()=>el('#tree').textContent='未能载入题型数据，请刷新重试。');
