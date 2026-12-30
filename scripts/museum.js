// Place each wall one apothem from the camera.
;(() => {
  const museum = find('#museum')
  const view = find('.panorama')
  const room = find('.rotunda')
  const walls = [...room.querySelectorAll('.wall')]
  const index = find('#wall-index')
  const inspection = find('#inspection')
  const enter = find('#enter-museum')
  const last = walls.length - 1
  const step = 360 / walls.length
  const wrap = i => (i % walls.length + walls.length) % walls.length
  let yaw=0, goal=0, active=-1, frameId, lastTime
  let gesture=null, dragged=false, wheelDelay, arrivalTimer

  // Warm the previews as the visitor approaches the museum, before the dialog opens.
  function loadPreviews(){
    room.querySelectorAll('img[loading="lazy"]').forEach(img=>{
      img.fetchPriority=walls[0].contains(img)?'high':'low'
      img.loading='eager'
    })
  }
  const approach=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return
    loadPreviews()
    approach.disconnect()
  },{rootMargin:'100% 0px'})
  approach.observe(find('#honours'))

  // The museum track has its own source, routed through the site's sound switch.
  let soundtrack, cue
  async function playMuseum(){
    if(!audio)return
    try{
      soundtrack ??= loadTrack(audio,'assets/audio/honours.mp3')
      const buffer=await soundtrack
      if(!museum.open || cue || museum.classList.contains('leaving'))return
      cue=playTrack(audio,buffer)
      const {start,level}=cue
      level.linearRampToValueAtTime(.18,start+.38)
      level.setValueAtTime(.18,start+buffer.duration-1.05)
      level.linearRampToValueAtTime(0,start+buffer.duration)
    }catch(error){
      soundtrack=null
      console.warn('Museum audio unavailable',error)
    }
  }
  function resize(){
    const radius=view.clientWidth/(2*Math.tan(Math.PI/walls.length))
    view.style.setProperty('--focal',radius+'px')
  }
  function draw(){
    room.style.setProperty('--turn',yaw+'deg')
    const next=wrap(Math.round(yaw/step))
    if(active===next)return
    active=next
    const movingFocus=room.contains(document.activeElement)
    walls.forEach((wall,i)=>{
      wall.inert=i!==active
      if(i===active)index.children[i].setAttribute('aria-current','true')
      else index.children[i].removeAttribute('aria-current')
    })
    if(movingFocus)walls[active].querySelector('button').focus({preventScroll:true})
    find('#to-gate').firstChild.textContent=active===last?'Exit museum ':'Find exit '
    find('#art-hint').textContent=active===last?'Select the gate to leave':'Select an exhibit for details'
  }
  function rotate(now){
    frameId=0
    const delta=Math.min(50,now-lastTime)
    lastTime=now
    yaw+=(goal-yaw)*(1-Math.exp(-delta/114))
    if(Math.abs(yaw-goal)<.035)yaw=goal
    draw()
    if(yaw!==goal)frameId=requestAnimationFrame(rotate)
  }
  function turn(angle){
    goal=angle
    if(reduced.matches){
      cancelAnimationFrame(frameId)
      frameId=0
      yaw=goal
      draw()
    }else if(!frameId){
      lastTime=performance.now()
      frameId=requestAnimationFrame(rotate)
    }
  }
  function goTo(i){
    const distance=wrap(i-Math.round(goal/step))
    turn((Math.round(goal/step)+(distance>walls.length/2?distance-walls.length:distance))*step)
  }
  function advance(direction){
    turn((Math.round(goal/step)+direction)*step)
  }
  walls.forEach((wall,i)=>{
    const title=wall.getAttribute('aria-label')
    wall.style.setProperty('--azimuth',-i*step+'deg')
    const tab=document.createElement('button')
    tab.textContent=['I','II','III','◎'][i]
    tab.setAttribute('aria-label',title?'View '+title:'View exit gate')
    tab.onclick=()=>goTo(i)
    index.append(tab)
    wall.onclick=e=>{
      const exhibit=e.target.closest('button')
      if(!exhibit)return
      if(dragged && e.detail)return
      if(i!==active || Math.abs(yaw-goal)>3){goTo(i);return}
      if(i===last){leave();return}
      const closeUp=find('.close-up')
      closeUp.replaceChildren(exhibit.querySelector('.plaque').cloneNode(true))
      const image=exhibit.querySelector('img')?.cloneNode()
      if(image){
        image.loading='eager'
        image.alt=exhibit.querySelector('strong').textContent
        const full=document.createElement('a')
        full.href=image.dataset.full
        full.target='_blank'
        full.rel='noopener'
        full.title='Open full-size document'
        full.append(image)
        closeUp.prepend(full)
        // Leave the preview visible until the selected original is decoded.
        const original=new Image()
        original.alt=image.alt
        original.fetchPriority='high'
        original.src=full.href
        original.decode().then(()=>{
          if(full.isConnected && inspection.open)image.replaceWith(original)
        }).catch(()=>{ /* Keep the preview if the original cannot load. */ })
      }
      inspection.showModal()
    }
  })
  find('#back-to-room').onclick=()=>inspection.close()
  find('#turn-left').onclick=()=>advance(-1)
  find('#turn-right').onclick=()=>advance(1)
  find('#to-gate').onclick=()=>{if(active===last)leave();else goTo(last)}
  museum.addEventListener('keydown',event=>{
    if(inspection.open || museum.classList.contains('leaving'))return
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault()
      advance(event.key==='ArrowLeft'?-1:1)
    }
  })
  view.addEventListener('wheel',event=>{
    event.preventDefault()
    const delta=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY
    if(Math.abs(delta)<3 || gesture || wheelDelay)return
    advance(Math.sign(delta))
    wheelDelay=setTimeout(()=>{wheelDelay=null},430)
  },{passive:false})
  view.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    dragged=false
    gesture={x:e.clientX,angle:yaw,id:e.pointerId}
  }
  view.onpointermove=e=>{
    if(gesture?.id!==e.pointerId)return
    const dx=gesture.x-e.clientX
    if(!dragged && Math.abs(dx)<5)return
    dragged=true
    view.setPointerCapture(e.pointerId)
    cancelAnimationFrame(frameId)
    frameId=0
    const sensitivity=step/Math.min(view.clientWidth*.63,view.clientHeight*.84)
    yaw=goal=gesture.angle+dx*sensitivity
    draw()
  }
  function release(e){
    if(e.pointerId!==gesture?.id)return
    gesture=null
    if(dragged)turn(Math.round(yaw/step)*step)
  }
  view.onpointerup=release
  view.onpointercancel=release
  // Touch capture can transfer from the exhibit to the panorama mid-swipe.
  view.onlostpointercapture=e=>{if(e.target===view)release(e)}
  window.addEventListener('pointerup',release)
  window.addEventListener('resize',()=>{if(museum.open)resize()})
  enter.onclick=()=>{
    if(museum.open)return
    yaw=goal=0
    active=-1
    dragged=false
    loadPreviews()
    fadeOpeningTrack()
    museum.showModal()
    resize()
    draw()
    playMuseum()
    if(!reduced.matches){
      museum.classList.add('entering')
      arrivalTimer=setTimeout(()=>museum.classList.remove('entering'),1510)
    }
  }
  function leave(){
    if(museum.classList.contains('leaving'))return
    clearTimeout(arrivalTimer)
    museum.classList.remove('entering')
    museum.classList.add('leaving')
    const delay=reduced.matches?0:580
    if(cue && audio.state==='running'){
      const now=audio.currentTime
      const current=cue.level.value
      cue.level.cancelScheduledValues(now)
      cue.level.setValueAtTime(current,now)
      cue.level.linearRampToValueAtTime(0,now+delay/1000)
    }
    setTimeout(()=>{
      cancelAnimationFrame(frameId)
      frameId=0
      gesture=null
      cue?.track.stop()
      cue=null
      museum.close()
      museum.classList.remove('leaving')
      playOpeningTrack()
      enter.focus({preventScroll:true})
    },delay)
  }
  museum.oncancel=e=>{if(e.target===museum){e.preventDefault();leave()}}
})()
