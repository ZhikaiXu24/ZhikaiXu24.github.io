(() => {
  'use strict'
  const $ = s => document.querySelector(s)
  const $$ = s => [...document.querySelectorAll(s)]
  const clamp = x => Math.min(1,Math.max(0,x))
  const smooth = x => {x=clamp(x);return x*x*(3-2*x)}
  const interval = (x,a,b) => smooth((x-a)/(b-a))
  const root=document.documentElement, appearance=matchMedia('(prefers-color-scheme:dark)')
  const motion=matchMedia('(prefers-reduced-motion:reduce)')
  const theme=$('#theme'), menu=$('#menu'), bar=$('#bar')
  let dark,headerHeight,dirty=true,frame=0,lastY=-1,lastTime=0,clock=0
  const follow = $('#journey'), pin=$('.pin'), sky=$('#constellation'), tide=$('#tide')
  const query=$('.query h2'), title=$('.query h2 span'), cursor=$('.query h2 i'),cards=$('.candidates'), pair=$('.queryPair')
  const labels=$$('.queryLabels span'), paragraphs=$$('.explain p'), links=$$('.candidates a')
  const stages=$$('.stages button'), paths=$$('.queryPair span'), lake=$('.lake-symbol')
  const nav=$$('#nav a'), sections=nav.map(a=>$(a.hash))
  let heroBottom,skyTop,travel,docLength,offsets,progress=-1,lastGlyph=-1
  function palette(){
    dark=root.dataset.theme?root.dataset.theme==='dark':appearance.matches
    const label=dark?'Switch to light mode':'Switch to dark mode'
    theme.setAttribute('aria-label',label);theme.title=label
    invalidate()
  }
  theme.onclick=()=>{
    root.dataset.theme=dark?'light':'dark'
    try{localStorage.setItem('das-appearance',root.dataset.theme)}catch{}
    palette()
  }
  appearance.addEventListener('change',palette)
  function toggleMenu(open){
    menu.setAttribute('aria-expanded',open)
    bar.classList.toggle('open',open)
  }
  menu.onclick=()=>toggleMenu(!bar.classList.contains('open'))
  document.addEventListener('click',event=>{if(!menu.contains(event.target))toggleMenu(false)})
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&bar.classList.contains('open')){toggleMenu(false);menu.focus()}})
  stages.forEach(btn=>btn.onclick=()=>scrollTo({top:skyTop+Number(btn.dataset.pos)*travel,behavior:motion.matches?'instant':'smooth'}))
  function makeSurface(canvas) {
    const context=canvas.getContext('2d')
    return {ctx:context,w:0,h:0,resize(){
      const box=canvas.getBoundingClientRect()
      const ratio=Math.min(devicePixelRatio||1,1.75)
      this.w=box.width; this.h=box.height
      canvas.width=Math.round(this.w*ratio);canvas.height=Math.round(this.h*ratio)
      context.setTransform(ratio,0,0,ratio,0,0)
    }}
  }
  const crest=makeSurface(tide), orb=makeSurface(sky)
  const fan=$('.fan')
  const TAU=2*Math.PI
  // A continuous set of ink contours around the facsimiles.
  function contours(t,scroll){
    const {ctx:c,w,h}=crest
    c.clearRect(0,0,w,h)
    const phase=t*.22+scroll*1.35
    c.lineWidth=.86
    const edge=c.createLinearGradient(0,0,w,0)
    const ink=dark?'237,123,106':'170,43,37'
    const alphas=[.49,.21,.06,.27,.48]
    alphas.forEach((a,i)=>edge.addColorStop(i/4,'rgba('+ink+','+a+')'))
    c.strokeStyle=edge
    for(let i=0;i<41;i++){
      let v=i/40
      let base=h*(.49+(v-.5)*.29)
      c.globalAlpha=.33+.64*Math.sin(Math.PI*v)
      c.beginPath()
      for(let x=-5;x<=w+10;x+=9){
        let u=x/w
        let y=base+h*(.145*Math.sin(6.9*u+phase+1.75*v)+.071*Math.cos(12.7*u-phase*.9-2.3*v)+.048*Math.sin(19*u+phase*.6+2.4*v))
        c.lineTo(x,y)
      }c.stroke()
    }
    c.globalAlpha=1
  }
  // Points in a tilted disk, with two streams for lexical and semantic matches.
  function field(t,p){
    const {ctx:c,w,h}=orb
    c.clearRect(0,0,w,h)
    if(p>=.95)return
    const cx=w/2,cy=h/2,rx=Math.min(w*.44,h*1.02,640),ry=Math.min(h*.395,w*.28)
    const steer=interval(p,.08,.46),expand=interval(p,.52,.91)
    const fade=1-interval(p,.65,.95)
    const phi=t*.05+steer*.31
    c.save();c.translate(cx,cy)
    c.strokeStyle=dark?'#f28c7d':'#9f2925'
    c.lineWidth=.85
    for(let j=0;j<8;j++){
      let r=.43+.083*j
      c.globalAlpha=fade*(.14+.05*(j%3))
      c.beginPath();c.ellipse(0,0,rx*r,ry*r,(j-4)*.025,0,TAU);c.stroke()
    }
    const colors=dark?['#f8aca3','#e68479','#ec7059']:['#982a25','#c64231','#aa6857']
    for(let i=0;i<710;i++){
      const r=Math.sqrt((i+.5)/710)
      const a=i*2.39996323+phi*(1+r*.65)
      const b=.36+.64*r
      const v=Math.sin(a)
      let x=Math.cos(a)*rx*b,y=v*ry*b
      y+=.055*h*Math.cos(6*a+phi)*r
      const stream=steer*(i%5===0?.95:.0)
      x+=stream*((i%2?1:-1)*rx*(.25+.68*r)-x)
      y+=stream*(ry*.07*Math.sin(a*9)-y)
      x*=1+expand*.26;y*=1-expand*.55
      c.globalAlpha=fade*(.16+.64*((i*37)%103)/103)*interval(Math.hypot(x/82,y/76),.88,1.16)
      c.fillStyle=colors[i%3]
      if(i%29===0){
        c.save();c.translate(x,y);c.rotate(a*.7)
        const u=Math.max(3,Math.min(6,rx*.013))
        c.fillRect(-u,-u*1.3,u*2,u*2.6)
        c.fillStyle='#fff';c.fillRect(-u*.6,-u*.6,u*1.15,1);c.fillRect(-u*.6,-u*.14,u*.8,1)
        c.restore()
      }else{c.beginPath();c.arc(x,y,.6+(i%11)*.125,0,TAU);c.fill()}
    }
    c.restore()
  }
  // Keep the complete title in the DOM and reserve its final line breaks.
  // The caret follows the baseline of the current line, including on phones.
  let glyphs=[]
  function measureTitle(){
    const range=document.createRange(), text=title.firstChild
    const prior=query.style.transform
    query.style.transform='none'
    const box=query.getBoundingClientRect()
    glyphs=Array.from(text.data,(_,i)=>{
      range.setStart(text,i);range.setEnd(text,i+1)
      const r=range.getBoundingClientRect()
      return {x:r.left-box.left,end:r.right-box.left,y:r.top-box.top,h:r.height}
    })
    query.style.transform=prior
  }
  function typeTopic(progress){
    let n=(motion.matches?1:interval(progress,-.33,-.01))*(glyphs.length-1)
    const i=Math.min(glyphs.length-1,Math.floor(n)), g=glyphs[i]
    if(!g||lastGlyph===i)return
    lastGlyph=i
    const x=i===glyphs.length-1?g.end+1:g.x
    const y=Math.max(0,g.y-1)
    title.style.clipPath=i===glyphs.length-1?'none':'polygon(-6px -4px, 105% -4px, 105% '+y+'px, '+x+'px '+y+'px, '+x+'px '+(y+g.h)+'px, -6px '+(y+g.h)+'px)'
    cursor.style.transform='translate3d('+(x+2)+'px,'+(g.y+g.h*.02)+'px,0)'
    cursor.style.height=g.h*.86+'px'
  }
  let lastPhase=-1
  function story(p){
    const a=interval(p,.18,.36),b=interval(p,.58,.735),opacity=[1-a,a-b,b]
    const phase=opacity.indexOf(Math.max(...opacity))
    const inset=1-interval(p,.02,.36)
    query.style.setProperty('--field',inset)
    query.style.transform=motion.matches?'none':'scale('+(1-inset*.12)+') translateY('+inset*.15+'em)'
    for(let i=0;i<3;i++){
      for(let el of [labels[i],paragraphs[i]]){
        // Never superimpose two labels, even if scrolling stops between stages.
        el.style.opacity=i===phase?(motion.matches?1:.52+.48*interval(opacity[i],.5,.92)):0
        el.style.transform='translateY('+((i-a-b)*(motion.matches?0:13))+'px)'
        if(lastPhase!==phase)el.setAttribute('aria-hidden',i!==phase)
      }
      if(lastPhase===phase)continue
      if(i===phase)stages[i].setAttribute('aria-current','step')
      else stages[i].removeAttribute('aria-current')
    }
    const k=interval(p,.54,.72)
    lake.style.opacity=1-k
    lake.style.transform='scale('+(motion.matches?1:1-k*.28)+')'
    pair.style.opacity=opacity[1]
    if(lastPhase!==phase)pair.setAttribute('aria-hidden',phase!==1)
    lastPhase=phase
    paths.forEach((node,i)=>node.style.transform='translateX('+((i?1:-1)*(1-opacity[1])*(motion.matches?0:42))+'px)')
    if(cards.inert!==(p<.735))cards.inert=p<.735
    cards.style.setProperty('--dots',interval(p,.86,.97))
    links.forEach((node,i)=>{
      const v=interval(p,.62+i*.018,.86+i*.018)
      node.style.opacity=interval(v,0,.4)
      node.style.transform=motion.matches?'none':'translate3d('+((1-v)*(2-i)*60)+'%,'+((1-v)*14)+'%,0) rotate('+((1-v)*(i-2)*10)+'deg) scale('+(.53+.47*v)+')'
      node.style.pointerEvents=v>.48?'auto':'none'
      if(node.inert!==(v<=.48))node.inert=v<=.48
    })
    pin.style.setProperty('--progress',p)
  }
  function measure(){
    crest.resize();orb.resize();measureTitle()
    headerHeight=bar.offsetHeight
    heroBottom=$('#top').getBoundingClientRect().bottom+scrollY
    skyTop=follow.getBoundingClientRect().top+scrollY-headerHeight
    travel=Math.max(1,follow.offsetHeight-pin.offsetHeight)
    offsets=sections.map(x=>x.getBoundingClientRect().top+scrollY-headerHeight)
    docLength=Math.max(1,root.scrollHeight-innerHeight)
    lastY=-1;progress=-1;lastGlyph=-1;dirty=false
  }
  function paint(time){
    frame=0
    if(document.hidden)return
    const force=dirty
    if(dirty)measure()
    const y=scrollY, first=y<heroBottom, visible=y>=skyTop-innerHeight&&y<=skyTop+travel+innerHeight
    const moved=lastY!==y
    if(moved){
      $('#line').style.setProperty('--load',clamp(y/docLength))
      const idx=y>=docLength-1?nav.length-1:offsets.filter(o=>y>=o-innerHeight*.28).length-1
      nav.forEach((a,i)=>{if(idx===i){if(!a.hasAttribute('aria-current'))a.setAttribute('aria-current','location')}else a.removeAttribute('aria-current')})
      lastY=y
    }
    const animate=!motion.matches&&(first||visible)&&!$('dialog[open]')
    const tick=animate&&time-lastTime>=15
    if(tick){clock+=Math.min(.06,(time-lastTime)/1000);lastTime=time}
    // Close the spread gently as it exits. The same scroll position always
    // gives the same composition, including when returning to the top.
    if((moved||force)&&first){
      const close=motion.matches?0:interval(y/heroBottom,.12,.98)
      fan.style.setProperty('--fold',close.toFixed(4))
    }
    if((first||force)&&(tick||moved||force))contours(clock,motion.matches?0:clamp(y/heroBottom))
    const raw=(y-skyTop)/travel
    if((moved||force)&&visible)typeTopic(raw)
    let p=clamp(raw)
    if(progress!==p){story(p);progress=p}
    if(visible&&(tick||moved||force))field(clock,p)
    if(animate&&(first||p<.95))queue()
  }
  function queue(){if(!frame)frame=requestAnimationFrame(paint)}
  function invalidate(){dirty=true;queue()}
  addEventListener('scroll',queue,{passive:true})
  addEventListener('resize',invalidate)
  addEventListener('pageshow',invalidate)
  document.addEventListener('visibilitychange',invalidate)
  $('#reader').addEventListener('close',invalidate)
  motion.addEventListener('change',invalidate)
  new ResizeObserver(invalidate).observe(document.body)
  palette();document.fonts.ready.then(invalidate)
})()
