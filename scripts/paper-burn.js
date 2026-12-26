// Build a time-of-ignition map as the pen writes. Each point on the paper
// permanently changes from ivory to scorched fibre to char to open air.
function* preparePaperBurn(ctx, width, height, tipX, tipY, seconds) {
  const clamp = v => Math.max(0, Math.min(1, v))
  const ease = v => clamp(v) ** 2 * (3 - 2 * clamp(v))
  const mix = (a,b,t) => a + t*(b-a)
  const ratio = Math.min(ctx.canvas.width / width, 1320 / Math.max(width,height))
  const nx = Math.ceil(width*ratio), ny = Math.ceil(height*ratio)
  const side = Math.max(nx,ny)
  const unit = Math.min(nx,ny) / 760
  const count = nx*ny
  const layer = (w,h) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const context = canvas.getContext('2d')
    return {canvas, context, pixels:context.createImageData(w,h)}
  }
  const holes = layer(nx,ny), rim = layer(nx,ny)
  const arrival = new Float32Array(count)
  const fuel = new Float32Array(count)
  const thickness = new Float32Array(count)

  // Stable, multi-scale fibres. A resize reuses the same grain and burn paths.
  let seed = 7139
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const tile = Float32Array.from({length:65536},()=>random()-.5)
  function sample(x,y){
    const u=Math.floor(x), v=Math.floor(y)
    const a=ease(x-u), b=ease(y-v)
    const i=(u+256*v)&65535
    return mix(mix(tile[i],tile[(i+1)&65535],a),
               mix(tile[(i+256)&65535],tile[(i+257)&65535],a),b)
  }

  // Fire first catches the V, runs across the lettering, then spreads through
  // the rest of the sheet. A few thin patches ignite just ahead of the edge.
  const ox=tipX*ratio, oy=tipY*ratio
  let last=0
  for(let i=0;i<count;i++){
    if(i%6000===5999)yield
    const x=i%nx, y=(i/nx)|0
    const u=(x-ox)/side, v=(y-oy)/side
    const r=Math.hypot(u,v)
    const warp=ease(r*9)
    const a=u+.16*warp*sample(4*u+45,5*v)
    const b=v+.11*warp*sample(6*u,4*v+14)
    const fast=Math.min(0,Math.max(a,-.76*nx/side))
    const route=Math.hypot(a-fast,b+fast*.17)-fast*.69
    const d=Math.min(Math.hypot(a,b),route)
    let rough=0
    for(let n=9;n<1800;n*=2.25){
      rough+=sample((u+b*.14)*n,v*n)*1.28/n
    }
    const fine=sample(x*.26,y*.36)
    const pulp=sample(x*.05,y*.09)+fine*.44+sample(x*.5,y*.8)*.28
    const distance=d+rough*ease(r*22)+pulp*.004*ease(r*60)
    arrival[i]=Math.max(0,distance)*side
    last=Math.max(last,arrival[i])
    fuel[i]=clamp(.49+.58*pulp+.59*sample(x*.017+71,y*.026))
    thickness[i]=1/(unit*(.58+fuel[i]*.88))
  }

  // Coarser grid for the air. Lift heat away from freshly ignited fibres,
  // advect it through moving eddies and cool it until each tongue dies out.
  const fw=Math.ceil(nx/3),fh=Math.ceil(ny/3)
  const fire=layer(fw,fh)
  const cells=fw*fh
  let previous=new Float32Array(cells),next=new Float32Array(cells)
  const flames=fire.pixels.data
  const gusts=new Float32Array(256*256)
  for(let i=0;i<gusts.length;i++){
    if(i%8192===8191)yield
    const x=i&255,y=i>>8
    gusts[i]=sample(x/12,y/16)+.53*sample(x/5,y/6)+.25*sample(x/2,y/3)
  }
  const at=(x,y)=>gusts[((y&255)<<8)|(x&255)]
  function convection(t,front,dt,fade){
    const drift=t*fh*1.4
    const rise=Math.min(fh,fw)*.98*dt
    const cooling=Math.exp(-dt*6.1)
    for(let y=0,k=0;y<fh;y++){
      for(let x=0;x<fw;x++,k++){
        const i=y*3*nx+x*3
        const age=front-arrival[i]
        const gust=at(x,y+drift)
        const px=x-rise*(.08+gust*.68)
        const py=y+rise*(.92+at(x+56,y+drift)*.58)
        const ix=Math.floor(px),iy=Math.floor(py),p=iy*fw+ix
        let hot=0
        if(ix>=0 && ix<fw-1 && iy>=0 && iy<fh-1){
          hot=mix(mix(previous[p],previous[p+1],px-ix),
                  mix(previous[p+fw],previous[p+fw+1],px-ix),py-iy)
        }
        // Diffusion between neighbouring cells keeps the rising heat continuous
        // even when the burn advances several rows during one frame.
        if(k>=fw && k<cells-fw){
          hot=.72*hot+.14*(previous[k]+previous[k+fw])
        }
        hot=hot*cooling-dt*(.85+at(x+14,y+drift)*1.3)
        if(age>=0 && age<side*.037){
          const ignition=(.28+fuel[i]*.88+gust*.65)*(1-age/(side*.037))
          hot=Math.max(hot,ignition)
        }
        next[k]=Math.max(0,hot)
        const j=k*4
        const intensity=hot+.17*gust
        if(intensity<.095 || hot<=0){flames[j+3]=0;continue}
        flames[j]=255
        flames[j+1]=18+intensity*206
        flames[j+2]=5+Math.max(0,intensity-.77)*410
        flames[j+3]=fade*246*ease((intensity-.095)/.69)
      }
    }
    const swap=previous
    previous=next
    next=swap
    fire.context.putImageData(fire.pixels,0,0)
  }

  // Smoke and flakes are released at the same time and place as their fuel.
  const motes=Array.from({length:Math.round(1150*nx*ny/(side*side))},()=>{
    const i=Math.floor(random()*count)
    return {x:i%nx,y:(i/nx)|0,time:arrival[i],lift:random(),size:random(),
            phase:random()*Math.PI*2,kind:random()}
  })
  const puff=layer(96,96)
  const gradient=puff.context.createRadialGradient(48,48,0,48,48,48)
  gradient.addColorStop(0,'#9a9287aa')
  gradient.addColorStop(.48,'#7f797355')
  gradient.addColorStop(1,'#675e5300')
  puff.context.fillStyle=gradient
  puff.context.fillRect(0,0,96,96)
  // Local reflected light next to the new flame, fading to soot higher up.
  const glint=layer(48,48)
  const glow=glint.context.createRadialGradient(24,24,0,24,24,24)
  glow.addColorStop(0,'#fff1b0')
  glow.addColorStop(.16,'#ffb142da')
  glow.addColorStop(.48,'#ff600054')
  glow.addColorStop(1,'#ff460000')
  glint.context.fillStyle=glow
  glint.context.fillRect(0,0,48,48)
  function debris(front,fade){
    ctx.save()
    ctx.scale(width/nx,height/ny)
    for(const m of motes){
      const t=(front-m.time)/side
      if(t<0 || t>.23) continue
      const f=t/.23
      const x=m.x+t*side*(.13+.22*Math.sin(m.phase+f*4))
      const y=m.y-t*side*(.54+m.lift*.8)
      const light=fade*Math.sin(f*Math.PI)
      if(m.kind<.34){
        const r=(12+f*105)*unit*(1+m.size)
        ctx.globalAlpha=light*.21
        ctx.drawImage(puff.canvas,x-r,y-r,r*2,r*2)
      }else{
        const r=(1.4+3.6*m.size)*unit
        const turn=m.phase+f*12
        ctx.globalAlpha=light
        if(m.kind<.68){
          const radius=r*(3.25+1.4*Math.cos(turn))
          ctx.drawImage(glint.canvas,x-radius,y-radius,radius*2,radius*2)
        }
        ctx.fillStyle=m.kind>.77?'#302015':f<.46?'#fff6b2':'#ff7b23'
        ctx.beginPath()
        ctx.moveTo(x,y)
        ctx.lineTo(x+r*Math.sin(turn),y-r*1.9)
        ctx.lineTo(x+r*Math.cos(turn)*1.1,y+r)
        ctx.closePath()
        ctx.fill()
      }
    }
    ctx.restore()
  }

  let previousT=0
  return progress=>{
    const dt=Math.min(.045,(progress-previousT)*seconds)
    previousT=progress
    // Small ember at first, then a faster spread through the drier paper.
    const front=mix(-side*.012,last+side*.022,progress*(.44+.56*progress))
    const fade=ease((1-progress)*11)
    const edge=rim.pixels.data,mask=holes.pixels.data
    for(let i=0,j=0;i<count;i++,j+=4){
      const d=(arrival[i]-front)*thickness[i]
      mask[j+3]=255*clamp(.5-d)
      if(d < -18 || d>39){edge[j+3]=0;continue}
      const f=fuel[i]
      if(d<0){
        // Light spilling onto the exposed scene, brightest in the fragile fibres.
        edge[j]=255
        edge[j+1]=70+175*ease(1+d/3)*f
        edge[j+2]=10+80*ease(1+d/2)*f
        edge[j+3]=255*(.41+.65*f)/(1-d*.33)
      }else if(d<9){
        const ember=ease(1-d/(2.2+f*5.2))*(.6+f)
        const ash=ease((.41-f)*4)
        edge[j]=24+ash*102+ember*354
        edge[j+1]=11+ash*97+ember*143
        edge[j+2]=6+ash*85+ember*28
        edge[j+3]=255
      }else{
        const scorch=(d-9)/30
        edge[j]=32+240*ease(scorch*1.9)+f*34
        edge[j+1]=14+122*ease(scorch*1.65)+f*19
        edge[j+2]=6+scorch*30
        edge[j+3]=255*(1-ease(scorch))
      }
    }
    holes.context.putImageData(holes.pixels,0,0)
    rim.context.putImageData(rim.pixels,0,0)
    convection(progress,front,dt,fade)
    ctx.save()
    ctx.globalCompositeOperation='destination-out'
    ctx.drawImage(holes.canvas,0,0,width,height)
    ctx.globalCompositeOperation='source-over'
    ctx.drawImage(rim.canvas,0,0,width,height)
    ctx.drawImage(fire.canvas,0,0,width,height)
    debris(front,fade)
    ctx.restore()
  }
}
