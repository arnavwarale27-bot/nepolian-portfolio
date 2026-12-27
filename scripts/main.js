const find = selector => document.querySelector(selector)
const stage = find('.stage')
const home = find('#home')
const nav = find('nav')
const menuButton = find('#menu')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const paper = [...document.querySelectorAll('.paper')]
const originSection = find('#origin')
const topBar = find('header')
const scrollLink = find('.scroll')

function updateScene() {
  const progress = reduced.matches ? 0 : Math.min(1, Math.max(0, scrollY / (home.offsetHeight - stage.offsetHeight)))
  const ink = nav.hidden && (reduced.matches || progress > .88) && paper.some(el => {
    const box = el.getBoundingClientRect()
    return box.top < 65 && box.bottom > 65
  })
  const reveal = reduced.matches ? 1 : Math.min(1, Math.max(0, (progress - .48) / .52))
  stage.style.setProperty('--p', progress)
  scrollLink.style.pointerEvents = progress > .2 ? 'none' : ''
  topBar.classList.toggle('ink',ink)
  originSection.style.setProperty('--reveal', reveal)
  originSection.classList.toggle('visible', reveal > .65)
}
addEventListener('scroll', updateScene, {passive:true})
addEventListener('resize', updateScene)
reduced.addEventListener('change', updateScene)
updateScene()

function toggleMenu(open) {
  nav.hidden = !open
  menuButton.setAttribute('aria-expanded',open)
  find('#menu span').textContent = open ? 'Close' : 'Menu'
  find('main').inert = open
  document.body.style.overflow = open ? 'hidden' : ''
  updateScene()
}
menuButton.onclick = () => toggleMenu(nav.hidden)
document.querySelectorAll('nav a').forEach(link => link.onclick = () => toggleMenu(false))
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !nav.hidden) {
    toggleMenu(false)
    menuButton.focus()
  }
})

const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',timeStyle:'medium'})
function tick(){find('time').textContent = clock.format(new Date())+' IST'}
tick()
setInterval(tick,1000)

// Both chapter tracks and the intro effects share one sound switch.
async function loadTrack(ctx,url){
  const response = await fetch(url)
  if(!response.ok) throw new Error('Audio unavailable: '+url)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

function playTrack(ctx,buffer,offset=0){
  const track = ctx.createBufferSource()
  const volume = ctx.createGain()
  track.buffer = buffer
  track.connect(volume).connect(ctx.destination)
  const start = ctx.currentTime
  volume.gain.setValueAtTime(0,start)
  track.start(start,offset)
  return {track,level:volume.gain,start,offset}
}

let audio, openingBuffer, openingTrack
function playOpeningTrack(){
  if(!openingBuffer || openingTrack || find('#museum').open) return
  openingTrack=playTrack(audio,openingBuffer)
  const {start,level}=openingTrack
  // The vocals enter about 6 dB louder than the instrumental.
  level.linearRampToValueAtTime(.19,start+.35)
  level.setValueAtTime(.19,start+8.25)
  level.linearRampToValueAtTime(.095,start+9.1)
  level.setValueAtTime(.095,start+openingBuffer.duration-1.8)
  level.linearRampToValueAtTime(0,start+openingBuffer.duration)
  // Reapply the fades and vocal balance on each pass through the short reel.
  openingTrack.track.onended=()=>{
    openingTrack=null
    playOpeningTrack()
  }
}

function fadeOpeningTrack(){
  if(!openingTrack) return
  const now=audio.currentTime
  const {track,level}=openingTrack
  track.onended=null
  const current=level.value
  level.cancelScheduledValues(now)
  level.setValueAtTime(current,now)
  level.linearRampToValueAtTime(0,now+.12)
  track.stop(now+.12)
  openingTrack=null
}

function createAudio(){
  const ctx = new AudioContext()
  loadTrack(ctx,'assets/audio/reel-intro.mp3').then(buffer=>{
    openingBuffer=buffer
    playOpeningTrack()
  }).catch(error=>console.warn('Opening track skipped',error))
  return ctx
}
const sound = find('#sound')
const roomSound = find('#room-sound')
let muted=false
function displaySound(){
  const playing=!muted && audio.state==='running'
  const label=muted ? 'Sound off' : playing ? 'Sound on' : 'Enable sound'
  sound.setAttribute('aria-pressed',playing)
  roomSound.setAttribute('aria-pressed',playing)
  find('#status').textContent=roomSound.textContent=label
}
function startSound(event){
  if(muted || sound.contains(event?.target ?? null) || roomSound.contains(event?.target ?? null)) return
  if(!audio){
    audio=createAudio()
    audio.addEventListener('statechange',displaySound)
    displaySound()
  }
  if(audio.state !== 'running') audio.resume().catch(() => {})
}
sound.onclick = roomSound.onclick = () => {
  // A blocked autoplay attempt is different from an intentional mute.
  muted=!muted && audio.state==='running'
  if(muted) audio.suspend()
  else startSound()
  displaySound()
}
for(const type of ['pointerdown','touchend','keydown','click']) {
  window.addEventListener(type,startSound,{passive:true})
}
startSound()

const canvas = find('#embers')
const brush = canvas.getContext('2d')
let look=0, targetLook=0
function centerCamera(){ targetLook=0 }
window.addEventListener('pointermove', event => {
  if(document.documentElement.classList.contains('opening') || event.pointerType !== 'mouse' || !nav.hidden || scrollY >= stage.clientHeight) return
  targetLook = Math.max(-1, Math.min(1, event.clientX / innerWidth * 2 - 1))
})
document.documentElement.addEventListener('pointerleave',centerCamera)
window.addEventListener('blur',centerCamera)
reduced.addEventListener('change',centerCamera)
// Fire locations are in the original painting's coordinate system.
const fire = find('#fires').getContext('2d')
const hearths = [
  [107,689,11],[190,705,20],[285,716,10],[425,717,9],
  [540,698,8],[627,711,10],[885,700,13],[953,695,17],
  [1116,679,10],[1228,662,13],[1410,645,24],[1444,646,9],[1555,639,11]
]
function sprite(stops){
  const tile = document.createElement('canvas')
  tile.width=tile.height=96
  const ctx=tile.getContext('2d')
  const gradient=ctx.createRadialGradient(48,48,0,48,48,48)
  stops.forEach(([pos,color])=>gradient.addColorStop(pos,color))
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,96,96)
  return tile
}
const glow=sprite([[0,'#ffbd4d'],[.26,'#ff6505aa'],[1,'#ff350000']])

