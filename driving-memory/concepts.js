function conceptTree(data, links, cases, definitions) {
  const groups = [];
  for (const line of data.trim().split(/\r?\n/)) {
    const [id, title, example] = line.split('\t');
    if (!example) groups.push({id, title, children: []});
    else groups.at(-1).children.push({id,title,example,keys:links[id]||[]});
  }
  function sample(keys, fallback) {
    const v=cases[keys.find(k=>cases[k].pool==='low')||keys[0]];
    if (!v) return '<div class="draft">设计示例 · 暂无实测题<br>'+esc(fallback)+'</div>';
    return '<a class="preview" href="#q='+v.id+'"><img loading="lazy" alt="行驶画面" src="'+v.img+'"><span><small>'+(v.pool==='low'?'低分案例':'对照案例')+' ↗</small><br>'+esc(v.title)+'</span></a>';
  }
  function family(g) {
    const keys=g.children.flatMap(c=>c.keys);
    return '<div class="family" id="def-'+g.id+'"><h3><small>'+g.id+'</small>'+esc(g.title)+'</h3><p>'+esc(definitions[g.id])+'</p>'+
      sample(keys,g.children[0].example)+g.children.map(c=>'<details open><summary><small>'+c.id+'</small>'+esc(c.title)+'</summary><p>'+esc(definitions[c.id])+'</p>'+
      sample(c.keys,c.example)+'<a class="more" href="#type='+c.id+'">构造规则与题目 ('+c.keys.filter(k=>cases[k].pool==='low').length+' 道低分 / 共 '+c.keys.length+') ↗</a></details>').join('')+'</div>';
  }
  const root=el('#concepts');
  root.innerHTML='<div class="principle"><b>驾驶记忆</b><p>'+esc(definitions.root)+'</p></div><div class="jump">'+groups.map(g=>'<button data-jump="'+g.id+'">'+g.id+' '+esc(g.title)+'</button>').join('')+'</div><div class="columns">'+
    ['environment','user'].map((key,i)=>'<section><h2>'+['环境记忆','用户记忆'][i]+'</h2><p>'+esc(definitions[key])+'</p>'+groups.filter(g=>(g.id==='M8')===Boolean(i)).map(family).join('')+'</section>').join('')+'</div>';
  root.querySelectorAll('button').forEach(b=>b.onclick=()=>el('#def-'+b.dataset.jump).scrollIntoView());
  return function view(mode) {
    if (!mode || mode==='concepts' || mode==='low') {
      const show=mode==='concepts';
      root.hidden=!show;
      el('#catalog').hidden=show||mode==='low';
      el('#low').hidden=mode!=='low';
      el('#views a[href="#low"]').setAttribute('aria-current',String(mode==='low'));
      el('#intro').textContent=mode==='low'?'按现有分支整理。相同题面只计一次，点击可查看关键帧、标准答案及各模型逐次回答。':show?'从记忆对象到具体问题。每个分支说明需要记住什么、何时使用，点击案例查看证据和模型回答。':'点击题型查看示例问句、构造条件与已关联的实测题。';
      el('#views a:first-child').setAttribute('aria-current',String(!mode));
      el('#views a:last-child').setAttribute('aria-current',String(show));
    }
  }
}
