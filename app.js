const labels = {baseline: '原始 step-6600', glm: 'GLM 数据续训', deepseek: 'DeepSeek 数据续训', minimax: 'MiniMax 1ep · step-4', minimax2: 'MiniMax 2ep · step-7', repaired: 'MiniMax 补全 reasoning · 1ep step-4',empty:'MiniMax 空思考 mask',masked:'MiniMax 补全后 mask'};
const order = Object.keys(labels);
const byId = id => document.getElementById(id);
const rate = (n, d) => d ? n / d * 100 : null;
const percent = value => value === null ? '—' : value.toFixed(2) + '%';
const timeFormat = new Intl.DateTimeFormat('zh-CN', {timeZone:'Asia/Shanghai', month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
let snapshot, active = 'repair4';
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
  renderComparison(snapshot.evaluation.data.cohorts.mask4,'minimax','mask-note','mask-table');
  renderComparison(snapshot.evaluation.data.cohorts.m4trio, 'minimax', 'trio-note', 'trio-table');
  renderComparison(snapshot.evaluation.data.cohorts[active], active === 'epochs' ? 'minimax' : 'baseline', 'cohort-note', 'comparison');
}
function renderComparison(cohort, ref, noteId, tableId) {
  if (!cohort?.[ref]?.questions) {
    byId(noteId).textContent='等待共同题出齐三轮评分。';
    byId(tableId).innerHTML='';
    return;
  }
  const baseline = scores(cohort[ref]);
  byId(noteId).textContent = cohort[ref].questions + ' 道共同题，每题三轮。括号内为相对 '+labels[ref]+' 的百分点变化。';
  byId(tableId).innerHTML = table(['模型','通过执行','avg@3','pass@3','pass³'], order.filter(k=>cohort[k]).map(k=>{
    const m=cohort[k];
    return [labels[k],m.passes+'/'+m.questions*3,...scores(m).map((value,i)=>percent(value)+(k===ref?'':' ('+delta(value,baseline[i])+')'))];
  }));
}
const states = {INIT:'初始化', RUNNING:'运行中', DONE:'已完成', ERROR:'失败', KILLED:'已终止'};
function renderRounds(id, rounds) {
  byId(id).innerHTML = rounds.map(r=>'<article class="card"><h3>第 '+r.round+' 轮'+(states[r.state]?' · '+states[r.state]:'')+'</h3><strong>'+r.done+' / '+r.total+'</strong><progress aria-label="平台完成进度" value="'+r.done+'" max="'+r.total+'"></progress><p>运行 '+r.running+' · 待调度 '+r.init+' · 报错 '+r.error+' · 已终止 '+r.killed+'</p><p>可见归档 '+r.archives+' · 已评分 '+r.scored+' · 满分 '+r.passed+'</p>'+(r.gpu_submitted===undefined?'':'<p>推理实例 '+(r.gpu_serving?'服务中':r.gpu_running?'启动中':r.gpu_submitted?'已提交 MLP':r.state==='ERROR'||r.state==='KILLED'?'已终止':'等待提交')+'</p>')+'</article>' ).join('');
}
function render() {
  liveGroup('commerce', {cc:'Claude Code',codex:'Codex'});
  liveGroup('flash', {max:'Max',high:'High'});
  renderRPM();
  for(const id of ["w20","w30"]){
  const w=snapshot[id];
  if(w){
    const a=w.data;
    byId(id+'-time').textContent='采集于 '+timeFormat.format(new Date(w.updated));
    byId(id+'-summary').textContent=(states[a.state]||'状态待确认')+ (a.ready==null?'':' · Agent 就绪 '+a.ready+'/'+id.slice(1))+' · 平台完成 '+a.done+' / '+a.total+' · 异常 '+a.error+' · 累计对话轨迹 '+a.archives+' · 已评分 '+a.scored+' · 满分 '+a.passed;
    byId(id==='w20'?'hour-table20':'hour-table').innerHTML=table(['小时起始','轨迹','待核验','异常包','已评分','满分','满分率'],a.hours.map((h,i)=>[h.hour+(i?'':' · 进行中'),h.archives,h.pending,h.failed,h.scored,h.passed,h.scored?percent(rate(h.passed,h.scored)):'—']));
  }
  }
  byId('rollout-time').textContent = '采集于 '+timeFormat.format(new Date(snapshot.rollout.updated));
  byId('evaluation-time').textContent = '采集于 '+timeFormat.format(new Date(snapshot.evaluation.updated));
  renderRounds('rounds', snapshot.rollout.data);
  const teacher = snapshot.teacher_rollout;
  if (teacher) {
    byId('teacher-time').textContent = '采集于 '+timeFormat.format(new Date(teacher.updated));
    renderRounds('teacher-rounds', teacher.data.rounds);
    const total = field => teacher.data.rounds.reduce((sum, round) => sum + round[field], 0);
    const exported = teacher.data.exported_reward1;
    byId('teacher-summary').textContent = '合计已评分 '+total('scored')+' 条，最终满分 '+total('passed')+
      ' 条。'+(exported === null ? '满分 JSONL 等待首次导出。' : '满分 JSONL 已导出 '+exported+' 条。');
  }
  const job=snapshot.step7_status?.data;
  if (job) byId('step7-status').textContent='MiniMax 2ep 作业'+(states[job.state] || job.state)+' · 已完成 '+job.done+'/'+job.total+' · 已终止 '+job.killed;
  const repairedJob=snapshot.repair_status?.data;
  if (repairedJob) byId('repair-status').textContent='MiniMax 补全 reasoning · '+(states[repairedJob.state] || repairedJob.state)+' · 已完成 '+repairedJob.done+'/'+repairedJob.total+' · 执行中 '+repairedJob.running+' · 报错 '+repairedJob.error;
  const models=snapshot.evaluation.data.models;
  const proof=snapshot.evaluation.data.minimax_first_reward;
  const hint=byId('minimax-verifier');
  hint.hidden=proof==null || models.minimax?.scored>0;
  if (!hint.hidden) hint.textContent='MiniMax 首条轨迹的 verifier reward 为 '+Number(proof).toFixed(1)+'。表格等待最终评分汇总。';
  byId('standalone').innerHTML=table(['模型','通过／已出分','三轮齐全题','avg@3','pass@3','pass³'],order.map(k=>{
    const m=models[k];
    if (!m?.scored) return [labels[k],'待出分',0,'—','—','—'];
    return [labels[k],m.passed+'/'+m.scored+'（'+percent(rate(m.passed,m.scored))+'）',m.standalone.questions,...scores(m.standalone).map(percent)];
  }));
  compare();
  const oldest=Math.min(...[snapshot.rollout,snapshot.evaluation,snapshot.teacher_rollout,snapshot.w30,snapshot.w20,snapshot.rpm].filter(Boolean).map(s=>Date.parse(s.updated)));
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

function renderRPM(){
  const block=snapshot.rpm, job=snapshot.dp100?.data;
  if(job)byId('dp-status').textContent='新画布 DP100 · '+(job.state==='RUNNING'?'平台运行中':job.state)+' · 已完成 '+job.done+' / '+job.total+' · 异常 '+job.error;
  if(!block)return;
  const d=block.data;
  byId('rpm-time').textContent=timeFormat.format(new Date(block.updated))+' 更新 · '+d.start+'–'+d.end;
  const short=r=>r.last5?(r.last5/5).toFixed(2)+' RPM':'待归档';
  if(Date.now()-Date.parse(block.updated)>10*60000)byId('rpm-time').textContent+=' · 更新延迟';
  if(d.combined){
    const c=d.combined;
    byId('combined-rpm').textContent='六组合计 · 近 5 分钟 '+short(c)+' · 近 30 分钟 '+(c.total/30).toFixed(2)+' RPM · 峰值 '+c.peak+' RPM · 成功请求 '+c.total+' 次 · 共享额度 100 RPM';
  }
  byId('rpm-table').innerHTML=table(['任务','近 5 分钟','近 30 分钟 RPM','峰值 RPM','成功请求','配置上限','额度利用率'],d.rows.map((r,i)=>{
    const cap=i===4?95:i?30:10;
    return [i===5?'20 Worker · DP200':i===4?'30 Worker · DP200':i?'原 R'+i+' · DP10':'新 · DP100',short(r),r.total?(r.total/30).toFixed(2):'待归档',r.peak||'—',r.total||'—',cap,r.total?percent(rate(r.total,30*cap)):'—'];
  }));
}

function liveGroup(id,names){
  const keys=Object.keys(names), rows=snapshot.live||{}, pairs=snapshot.paired||{};
  const cards=keys.map(k=>{
    const m=rows[k];
    if(!m)return '<article>'+names[k]+' · 等待采集</article>';
    const stale=Date.now()-Date.parse(m.updated)>15*60000;
    const time=timeFormat.format(new Date(m.updated));
    return `<article><div class="top"><strong>${names[k]}</strong><span class="${stale?'down':'up'}">${stale?'更新延迟':states[m.state]||'待核实'}</span></div>
    <div class="count">${m.scored} <small>/ ${m.total} 已出分</small></div>
    <progress value="${m.scored}" max="${m.total}" aria-label="${names[k]} 出分进度"></progress>
    <p>通过 ${m.passed} · 平台通过率 ${percent(rate(m.passed,m.scored))} · 三轮齐全 ${m.standalone.questions} 题<br>平台完成 ${m.done} · 报错 ${m.error} · 终止 ${m.killed}</p><time>采集于 ${time}</time></article>`;
  }).join('');
  const grid=data=>table(['配置','题数','通过执行','avg@3','pass@3','pass³'],keys.map(k=>{
    const m=data(k);return m?.questions?[names[k],m.questions,m.passes+'/'+(3*m.questions),...scores(m).map(percent)]:[names[k],0,'—','—','—','—'];
  }));
  byId(id).innerHTML='<div class="pair">'+cards+'</div>'; if(id==='commerce')return; byId(id).innerHTML+='<h3>各自三轮齐全</h3>'+grid(k=>rows[k]?.standalone)+'<h3>同题对比</h3>'+(pairs[keys[0]]?.questions?grid(k=>pairs[k]):'<p>等待双方在同一题上均完成三次评分。</p>');
}
