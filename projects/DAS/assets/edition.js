(() => {
  'use strict'
  const $=s=>document.querySelector(s)
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
  const esc=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
  const digits=n=>String(n).padStart(3,'0')
  const {topics,judges,pages}=window.DASBench
  const papers=window.DAS_GALLERY_MANIFEST
  const groups=window.DASSurveyTopicGroups
  const popup=$('#reader'),content=$('#content'),extras=$('#extras')
  function dialog(title,mode,markup,tools=''){
    $('#dialog-title').textContent=title
    popup.className=mode
    content.innerHTML=markup
    extras.innerHTML=tools
    popup.showModal()
    $('#dismiss').focus({preventScroll:true})
  }
  $('#dismiss').onclick=()=>popup.close()
  popup.addEventListener('click',e=>{if(e.target===popup)popup.close()})
  popup.addEventListener('close',()=>{content.replaceChildren();extras.replaceChildren()})
  const newTab=(href,label)=>'<a class="pill" target="_blank" rel="noopener" href="'+esc(href)+'">'+label+icon('external')+'</a>'
  document.querySelectorAll('[data-figure]').forEach(btn=>btn.onclick=()=>{
    const src=btn.querySelector('img').getAttribute('src')
    dialog('Method overview','figure','<div class="magnify"><button aria-label="Toggle zoom"><img src="'+src+'" alt="DAS overview"></button></div>',newTab(src,'Full size'))
    $('.magnify button').onclick=()=>$('.magnify').classList.toggle('zoom')
  })
  function file(item){
    return './examples/gallery/'+encodeURIComponent(item.category)+'/'+encodeURIComponent(item.file)
  }
  const isMobile=()=>/Android|iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform))
  function preview(src,title,cover){
    if(isMobile()||navigator.pdfViewerEnabled===false||innerWidth<670)return '<a class="mobilePreview" target="_blank" rel="noopener" href="'+esc(src)+'"><img src="assets/covers/'+cover+'.webp" alt="'+esc(title)+'"><span class="pill solid">Read PDF '+icon('external')+'</span></a>'
    return '<iframe title="'+esc(title)+'" src="'+esc(src)+'#toolbar=0&navpanes=0&view=FitH" loading="eager"></iframe>'
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const glide=()=>reduced.matches?'instant':'smooth'
  const shelf=$('#shelf'),reading=$('#reading'),track=$('.spine'),thumb=$('.thumb')
  const select=$('#collection'),search=$('#search'),groupById=new Map()
  const pane=$('.shelf-stage')
  const books=[...document.querySelectorAll('[data-book]')]
  let opener, selected=null, fromLibrary=false
  function closeBook(restore){
    if(!selected)return
    reading.hidden=true;reading.replaceChildren()
    pane.classList.remove('reading')
    shelf.inert=false
    selected=null
    if(restore){
      const button=shelf.querySelector('[data-id="'+opener.id+'"]')
      if(button){
        if(!fromLibrary)shelf.scrollTop=button.offsetTop-Math.max(0,(shelf.clientHeight-button.offsetHeight)*.5)
        button.focus({preventScroll:true})
      }else search.focus({preventScroll:true})
    }
  }
  function openBook(item,fromCover){
    selected=opener=item
    fromLibrary=!fromCover
    const path=file(item)
    reading.innerHTML='<div class="reading-top"><button class="round" aria-label="Back to survey library">'+icon('close')+'</button><h3>'+esc(item.title)+'</h3>'+newTab(path,'Open PDF')+'</div><div class="sheet">'+preview(path,item.title,'survey'+item.id)+'</div>'
    reading.hidden=false
    shelf.inert=true
    pane.classList.add('reading')
    const close=reading.querySelector('button')
    close.onclick=()=>closeBook(true)
    close.focus({preventScroll:true})
    $('.filters').scrollIntoView({behavior:fromCover?'instant':glide(),block:'start'})
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&selected&&!popup.open)closeBook(true)
  })
  document.addEventListener('click',e=>{
    if(selected&&e.target.closest('a[href="#manuscripts"],[data-return="-1"]'))closeBook(false)
  },true)
  books.forEach(b=>{
    const item=papers[+b.dataset.book-1]
    b.onclick=()=>openBook(item,true)
    function feature(){
      $('.legend').textContent=groupById.get(item.id).topic
      $('.legend').classList.add('visible')
    }
    b.onpointerenter=e=>{if(e.pointerType==='mouse')feature()}
    b.onfocus=()=>{if(b.matches(':focus-visible'))feature()}
    b.onpointerleave=b.onblur=()=>$('.legend').classList.remove('visible')
  })
  groups.forEach(group=>{
    select.add(new Option(group.title,group.id))
    group.topics.forEach(t=>groupById.set(digits(t.id),{group:group.id,topic:t.title}))
  })
  function sync(){
    const range=shelf.scrollHeight-shelf.clientHeight
    track.hidden=range<=1
    if(track.hidden)return
    const size=Math.max(42,track.clientHeight*shelf.clientHeight/shelf.scrollHeight)
    thumb.style.height=size+'px'
    thumb.style.transform='translateY('+(track.clientHeight-size)*shelf.scrollTop/range+'px)'
  }
  function find(){
    closeBook(false)
    const terms=search.value.toLowerCase().trim().split(/\s+/)
    const filter=papers.filter(item=>{
      const {topic,group}=groupById.get(item.id)
      const source=(item.id+' '+item.title+' '+topic).toLowerCase()
      return (select.value==='all'||select.value===group)&&terms.every(t=>source.includes(t))
    })
    shelf.innerHTML=filter.map(item=>{
      const {topic}=groupById.get(item.id)
      return '<button class="volume" data-id="'+item.id+'" aria-label="Read '+esc(item.title)+'"><span class="cover"><img loading="lazy" decoding="async" width="495" height="640" src="assets/covers/survey'+item.id+'.webp" alt=""></span><small>'+item.id+' &nbsp; / &nbsp; '+pages[+item.id-1]+' pages '+icon('book')+'</small><b>'+esc(topic)+'</b></button>'
    }).join('')||'<div class="empty">No surveys found. <button>Clear filters</button></div>'
    shelf.scrollTop=0
    sync()
  }
  shelf.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button.dataset.id)openBook(papers[+button.dataset.id-1],false)
    else {search.value='';select.value='all';find();search.focus()}
  }
  select.onchange=find;search.oninput=find
  shelf.addEventListener('scroll',sync,{passive:true})
  new ResizeObserver(sync).observe(shelf)
  let hold
  track.onpointerdown=e=>{
    if(e.button!==0)return
    track.setPointerCapture(e.pointerId)
    hold=e.target===thumb?e.clientY-thumb.getBoundingClientRect().top:thumb.offsetHeight*.5
    track.onpointermove(e)
  }
  track.onpointermove=e=>{
    if(!track.hasPointerCapture(e.pointerId))return
    const d=e.clientY-track.getBoundingClientRect().top-hold
    shelf.scrollTop=d*(shelf.scrollHeight-shelf.clientHeight)/(track.clientHeight-thumb.offsetHeight)
  }
  find()

  // Columns use the manuscript order with all four averages and both aggregates.
  const systems=['Human','Codex','GPT DR','Gemini DR','Naive RAG','AutoSurvey','SurveyForge','LiRA','InteractiveSurvey','DAS']
  // The Naive RAG baseline follows the reference linked in the project README.
  const urls=['#reference-list','https://openai.com/codex/','https://openai.com/index/introducing-deep-research/','https://gemini.google/overview/deep-research/','https://arxiv.org/abs/2005.11401','https://github.com/AutoSurveys/AutoSurvey','https://github.com/InternScience/SurveyForge','https://github.com/lira-workflow/auto-review-writing','https://github.com/TechnicolorGUO/InteractiveSurvey','https://github.com/ZhikaiXu24/DAS']
  const link=i=>'<a href="'+urls[i]+'" '+(i?'target="_blank" rel="noopener"':'data-human')+' title="'+(i===0?'Open the 30 human reference surveys':i===4?'Retrieval-Augmented Generation · Lewis et al.':systems[i])+'">'+(i===8?'Inter. Surv.':systems[i])+'</a>'
  const folders=['','codex','gptdr','geminidr','naive_rag','autosurvey','surveyforge','lira','interactivesurvey','DAS']
  const csOnly=i=>i===5||i===6
  const criteria=['Citation support','Attribution','Multi-reference synthesis','Citation balance','BSC','Research coverage','Boundary clarity','Global organization','Research insights','TSQ','Goal alignment','Argument progression','Technical specificity','Local synthesis','HDQ','Content average','Reference integrity','Visual integration','Layout quality','Component completeness','MAR','Overall']
  const dims=[
    ['Overall',21,'Mean across all 16 criteria.'],
    ['Content',15,'Mean across the 12 criteria for citation, synthesis and discourse.'],
    ['Citation',4,'Balanced Scholarly Citation Quality (BSC) measures support, attribution, synthesis and citation balance.'],
    ['Synthesis',9,'Taxonomic Synthesis Quality (TSQ) measures research coverage, boundaries, organization and insights.'],
    ['Discourse',14,'Hierarchical Discourse Quality (HDQ) measures alignment, progression, specificity and local synthesis.'],
    ['Assembly',20,'Manuscript Assembly Reliability (MAR) measures references, visuals, layout and completeness.']
  ]
  $('#dims').innerHTML=dims.map(([name])=>'<button>'+name+'</button>').join('')
  const chart=$('#chart')
  const series=[9,3,4,2,7,8,1,0]
  chart.innerHTML=series.map(i=>'<div class="barRow '+(i===9?'ours':i===0?'human':'')+'"><div>'+link(i)+'</div><div class="meter"><div></div></div><b></b></div>').join('')
  const eligible=series.filter(i=>i!==0)
  const order=[...series,5,6]
  const table=$('#scores')
  // Keep the table, header links and scroll position intact across judge changes.
  table.innerHTML='<caption>Scores range from 1 to 5. <b>Best</b> and <u>second-best</u> among the seven systems in the 30-topic group. Human surveys are shown for reference. <sup>†</sup> 21 CS topics only.</caption><colgroup><col class="criteriaCol"><col span="10"></colgroup><thead><tr><th scope="col">Criterion</th>'+order.map(i=>'<th scope="col">'+link(i)+(csOnly(i)?'<sup>†</sup>':'')+'</th>').join('')+'</tr></thead><tbody>'+criteria.map((name,k)=>{
    const dim=dims.find(d=>d[1]===k)
    return '<tr class="'+(dim?'avg':'')+'"><th scope="row" title="'+(dim?dim[2]:name)+'">'+name+'</th>'+'<td></td>'.repeat(order.length)+'</tr>'
  }).join('')+'</tbody>'
  const judgeBars=document.querySelectorAll('.judgeSwitch')
  let currentMetric=0
  let currentJudge
  const labels=['GPT-6.2','Qwen3.5','Opus 5.5']
  for(const bar of judgeBars){
    judges.forEach(({name},i)=>{
      const button=document.createElement('button')
      button.type='button'
      button.title=name
      button.setAttribute('aria-label',name)
      button.setAttribute('aria-controls','chart scores')
      button.innerHTML='<span>'+name+'</span><span>'+labels[i]+'</span>'
      button.onclick=()=>showJudge(i)
      bar.append(button)
    })
  }
  function showMetric(k){
    currentMetric=k
    const [,col,description]=dims[k]
    $('#dims').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
    series.forEach((i,j)=>{
      const row=chart.children[j], score=judges[currentJudge].rows[i][col]
      row.querySelector('.meter div').style.transform='scaleX('+score/5+')'
      row.querySelector('b').textContent=score.toFixed(2)
    })
    $('#definition').textContent=description
  }
  function showJudge(index){
    if(index===currentJudge)return
    currentJudge=index
    const {name,rows}=judges[index]
    for(const bar of judgeBars){
      Array.from(bar.children).forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
    }
    table.setAttribute('aria-label',name+' scores')
    showMetric(currentMetric)
    // Rank distinct scores so ties receive identical emphasis.
    Array.from(table.tBodies[0].rows).forEach((tr,k)=>{
      const top=[...new Set(eligible.map(i=>rows[i][k]))].sort((a,b)=>b-a)
      order.forEach((i,j)=>{
        const score=rows[i][k], rank=eligible.includes(i)?top.indexOf(score):-1
        const cell=tr.cells[j+1]
        cell.textContent=score.toFixed(2)
        cell.className=rank===0?'best':rank===1?'second':''
      })
    })
  }
  $('#dims').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>showMetric(i))
  showJudge(0)
  const references=[
  [
    "Tool Learning with Large Language Models: A Survey",
    "https://doi.org/10.1007/s11704-024-40678-2"
  ],
  [
    "A Survey on the Memory Mechanism of Large Language Model-based Agents",
    "https://doi.org/10.1145/3748302"
  ],
  [
    "Retrieval-Augmented Generation for Large Language Models: A Survey",
    "https://arxiv.org/abs/2312.10997"
  ],
  [
    "Large Language Models for Planning: A Comprehensive and Systematic Survey",
    "https://arxiv.org/abs/2505.19683"
  ],
  [
    "The Landscape of Prompt Injection Threats in LLM Agents: From Taxonomy to Analysis",
    "https://arxiv.org/abs/2602.10453"
  ],
  [
    "A Systematic Literature Review on Large Language Models for Automated Program Repair",
    "https://arxiv.org/abs/2405.01466"
  ],
  [
    "A Survey of Multimodal Retrieval-Augmented Generation",
    "https://arxiv.org/abs/2504.08748"
  ],
  [
    "Pure Vision Language Action (VLA) Models: A Comprehensive Survey",
    "https://arxiv.org/abs/2509.19012"
  ],
  [
    "Text-to-image Diffusion Models in Generative AI: A Survey",
    "https://arxiv.org/abs/2303.07909"
  ],
  [
    "Dynamic Scene Representation in the Era of Neural Rendering: From NeRFs to 3DGSs",
    "https://doi.org/10.1007/s11704-025-50389-x"
  ],
  [
    "Multi-modal Sensor Fusion for Auto Driving Perception: A Survey",
    "https://arxiv.org/abs/2202.02703"
  ],
  [
    "Continual Learning of Large Language Models: A Comprehensive Survey",
    "https://doi.org/10.1145/3735633"
  ],
  [
    "A Survey on Offline Reinforcement Learning: Taxonomy, Review, and Open Problems",
    "https://doi.org/10.1109/TNNLS.2023.3250269"
  ],
  [
    "Graph Foundation Models: A Comprehensive Survey",
    "https://arxiv.org/abs/2505.15116"
  ],
  [
    "A Survey on Efficient Inference for Large Language Models",
    "https://arxiv.org/abs/2404.14294"
  ],
  [
    "A Comprehensive Survey on Vector Database: Storage and Retrieval Technique, Challenge",
    "https://arxiv.org/abs/2310.11703"
  ],
  [
    "A Comprehensive Survey of Privacy-preserving Federated Learning: A Taxonomy, Review, and Future Directions",
    "https://doi.org/10.1145/3460427"
  ],
  [
    "LLMs in Software Security: A Survey of Vulnerability Detection Techniques and Insights",
    "https://arxiv.org/abs/2502.07049"
  ],
  [
    "Transforming Science with Large Language Models: A Survey on AI-assisted Scientific Discovery, Experimentation, Content Generation, and Evaluation",
    "https://arxiv.org/abs/2502.05151"
  ],
  [
    "Toward Causal Representation Learning",
    "https://doi.org/10.1109/JPROC.2021.3058954"
  ],
  [
    "A Survey on Large Language Models for Recommendation",
    "https://doi.org/10.1007/s11280-024-01291-2"
  ],
  [
    "Generative Modeling in Protein Design: Neural Representations, Conditional Generation, and Evaluation Standards",
    "https://arxiv.org/abs/2603.26378"
  ],
  [
    "Single-cell Foundation Models: Bringing Artificial Intelligence into Cell Biology",
    "https://doi.org/10.1038/s12276-025-01547-5"
  ],
  [
    "Survey on Deep Learning in Multimodal Medical Imaging for Cancer Detection",
    "https://doi.org/10.1007/s00521-023-09214-4"
  ],
  [
    "Machine Learning Pipelines for the Design of Solid-State Electrolytes",
    "https://doi.org/10.1039/D5MH01525A"
  ],
  [
    "Unlocking the Potential: Machine Learning Applications in Electrocatalyst Design for Electrochemical Hydrogen Energy Transformation",
    "https://doi.org/10.1039/D4CS00844H"
  ],
  [
    "Foundation Models for Weather and Climate Data Understanding: A Comprehensive Survey",
    "https://arxiv.org/abs/2312.03014"
  ],
  [
    "Foundation Models for Remote Sensing and Earth Observation: A Survey",
    "https://doi.org/10.1109/MGRS.2025.3576766"
  ],
  [
    "A Comprehensive Survey on Enterprise Financial Risk Analysis from Big Data and LLMs Perspective",
    "https://arxiv.org/abs/2211.14997"
  ],
  [
    "A Survey on Uncertainty Quantification Methods for Deep Learning",
    "https://arxiv.org/abs/2302.13425"
  ]
]
  document.querySelectorAll('[data-human]').forEach(a=>a.onclick=e=>{
    e.preventDefault()
    dialog('Human reference surveys','references','<ol id="reference-list">'+references.map(([title,url])=>'<li><a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(title)+icon('external')+'</a></li>').join('')+'</ol>')
  })

  const input=$('#topic'),baseline=$('#other'), pair=$('.pair')
  topics.forEach(([id,title])=>input.add(new Option(id+' · '+title,id)))
  for(let i=1;i<=8;i++)baseline.add(new Option(systems[i]+(csOnly(i)?' (21 CS topics)':''),i))
  input.selectedIndex=2;baseline.value=3
  let load=false
  function renderPair(changeOne=false){
    let index=input.selectedIndex
    for(const option of baseline.options)option.disabled=csOnly(+option.value)&&index>20
    if(index>20&&csOnly(+baseline.value))baseline.value=3
    let other=+baseline.value,[id,title]=topics[index]
    input.title=title
    function panel(i){
      const path='./examples/benchmark/pdfs/'+folders[i]+'/'+id+'.pdf'
      const cover=folders[i]+id
      const html=load?preview(path,systems[i]+' · '+title,cover):'<img alt="'+systems[i]+'" loading="lazy" src="assets/covers/'+cover+'.webp">'
      return '<article><div class="pairHead"><b>'+systems[i]+'</b>'+newTab(path,'Open PDF')+'</div><div class="paperBody">'+html+'</div></article>'
    }
    if(changeOne&&pair.children.length){
      pair.lastElementChild.outerHTML=panel(other)
    }else pair.innerHTML=panel(9)+panel(other)
  }
  input.onchange=()=>renderPair()
  baseline.onchange=()=>renderPair(true)
  renderPair()
  const observer=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)return
    load=true;renderPair();observer.disconnect()
  },{rootMargin:'200px'})
  observer.observe(pair)
  $('#copyBtn').onclick=async()=>{
    const txt=$('#bib').textContent,btn=$('#copyBtn span')
    let ok=false
    try{await navigator.clipboard.writeText(txt);ok=true}catch{
      const range=document.createRange();range.selectNodeContents($('#bib'))
      const sel=getSelection();sel.removeAllRanges();sel.addRange(range)
      try{ok=document.execCommand('copy')}catch{}
      if(ok)sel.removeAllRanges()
    }
    btn.textContent=ok?'Copied':'Select & copy'
    setTimeout(()=>{btn.textContent='Copy BibTeX'},2400)
  }
})()
