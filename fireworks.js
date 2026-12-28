// The Big 2027!
const $ = s => document.querySelector(s)
const palette = ['#ff805b','#ffd58a','#acbaff','#ffdca0','#fb91b3','#80e1da']
const pick = () => random(palette)
let ctx, town, horizon, scaleUnit, sky, time = 0, next = 0, count = 10
let sparks = [], shells = [], flashes = [], strokePath, stopped = false
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

function setup(){
  pixelDensity(1)
  sky = createCanvas(innerWidth, innerHeight-$('footer').offsetHeight).elt
  sky.setAttribute('aria-label','Fireworks over a waterfront town. Space for finale, R to replay.')
  ctx = drawingContext
  landscape()
  controls()
  replayShow()
  if(reduced) togglePause()
}

function windowResized(){
  resizeCanvas(innerWidth, Math.max(1,innerHeight-$('footer').offsetHeight))
  landscape()
  strokePath = null
  if(stopped) redraw()
}

function landscape(){
  horizon = floor(height*.82)
  scaleUnit = min(height,width*1.3)
  town = document.createElement('canvas')
  town.width = width
  town.height = height
  const c = town.getContext('2d')
  randomSeed(27)
  const skyFill = c.createLinearGradient(0,0,0,horizon)
  ;['#070a1d','#101736','#242749','#583852','#d07556'].forEach((col,i)=>
    skyFill.addColorStop([0,.38,.71,.9,1][i],col))
  c.fillStyle = skyFill
  c.fillRect(0,0,width,height)
  for(let i=0;i<width*height/1600;i++){
    c.fillStyle = 'rgba(255,239,207,'+random(.1,.68)+')'
    const r = random(.4,1.6)
    c.fillRect(random(width),random(horizon),r,r)
  }
  // Two ridges behind the roofs.
  for(let j=0;j<2;j++){
    c.fillStyle = ['#34243a','#1b192e'][j]
    for(let x=0;x<width;x++){
      const h = scaleUnit*(.088-.033*j+.025*sin(x/93+j)+.014*sin(x/40+4*j)+random(.005))
      c.fillRect(x,horizon-h,1,h+1)
    }
  }
  const u = constrain(scaleUnit/660,.58,1.65)
  c.translate(0,horizon)
  c.scale(u,u)
  function roof(x,y,w,h){
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(x+w*.5,y-h)
    c.lineTo(x+w,y)
    c.fill()
  }
  for(let x=-10;x<width/u;){
    const w = random(10,33), y = -random(12,48)
    c.fillStyle = random(['#0a0e1f','#111125','#141327'])
    c.fillRect(x,y,w+1,-y)
    if(random()<.68) roof(x-1,y+1,w+2,w*.36)
    if(random()<.4) c.fillRect(x+3,y-9,3,10)
    for(let a=x+3;a<x+w-2;a+=5){
      for(let b=y+4;b<-3;b+=7){
        if(random()<.72) continue
        c.fillStyle = random(['#ffcb84','#af674f','#774554'])
        c.fillRect(a,b,1.8,3)
      }
    }
    x+=w
  }
  const x = width*.76/u
  c.fillStyle = '#090d1d'
  c.fillRect(x-12,-85,24,85)
  c.fillRect(x-15,-87,30,4)
  roof(x-15,-87,30,43)
  c.fillRect(x-.6,-140,1.2,18)
  c.fillStyle = '#ffce82'
  c.beginPath()
  c.arc(x,-72,7,0,TWO_PI)
  c.fill()
  c.fillStyle = '#291c2b'
  c.fillRect(x-.6,-78,1.2,7)
  c.fillRect(x-2,-76,1,5)
  c.resetTransform()
  c.fillStyle = '#080b18'
  c.fillRect(0,horizon,width,height-horizon)
  c.globalAlpha = .57
  for(let y=1;y<height-horizon;y++){
    c.drawImage(town,0,horizon-y, width,1, random(-1,1)*(2+y*.08),horizon+y,width,1)
  }
  c.globalAlpha = 1
  for(let i=0;i<width*2;i++){
    c.fillStyle = random(['#090c1b99','#73567833','#080b18aa'])
    c.fillRect(random(width),random(horizon,height),random(3,35),1)
  }
  const grain = c.getImageData(0,0,width,height)
  for(let i=0;i<grain.data.length;i+=4){
    const n = random(-5,5)
    for(let j=0;j<3;j++) grain.data[i+j]+=n
  }
  c.putImageData(grain,0,0)
  randomSeed(Date.now())
}

function lineOfLight(x,y,a,b,color,size,alpha){
  ctx.globalAlpha = constrain(alpha,0,1)
  ctx.strokeStyle = color
  ctx.lineWidth = size
  ctx.beginPath()
  ctx.moveTo(x,y)
  ctx.lineTo(a,b)
  ctx.stroke()
}

