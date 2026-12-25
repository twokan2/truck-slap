/* ============================================================
   GAME — profiles, garage, build engine, finale, settings, boot
============================================================ */
const $=id=>document.getElementById(id);
let playerName='', current=null, placedCount=0, totalParts=0;
let challengeMode=false, littleMode=false, buildStart=0, timerInt=null, justUnlockedMsg='';
let currentCat='truck', majors=null, minorQueue=[], finishingTouches=false;
let build=null, memoryT=null;   // build = this build's challenge: {tol,misses,partMiss,decoys}
/* timers that belong to one build / one finale — leaving cancels them, so
   nothing fires later on top of another screen */
let buildTimers=[], finTimers=[];
function buildLater(fn,ms){ buildTimers.push(setTimeout(fn,ms)); }
function finLater(fn,ms){ finTimers.push(setTimeout(fn,ms)); }
function endBuild(){
  buildTimers.forEach(clearTimeout); buildTimers=[];
  clearInterval(timerInt); clearTimeout(memoryT); cancelDrag(); closeLearn();
}
/* a part of this vehicle, or a visiting part that belongs to another one */
const partOf=id=>current.parts.find(p=>p.id===id)||build.decoys.find(p=>p.id===id);

function builtMap(){ const p=activeProfile(); return p?p.built:{}; }
function starMap(){ const p=activeProfile(); return p?p.stars:{}; }
const builtCount=cat=>TRUCKS.filter(t=>t.cat===cat&&!t.lockedIf&&builtMap()[t.id]).length;
const isLocked=t=>{
  if(t.lockedIf==='trucks5') return builtCount('truck')<5;
  if(t.lockedIf==='dinos4') return builtCount('dino')<4;
  return false;
};
const allDone=()=>TRUCKS.every(t=>builtMap()[t.id]);

function show(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on'));
  $('buildScreen').classList.remove('on');
  $('finale').classList.remove('on');
  if(!id)return;
  $(id).classList.add('on');
}
function assembledSVG(truck,painted){
  if(!painted) return truck.parts.map(p=>`<g>${p.svg}</g>`).join('');
  const p=activeProfile();
  return renderVehicleSVG(truck,p&&p.paint[truck.id],p&&(p.decals||{})[truck.id]);
}

