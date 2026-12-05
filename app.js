const labels = {baseline: '原始 step-6600', glm: 'GLM 数据续训', deepseek: 'DeepSeek 数据续训'};
const order = Object.keys(labels);
const byId = id => document.getElementById(id);
const rate = (n, d) => d ? n / d * 100 : null;
const percent = value => value === null ? '—' : value.toFixed(2) + '%';
const timeFormat = new Intl.DateTimeFormat('zh-CN', {timeZone:'Asia/Shanghai', month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
let snapshot, active = 'shared';
function scores(m) {
  return [rate(m.passes, m.questions * 3), rate(m.any, m.questions), rate(m.all, m.questions)];
}
function delta(value, baseline) {
  if (value === null || baseline === null) return '—';
  const diff = value - baseline;
  const cls = diff < 0 ? 'down' : 'up';
  return '<span class="' + cls + '">' + (diff > 0 ? '+' : '') + diff.toFixed(2) + ' pp</span>';
}
function table(headers, rows) {
  return '<div class="scroll"><table><thead><tr>' + headers.map(h=>'<th scope="col">'+h+'</th>').join('') +
    '</tr></thead><tbody>' + rows.map(([label,...cols])=>'<tr><th scope="row">'+label+'</th>'+cols.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('') + '</tbody></table></div>';
}
function compare() {
  const cohort = snapshot.evaluation.data.cohorts[active];
  const baseline = scores(cohort.baseline);
  byId('cohort-note').textContent = cohort.baseline.questions + ' 道共同题，每题三轮。括号内为相对 6600 的百分点变化。';
  byId('comparison').innerHTML = table(['模型','通过执行','avg@3','pass@3','pass³'], order.filter(k=>cohort[k]).map(k=>{
    const m=cohort[k];
    return [labels[k],m.passes+'/'+m.questions*3,...scores(m).map((value,i)=>percent(value)+(k==='baseline'?'':' ('+delta(value,baseline[i])+')'))];
  }));
}
function render() {
  byId('rollout-time').textContent = '采集于 '+timeFormat.format(new Date(snapshot.rollout.updated));
  byId('evaluation-time').textContent = '采集于 '+timeFormat.format(new Date(snapshot.evaluation.updated));
  byId('rounds').innerHTML = snapshot.rollout.data.map(r=>'<article class="card"><h3>第 '+r.round+' 轮</h3><strong>'+r.done+' / '+r.total+'</strong><progress aria-label="平台完成进度" value="'+r.done+'" max="'+r.total+'"></progress><p>运行 '+r.running+' · 待调度 '+r.init+' · 报错 '+r.error+'</p><p>可见归档 '+r.archives+' · 已评分 '+r.scored+' · 满分 '+r.passed+'</p></article>').join('');
  const models=snapshot.evaluation.data.models;
  byId('standalone').innerHTML=table(['模型','通过／已出分','三轮齐全题','avg@3','pass@3','pass³'],order.map(k=>{
    const m=models[k];
    return [labels[k],m.passed+'/'+m.scored+'（'+percent(rate(m.passed,m.scored))+'）',m.standalone.questions,...scores(m.standalone).map(percent)];
  }));
  compare();
  const oldest=Math.min(Date.parse(snapshot.rollout.updated),Date.parse(snapshot.evaluation.updated));
  byId('notice').textContent=Date.now()-oldest>65*60*1000?'部分数据超过 65 分钟未更新，页面保留上次成功快照。':'';
}
async function refresh() {
  try {
    const response=await fetch('./data.json?t='+Date.now(),{cache:'no-store'});
    if(!response.ok) throw Error(response.status);
    snapshot=await response.json();
    render();
  } catch {
    byId('notice').textContent='暂未读到最新数据，请稍后刷新。';
  }
}
byId('cohorts').addEventListener('click',event=>{
  const button=event.target.closest('[data-cohort]');
  if(!button||!snapshot)return;
  active=button.dataset.cohort;
  for(const item of byId('cohorts').querySelectorAll('button'))item.setAttribute('aria-pressed',item===button);
  compare();
});
byId('refresh').addEventListener('click',refresh);
refresh();
setInterval(refresh,60000);
