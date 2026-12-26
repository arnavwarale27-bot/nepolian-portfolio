// The four Cinzel glyphs in the hero, in 1000-unit em coordinates.
// Font license in assets/fonts/cinzel-license.txt.
;(() => {
  const sheet = document.querySelector('#opening')
  if (!sheet) return
  const outlines = {
    "A": "M359 -14 655 694H570L339 81ZM144 627Q137 647 142.0 661.0Q147 675 158.5 682.5Q170 690 182 690H191V700H-10V690Q-10 690 -5.5 690.0Q-1 690 -1 690Q22 690 46.5 675.5Q71 661 87 627ZM359 -14 368 56 117 697H57L313 89Q313 89 318.5 76.5Q324 64 331.5 46.0Q339 28 344.5 11.0Q350 -6 350 -14ZM500 427V457H187V427ZM545 627H627Q642 661 667.0 675.5Q692 690 715 690Q715 690 719.0 690.0Q723 690 723 690V700H498V690H507Q526 690 541.0 673.5Q556 657 545 627Z",
    "R": "M189 0H330Q375 0 411.5 13.0Q448 26 473.0 50.5Q498 75 511.5 109.5Q525 144 525 188Q525 236 502.5 280.0Q480 324 441.5 351.5Q403 379 355 379Q372 386 392.0 407.5Q412 429 427 449Q427 449 440.5 468.5Q454 488 474.5 516.0Q495 544 516.0 571.0Q537 598 552 614Q572 636 592.0 653.0Q612 670 635.5 680.0Q659 690 688 690V700H633Q587 700 553.5 686.0Q520 672 497.0 651.5Q474 631 458 612Q455 608 441.5 589.0Q428 570 409.5 543.5Q391 517 373.0 491.0Q355 465 342.0 446.5Q329 428 327 425Q308 400 285.0 379.0Q262 358 235 358V348Q235 348 250.5 348.5Q266 349 288 348Q314 347 345.0 340.0Q376 333 403.0 311.0Q430 289 444 244Q447 233 449.0 216.5Q451 200 450 184Q449 116 415.5 75.5Q382 35 326 32Q298 30 268.5 30.5Q239 31 219.0 31.0Q199 31 199 31Q199 30 196.5 22.5Q194 15 191.5 7.5Q189 0 189 0ZM202 0V700H137V0ZM140 627V700H60V690Q60 690 66.5 690.0Q73 690 73 690Q99 690 117.5 671.5Q136 653 137 627ZM140 73H137Q136 47 117.5 28.5Q99 10 73 10Q73 10 66.5 10.0Q60 10 60 10V0H140ZM199 627H202Q202 653 221.0 671.5Q240 690 266 690Q266 690 272.0 690.0Q278 690 278 690V700H199Z",
    "N": "M126 -15 707 605 716 714 135 95ZM128 629V700H45V690Q45 690 54.0 690.0Q63 690 64 690Q89 690 107.0 672.0Q125 654 125 629ZM171 629Q171 654 189.0 672.0Q207 690 232 690Q233 690 242.0 690.0Q251 690 251 690V700H168V629ZM126 -15 170 41 171 700H125V110Q125 59 120.5 22.0Q116 -15 116 -15ZM716 0V586Q716 618 718.0 647.5Q720 677 722.5 695.5Q725 714 725 714H716L671 661V0ZM796 0V10Q796 10 787.0 10.0Q778 10 778 10Q753 10 735.0 27.5Q717 45 716 71H713V0ZM590 0H673V71H671Q670 45 652.5 27.5Q635 10 609 10Q609 10 600.0 10.0Q591 10 590 10Z",
    "V": "M367 714 57 6H142L387 619ZM367 714 358 644 624 3H684L413 611Q413 611 407.5 623.5Q402 636 394.5 654.0Q387 672 381.5 689.0Q376 706 376 714ZM596 72Q607 42 592.0 26.0Q577 10 558 10H549V0H750V10Q750 10 745.5 10.0Q741 10 741 10Q719 10 694.0 24.5Q669 39 653 73ZM169 72 86 73Q71 39 46.0 24.5Q21 10 -2 10Q-2 10 -6.0 10.0Q-10 10 -10 10V0H215V10H206Q187 10 172.5 26.0Q158 42 169 72Z"
}
  const root = document.documentElement
  if (!root.classList.contains('opening')) return
  const ctx = sheet.getContext('2d')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const title = document.querySelector('h1')
  let ended = false, start, source, gain, clip
  const enable=document.querySelector('#intro-audio')
  const listeners = new AbortController()
  const options={signal:listeners.signal}
  const duration=8.45
  const ignitionTime=6.1, burnSeconds=duration-ignitionTime-.01
  // Match a late audio unlock to the current frame instead of replaying the first cue.
  function syncSound(){
    if(ended || !audio) return
    enable.hidden=audio.state==='running'
    if(!enable.hidden || !clip || start===undefined || source) return
    const offset=Math.max(0,(performance.now()-start)/1000)
    if(offset>=clip.duration) return
    gain=audio.createGain()
    gain.gain.setValueAtTime(0,audio.currentTime)
    gain.gain.linearRampToValueAtTime(.67,audio.currentTime+.075)
    source=audio.createBufferSource()
    source.buffer=clip
    source.connect(gain).connect(audio.destination)
    source.start(0,offset)
  }
  if(audio){
    audio.addEventListener('statechange',syncSound,options)
    enable.addEventListener('click',()=>audio.resume().then(syncSound),options)
    fetch('assets/audio/gold-and-fire.mp3',options)
      .then(response=>response.arrayBuffer())
      .then(bytes=>audio.decodeAudioData(bytes))
      .then(buffer=>{clip=buffer;syncSound()})
      .catch(()=>{enable.hidden=true})
  }
  function finish(){
    if(ended) return
    ended = true
    if(source){
      gain.gain.cancelScheduledValues(audio.currentTime)
      gain.gain.setTargetAtTime(0,audio.currentTime,.018)
      source.stop(audio.currentTime+.1)
    }
    if(windLevel) windLevel.gain.setTargetAtTime(1,audio.currentTime,.18)
    clearTimeout(window.openingTimeout)
    root.classList.remove('writing','opening','burning')
    root.classList.add('arrived')
    sheet.remove()
    listeners.abort()
  }
  for(const event of ['pointerdown','keydown','wheel','scroll','pagehide']){
    window.addEventListener(event,e=>{
      if(e.target===enable || (e.type==='keydown' && e.key==='Tab'))return
      finish()
    },{passive:true,...options})
  }
  motion.addEventListener('change',finish,{signal:listeners.signal})
  root.classList.add('writing')
  // Local pen paths start at the foot or serif of each stroke.
  const strokes = {
    A:['M-8 698 L96 693 L359 0 L610 692 L723 698','M198 443 L500 443'],
    R:['M63 698 L169 694 L169 15 L320 15 C550 15 540 367 264 359 C382 355 485 697 683 698'],
    N:['M48 698 L148 690 L142 24 L694 676 L694 10 L795 1'],
    V:['M-10 3 L99 6 L369 702 L654 7 L750 1']
  }
  const clamp = x => Math.min(1,Math.max(0,x))
  function smooth(x){x=clamp(x); return x*x*(3-2*x)}
  const lerp=(a,b,k)=>a+(b-a)*k
  const pathFor = d => {
    const p=document.createElementNS('http://www.w3.org/2000/svg','path')
    p.setAttribute('d',d)
    const length=p.getTotalLength()
    // Sample once at subpixel intervals. No SVG geometry queries during playback.
    const count=Math.ceil(length/3)
    const points=Array.from({length:count+1},(_,i)=>p.getPointAtLength(i/count*length))
    return {length,at(distance){
      const index=clamp(distance/length)*count
      const i=Math.min(count-1,Math.floor(index))
      return {x:lerp(points[i].x,points[i+1].x,index-i),y:lerp(points[i].y,points[i+1].y,index-i)}
    }}
  }
  const letters = [...'ARNAV'].map(c=>({
    c,shape:new Path2D(outlines[c]),paths:strokes[c].map(pathFor)
  }))
  let w,h,scale,first,baseline,paper,burn,grain
  const offscreen=(x,y)=>{
    const c=document.createElement('canvas')
    c.width=x;c.height=y
    return c.getContext('2d')
  }
  function layout(){
    w=innerWidth; h=innerHeight
    const ratio=Math.min(2,devicePixelRatio,2300/Math.max(w,h))
    sheet.width=Math.round(w*ratio); sheet.height=Math.round(h*ratio)
    const css=getComputedStyle(title)
    scale=parseFloat(css.fontSize)/1000
    // The live title is still entering. Measure a stationary copy with its final tracking.
    const copy=title.cloneNode(true)
    copy.style.cssText='animation:none;position:absolute;visibility:hidden;inset:0'
    copy.style.top=title.offsetTop+'px'
    title.parentNode.append(copy)
    const mark=document.createElement('span')
    mark.style.display='inline-block'
    copy.append(mark)
    baseline=mark.getBoundingClientRect().top
    const text=copy.firstChild
    const range=document.createRange()
    letters.forEach((letter,i)=>{
      range.setStart(text,i);range.setEnd(text,i+1)
      letter.x=range.getBoundingClientRect().left/scale
    })
    first=letters[0].x
    for(const letter of letters) letter.x-=first
    copy.remove()
    const texture=offscreen(512,512)
    const pixels=texture.createImageData(512,512)
    for(let i=0;i<pixels.data.length;i+=4){
      const n=Math.random()*24
      pixels.data.set([255-n*.55,254-n*.65,249-n*.86,255],i)
    }
    texture.putImageData(pixels,0,0)
    texture.strokeStyle='#966e3b12'
    for(let i=0;i<4700;i++){
      const x=Math.random()*512,y=Math.random()*512
      texture.beginPath()
      texture.moveTo(x,y)
      texture.lineTo(x+Math.random()*6-3,y+Math.random()*5-2.5)
      texture.stroke()
    }
    paper=ctx.createPattern(texture.canvas,'repeat')
    grain=ctx.createPattern(texture.canvas,'repeat')
    burn=null
    preparation=preparePaperBurn(ctx,w,h,
      (first+letters[4].x+750)*scale,baseline-700*scale,burnSeconds)
  }
  const gold=ctx.createLinearGradient(0,0,225,730)
  for(const [pos,color] of [[0,'#86500c'],[.16,'#dab25b'],[.26,'#ffe191'],[.38,'#c89634'],[.55,'#89510b'],[.68,'#e5b849'],[.76,'#fff0a2'],[.9,'#bb8324'],[1,'#87511b']])gold.addColorStop(pos,color)
  const timings=[0,1.03,2.03,3.01,3.84,4.55]
  const sides=new Path2D(outlines.A.replace('M500 427V457H187V427Z',''))
  // Brief pen lifts join separated strokes without a teleporting light source.
  function trace(t){
    const i=letters.findIndex((_,j)=>t<timings[j+1])
    if(i===-1)return {i:5,x:letters[4].x+750,y:0}
    const letter=letters[i]
    const progress=clamp((t-timings[i])/(timings[i+1]-timings[i]))
    const pathIndex=letter.paths.length>1 && progress>.78 ? 1:0
    const path=letter.paths[pathIndex]
    const f=letter.paths.length===1?progress:pathIndex===0?progress/.78:(progress-.78)/.22
    const nextStroke=letter.paths[pathIndex+1]
    const next=nextStroke || letters[i+1]?.paths[0]
    const lift=nextStroke ? .16 : next ? .095 : 0
    const draw=clamp(f/(1-lift))
    const length=path.length*(.65*draw+.35*smooth(draw))
    const pen=path.at(length)
    pen.x+=letter.x
    if(next && f>1-lift){
      const amount=smooth((f-1+lift)/lift)
      const dest=next.at(0)
      pen.x=lerp(pen.x,dest.x+(nextStroke?letter.x:letters[i+1].x),amount)
      pen.y=lerp(pen.y,dest.y,amount)
      pen.lift=Math.sin(amount*Math.PI)
    }
    return {i,pathIndex,length,...pen}
  }
  function write(head){
    for(const [i,letter] of letters.entries()){
      if(i>head.i) break
      ctx.save()
      ctx.translate(letter.x,0)
      // Omit the crossbar until the second pass of each A.
      if(i===head.i && letter.c==='A' && head.pathIndex===0){
        ctx.clip(sides)
      }else ctx.clip(letter.shape)
      if(i===head.i){
        const mask=new Path2D()
        // A sampled ribbon clips the finished gold to the nib's travelled distance.
        for(let j=0;j<=head.pathIndex;j++){
          const path=letter.paths[j]
          const end=j<head.pathIndex?path.length:head.length
          for(let d=0;d<end;d+=14){
            const pt=path.at(d)
            const r=pt.y<45||pt.y>655?126:67
            mask.moveTo(pt.x+r,pt.y)
            mask.arc(pt.x,pt.y,r,0,Math.PI*2)
          }
        }
        ctx.clip(mask)
      }
      ctx.fillStyle=gold
      ctx.fillRect(-20,-20,900,750)
      ctx.globalCompositeOperation='multiply'
      ctx.fillStyle=grain
      ctx.fillRect(-20,-20,900,750)
      ctx.globalCompositeOperation='source-over'
      ctx.lineWidth=1.5
      ctx.strokeStyle='#7f500e44'
      ctx.stroke(letter.shape)
      ctx.translate(1,1)
      ctx.strokeStyle='#ffedaa88'
      ctx.lineWidth=2
      ctx.stroke(letter.shape)
      ctx.restore()
    }
  }
  function flare(x,y,r,colors){
    const light=ctx.createRadialGradient(x,y,0,x,y,r)
    colors.forEach(([p,c])=>light.addColorStop(p,c))
    ctx.fillStyle=light
    ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  const halo=[[0,'#fffce7'],[.1,'#fff87f'],[.26,'#ffb013d9'],[.5,'#ff7f0066'],[1,'#ff9b0000']]
  const sparks=Array.from({length:145},()=>[Math.random(),Math.random()*6.28,Math.random()])
  function blaze(t,head,zoom){
    ctx.save()
    ctx.globalAlpha=(1-smooth((t-4.53)/.38))*(1-.65*(head.lift||0))
    const r=Math.min(180,Math.max(85,52/(zoom*scale)))
    flare(head.x,head.y,r*1.8,halo)
    const tail=[]
    for(let i=0;i<24;i++){
      const pt=trace(Math.max(0,t-i*.005))
      if(pt.i!==head.i || pt.pathIndex!==head.pathIndex) break
      tail.push(pt)
      ctx.beginPath()
      ctx.arc(pt.x,pt.y,30*(1-i/24),0,Math.PI*2)
      ctx.fillStyle=i<5?'#fffce2':'#ffce365a'
      ctx.fill()
    }
    for(const [seed,angle,size] of sparks){
      const f=(seed+t*(1.35+size))%1
      const p=tail[Math.floor(f*tail.length)] || head
      const x=p.x+Math.cos(angle)*r*f*2.25
      const y=p.y+Math.sin(angle)*r*f*2-r*f*f
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x+Math.cos(angle)*size*25,y+Math.sin(angle)*size*25)
      ctx.lineWidth=(1-f)*size*8+1
      ctx.strokeStyle=seed>.45?'#e88906':'#ffda32'
      ctx.stroke()
    }
    flare(head.x,head.y,r*.68,[[0,'white'],[.3,'#fffde0'],[1,'#ffcb1800']])
    ctx.restore()
  }

  let preparation
  function frame(now){
    if(ended)return
    if(scrollY>0 || !root.classList.contains('opening'))return finish()
    if(start===undefined){
      start=now
      syncSound()
    }
    const seconds=(now-start)/1000
    if(seconds>=duration)return finish()
    if(innerWidth!==w || innerHeight!==h)layout()
    // Prepare the burn pattern over many frames so the pullback stays continuous.
    if(!burn){
      const deadline=performance.now()+2.5
      do{
        const step=preparation.next()
        if(step.done){burn=step.value;break}
      }while(performance.now()<deadline || seconds>5.85)
    }
    const t=seconds/1.31
    const penTime=clamp((t-.16)/4.55)*4.55
    const head=trace(penTime)
    const pull=smooth((seconds-2.92)/3.42)
    const close=Math.min(h*.92,w*1.1)/(scale*700)
    const zoom=Math.pow(close,1-pull)
    // One continuous dolly across the page. Pen movement never drives camera rotation.
    const lift=smooth(seconds/6.0)
    const incline=1-lift
    const yaw=(-13+22*smooth(seconds/4.2))*incline
    const tilt=36*incline
    const margin=1+.82*incline
    sheet.style.transform=incline>0
      ? 'perspective('+Math.max(w,h)*2.3+'px) rotateX('+tilt+'deg) rotateY('+yaw+'deg) scale('+margin+')'
      : 'none'
    const offset=lerp(100,letters[4].x+280,clamp(t/4.85))
    const glideY=370+52*(1-smooth(seconds/1.8))-20*lift
    const settle=smooth((seconds-4.05)/2.24)
    const centerX=lerp(offset,w/(2*scale)-first,settle)
    const centerY=glideY+(h*.5-baseline+350*scale)*settle/(scale*zoom)
    const unit=scale*zoom/margin
    ctx.setTransform(sheet.width/w,0,0,sheet.height/h,0,0)
    ctx.clearRect(0,0,w,h)
    ctx.save()
    ctx.translate(w/2,h/2)
    ctx.scale(unit,unit)
    ctx.translate(-centerX,-centerY)
    ctx.fillStyle=paper
    const halfW=w/unit*.51,halfH=h/unit*.51
    ctx.fillRect(centerX-halfW,centerY-halfH,halfW*2,halfH*2)
    write(head)
    if(t<4.92)blaze(t-.16,head,zoom)
    ctx.restore()
    flare(w*.49,h*.44,Math.hypot(w,h)*.65,[[0,'#fffcef00'],[.5,'#eebc6305'],[1,'#75481130']])
    if(seconds>ignitionTime){
      root.classList.remove('writing')
      root.classList.add('burning')
      burn(clamp((seconds-ignitionTime)/burnSeconds))
    }
    requestAnimationFrame(frame)
  }
  document.fonts.load('400 100px Cinzel').then(()=>{
    if(ended)return
    layout()
    requestAnimationFrame(frame)
  }).catch(finish)
})()