function particle(x,y,vx,vy,color,life,g=85,drag=1.45){
  sparks.push({x,y,vx,vy,color,life,g,drag,age:0,phase:random(6.28)})
}

function burst(x,y,color,power=1,kind=floor(random(5))){
  const radius = scaleUnit*.19*power
  flashes.push({x,y,color,radius,age:0})
  const n = floor(145*power)
  const tilt = random(-1,1)
  for(let i=0;i<n;i++){
    let a = i*TWO_PI/n, r = sqrt(1-sq(random(-1,1)))
    if(kind===1) r = random(.98,1.02)
    if(kind===2) r = .25+.75*i/n, a*=4
    let vx = r*cos(a), vy = r*sin(a)
    if(kind===3 && i%2) vy*=.19, vy+=tilt*vx, vx*=1.3
    const willow = kind===4
    const speed = radius*(willow?1.45:2.16)
    particle(x,y,vx*speed,vy*speed,willow?'#ffc16a':i%6?color:'#fff4ca',
      random(.94,1.72)*(willow?1.67:1),scaleUnit*(willow?.22:.13))
  }
}

function launch(x,y,action,delay=0,duration=.85){
  shells.push({x,y,start:x+random(-.1,.1)*width,action,age:-delay,duration})
}

function fly(s,dt){
  s.age+=dt
  if(s.age<0) return true
  if(s.age>=s.duration){ s.action(); return false }
  const t = s.age/s.duration
  const x = lerp(s.start,s.x,t), y = lerp(horizon,s.y,1-sq(1-t))
  lineOfLight(x,y,x,y+4,'#fffdd4',2,1)
  for(let i=0;i<3;i++) particle(x,y,random(-10,10),random(8,55),'#ffb659',random(.1,.52))
  return true
}

function glow(f,dt){
  f.age+=dt
  const light = exp(-f.age*3)
  const grad = ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.radius*1.6)
  grad.addColorStop(0,f.color)
  grad.addColorStop(1,f.color+'00')
  ctx.fillStyle = grad
  ctx.globalAlpha = light*.46
  ctx.fillRect(f.x-2*f.radius,f.y-2*f.radius,4*f.radius,4*f.radius)
  for(let i=0;i<60;i++){
    const d = random(height-horizon), x = f.x+randomGaussian()*f.radius*.22
    lineOfLight(x,horizon+d,x+random(3,28),horizon+d,f.color,1.2,random(.5)*sqrt(light))
  }
  return f.age<1.8
}

function drift(p,dt){
  p.age+=dt
  if(p.age>p.life) return false
  const drag = exp(-dt*p.drag)
  p.vx = p.vx*drag + dt*8*sin(time*.8+p.y*.009)
  p.vy = p.vy*drag+p.g*dt
  p.x+=p.vx*dt
  p.y+=p.vy*dt
  if(p.y>horizon) return false
  const alpha = min(1,2*(1-p.age/p.life))*(.78+.22*sin(34*p.age+p.phase))
  const trail = min(.145,p.age)
  const x = p.x-p.vx*trail, y = p.y-p.vy*trail
  lineOfLight(x,y,p.x,p.y,p.color,4,.15*alpha)
  lineOfLight(x,y,p.x,p.y,p.color,1.15,.86*alpha)
  lineOfLight(p.x,p.y,p.x+.5,p.y,'#fff4d8',1.6,alpha)
  return true
}

// Sample the ink of a letter, then give each spark the velocity
// needed to reach its point as the explosion slows down.
function letters(message,x,y,size,color,short=false){
  const mask = document.createElement('canvas')
  const c = mask.getContext('2d')
  const font = 'bold 140px Georgia,serif'
  c.font = font
  mask.width = ceil(c.measureText(message).width)+14
  mask.height = 180
  c.font = font
  c.fillText(message,7,132)
  const w = mask.width, ink = c.getImageData(0,0,w,180).data
  const ratio = min(size/100,width*.88/w)
  const step = max(3,ceil(sqrt(w/14)))
  flashes.push({x,y,color,radius:size,age:0})
  for(let j=0;j<180;j+=step){
    for(let i=0;i<w;i+=step){
      if(ink[4*(i+j*w)+3]>60){
        const dx = (i-w/2+random(-1,1))*ratio
        const dy = (j-84+random(-1,1))*ratio
        if(short) particle(x+dx,y+dy,random(-5,5),random(-6,3),color,random(.55,.97),18)
        else particle(x,y,dx*5.2,dy*5.2,random()<.24?'#fff5bd':color,random(1.9,3.4),26,5)
      }
    }
  }
}

function replayShow(){
  sparks = []; shells = []; flashes = []
  time = 0; next = 1.25; count = 10
  burst(width*.19,height*(width<height?.18:.29),'#ff906a',1.13,0)
  burst(width*.82,height*(width<height?.55:.42),'#ffcd7e',.84,4)
  for(let i=0;i<22;i++) sparks = sparks.filter(p=>drift(p,.016))
  letters('10',width/2,height*.37,scaleUnit*.16,'#ffda99',true)
  if(stopped) togglePause()
}

