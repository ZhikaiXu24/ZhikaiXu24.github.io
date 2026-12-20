// The manuscript walkthrough follows scroll position and the selected chapter.
(() => {
  'use strict'
  const $=s=>document.querySelector(s)
  const all=s=>Array.from(document.querySelectorAll(s))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const bar=$('#bar')
  // The numbers in this walkthrough point to the five illustrative sources
  // displayed at retrieval, not to bibliography IDs from the gallery.
  const refs=all('.candidates a')
  const cite=i=>'<a href="'+refs[i-1].href+'" title="'+refs[i-1].querySelector('b').textContent+'" target="_blank" rel="noopener">['+i+']</a>'
  const heading='<h3>3.1.2 &nbsp; Adaptive Test-Time Scaling</h3>'
  const subtitle='<p class="deck">How should a model allocate a limited inference budget?</p>'
  const intro=heading+subtitle
  const body=[
    'Chain-of-thought prompting elicits intermediate reasoning steps '+cite(1)+'. Self-consistency samples several reasoning paths and aggregates their answers '+cite(2)+'. This strategy spends extra computation on alternative solutions.',
    'Tree of Thoughts uses the budget differently. It evaluates intermediate states and expands promising branches before completing a solution '+cite(3)+'. The search can revisit an earlier choice when a branch fails.',
    'The value of additional computation varies with problem difficulty '+cite(4)+'. An adaptive policy can use the same total budget more effectively than a fixed allocation.'
  ]
  const draft=body.map(p=>'<p>'+p+'</p>').join('')
  function taxonomy(routing){
    const outline=[
      ['1','Introduction',[]],['2','Foundations of reasoning',[1,5]],['3','Methods',[]],
      ['3.1','Inference-time reasoning',[1,2,3,4]],['3.1.1','Prompting strategies',[1,5]],
      ['3.1.2','Adaptive test-time scaling',[2,3,4]],['3.2','Training strategies',[]],
      ['4','Challenges and prospects',[4]],['5','Conclusion',[]]
    ]
    return '<h3>Reasoning in Large Language Models</h3><p class="deck">'+(routing?'Papers assigned to the sections they support.':'Survey outline and research directions.')+'</p><ol class="outline">'+outline.map(([n,label,ids])=>'<li class="'+(n==='3.1.2'?'selected':'')+'" style="--indent:'+(n.split('.').length-1)+'"><span>'+n+'</span><span>'+label+'</span><span>'+(routing?ids.map(cite).join(''):'')+'</span></li>').join('')+'</ol>'
  }
  const plan=(type,lines)=>intro+lines.map(([title,body],i)=>'<div class="entry"><small>'+type+' 0'+(i+1)+'</small><b>'+title+'</b><p>'+body+'</p></div>').join('')
  const actions=[
    ['PASS','Accept and view surveys',-1],
    ['DIRECT_EDIT','Revise the draft',4],
    ['REPLAN_PARAGRAPH','Rebuild the claim plan',3],
    ['REPLAN_SECTION','Revisit the paragraph plan',2]
  ]
  const stageData=[
    ['Candidate-grounded taxonomy planning','The Taxonomy Planner identifies research directions in the candidate papers and defines the scope of each section.',taxonomy(false)],
    ['Reverse paper-to-section routing','The Paper Router checks each paper against the outline. A result about compute allocation can inform both Methods and Challenges.',taxonomy(true)],
    ['Adaptive paragraph planning','The Paragraph Planner gives each paragraph a purpose and assigns the papers it will draw on.',plan('Paragraph',[
      ['How does sampling help?','Introduce reasoning paths and answer aggregation. '+cite(1)+cite(2)],
      ['When is search useful?','Contrast independent sampling with the exploration of intermediate states. '+cite(3)],
      ['How much computation is enough?','Connect problem difficulty to budget allocation. '+cite(4)]
    ])],
    ['Claim and citation planning','The Claim Planner pairs each claim with supporting evidence and checks the source text for missing details.',plan('Claim',[
      ['Sampling provides alternative solutions.','Self-consistency aggregates answers from multiple reasoning paths. '+cite(2)],
      ['Search can change direction.','Tree of Thoughts evaluates intermediate states before deciding which branches to expand. '+cite(3)],
      ['The best allocation depends on difficulty.','Adaptive allocation can outperform a uniform budget across prompts. '+cite(4)]
    ])],
    ['Paragraph realization','The Drafter turns the plan into prose, using the assigned evidence and the preceding paragraphs.',intro+draft],
    ['Deterministic validation','The validator checks citation keys, paragraph boundaries and formatting before a draft enters the shared writing state.',intro+draft+'<div class="checks"><span>✓ Citation keys</span><span>✓ Paragraphs</span><span>✓ Formatting</span></div>'],
    ['Scoped semantic review & repair','The Reviewer chooses the smallest repair that addresses the issue. Select an action to see which writing stage DAS revisits.',intro+draft+'<div class="review-actions">'+actions.map(([v,d,n])=>'<button data-return="'+n+'"><b>'+v+'</b><span>'+d+'</span></button>').join('')+'</div>']
  ]
  const steps=$('#steps'),pick=$('#step-select'),folio=$('#folio')
  const num=i=>String(i+1).padStart(2,'0')
  stageData.forEach(([title,description,example],i)=>{
    const choice=document.createElement('button')
    choice.innerHTML='<span class="num">'+num(i)+'</span><span class="stage-name">'+title+'<span class="description"><span>'+description+'</span></span></span>'
    choice.setAttribute('aria-controls','folio')
    steps.append(choice)
    pick.add(new Option(num(i)+'  '+title,i))
    const article=document.createElement('article')
    article.innerHTML='<div class="byline"><span>Reasoning in Large Language Models</span><span>'+num(i)+'</span></div>'+example
    article.inert=true
    folio.append(article)
  })
  let currentStage=-1
  function showStage(i){
    if(currentStage===i)return
    const prev=currentStage
    currentStage=i
    pick.value=i
    $('#guidance').textContent=stageData[i][1]
    const dir=i>prev?1:-1
    Array.from(steps.children).forEach((b,n)=>{
      b.setAttribute('aria-expanded',n===i)
      b.querySelector('.description').setAttribute('aria-hidden',n!==i)
      const article=folio.children[n]
      article.inert=n!==i
      article.setAttribute('aria-hidden',n!==i)
      article.getAnimations().forEach(a=>a.cancel())
      if(i!==n&&prev!==n)return
      if(prev<0||reduced.matches)return
      const start={opacity:0,transform:'translate3d(0,'+(dir*6)+'%,0) rotateX(-4deg) scale(.987)'}
      const center={opacity:1,transform:'translate3d(0,0,0) rotateX(0) scale(1)'}
      const end={opacity:0,transform:'translate3d(0,'+(-dir*5)+'%,0) rotateX(3deg) scale(.98)'}
      article.animate(n===i?[start,center]:[center,end],{duration:n===i?390:135,delay:n===i?70:0,fill:'backwards',easing:'cubic-bezier(.22,.68,.2,1)'})
    })
  }
  function track(selector,count,change){
    const box=$(selector)
    let top,length,active,override
    function set(i){
      if(active!==i){change(i);active=i}
    }
    function measure(){
      top=box.getBoundingClientRect().top+scrollY-bar.offsetHeight
      length=Math.max(1,box.offsetHeight-box.firstElementChild.offsetHeight)
    }
    function update(){
      if(override!=null)return
      if(reduced.matches)return
      const n=Math.round(Math.min(1,Math.max(0,(scrollY-top)/length))*(count-1))
      set(n)
    }
    function resume(){
      override=null
      update()
    }
    let settle
    function seek(i){
      measure()
      override=i
      set(i)
      const dest=top+length*i/(count-1)
      if(reduced.matches){
        window.scrollTo({top,behavior:'instant'})
        override=null
        return
      }
      window.scrollTo({top:dest,behavior:reduced.matches?'instant':'smooth'})
      clearTimeout(settle)
      settle=setTimeout(resume,1250)
    }
    for(const key of ['wheel','touchstart','keydown'])window.addEventListener(key,e=>{if(!e.defaultPrevented&&override!=null)resume()},{passive:true})
    addEventListener('scrollend',()=>{if(override!=null)resume()})
    return {measure,update,seek,current:()=>active,start:()=>top,end:()=>top+length}
  }
  const writing=track('#harness',stageData.length,showStage)
  Array.from(steps.children).forEach((b,i)=>b.onclick=()=>writing.seek(i))
  pick.onchange=()=>writing.seek(+pick.value)
  all('[data-return]').forEach(b=>b.onclick=()=>{
    const index=+b.dataset.return
    if(index<0){
      $('#manuscripts').scrollIntoView({behavior:reduced.matches?'instant':'smooth'})
      $('#collection').focus({preventScroll:true})
    }else{
      writing.seek(index)
      ;(steps.offsetWidth?steps.children[index]:pick).focus({preventScroll:true})
    }
  })
  // Discrete wheel notches navigate a chapter. Continuous trackpads and
  // touchscreens keep native momentum, as do both ends of the chapter track.
  $('#harness').addEventListener('wheel',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.deltaX||!e.cancelable||reduced.matches)return
    const d=Math.sign(e.deltaY),n=writing.current()+d
    const notch=e.deltaMode===1||(e.deltaMode===0&&[100,120].includes(Math.abs(e.deltaY)))
    if(!notch||!d||n<0||n>=stageData.length||scrollY<writing.start()-1||scrollY>writing.end()+1)return
    e.preventDefault()
    writing.seek(n)
  },{passive:false})
  let raf=0,reflow=true
  function draw(){
    if(reflow){writing.measure();reflow=false}
    writing.update()
    raf=0
  }
  function queue(){if(!raf)raf=requestAnimationFrame(draw)}
  function resize(){reflow=true;queue()}
  window.addEventListener('scroll',queue,{passive:true})
  window.addEventListener('resize',resize)
  window.addEventListener('pageshow',resize)
  new ResizeObserver(resize).observe(document.body)
  document.fonts.ready.then(resize)
  reduced.addEventListener('change',resize)
  showStage(0)
  draw()
})()
