/* ============================================================
   FX — fireworks / confetti canvas + cheer banner
============================================================ */
const fx=document.getElementById('fxCanvas'), fctx=fx.getContext('2d');
function sizeFx(){fx.width=innerWidth*devicePixelRatio; fx.height=innerHeight*devicePixelRatio; fctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}
sizeFx(); addEventListener('resize',sizeFx);
let particles=[], fxRunning=false;
let FX_MAX=900;               // adaptive cap: lowered if frames drop
const FCOLORS=['#ffd23f','#ff5d2e','#4aa3ff','#39c66d','#ff6bd6','#fff'];

function burst(x,y,big){
  sndBoom();
  spray(x,y,big?90:55,big?7.5:5.5,big?3.4:2.6);
}
function confettiPuff(x,y){ spray(x,y,18,3.2,2.2,true); }
function spray(x,y,n,sp,r,quiet){
  if(particles.length>FX_MAX) n=Math.floor(n/3);
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2, v=(0.3+Math.random())*sp;
    particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,decay:.012+Math.random()*.012,
      c:FCOLORS[Math.floor(Math.random()*FCOLORS.length)],r});
  }
  if(!fxRunning){fxRunning=true;fxLastTs=0;requestAnimationFrame(fxLoop)}
}
/* glowing dot per color, drawn once — far cheaper than canvas shadowBlur */
const FX_SPRITES={};
function fxSprite(color){
  if(FX_SPRITES[color]) return FX_SPRITES[color];
  const c=document.createElement('canvas'); c.width=c.height=48;
  const g=c.getContext('2d'), rg=g.createRadialGradient(24,24,0,24,24,24);
  rg.addColorStop(0,color); rg.addColorStop(.3,color); rg.addColorStop(.36,color+(color.length===4?'5':'55')); rg.addColorStop(1,color+(color.length===4?'0':'00'));
  g.fillStyle=rg; g.fillRect(0,0,48,48);
  return FX_SPRITES[color]=c;
}
let fxLastTs=0;
function fxLoop(ts){
  const dt=fxLastTs?ts-fxLastTs:16.7; fxLastTs=ts;
  // degrade gracefully: if the frame delta indicates jank, shrink the particle budget
  if(dt>34&&FX_MAX>150) FX_MAX=Math.floor(FX_MAX*.7);
  const k=Math.min(dt/16.7,3), drag=Math.pow(.985,k);   // same speed at 60 and 120 Hz
  fctx.clearRect(0,0,innerWidth,innerHeight);
  particles=particles.filter(p=>p.life>0);
  for(const p of particles){
    p.x+=p.vx*k; p.y+=p.vy*k; p.vy+=.06*k; p.vx*=drag; p.vy*=drag; p.life-=p.decay*k;
    fctx.globalAlpha=Math.max(p.life,0);
    const R=(p.r*Math.max(p.life,0)+.6)*3;
    fctx.drawImage(fxSprite(p.c),p.x-R,p.y-R,R*2,R*2);
  }
  fctx.globalAlpha=1;
  if(particles.length){requestAnimationFrame(fxLoop)}else{fxRunning=false;fctx.clearRect(0,0,innerWidth,innerHeight)}
}
function clearFx(){ particles=[]; }
/* Upright screens crop the wide scene down to a sliver. There, zoom out so at
   least `need` units of road around cx stay visible, and let plain sky and
   ground colors fill the extra height. */
function fitScene(svg,cx,need,groundY,isDino){
  const r=svg.getBoundingClientRect(), a=r.width/Math.max(1,r.height);
  if(a*560>=need){ svg.setAttribute('viewBox','0 0 1000 560'); svg.style.background=''; return; }
  const H=need/a;
  svg.setAttribute('viewBox',`${cx-need/2} ${groundY-H*.66} ${need} ${H}`);
  const top=isDino?'#1c1038':'#0c1230', gnd=isDino?'#4a2e1d':'#252b3e';
  svg.style.background=`linear-gradient(${top} 60%,${gnd} 60%)`;
}
function escHTML(s){ return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

const PRAISE=['BOOM!','PERFECT FIT!','AWESOME!','NAILED IT!','GREAT JOB!','WOW!','ROAR-SOME!'];
function cheer(name){
  const W=innerWidth,H=innerHeight;
  for(let i=0;i<3;i++){
    setTimeout(()=>burst(W*(0.15+Math.random()*0.7), H*(0.12+Math.random()*0.35), false), i*180);
  }
  const b=document.getElementById('cheerBanner');
  b.innerHTML=`${PRAISE[Math.floor(Math.random()*PRAISE.length)]}<span class="nm">${escHTML(name)}!</span>`;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}
function cheerText(txt){
  const b=document.getElementById('cheerBanner');
  b.innerHTML=txt;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}

/* small in-SVG sparkle (auto-place "finishing touches" moment) */
function svgSparkle(svgRoot,x,y){
  const NS='http://www.w3.org/2000/svg';
  const g=document.createElementNS(NS,'g');
  g.innerHTML=Array.from({length:6},(_,i)=>{
    const a=i/6*Math.PI*2, d=26;
    return `<circle cx="${x}" cy="${y}" r="5" fill="#ffd23f"><animate attributeName="cx" to="${x+Math.cos(a)*d}" dur="0.4s" fill="freeze"/><animate attributeName="cy" to="${y+Math.sin(a)*d}" dur="0.4s" fill="freeze"/><animate attributeName="opacity" from="1" to="0" dur="0.4s" fill="freeze"/></circle>`;
  }).join('');
  svgRoot.appendChild(g);
  setTimeout(()=>g.remove(),500);
}
