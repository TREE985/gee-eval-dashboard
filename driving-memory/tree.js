const trackNames=['环境交互记忆','用户交互记忆'];
const switches=document.querySelector('#switch').querySelectorAll('button');
switches.forEach((button,i)=>button.onclick=()=>{
 switches.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 el('#verdict').textContent=i?'两处都不符合':'两处都符合';
 el('#match').href=i?'#q=c-r5_ie_ba':'#q=c-r5_ie_ab';
});
const el=s=>document.querySelector(s), modal=el('dialog');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const read=async file=>{const r=await fetch(file+'?v=set150');if(!r.ok)throw Error(file);return r.text()};
async function init(){
 const [data,l,q,d]=await Promise.all(['taxonomy.tsv','links.json','examples.json','concepts.json'].map(read));
 const links=JSON.parse(l), cases=JSON.parse(q), types={}, sections=['',''];
 const totals=[0,0];
 let side=0;
 for(const row of data.trim().split(/\r?\n/)){
  const [id,title,example,tags,recipe,reject]=row.split('\t');
  if(!example){
   side=+(id==='M5');
   sections[side]+='<h3><small>'+id+'</small>'+title+'</h3>';continue;
  }
  const ids=links[id]||[];
  const count=ids.filter(k=>cases[k].pool==="low").length;
  totals[side]+=count;
  types[id]={side,title,example,tags,recipe,reject,ids};
  sections[side]+='<a class="leaf" href="#branch='+id+'"><small>'+id+'</small><span>'+title+'</span><em class="'+(ids.length?'done':'')+'">'+(ids.length?(count?count+' 低分':'仅对照'):'历史池为空')+'</em></a>';
 }
 const total=totals[0]+totals[1];
 totals.forEach((n,i)=>el(i?'#userCount':'#envCount').textContent='历史低分题面 '+n+' / '+total+' · 独立场景目标 50%');
 el('#tree').innerHTML=sections.map((s,i)=>'<section><h2>'+trackNames[i]+'</h2><p>'+['记住道路、动作和交互如何变化。','把乘客要求与沿途事实结合，在约定时机作答。'][i]+'</p>'+s+'</section>').join('');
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
 el('#low').innerHTML='<aside><b>36 道历史低分候选 · 40–120 秒</b><p>每题各模型分别作答 3 次。不同轮次使用 3 或 4 个模型，正确率按该轮实际作答计算。3 道跨时长题分别展示成绩。9 道对照题和 2 道争议题另见实测题型树。</p></aside>'+trackNames.map((name,i)=>'<h2>'+name+' · '+totals[i]+' 题</h2>'+Object.entries(types).filter(([,t])=>t.side===i).map(([id,t])=>{
  const keys=t.ids.filter(k=>cases[k].pool==='low');
  return keys.length?'<div class="bucket"><h3><a href="#branch='+id+'">'+id+'　'+esc(t.title)+' · '+keys.length+' 题 ↗</a></h3>'+keys.map(item).join('')+'</div>':'';
 }).join('')).join('');
 const home=()=>!el('#low').hidden?'#low':el('#concepts').hidden?'#archive':'#concepts';
 const legacy={"M4.1": "M5.1", "M4.2": "M5.1", "M4.3": "M5.1", "M5.1": "M2.1", "M5.2": "M2.2", "M5.3": "M2.3", "M6.1": "M3.1", "M6.2": "M3.2", "M7.1": "M4.1", "M7.2": "M4.2", "M8.1": "M5.2", "M8.2": "M5.3", "M8.3": "M5.4", "M8.7": "M5.5"};
 function render(){
  const [mode,key]=location.hash.slice(1).split('=');
  view(mode==='archive'?'':mode);
  el('#close').href=home();
  const v=mode==='q'&&cases[key], id=v?Object.keys(links).find(k=>links[k].includes(key)):mode==='branch'?key:mode==='type'?legacy[key]:null;
  const t=types[id];
  if(!t){modal.close();return}
  el('#back').hidden=!v;el('#back').href='#branch='+id;
  el('article').innerHTML='<small>'+trackNames[t.side]+' / '+id+'　'+esc(t.title)+'</small>'+(v?
   '<h2>'+esc(v.title)+'</h2><p>'+pools[v.pool]+' · '+v.sec+' 秒 · 完整视觉历史 '+rate(v)+(v.alternate?'<br>同题短窗口 · '+v.alternate.sec+' 秒 '+rate(v.alternate):'')+'</p><img alt="历史证据关键帧" src="'+v.img+'"><h4>起始语境</h4>'+esc(v.rule)+'<h4>后续问题</h4><div class="query">'+esc(v.query)+'</div><h4>参考答案　'+esc(v.answer)+'</h4>'+esc(v.fact)+(review(v)||'<p>历史题面，尚未统一复核 GT。</p>')+trialBlock(v)+(v.alternate?trialBlock(v.alternate):''):
   '<h2>'+t.title+'</h2><a href="round1/#'+id+'">第一轮题库 · 10 题 ↗</a><p>'+esc(definitions[id])+'</p><blockquote>'+t.example+'</blockquote><h4>构造与判定</h4>'+t.recipe+'<h4>排除条件</h4>'+t.reject+'<h4>依赖标签</h4><code>'+t.tags+'</code><h4>已关联的离线题面</h4>'+(groups(t.ids)||'<p>历史池暂无题目。可通过上方链接进入第一轮题库。</p>'));
  if(!modal.open)modal.showModal();modal.scrollTop=0;
 }
 modal.oncancel=()=>location.hash=home();
 window.onhashchange=render;render();
}
init().catch(()=>el('#tree').textContent='未能载入题型数据，请刷新重试。');
