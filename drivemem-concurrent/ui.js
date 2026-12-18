const $=id=>document.getElementById(id), names=['MOSS','MiniCPM'],labels={live:'Live · 双问',quiet:'Quiet · 单问',masked:'Masked · 遮帧','masked-wide':'Wide · 扩大遮蔽','masked-tail':'Tail · 遮尾帧'};
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let c,v,arm='live',ver,current,pics={},blindMode=false;
const score=b=>b==null?'':`<span class="tag ${b?'correct':'wrong'}">${b?'1/1 · 100%':'0/1 · 0%'}</span>`;
function stats(group,version,name,a){
 const all=group.map(x=>x.versions[version]?.arms[a]?.models[name]).filter(Boolean),valid=all.filter(r=>r.ok!=null),n=valid.length,k=valid.filter(r=>r.ok).length;
 return all.length?`<b>${n?k+'/'+n+' · '+ +(100*k/n).toFixed(1)+'%':''}</b> (${n}/${all.length})`:'';
}
$('summary').innerHTML='<table><tr><th>题集</th><th>模型</th><th>Live</th><th>Quiet</th><th>Masked</th><th>Wide</th><th>Tail</th></tr>'+[['CC04–13','V3',cases.slice(3)],['CC04–13','V2',cases.slice(3)],['CC01–03','V2',cases.slice(0,3)]].map(([title,version,group])=>names.map(name=>`<tr><td>${title} · ${version}</td><td>${name}</td>${Object.keys(labels).map(a=>'<td>'+stats(group,version,name,a)+'</td>').join('')}</tr>`).join('')).join('')+'</table>';
function show(i){
 current=i;
 const masked=v.arms[arm].mask.includes(i),src=masked?'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="576" height="432"%3E%3Crect width="100%25" height="100%25" fill="gray"/%3E%3C/svg%3E':pics[i];
 $('hero').src=$('full').src=src;
 $('num').textContent=$('stamp').textContent='#'+i+' · '+(i+.75).toFixed(2)+' s';
 $('kind').textContent=(masked?'本条件已遮蔽 · ':'')+(c.core.includes(i)?'Q2 目标证据':v.history.includes(i)?'历史证据':'相邻画面');
 document.querySelectorAll('.strip button').forEach(b=>b.classList.toggle('selected',b.id==='f'+i));
}
function step(d){show(c.frames[(c.frames.indexOf(current)+d+c.frames.length)%c.frames.length])}
$('large').onclick=()=>$('zoom').showModal();
onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)&&pics[current])step(e.key==='ArrowRight'?1:-1)};
function display(){
 v=c.versions[ver];if(!v.arms[arm])arm='live';
 const a=v.arms[arm],q=v.q,opts=q[1].text.split('\n').filter(x=>/^[A-D]\. /.test(x));
 $('versions').innerHTML=Object.keys(c.versions).reverse().map(x=>`<button class="${x===ver?'active':''}" onclick="ver='${x}';display()">${x==='V3'?'V3 两项核对':'V2 细节回忆'}</button>`).join('');
 $('bar').innerHTML='<div class="tools">'+Object.keys(v.arms).map(x=>`<button class="${x===arm?'active':''}" onclick="arm='${x}';display()">${labels[x]}</button>`).join('')+'</div><button class="smallbtn" id="toggle" onclick="blindMode=!blindMode;display()">'+(blindMode?'显示答案与评分':'隐藏答案与评分')+'</button>';
 $('questions').innerHTML=q.map((p,j)=>!j&&arm==='quiet'?'<p class="muted">Quiet 条件省略 Q1</p>':`<span class="tag ${j?'key':'history'}">Q${j+1}　${p.at} s</span><div class="text">${esc(p.text)}</div>${blindMode?'':'<div class="gt"><b>GT</b>　'+esc(j?opts.find(x=>x.startsWith(v.gt[1]+'.')):v.gt[0])+'</div>'}${!j?'<hr>':''}`).join('');
 $('legend').textContent='绿色为历史依据，橙色为目标证据。最后一张目标帧距 Q2 '+(q[1].at-c.core.at(-1)-.75).toFixed(2)+' 秒。'+(a.mask.length?'灰图遮蔽 '+a.mask.map(i=>'#'+i).join('、')+'。':'');
 $('models').innerHTML=blindMode?'':names.map(name=>{
  const r=a.models[name],cov={full:'完整覆盖',partial:'部分覆盖',miss:'未覆盖',unknown:'覆盖未知'}[r?.coverage];
  const answer=(i,val,ok)=>`<div class="answer"><div class="row"><b>Q${i}</b>${score(ok)}</div><div class="text">${esc(val)}</div></div>`;
  return `<div class="model"><div class="row"><h2>${name==='MOSS'?'MOSS-VL-Realtime':'MiniCPM-o 4.5'}</h2><small>${cov||''}</small></div>${r?.span?'<small>首段输出 '+r.span.map(x=>x.toFixed(3)).join(' – ')+' s</small>':''}${arm==='quiet'?'':answer(1,r?.a1,r?.q1)}${answer(2,r?.a2,r?.ok)}${r?.a2?'<small>所选内容　'+esc(opts.find(x=>x.startsWith(r.a2[0]+'.')))+'</small>':''}${r?.extra.length?'<details><summary>额外输出</summary>'+r.extra.map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>':''}</div>`
 }).join('');
 $('models').parentElement.hidden=blindMode;$('summary').parentElement.hidden=blindMode;
 $('strip').innerHTML=c.frames.map(i=>`<button id="f${i}" class="${c.core.includes(i)?'key':v.history.includes(i)?'history':''}" onclick="show(${i})"><img alt="帧 ${i}" src="${pics[i]}" style="${a.mask.includes(i)?'filter:brightness(0) invert(.5)':''}">#${i} · ${i+.75}s<br>${a.mask.includes(i)?'遮蔽':c.core.includes(i)?'目标证据':v.history.includes(i)?'历史依据':'相邻画面'}</button>`).join('');
 show(current)
}
async function render(){
 const item=cases.find(x=>'#'+x.id===location.hash)||cases[3];c=item;ver=c.versions.V3?'V3':'V2';current=c.core[0];
 $('tabs').innerHTML=cases.map(x=>`<button title="${x.title}" class="${x===c?'active':''}" onclick="location.hash='${x.id}'">${x.id}</button>`).join('');
 const data=await fetch(item.id+'.json?v=1218c').then(r=>r.json());if(c!==item)return;
 pics=data;$('title').innerHTML='<span>'+c.id+'</span>　'+c.title;display()
}
onhashchange=render;render()
