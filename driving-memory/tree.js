const el=s=>document.querySelector(s), modal=el('dialog');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const read=async file=>{const r=await fetch(file+'?v=concept2');if(!r.ok)throw Error(file);return r.text()};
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
  types[id]={title,example,tags,recipe,reject,ids};
  sections[side]+='<a class="leaf" href="#type='+id+'"><small>'+id+'</small><span>'+title+'</span><em class="'+(ids.length?'done':'')+'">'+(ids.length?ids.length+' 题':side?'待流式验证':'待补样例')+'</em></a>';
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
 const rate=v=>v.hits==null?'':'<strong>'+v.hits+'/9 · '+(100*v.hits/9).toFixed(1)+'%</strong>';
 function render(){
  const [mode,key]=location.hash.slice(1).split('=');
  view(mode);
  el('#close').href=el('#concepts').hidden?'#':'#concepts';
  const v=mode==='q'&&cases[key], id=v?Object.keys(links).find(k=>links[k].includes(key)):mode==='type'?key:null;
  const t=types[id];
  if(!t){modal.close();return}
  el('#back').hidden=!v;el('#back').href='#type='+id;
  el('article').innerHTML='<small>'+id+'　'+esc(t.title)+'</small>'+(v?
   '<h2>'+esc(v.title)+'</h2><p>'+v.sec+' 秒 · 完整视觉历史 · 离线实测　'+rate(v)+'</p><img alt="历史证据关键帧" src="'+v.img+'"><h4>起始语境</h4>'+esc(v.rule)+'<h4>后续问题</h4><div class="query">'+esc(v.query)+'</div><h4>参考答案　'+esc(v.answer)+'</h4>'+esc(v.fact)+review(v)+'<h4>各模型作答 · 点击展开</h4>'+v.scores.map((a,i)=>!a?'': '<details><summary>'+esc((v.models||names)[i])+'　'+a.filter(x=>x[1]).length+'/'+a.length+'</summary>'+a.map(([pred,ok],j)=>'<p>第 '+(j+1)+' 次 · '+(ok?'正确':'错误')+'<br>'+esc(v.responses?.[i]?.[j]||pred)+'</p>').join('')+'</details>').join(''):
   '<h2>'+t.title+'</h2><p>'+esc(definitions[id])+'</p><blockquote>'+t.example+'</blockquote><h4>构造与判定</h4>'+t.recipe+'<h4>排除条件</h4>'+t.reject+'<h4>依赖标签</h4><code>'+t.tags+'</code><h4>已关联的离线题面</h4>'+(t.ids.map(k=>'<a class="item" href="#q='+k+'">'+esc(cases[k].title)+(cases[k].review?.status==='manual_review'?' · 待复核':'')+rate(cases[k])+' ↗</a>').join('')||'<p>尚未挂题。上方问句是设计示意，暂无实测成绩。</p>')+(id.startsWith('M8.')?'<p>流式协议待验证，需另测触发时机、回答内容和误报。</p>':''));
  if(!modal.open)modal.showModal();modal.scrollTop=0;
 }
 modal.oncancel=()=>location.hash=el('#concepts').hidden?'':'concepts';
 window.onhashchange=render;render();
}
init().catch(()=>el('#tree').textContent='未能载入题型数据，请刷新重试。');