function grandFinale(){
  count = 0
  next = time+2.4
  const spacing = min(width*.203,height*.19)
  Array.from('2027').forEach((digit,i)=>{
    const x = width/2+(i-1.5)*spacing, y = height*.355
    launch(x,y,()=>letters(digit,x,y,spacing*1.32,'#ffbf72'),0,1)
  })
  for(let i=0;i<10;i++){
    const x = width*(i%2?.86:.14)+random(-.07,.07)*width
    const y = (width<height?random([.16,.58]):random(.15,.58))*height
    launch(x,y,()=>burst(x,y,pick(),.8),.6+i*.2)
  }
}

function draw(){
  const dt = min(deltaTime*.001,.085)
  time+=dt
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1
  ctx.drawImage(town,0,0)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  if(count && time>=11-count){
    count--
    if(count===0) grandFinale()
    else letters(String(count),width/2,height*.37,scaleUnit*.16,'#ffda99',true)
  }
  if(time>=next && count!==1){
    const x = width*(count?random([.2,.8]):random(.13,.87))
    const y = height*(count && width<height?random([.16,.56]):random(.18,.54))
    launch(x,y,()=>burst(x,y,pick(),random(.68,1.18)))
    next = time+random(.7,1.44)
  }
  shells = shells.filter(s=>fly(s,dt))
  flashes = flashes.filter(f=>glow(f,dt))
  if(sparks.length>5200) sparks.splice(0,sparks.length-5200)
  sparks = sparks.filter(p=>drift(p,dt))
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

function togglePause(){
  stopped = !stopped
  $('#pause').textContent = stopped?'play':'pause'
  if(stopped) noLoop()
  else loop()
}

function controls(){
  $('#pause').onclick = togglePause
  $('#replay').onclick = replayShow
  $('#finale').onclick = ()=>{
    if(stopped) togglePause()
    grandFinale()
  }
  sky.onpointerdown = e=>{
    if(!e.isPrimary || e.button!==0) return
    if(stopped) togglePause()
    sky.setPointerCapture(e.pointerId)
    strokePath = {points:[[e.clientX,e.clientY]],start:time,color:pick()}
  }
  sky.onpointermove = e=>{
    if(!strokePath || !e.isPrimary) return
    const {points,color} = strokePath
    const [x,y] = points.at(-1)
    const dx = e.clientX-x, dy = e.clientY-y
    const steps = floor(Math.hypot(dx,dy)/4)
    for(let i=1;i<=steps && points.length<750;i++){
      const a = x+dx*i/steps, b = y+dy*i/steps
      points.push([a,b])
      particle(a,b,random(-8,8),random(-12,4),color,.72,22)
    }
  }
  sky.onpointercancel = ()=>strokePath=null
  sky.onpointerup = e=>{
    if(!strokePath || !e.isPrimary) return
    const {points,color,start} = strokePath
    strokePath = null
    if(points.length<5){
      const x = e.clientX, y = min(e.clientY,horizon-50)
      const power = min(1.9,1+(time-start)*.7)
      launch(x,y,()=>burst(x,y,color,power))
      return
    }
    const xs = points.map(p=>p[0]), ys = points.map(p=>p[1])
    const x = (min(xs)+max(xs))/2, cy = (min(ys)+max(ys))/2
    const fit = min(1,scaleUnit*.5/max(1,max(ys)-min(ys)))
    const y = min(cy,horizon-scaleUnit*.28)
    launch(x,y,()=>{
      flashes.push({x,y,color,radius:scaleUnit*.18,age:0})
      for(const [a,b] of points){
        particle(x,y,(a-x)*fit*5.15,(b-cy)*fit*5.15,color,random(1.6,2.6),40,5)
      }
    })
  }
  const input = $('input')
  function write(send){
    if(input.hidden){
      input.hidden = false
      $('#hint').hidden = true
      $('#write').textContent = 'launch'
      input.focus()
      return
    }
    const msg = input.value.trim()
    if(send && msg){
      count = 0; next = time+2.5
      if(stopped) togglePause()
      const x = width/2, y = height*.39
      launch(x,y,()=>letters(msg,x,y,scaleUnit*.19,pick()))
    }
    input.value = ''
    input.hidden = true
    $('#hint').hidden = false
    $('#write').textContent = 'write'
  }
  $('#write').onclick = ()=>write(true)
  window.onkeydown = e=>{
    if(e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    if(!input.hidden){
      if(e.key==='Enter' || e.key==='Escape') {e.preventDefault();write(e.key==='Enter')}
    } else if(e.key===' ' && !e.target.closest('button')){
      e.preventDefault()
      $('#finale').click()
    } else if(e.key.toLowerCase()==='r') replayShow()
    else if(e.key.length===1 && e.key!==' '){
      e.preventDefault()
      write(false)
      input.value = e.key
    }
  }
}