/* ============================================================
   PROFILE PICKER + NAME SCREEN (F1)
============================================================ */
let pendingMode='little';
function openProfilePicker(){
  const wrap=$('profileCards'); wrap.innerHTML='';
  Object.entries(SAVE.profiles).forEach(([id,p])=>{
    const t=TRUCKS.find(x=>x.id===p.lastBuilt)||TRUCKS[0];
    const built=Object.keys(p.built).length;
    const card=document.createElement('div');
    card.className='profileCard';
    card.innerHTML=`<svg viewBox="40 50 740 450">${renderVehicleSVG(t,p.paint[t.id],(p.decals||{})[t.id])}</svg>
      <div class="pname">${escHTML(p.name)}</div>
      <div class="psub">${built?built+' build'+(built>1?'s':''):'New builder'} · LV ${levelInfo(p.xp).n} · ${p.mode==='little'?'🧸':'🔧'}</div>`;
    card.onclick=()=>{
      setActiveProfile(id); audio(); sndYay();
      onProfileReady();
      say('Welcome back, '+titleCase(p.name)+'!');
    };
    wrap.appendChild(card);
  });
  if(profileCount()<MAX_PROFILES){
    const add=document.createElement('div');
    add.className='profileCard newP';
    add.innerHTML=`<div class="plus">＋</div><div class="pname">NEW BUILDER</div>`;
    add.onclick=()=>{ sndPop(); openNameScreen(); };
    wrap.appendChild(add);
  }
  show('profileScreen');
}
function openNameScreen(){
  $('nameInput').value='';
  pendingMode='pro';
  syncModeCards();
  show('nameScreen');
}
function syncModeCards(){
  $('modeLittle').classList.toggle('sel',pendingMode==='little');
  $('modePro').classList.toggle('sel',pendingMode==='pro');
}
$('modeLittle').onclick=()=>{pendingMode='little';sndPop();syncModeCards()};
$('modePro').onclick=()=>{pendingMode='pro';sndPop();syncModeCards()};
$('startBtn').onclick=()=>{
  const name=($('nameInput').value.trim()||'CHAMP').toUpperCase();
  audio(); sndYay();
  createProfile(name,pendingMode);
  onProfileReady();
  say('Welcome, '+titleCase(name)+"! Let's build!");
};
$('nameInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('startBtn').click()});
function onProfileReady(){
  const p=activeProfile();
  playerName=p.name;
  setMuted(!!p.muted); syncMute();
  $('garageHello').textContent=`PICK YOUR BUILD, ${playerName}!`;
  renderGarage(); show('garageScreen');
  maybeShowInstallHint();
}

/* ============================================================
   GARAGE
============================================================ */
$('tabTruck').onclick=()=>{currentCat='truck';sndPop();renderGarage()};
$('tabDino').onclick=()=>{currentCat='dino';sndPop();renderGarage()};
$('trophyBtn').onclick=()=>{sndPop();openTrophyGarage()};

function renderGarage(){
  $('tabTruck').classList.toggle('on',currentCat==='truck');
  $('tabDino').classList.toggle('on',currentCat==='dino');
  const lv=levelInfo(activeProfile().xp);
  const badge=$('levelBadge');
  badge.querySelector('.lvName').textContent=`LV ${lv.n} · ${lv.name}`;
  badge.querySelector('.lvBar').style.width=lv.pct+'%';
  badge.querySelector('.lvNext').textContent=lv.toNext?`${lv.toNext} XP to next`:'MAX!';
  $('masterBadge').classList.toggle('on',allDone());
  if(allDone()) $('masterBadge').textContent=`🏆 MASTER BUILDER ${playerName} — ALL ${TRUCKS.length} BUILDS! 🏆`;
  const p=activeProfile();
  const list=TRUCKS.filter(t=>t.cat===currentCat);
  const anyBuilt=list.some(t=>builtMap()[t.id]);
  $('garageSub').textContent = anyBuilt
    ? (p.mode==='pro'?'Rebuild any finished one to beat the clock for ⭐⭐⭐!':'Tap a finished one to build it again — or paint and drive it!')
    : 'Drag the parts to build it!';
  const grid=$('truckGrid'); grid.innerHTML='';
  list.forEach(t=>{
    const locked=isLocked(t), built=!!builtMap()[t.id];
    const card=document.createElement('div');
    card.className='truckCard'+(built?' built':'')+(locked?' locked':'');
    const stars=starMap()[t.id]?'⭐'.repeat(starMap()[t.id]):(built&&p.mode==='pro'?'⏱ beat the clock!':'');
    const lockMsg=t.lockedIf==='trucks5'?'Build 5 trucks to unlock!':'Build all 4 dinos to unlock!';
    card.innerHTML=`<div class="done">⭐</div><div class="lockIco">🔒</div>
      <svg viewBox="40 50 740 450">${locked?assembledSVG(t):assembledSVG(t,true)}</svg>
      <div class="tname">${locked?'???':t.name}</div>
      <div class="tsub">${locked?lockMsg:t.sub+' · '+t.parts.length+' parts'}</div>
      <div class="stars">${locked?'':stars}</div>
      ${built?`<div class="cardActs">
        <button data-act="paint" aria-label="paint">🎨</button>
        <button data-act="photo" aria-label="photo">📸</button>
        <button data-act="drive" aria-label="drive">🎮</button></div>`:''}`;
    card.onclick=e=>{
      if(locked){sndNope();return;}
      const act=e.target.dataset&&e.target.dataset.act;
      if(act==='paint'){sndPop();openPaintShop(t,'garage');return;}
      if(act==='photo'){sndPop();openPhotoMode(t,'garage');return;}
      if(act==='drive'){sndPop();openDrive(t,'garage');return;}
      // poke a finished vehicle and that part reacts; otherwise its voice. Then open fast.
      const g=built&&e.target.closest('[data-part]');
      if(!(g&&doSurprise(card.querySelector('svg'),t,g,g.dataset.part))) (VSOUNDS[t.id]||sndRev)();
      clearTimeout(openT);
      openT=setTimeout(()=>{ if($('garageScreen').classList.contains('on')&&!DRV.on&&!$('settingsPanel').classList.contains('on')) startBuild(t); },300);
    };
    grid.appendChild(card);
  });
}
let openT=null;
/* idle wiggle invite (F5) */
setInterval(()=>{
  if(!$('garageScreen').classList.contains('on'))return;
  const cards=[...document.querySelectorAll('.truckCard:not(.locked) svg')];
  if(!cards.length)return;
  const el=cards[Math.floor(Math.random()*cards.length)];
  el.classList.add('wiggle');
  setTimeout(()=>el.classList.remove('wiggle'),900);
},6000);

/* ============================================================
   BUILD MODE (with Little/Pro difficulty — F6)
============================================================ */
const stage=$('stage'), tray=$('tray');
let partBBoxes={};

function startBuild(truck){
  endBuild();
  const p=activeProfile();
  current=truck; placedCount=0; finishingTouches=false;
  totalParts=truck.parts.length;
  littleMode=p.mode==='little';
  challengeMode=!littleMode&&!!builtMap()[truck.id];
  buildStart=Date.now();
  /* level-driven challenge (Pro only), eased by `assist` when recent builds were a struggle */
  const lvl=Math.max(1,levelInfo(p.xp).n-p.learn.assist), ch=littleMode?{o:.9}:BUILD_LEVELS[lvl-1];
  build={lvl,tol:ch.tol,misses:0,partMiss:{},decoys:littleMode?[]:pickDecoys(truck,ch.decoys||0)};
  clearTimeout(memoryT);
  stage.classList.remove('memory');
  stage.style.setProperty('--ghostO',ch.o);
  if(build.decoys.length) say(build.decoys.length>1?'Watch out! Two parts do not belong.':'Watch out! One part does not belong.');
  if(ch.mem){
    memoryT=setTimeout(()=>{
      if(current!==truck||!$('buildScreen').classList.contains('on'))return;
      stage.classList.add('memory');
      cheerText('MEMORY<br><span class="nm">BUILD!</span>');
      say('Memory build! Can you remember where everything goes?');
    },ch.mem*1000);
  }
  clearInterval(timerInt);
  const tm=$('timer');
  tm.classList.toggle('on',challengeMode);
  if(challengeMode){
    tm.textContent='0:00';
    timerInt=setInterval(()=>{const s=Math.floor((Date.now()-buildStart)/1000);
      tm.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');},250);
  }
  $('buildTitle').textContent=truck.name;
  $('progressBar').style.width='0%';
  stage.innerHTML=''; tray.innerHTML='';
  tray.classList.toggle('little',littleMode);
  const meas=document.createElementNS('http://www.w3.org/2000/svg','svg');
  meas.setAttribute('viewBox','0 0 800 520'); meas.style.cssText='position:fixed;left:-9999px;width:800px;height:520px';
  document.body.appendChild(meas);
  partBBoxes={};
  truck.parts.concat(build.decoys).forEach(pt=>{
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    g.innerHTML=pt.svg; meas.appendChild(g);
    const b=g.getBBox(); partBBoxes[pt.id]={x:b.x,y:b.y,w:b.width,h:b.height,cx:b.x+b.width/2,cy:b.y+b.height/2};
    meas.removeChild(g);
  });
  meas.remove();
  majors=littleMode?majorPartIds(truck,partBBoxes):null;
  minorQueue=littleMode?truck.parts.filter(pt=>!majors.has(pt.id)).map(pt=>pt.id):[];
  truck.parts.forEach(pt=>{
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('class','ghost'); g.dataset.part=pt.id; g.innerHTML=pt.svg;
    stage.appendChild(g);
  });
  const trayParts=truck.parts.filter(pt=>!littleMode||majors.has(pt.id));
  const shuffled=shuffle(trayParts.concat(build.decoys));
  shuffled.forEach(pt=>{
    const b=partBBoxes[pt.id], pad=8;
    const item=document.createElement('div');
    item.className='trayItem'; item.dataset.part=pt.id;
    item.innerHTML=`<svg viewBox="${b.x-pad} ${b.y-pad} ${b.w+pad*2} ${b.h+pad*2}" preserveAspectRatio="xMidYMid meet">${pt.svg}</svg><div class="lbl">${pt.label}</div>`;
    item.addEventListener('pointerdown',startDrag);
    tray.appendChild(item);
  });
  show('buildScreen');
}

/* parts that clearly belong to one other (unlocked) vehicle */
function pickDecoys(truck,n){
  const special=/ladder|siren|hopper|giant cone|serving|hook|fuel tank|menu|horns|tiny arms|long neck|big plates|tail spikes|frill/i;
  const all=TRUCKS.filter(t=>t.id!==truck.id&&t.cat===truck.cat&&!t.lockedIf)
    .flatMap(t=>t.parts.filter(p=>special.test(p.label)).map(p=>({...p,id:'decoy_'+t.id+'_'+p.id,owner:t.name})));
  return shuffle(all).slice(0,n);
}

/* ---------- DRAG ---------- */
let drag=null;
function stagePt(clientX,clientY){
  const pt=stage.createSVGPoint(); pt.x=clientX; pt.y=clientY;
  return pt.matrixTransform(stage.getScreenCTM().inverse());
}
function startDrag(e){
  if(drag)return;
  const item=e.currentTarget, pid=item.dataset.part;
  if(!item.isConnected)return;
  const part=partOf(pid), b=partBBoxes[pid];
  e.preventDefault();
  const scale=stage.getScreenCTM().a;   // true drawn size, so the part matches its slot
  const w=Math.max(40,b.w*scale), h=Math.max(30,b.h*scale);
  const ghost=document.createElement('div');
  ghost.id='dragGhost';
  ghost.innerHTML=`<svg width="${w}" height="${h}" viewBox="${b.x} ${b.y} ${b.w} ${b.h}">${part.svg}</svg>`;
  document.body.appendChild(ghost);
  item.classList.add('dragging');
  drag={pid,item,ghost,w,h,id:e.pointerId,startRect:item.getBoundingClientRect()};
  moveGhost(e.clientX,e.clientY);
  window.addEventListener('pointermove',onDragMove,{passive:false});
  window.addEventListener('pointerup',onDragEnd);
  window.addEventListener('pointercancel',onDragEnd);
  sndPop();
  sayLabel(part.label); wordBar(part.label);   // hear and see the name of the part you grabbed
}
function moveGhost(x,y){ drag.ghost.style.transform=`translate(${x-drag.w/2}px,${y-drag.h-14}px)`; drag.lastX=x; drag.lastY=y; }
function onDragMove(e){ if(!drag||e.pointerId!==drag.id)return; e.preventDefault(); moveGhost(e.clientX,e.clientY); }
function stopDragListening(){
  window.removeEventListener('pointermove',onDragMove);
  window.removeEventListener('pointerup',onDragEnd);
  window.removeEventListener('pointercancel',onDragEnd);
}
function cancelDrag(){
  if(!drag)return;
  stopDragListening();
  drag.ghost.remove(); drag.item.classList.remove('dragging'); drag=null;
}
/* Which slot was this dropped on? Look-alike parts may go in each other's slot:
   the tray pieces simply swap roles. */
function nearestSlot(pid,pt){
  const look=id=>partLook(partOf(id),partBBoxes[id]);
  const mine=look(pid);
  let best=null;
  tray.querySelectorAll('.trayItem').forEach(it=>{
    const id=it.dataset.part;
    if(!stage.querySelector(`.ghost[data-part="${id}"]`))return;   // decoys have no slot
    if(id!==pid&&look(id)!==mine)return;
    const b=partBBoxes[id], dist=Math.hypot(pt.x-b.cx,pt.y-b.cy);
    if(!best||dist<best.dist) best={id,dist,item:it};
  });
  return best;
}
function onDragEnd(e){
  if(!drag||e.pointerId!==drag.id)return;   // another finger or palm lifting
  stopDragListening();
  const d=drag; drag=null;
  const px=d.lastX??e.clientX, py=(d.lastY??e.clientY)-(d.h/2+14);
  const p=stagePt(px,py);
  const b=partBBoxes[d.pid];
  const slot=nearestSlot(d.pid,p);
  // forgiving for littles; for pros it tightens by level and loosens after each miss on this part
  const threshold=littleMode?Math.max(110,Math.max(b.w,b.h)*0.65)*1.6:build.tol*Math.min(2,1+.35*(build.partMiss[d.pid]||0));
  if(e.type!=='pointercancel'&&slot&&slot.dist<threshold){
    if(slot.id!==d.pid){
      slot.item.dataset.part=d.pid;
      slot.item.querySelector('.lbl').textContent=current.parts.find(q=>q.id===d.pid).label;
    }
    d.ghost.remove(); d.item.remove();
    placePart(slot.id,px,py);
  }else{
    const onStage=document.elementFromPoint(px,d.lastY??e.clientY);
    if(onStage && $('stageWrap').contains(onStage)){
      sndNope();
      build.misses++; const n=build.partMiss[d.pid]=(build.partMiss[d.pid]||0)+1;
      const decoy=build.decoys.find(q=>q.id===d.pid);
      if(decoy){
        const msg=`${decoy.label}? That goes on ${titleCase(decoy.owner)}!`;
        wordBar(msg,'fact'); say(msg); d.ghost.remove(); d.item.remove(); return;
      }
      // help: relight this part's ghost for a moment, and for good after a second miss
      const gh=stage.querySelector(`.ghost[data-part="${d.pid}"]`);
      if(gh){ gh.classList.add('ghostHint'); if(n<2) setTimeout(()=>gh.classList.remove('ghostHint'),1600); }
    }
    const r=d.startRect;
    d.ghost.classList.add('flyback');
    d.ghost.style.transform=`translate(${r.left}px,${r.top}px) scale(.4)`;
    setTimeout(()=>d.ghost.remove(),360);
    d.item.classList.remove('dragging');
  }
}
function placePart(pid,sx,sy,auto){
  const prof=activeProfile();
  const part=current.parts.find(p=>p.id===pid);
  const ghost=stage.querySelector(`.ghost[data-part="${pid}"]`);
  if(ghost)ghost.remove();
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');
  g.setAttribute('class','placedPart popIn'); g.dataset.part=pid;
  g.style.transformBox='fill-box'; g.style.transformOrigin='center';
  g.innerHTML=tintSVG(part.svg,(prof.paint[current.id]||{})[pid]);   // painted builds keep their colors
  const order=current.parts.map(p=>p.id);
  const myIdx=order.indexOf(pid);
  let ref=null;
  for(const child of stage.querySelectorAll('.placedPart')){
    if(order.indexOf(child.dataset.part)>myIdx){ref=child;break;}
  }
  stage.insertBefore(g,ref);
  placedCount++;
  $('progressBar').style.width=(placedCount/totalParts*100)+'%';
  if(auto){
    sndSparkle();
    const b=partBBoxes[pid];
    svgSparkle(stage,b.cx,b.cy);
  }else{
    sndYay();
    if(sx!==undefined) burst(sx,sy,false);
    cheer(playerName);
    if(!teachFact(current,part)) sayPraise(titleCase(playerName),littleMode);
  }
  const trayLeft=tray.querySelectorAll('.trayItem').length;
  if(littleMode&&!finishingTouches&&trayLeft===0&&placedCount<totalParts){
    // majors done → auto-place the fiddly bits with a sparkle shower
    finishingTouches=true;
    cheerText('FINISHING<br><span class="nm">TOUCHES!</span>');
    say('Finishing touches!');
    minorQueue.filter(id=>!stage.querySelector(`.placedPart[data-part="${id}"]`))
      .forEach((id,i)=>buildLater(()=>placePart(id,undefined,undefined,true),500+i*380));
    return;
  }
  if(placedCount===totalParts) completeBuild();
}
function completeBuild(){
  recordBuild();
  const spotted=tray.querySelectorAll('.trayItem').length;   // decoys he left alone
  tray.innerHTML='';
  say('You built the '+titleCase(current.name)+'!'+(spotted?' And you spotted what did not belong!':' Amazing!'));
  buildLater(()=>learnGate(current,xp=>{
    if(xp){ const a=current._xpRes, b=addXP(xp); current._xpRes={gained:a.gained+xp,level:b.level,leveledUp:a.leveledUp||b.leveledUp}; }
    runFinale();
  }),activeProfile().learn.on?2300:1300);
}
function recordBuild(){
  finishingTouches=false;
  clearInterval(timerInt);
  clearTimeout(memoryT);
  const p=activeProfile();
  const trucksWere=builtCount('truck'), dinosWere=builtCount('dino');
  const wasBuiltBefore=!!p.built[current.id];
  p.built[current.id]=true; p.lastBuilt=current.id;
  justUnlockedMsg='';
  if(!current.lockedIf){
    if(current.cat==='truck'&&trucksWere<5&&builtCount('truck')>=5) justUnlockedMsg='🔓 2 SECRET TRUCKS UNLOCKED IN THE GARAGE!';
    if(current.cat==='dino'&&dinosWere<4&&builtCount('dino')>=4) justUnlockedMsg='🔓 SECRET DINO TRUCK UNLOCKED: REX RIDER!';
  }
  p.missionPay=3;
  if(!littleMode){ // ease off after a struggle, step back up after a smooth build
    const rate=totalParts/(totalParts+build.misses);
    if(rate<.6) p.learn.assist=Math.min(3,p.learn.assist+1);
    else if(rate>.85) p.learn.assist=Math.max(0,p.learn.assist-1);
  }
  const firstTime=!wasBuiltBefore;
  if(challengeMode){
    const secs=(Date.now()-buildStart)/1000, n=current.parts.length;
    const stars=secs<n*4.5?3:secs<n*8?2:1;
    p.stars[current.id]=Math.max(p.stars[current.id]||0,stars);
    current._lastStars=stars; current._lastSecs=Math.round(secs);
  } else { current._lastStars=0; }
  current._xpRes=addXP((firstTime?20:10)+(current._lastStars||0)*5);
}

/* ============================================================
   FINALE — burnout / rampage, now with headlights, skid marks,
   crash debris + camera shake, painted vehicles
============================================================ */
const fin=$('finale'), fstage=$('finaleStage');
let finRAF=null;
function fitFinale(){ fitScene(fstage,500,620,426,isDinoVehicle(current)); }
addEventListener('resize',()=>{ if(fin.classList.contains('on')&&current) fitFinale(); });
function finaleVehicle(){
  const p=activeProfile();
  const inner=renderVehicleSVG(current,p.paint[current.id],(p.decals||{})[current.id]);
  return current.flip?`<g transform="translate(800,0) scale(-1,1)">${inner}</g>`:inner;
}
/* return from paint / photo / drive: the parked hero shows its new paint */
function backToFinale(){
  show(null);
  const v=fstage.querySelector('#finVeh'); if(v) v.innerHTML=finaleVehicle();
  fin.classList.add('on');
}
function runFinale(){
  fin.classList.add('on');
  speechSuppressed=true;
  $('finaleBanner').classList.remove('show');
  $('finaleBtns').classList.remove('show');
  const isDino=isDinoVehicle(current);
  fstage.innerHTML=(isDino?dinoScene():truckScene())+victimCar()+`<g id="marksLayer"></g><g id="finShadow">${shadowAt(0,1)}</g><g id="smokeLayer"></g><g id="finTruck"></g>`;
  const tg=fstage.querySelector('#finTruck');
  const beam=`<g id="beamG" opacity="0">${headlights(current).map(l=>
    `<polygon points="${l.x},${l.y-l.r*.7} ${l.x+330},${l.y-34} ${l.x+330},${l.y+74} ${l.x},${l.y+l.r*.7}" fill="#fff8d0" opacity=".15"/>`).join('')}</g>`;
  const S=0.56, groundY=426;
  const baseY=groundY-472*S;
  tg.innerHTML=`<g id="truckInner" transform="translate(-520,${baseY}) scale(${S})">${beam}<g id="finVeh">${finaleVehicle()}</g></g>`;
  const truckInner=fstage.querySelector('#truckInner');
  // tag wheels/legs for spin & stomp animation
  let legFlip=true;
  truckInner.querySelectorAll('[data-part]').forEach(g=>{
    const pid=g.dataset.part;
    if(/wheel/i.test(pid)&&!/spare/i.test(pid)) g.classList.add('fwheel');
    else if(/^leg/i.test(pid)){ legFlip=!legFlip; g.classList.add('fleg',legFlip?'A':'B'); }
  });
  fitFinale();
  const finVeh=fstage.querySelector('#finVeh');
  attachSurprises(finVeh,current);   // he can poke it while it's parked
  const vb=finVeh.getBBox(), parkX=500-(vb.x+vb.width/2)*S;
  const finSh=fstage.querySelector('#finShadow'); finSh.firstElementChild.setAttribute('rx',(vb.width*S*.56).toFixed(0));
  function setWheels(on){ fstage.querySelectorAll('.fwheel').forEach(w=>w.classList.toggle('spinwheel',on)); }
  const smokeLayer=fstage.querySelector('#smokeLayer');
  const marksLayer=fstage.querySelector('#marksLayer');
  const victim=fstage.querySelector('#victimBody');
  const rw=current.rearWheel;
  const rwx=current.flip? 800-rw[0] : rw[0];
  const smokeColor=isDino?'#caa97a':'#cfd6e4';

  let smoke=[], marks=0;
  function spawnSmoke(tx,n,boost){
    for(let i=0;i<n;i++){
      smoke.push({x:tx+rwx*S+(Math.random()*40-20), y:baseY+rw[1]*S+24+(Math.random()*16-8),
        r:8+Math.random()*10, vx:-(1+Math.random()*2)*(boost?2:1), vy:-(0.4+Math.random()*1), life:1});
    }
  }
  function drawSmoke(){
    smokeLayer.innerHTML=smoke.map(s=>`<circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${(s.r*(1.6-s.life)).toFixed(1)}" fill="${smokeColor}" opacity="${(s.life*.55).toFixed(2)}"/>`).join('');
  }
  function skidMark(tx){
    if(marks>46)return; marks++;
    const r=document.createElementNS('http://www.w3.org/2000/svg','rect');
    r.setAttribute('x',(tx+rwx*S-16+Math.random()*8).toFixed(1)); r.setAttribute('y',groundY+20);
    r.setAttribute('width',26); r.setAttribute('height',6); r.setAttribute('rx',3);
    r.setAttribute('fill','#0d1320'); r.setAttribute('opacity','.55');
    marksLayer.appendChild(r);
  }
  function setLegs(on){
    fstage.querySelectorAll('.fleg').forEach(l=>{
      l.classList.toggle('legA',on&&l.classList.contains('A'));
      l.classList.toggle('legB',on&&l.classList.contains('B'));
    });
  }
  function beamOn(){ const b=fstage.querySelector('#beamG'); if(b)b.setAttribute('opacity','1'); }

  let t0=null, lastT=0, crushed=false, midDone=false, done=false, lastStomp=0;
  const carX=700, dur={enter:1200, mid:3200, charge:4800, out:5800, park:7200};
  const voice=VSOUNDS[current.id]||sndRev;
  voice();
  if(isDino) setLegs(true); else { beamOn(); setWheels(true); }
  function frame(ts){
    if(!t0)t0=ts; const t=ts-t0;
    let x=-520, tilt=0, moving=false;
    if(t<dur.enter){ x=-520+(t/dur.enter)*640; moving=true; }
    else if(t<dur.mid){
      if(!midDone){midDone=true;
        if(isDino){ setLegs(false); truckInner.parentElement.classList.add('shaking'); roar(72,1.8,.3); finLater(()=>roar(80,1.2,.26),1100); }
        else { truckInner.parentElement.classList.add('shaking'); voice(); finLater(voice,1100); sndSkid(1.2); }
      }
      if(isDino){ x=120; }
      else { x=120+((t-dur.enter)/(dur.mid-dur.enter))*50; if(Math.random()<.6) spawnSmoke(x,2,true); if(Math.random()<.45) skidMark(x); }
    }
    else if(t<dur.charge){
      if(truckInner.parentElement.classList.contains('shaking')){truckInner.parentElement.classList.remove('shaking'); if(isDino)setLegs(true);}
      const k=(t-dur.mid)/(dur.charge-dur.mid);
      x=(isDino?120:170)+k*k*900; moving=true;
      if(Math.random()<.4) spawnSmoke(x,1,!isDino);
      const frontX=x+700*S;
      if(frontX>carX+40 && frontX<carX+260){ tilt=isDino?-6:-9; if(!crushed){crushed=true; sndCrash(); if(isDino)roar(66,1.0,.3);
        victim.style.transformBox='fill-box'; victim.style.transformOrigin='center bottom';
        victim.style.transition='transform .25s cubic-bezier(.2,.9,.3,1)';
        victim.style.transform='scaleY(.3) scaleX(1.18)';
        fstage.classList.add('dshake'); setTimeout(()=>fstage.classList.remove('dshake'),350);
        { const m=fstage.getScreenCTM(); burst(carX*m.a+m.e, (groundY-50)*m.d+m.f, false); }
      } }
    }
    else if(t<dur.out){ x=(isDino?120:170)+900 + (t-dur.charge)*0.9; moving=true; }
    else { // victory lap: roll back in and park center stage for the celebration
      if(!done){ done=true; megaCelebrate(isDino); }
      const k=Math.min((t-dur.out)/(dur.park-dur.out),1);
      x=-520+(parkX+520)*(1-Math.pow(1-k,3)); moving=k<1;
    }
    if(isDino && moving && t-lastStomp>330){ lastStomp=t; sndStomp(); }
    const bob=isDino&&moving? Math.sin(t/85)*7 : (moving?Math.sin(t/45)*1.5:0);
    truckInner.setAttribute('transform',`translate(${x.toFixed(1)},${(baseY+bob+(tilt?-14:0)).toFixed(1)}) scale(${S}) rotate(${tilt} 400 420)`);
    finSh.setAttribute('transform',`translate(${(x+(vb.x+vb.width/2)*S).toFixed(1)} 0)`);
    smoke=smoke.filter(s=>s.life>0);
    const fk=Math.min((t-lastT)/16.7,3); lastT=t;
    for(const s of smoke){s.x+=s.vx*fk; s.y+=s.vy*fk; s.life-=.016*fk;}
    drawSmoke();
    if(moving||t<dur.out){ finRAF=requestAnimationFrame(frame); }
    else { setWheels(false); setLegs(false); smokeLayer.innerHTML=''; }
  }
  finRAF=requestAnimationFrame(frame);
}
function megaCelebrate(isDino){
  startMusic();
  speechSuppressed=false;
  const W=innerWidth,H=innerHeight;
  const lines=[];   // one utterance: a second say() would cut the first off
  for(let i=0;i<14;i++){ finLater(()=>burst(W*(0.1+Math.random()*0.8), H*(0.1+Math.random()*0.45), true), i*230); }
  const b=$('finaleBanner');
  let extra='';
  if(current._lastStars){
    extra+=`<div style="font-size:clamp(26px,7vw,44px);margin-top:6px">${'⭐'.repeat(current._lastStars)}${'<span style="opacity:.25">⭐</span>'.repeat(3-current._lastStars)}</div>
    <div style="font-family:Nunito;font-weight:900;font-size:clamp(13px,3.5vw,18px);text-shadow:none;color:#ffe9c8">Time: ${current._lastSecs}s</div>`;
  }
  if(justUnlockedMsg){
    extra+=`<div style="font-family:Nunito;font-weight:900;font-size:clamp(15px,4.5vw,24px);margin-top:12px;color:#ffd23f;text-shadow:0 2px 0 #000a">${justUnlockedMsg}</div>`;
    for(let i=0;i<8;i++){ finLater(()=>burst(W*Math.random(), H*(0.5+Math.random()*0.3), true), 3200+i*200); }
    lines.push(justUnlockedMsg.includes('REX')?'You unlocked the secret dino truck!':'You unlocked two secret trucks!');
    justUnlockedMsg='';
  }
  if(current._xpRes){
    const r=current._xpRes;
    extra+=`<div style="font-family:Nunito;font-weight:900;font-size:clamp(13px,3.6vw,19px);margin-top:8px;color:#9fe8ff;text-shadow:0 2px 0 #000a">+${r.gained} XP · LEVEL ${r.level.n} ${r.level.name}</div>`;
    if(r.leveledUp){
      extra+=`<div class="disp" style="font-size:clamp(20px,5.5vw,34px);margin-top:6px;color:#7ee08f;text-shadow:0 3px 0 #000a">⬆ LEVEL UP!</div>`;
      for(let i=0;i<10;i++){ finLater(()=>burst(W*Math.random(), H*(0.15+Math.random()*0.5), true), 1500+i*180); }
      lines.push('Level up! You are now a '+titleCase(r.level.name)+'!');
    }
  }
  if(allDone()&&!current._lastStars){
    extra+=`<div style="font-family:Nunito;font-weight:900;font-size:clamp(15px,4.5vw,24px);margin-top:12px;color:#ffd23f;text-shadow:0 2px 0 #000a">🏆 MASTER BUILDER! EVERY BUILD COMPLETE!</div>`;
  }
  const verb=isDino?'STOMPED IT!':'CRUSHED IT!';
  $('driveBtn').textContent=isDino?'STOMP AROUND! 🦖':'DRIVE IT! 🎮';
  b.innerHTML=`<span class="nm">${escHTML(playerName)}</span>${verb} 🏆<div style="font-family:Nunito;font-weight:900;font-size:clamp(14px,4vw,22px);text-shadow:none;margin-top:10px;color:#ffe9c8">${current.name} — COMPLETE!</div>${extra}`;
  b.classList.add('show');
  if(lines.length) say(lines.join(' '));
  finLater(()=>$('finaleBtns').classList.add('show'),900);
  sndYay(); finLater(sndYay,500); finLater(sndYay,1100);
}
function leaveFinale(){ cancelAnimationFrame(finRAF); finTimers.forEach(clearTimeout); finTimers=[]; clearFx(); stopMusic(); speechSuppressed=false; fin.classList.remove('on'); }
$('againBtn').onclick=()=>{leaveFinale(); sndPop(); startBuild(current)};
$('newTruckBtn').onclick=()=>{leaveFinale(); sndPop(); renderGarage(); show('garageScreen')};
$('paintBtn').onclick=()=>{leaveFinale(); sndPop(); openPaintShop(current,'finale')};
$('photoBtn').onclick=()=>{leaveFinale(); sndPop(); openPhotoMode(current,'finale')};
$('driveBtn').onclick=()=>{leaveFinale(); sndPop(); openDrive(current,'finale')};
$('backBtn').onclick=()=>{endBuild(); if(finishingTouches) recordBuild();   /* he did all his parts: it counts */ sndPop(); renderGarage(); show('garageScreen')};
function syncMute(){ document.querySelectorAll('.muteBtn').forEach(b=>b.textContent=muted?'🔇':'🔊'); }
function toggleMute(){
  const p=activeProfile();
  setMuted(!muted); if(p){p.muted=muted; persist();}
  if(!muted&&DRV.on&&!DRV.isDino) engineStart();
  syncMute();
}
document.querySelectorAll('.muteBtn').forEach(b=>b.onclick=toggleMute);

/* ============================================================
   SETTINGS (gear) — voice/sound/mode toggles + parent-gated reset
============================================================ */
$('gearBtn').onclick=()=>{ sndPop(); syncSettings(); $('settingsPanel').classList.add('on'); };
$('settingsClose').onclick=()=>{ sndPop(); $('settingsPanel').classList.remove('on'); renderGarage(); };
function syncSettings(){
  const p=activeProfile(); if(!p)return;
  $('setSound').textContent=p.muted?'🔇 Sound: OFF':'🔊 Sound: ON';
  $('setVoice').textContent=p.voice===false?'🤐 Voice: OFF':'🗣 Voice: ON';
  $('setMode').textContent=p.mode==='little'?'🧸 Little Builder':'🔧 Pro Builder';
  $('setLearn').textContent=p.learn.on?'📚 Learning questions: ON':'📚 Learning questions: OFF';
  $('setWho').textContent='Builder: '+p.name;
}
$('setSound').onclick=()=>{ toggleMute(); syncSettings(); };
$('setVoice').onclick=()=>{ const p=activeProfile(); p.voice=p.voice===false; persist(); syncSettings(); if(p.voice)say('Voice is on!'); };
$('setMode').onclick=()=>{ const p=activeProfile(); p.mode=p.mode==='little'?'pro':'little'; if(!p.learn.total) p.learn=newLearn(p.mode); persist(); sndPop(); syncSettings(); };
$('setLearn').onclick=()=>{ const p=activeProfile(); p.learn.on=!p.learn.on; persist(); sndPop(); syncSettings(); };
$('setReport').onclick=()=>{ sndPop(); openReport(); };
$('reportClose').onclick=()=>{ sndPop(); $('learnPanel').classList.remove('on'); };
$('setSwitch').onclick=()=>{ sndPop(); $('settingsPanel').classList.remove('on'); openProfilePicker(); };
/* hold-to-erase (parent gate: 3 second press) */
function holdToErase(btn,fn){
  let t=null;
  btn.addEventListener('pointerdown',()=>{
    btn.classList.add('holding');
    t=setTimeout(()=>{ btn.classList.remove('holding'); fn(); },3000);
  });
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,()=>{ btn.classList.remove('holding'); clearTimeout(t); }));
}
holdToErase($('eraseProfile'),()=>{
  deleteProfile(SAVE.activeProfile);
  sndBoing(); $('settingsPanel').classList.remove('on');
  profileCount()?openProfilePicker():openNameScreen();
});
holdToErase($('eraseAll'),()=>{
  resetAllData();
  sndBoing(); $('settingsPanel').classList.remove('on');
  openNameScreen();
});

/* ============================================================
   PWA install hint (F8) — iPad Safari only, one-time
============================================================ */
function maybeShowInstallHint(){
  const isIOSSafari=/iP(ad|hone|od)|Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1&&!window.navigator.standalone;
  if(!isIOSSafari||SAVE.hintDismissed)return;
  $('installHint').classList.add('on');
}
$('saveWarnClose').onclick=()=>$('saveWarn').classList.remove('on');
$('hintClose').onclick=()=>{ SAVE.hintDismissed=true; persist(); $('installHint').classList.remove('on'); };

/* ============================================================
   BOOT
============================================================ */
loadSave();
$('heroTruckSvg').innerHTML = assembledSVG(TRUCKS[0]);
if(profileCount()) openProfilePicker(); else openNameScreen();
if('serviceWorker' in navigator){
  addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
  // New version arrived: switch to it now if he's still on the first screen,
  // otherwise leave the game alone and it applies at the next launch.
  const hadSW=!!navigator.serviceWorker.controller; let touched=false;
  addEventListener('pointerdown',()=>{touched=true},{once:true});
  addEventListener('keydown',()=>{touched=true},{once:true});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(hadSW&&!touched) location.reload(); });
}
