const $=id=>document.getElementById(id), fmt=x=>x.toFixed(2), at=x=>'style="left:'+x+'%"';
const titles=['铜色车辆横穿','停车场出口会车','第二名骑行者'];
const tasks=['回顾去程，推断返程转向','比较转向与出口标志的位置','还原灰衣骑行者的经过路线'];
const notes=['铜色跨界车从近处横穿。对比 #21 与 #23，车身只在 #22 清晰可见。','看斑马线上的银色高顶两厢车。#35 左缘仍有车尾残影。','灰衣骑行者之后的第二名骑行者戴着浅色通风头盔。#36 已看不到头部。'];
let c,n,current,hidden=false;
function render(){
 n=Math.max(0,cases.findIndex(v=>'#'+v.id===location.hash));c=cases[n];
 const [a,b]=c.q,t=a.at,u=b.at,s=t+.871,count=[50,50,70][n],end=s+(count-1)*.0269,base=Math.floor(t),pct=x=>(x-base)*25;
 const range=c.core.map(i=>'#'+i+' · '+fmt(i+.75)+' s').join('　');
 $('tabs').innerHTML=cases.map((v,j)=>`<button class="${n===j?'active':''}" onclick="location.hash='${v.id}'"><b>${v.id}</b>${titles[j]}</button>`).join('');
 $('body').innerHTML=`<div class="grid"><article><div class="row"><h2>60 秒连续输入</h2><span class="pill">时间模拟 · 未实测</span></div>
 <div class="axis">${[0,15,30,45,60].map(x=>`<span ${at(x/0.6)}>${x}s</span>`).join('')}
 <i style="left:${s/.6}%;width:${(end-s)/.6}%"></i>${c.core.map(i=>`<em ${at((i+.75)/.6)}></em>`).join('')}
 <i style="left:${(u+.871)/.6}%;width:2px;height:10px;top:-2px"></i><b ${at(t/.6)}>Q1 · ${t}s</b><b ${at(u/.6)}>Q2 · ${u}s</b></div>
 <div class="est" style="font-size:13px;text-align:right">预计 A2　${(u+.871).toFixed(3)}–${(u+.886).toFixed(3)} s</div><div class="row"><h3>Q1 附近的 4 秒</h3><small>点击帧号查看画面</small></div>
 <div class="plot"><div class="track"><label>问题</label><span class="ask" ${at(pct(t))}>Q1 · ${fmt(t)}</span></div>
 <div class="track"><label>预计 A1</label><span class="bar" style="left:${pct(s)}%;width:${25*(end-s)}%">${fmt(s)}–${fmt(end)}</span></div>
 <div class="track"><label>输入帧</label>${[base,base+1,base+2,base+3].map(i=>`<button class="frame ${c.core.includes(i)?'core':''}" ${at(pct(i+.75))} onclick="show(${i})">#${i}</button>`).join('')}</div>
 <div class="ticks">${[0,1,2,3,4].map(i=>`<span ${at(25*i)}>${base+i}s</span>`).join('')}</div></div>
 <b class="key">Q2 证据　${range}</b>
 <div class="note">最后一张证据帧送入后，预计 A1 还会输出 <b>${fmt(end-c.core.at(-1)-.75)} 秒</b>。再过 <b>${fmt(u-c.core.at(-1)-.75)} 秒</b>（从该帧算起）才问 Q2。</div>
 <p class="sub">A1 假设输出 ${count} 个文本块。虚线为预计生成区间，橙色为证据帧。</p></article>
 <article class="view"><div class="row"><b id="frameLabel"></b><small>点击放大　← → 切换</small></div><button id="large" onclick="$('zoom').showModal()"><img id="preview" alt="行车采样帧"></button><p id="caption"></p></article></div>
 <div class="strip">${c.frames.map(i=>`<button id="f${i}" onclick="show(${i})" class="${c.core.includes(i)?'core':''}"><img src="${c.id}-${i}.webp" alt="第 ${i} 帧">#${i} · ${i+.75}s</button>`).join('')}</div>
 <div class="row"><b>完整题面与参考答案</b><button id="toggle" onclick="toggle()">隐藏答案</button></div>
 <div class="cards">${c.q.map((q,j)=>`<article><div class="row"><h2>Q${j+1}　${fmt(q.at)} s</h2><b class="est">预计 A${j+1}　${j?(u+.871).toFixed(3)+'–'+(u+.886).toFixed(3):fmt(s)+'–'+fmt(end)} s</b></div><h3>${j?'延迟回忆 · '+titles[n]:tasks[n]}</h3><div class="prompt">${q.text}</div><div class="answer"><b>参考答案</b><br>${j?q.text.split('\n').find(l=>l.startsWith(c.gt[1]+'.')):c.gt[0]}</div></article>`).join('')}</div>`;
 toggle(false);show(c.core[0]);
}
function toggle(switchIt=true){if(switchIt)hidden=!hidden;$('body').classList.toggle('hide',hidden);$('toggle').textContent=hidden?'显示答案':'隐藏答案';if(c.frames.includes(current))show(current)}
function show(i){
 current=i;let key=c.core.includes(i),tag=key?'Q2 证据帧':i+.75<c.q[0].at?'Q1 前的历史':'相邻画面';
 $('frameLabel').textContent=$('num').textContent=tag+'　#'+i+' · '+(i+.75)+' s';
 $('preview').src=document.querySelector('dialog img').src=c.id+'-'+i+'.webp';
 $('caption').textContent=key?(hidden?'Q2 目标证据帧':notes[n]):i+.75<c.q[0].at?tasks[n]:'与橙色标记的证据帧对照，检查事件前后还留下了哪些线索。';
 document.querySelectorAll('.strip button').forEach(b=>b.classList.toggle('selected',b.id==='f'+i));
 let el=$('f'+i);el.parentElement.scrollLeft=el.offsetLeft-el.parentElement.clientWidth/2;
}
function step(k){show(c.frames[(c.frames.indexOf(current)+k+c.frames.length)%c.frames.length])}
onkeydown=e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};
onhashchange=render;render();