const smoke=sprite([[0,'#c9aa8a'],[1,'#b1a49100']])
// Animate a rising, turbulent temperature field on small reusable tiles.
const noiseGrid = Float32Array.from({length:65536},()=>Math.random())
function noise(x,y){
  const i=Math.floor(x), j=Math.floor(y)
  const a=x-i,b=y-j
  const k=(j&255)*256+(i&255)
  return (noiseGrid[k]*(1-a)+noiseGrid[(k+1)&65535]*a)*(1-b)
    +(noiseGrid[(k+256)&65535]*(1-a)+noiseGrid[(k+257)&65535]*a)*b
}
function makePlume(){
  const tile=document.createElement('canvas')
  tile.width=96
  tile.height=96
  const context=tile.getContext('2d')
  const pixels=context.createImageData(96,96)
  return function(t){
    const data=pixels.data
    for(let y=0;y<96;y++){
      const h=1-y/96
      const rise=5*h-t*4
      const wind=h*(.22+.16*Math.sin(t*3-h*7))
      for(let x=0;x<96;x++){
        const u=x/48-1-wind
        const turbulence=noise(4*u+31,rise)+.52*noise(10*u,2*rise)+.22*noise(23*u,4*rise)
        const heat=1.06-1.55*h-1.27*Math.abs(u)+(.46+h*.45)*(turbulence-.86)
        const k=(y*96+x)*4
        data[k]=255
        data[k+1]=39+heat*312
        data[k+2]=Math.max(0,heat-.47)*350
        data[k+3]=Math.min(1,(1-h)*9)*Math.min(1,(heat+.17)*4)*238
      }
    }
    context.putImageData(pixels,0,0)
    return tile
  }
}
const plumes=Array.from({length:4},makePlume)
function drawFires(t){
  fire.clearRect(0,0,1672,941)
  const frames=plumes.map((render,i)=>render(t+31*i))
  hearths.forEach(([cx,cy,r],index)=>{
    const time=t+cx
    const pulse=.88+.12*Math.sin(time*7)+.08*Math.sin(time*17)
    for(let i=0;i<28;i++){
      const age=(i/28+time*.18)%1
      const size=r*(.55+age*2.4)
      const px=cx+r*age*(3.4+Math.sin(time*1.3-6*age)+.85*Math.sin(i))
      const py=cy-r*(1.1+age*6.5)
      fire.globalAlpha=.125*Math.sin(age*Math.PI)
      fire.drawImage(smoke,px-size,py-size,size*2,size*2)
    }
    fire.globalAlpha=.92*pulse
    fire.drawImage(glow,cx-r*4,cy-r*4.2,r*8,r*6.3)
    fire.globalAlpha=.93
    fire.drawImage(frames[index%4],cx-r*1.7,cy-r*3.3*pulse,r*3.4,r*3.3*pulse)
    for(let i=0;i<16;i++){
      const age=(time*(.48+.12*Math.cos(i))+i*.618)%1
      const px=cx+r*(Math.sin(i*14)*.76+age*(1.6+.6*Math.sin(time*4+i)))
      const py=cy-r*age*(3.6+Math.sin(i))
      fire.globalAlpha=1-age
      fire.fillStyle='#ffb343'
      fire.fillRect(px,py,1.5,2.8)
    }
  })
  return frames
}
const sparks=Array.from({length:195},()=>({
  u:Math.random(),phase:Math.random(),speed:.11+Math.random()*.19,
  size:.45+Math.random()**3*2.15
}))
function drawSparks(t,frames){
  const {width,height}=canvas
  brush.clearRect(0,0,width,height)
  // Close fires at the edges remain visible when portrait screens crop the valley.
  const reach=Math.min(width*.155,height*.16)
  for(const [index,edge] of [0,width].entries()){
    const heightPx=reach*(1.55+.14*Math.sin(t*4+index))
    brush.globalAlpha=.50
    brush.drawImage(glow,edge-2*reach,height-heightPx,4*reach,2*heightPx)
    brush.globalAlpha=.75
    brush.drawImage(frames[index],edge-reach,height-heightPx+reach*.12,reach*2,heightPx)
  }
  for(const {u,phase,speed,size} of sparks){
    const age=(phase+t*speed)%1
    const px=(u*1.28-.22)*width-look*width*(.045+.025*size)+age*115+Math.sin(age*9+phase*70)*22
    const py=height*(1.03-age*(.34+u*.25+phase*.26))
    brush.globalAlpha=Math.sin(age*Math.PI)*(.68+.29*Math.sin(t*8+u*100))
    brush.drawImage(glow,px-size*4,py-size*4,size*8,size*8)
    brush.fillStyle='#ffb453'
    brush.beginPath()
    brush.ellipse(px,py,size*.46,size*1.9,-.48+.5*Math.sin(t*3+u*24),0,Math.PI*2)
    brush.fill()
  }
}
let lastFrame=-100, lastCamera=0, heroFrame
function scheduleHero(){
  if(!heroFrame && !reduced.matches && nav.hidden && scrollY<=innerHeight &&
     !document.documentElement.classList.contains('writing')){
    heroFrame=requestAnimationFrame(paint)
  }
}
function paint(ms){
  heroFrame=0
  scheduleHero()
  if(!heroFrame) return
  // Interpolate at display refresh rate, independently of the fire simulation.
  const elapsed=Math.min(50,ms-lastCamera)
  lastCamera=ms
  if(look!==targetLook){
    look+=(targetLook-look)*(1-Math.exp(-elapsed/145))
    if(Math.abs(targetLook-look)<.0002) look=targetLook
    stage.style.setProperty('--look',look)
  }
  if(ms-lastFrame<30) return
  lastFrame=ms
  if(canvas.width!==canvas.clientWidth || canvas.height!==canvas.clientHeight){
    canvas.width=canvas.clientWidth
    canvas.height=canvas.clientHeight
  }
  const frames=drawFires(ms/1000)
  drawSparks(ms/1000,frames)
}
// Wake the battlefield only when it can be seen again.
new MutationObserver(scheduleHero).observe(document.documentElement,{attributeFilter:['class']})
new MutationObserver(scheduleHero).observe(nav,{attributeFilter:['hidden']})
addEventListener('scroll',scheduleHero,{passive:true})
addEventListener('resize',scheduleHero)
reduced.addEventListener('change',scheduleHero)
scheduleHero()
