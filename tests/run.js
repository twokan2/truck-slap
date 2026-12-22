/* End-to-end regression tests: node tests/run.js  (needs playwright)
   GAME_ROOT=/other/checkout runs the same tests against another copy. */
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const ROOT=path.resolve(process.env.GAME_ROOT||path.join(__dirname,'..'));
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const ONLY=process.argv[2];
const tests=[]; const test=(name,fn)=>tests.push({name,fn});

/* page-side helpers */
function helpers(){
  window.client=(x,y)=>{const m=stage.getScreenCTM();return [x*m.a+m.e,y*m.d+m.f]};
  window.pe=(t,el,x,y,id=1)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:id,clientX:x,clientY:y}));
  window.trayItem=id=>document.querySelector(`.trayItem[data-part="${id}"]`);
  window.dragTo=(id,sx,sy)=>{
    const it=trayItem(id),r=it.getBoundingClientRect(); pe('pointerdown',it,r.x+9,r.y+9);
    const [x,y]=client(sx,sy),yy=y+drag.h/2+14; pe('pointermove',window,x,yy); pe('pointerup',window,x,yy);
  };
  window.buildAll=()=>{ let i; while((i=document.querySelector('.trayItem'))){const b=partBBoxes[i.dataset.part]; dragTo(i.dataset.part,b.cx,b.cy);} };
  window.truck=id=>TRUCKS.find(t=>t.id===id);
  window.isOn=id=>document.getElementById(id).classList.contains('on');
  /* drive mode on an empty road with hand-placed props, stepped by hand */
  window.road=(vehicle,props,vx=0)=>{
    openDrive(truck(vehicle),'garage'); cancelAnimationFrame(DRV.raf);
    DRV.props.forEach(p=>p.el.remove()); for(let s=-9;s<30;s++) DRV.segs[s]=[];
    DRV.props=props.map(p=>{const el=document.createElementNS(NSVG,'g');el.innerHTML=propSVG({hue:0,...p});document.getElementById('dvProps').appendChild(el);return {hue:0,done:false,hits:{},el,...p}});
    DRV.vx=vx; let ts=1000;
    return (n,fps=60,each)=>{for(let i=0;i<n;i++){each&&each();driveFrame(ts);cancelAnimationFrame(DRV.raf);ts+=1000/fps}};
  };
}

test('look-alike wheels fit either slot, both end up placed',async o=>{
  const p=await o.page(); const r=await p.evaluate(()=>{const out={};
    for(const [t,a,b] of [['trail','wheelF','wheelR'],['mega','wheelF','wheelR'],['rig','wheelR1','wheelR2'],['garbage','wheelM','wheelR'],['stego','legF','legB'],['volt','archF','archR']]){
      startBuild(truck(t)); const A={...partBBoxes[a]},B={...partBBoxes[b]}; dragTo(a,B.cx,B.cy);
      const mid=placedCount; const left=trayItem(a); if(left) dragTo(a,A.cx,A.cy);
      out[t]=[mid,placedCount,new Set([...stage.querySelectorAll('.placedPart')].map(g=>g.dataset.part)).size];
    } return out});
  for(const k in r) assert.deepEqual(r[k],[1,2,2],k+' '+r[k]);
});
test('different parts are still rejected in the wrong place',async o=>{
  const p=await o.page(); assert.equal(await p.evaluate(()=>{startBuild(truck('trail'));dragTo('spare',partBBoxes.wheelF.cx,partBBoxes.wheelF.cy);return placedCount}),0);
});
test('a second finger cannot move or end a drag',async o=>{
  const p=await o.page(); const r=await p.evaluate(()=>{startBuild(truck('trail'));const it=document.querySelector('.trayItem'),q=it.getBoundingClientRect();
    pe('pointerdown',it,q.x+5,q.y+5,1);pe('pointermove',window,300,300,1);pe('pointermove',window,33,44,7);const x=drag.lastX;pe('pointerup',window,33,44,7);const alive=!!drag;pe('pointercancel',window,300,300,1);
    return {x,alive,after:!!drag,placed:placedCount}});
  assert.deepEqual(r,{x:300,alive:true,after:false,placed:0});
});
for(const [n,w,h] of [['iPad',1180,820],['iPad mini',1133,744],['iPhone sideways',844,390],['iPhone upright',390,844]])
test('dragged part is the same size as its slot: '+n,async o=>{
  const p=await o.page(w,h); const r=await p.evaluate(()=>{startBuild(truck('trail'));const it=trayItem('body'),q=it.getBoundingClientRect();const slot=stage.querySelector('.ghost[data-part=body]').getBBox().width*stage.getScreenCTM().a;pe('pointerdown',it,q.x+5,q.y+5);const w=drag.w;pe('pointercancel',window,0,0);return w/slot});
  assert(Math.abs(r-1)<.03,'ratio '+r);
});
test('every part of every vehicle can be placed by dragging',async o=>{
  const p=await o.page(); const r=await p.evaluate(()=>TRUCKS.filter(t=>{startBuild(t);let n=0;while(document.querySelector('.trayItem')&&n++<20){const i=document.querySelector('.trayItem').dataset.part;dragTo(i,partBBoxes[i].cx,partBBoxes[i].cy)}return placedCount!==t.parts.length}).map(t=>t.id));
  assert.deepEqual(r,[]);
});
test('Back right after the last part: no finale ambush, build still counts',async o=>{
  const p=await o.page(); await p.evaluate(()=>{startBuild(truck('trail'));buildAll();$('backBtn').click()}); await p.waitForTimeout(1700);
  assert.deepEqual(await p.evaluate(()=>[isOn('finale'),isOn('garageScreen'),!!JSON.parse(localStorage[SAVE_KEY]).profiles.p1.built.trail]),[false,true,true]);
});
test('Little: Back during finishing touches counts the build and never leaks into the next',async o=>{
  const p=await o.page(1180,820,'KID','little'); await p.evaluate(()=>{startBuild(truck('trail'));buildAll();$('backBtn').click();startBuild(truck('rocket'))}); await p.waitForTimeout(2800);
  assert.deepEqual(await p.evaluate(()=>[placedCount,document.querySelectorAll('.placedPart').length,activeProfile().built.trail]),[0,0,true]);
});
test('Little: a full build finishes itself and reaches the finale',async o=>{
  const p=await o.page(1180,820,'KID','little'); await p.evaluate(()=>{startBuild(truck('mega'));buildAll()}); await p.waitForFunction(()=>isOn('finale'),null,{timeout:9000});
});
test('fireworks are visible over the finale and Drive Mode',async o=>{
  const p=await o.page(); const r=await p.evaluate(()=>{const z=i=>+getComputedStyle($(i)).zIndex;return [z('fxCanvas')>z('finale'),z('fxCanvas')>z('drive'),getComputedStyle($('fxCanvas')).pointerEvents]});
  assert.deepEqual(r,[true,true,'none']);
});
test('crash fireworks appear at the car, even far down the road',async o=>{
  const p=await o.page(); const x=await p.evaluate(()=>{let at=null;const b=burst;window.burst=(x,y)=>{at=x};const step=road('trail',[{type:'car',x:9500}],640);DRV.wx=9000;step(40,60,()=>{DRV.vx=640});window.burst=b;return at/innerWidth});
  assert(x>0&&x<1,'at '+x+' screen widths');
});
test('finale: vehicle parks on screen, reacts to taps, shows new paint',async o=>{
  const p=await o.page(); await p.evaluate(()=>{startBuild(truck('mega'));buildAll()}); await p.waitForFunction(()=>$('finaleBtns').classList.contains('show'),null,{timeout:14000}); await p.waitForTimeout(900);
  const r=await p.evaluate(()=>{const v=document.querySelector('#truckInner [data-part=body]').getBoundingClientRect();let n=0;const d=doSurprise;window.doSurprise=(...a)=>{n++;return d(...a)};
    pe('pointerdown',document.querySelector('#truckInner [data-part=wheelF]'),5,5);const mid=(v.left+v.right)/2/innerWidth;
    activeProfile().paint.mega={body:'#22c55e'};$('paintBtn').click();$('paintBack').click();
    return {mid,taps:n,green:document.querySelector('#truckInner [data-part=body]').innerHTML.includes('#22c55e'),on:isOn('finale')}});
  assert(r.mid>.3&&r.mid<.7,'mid '+r.mid); assert.equal(r.taps,1); assert(r.green); assert(r.on);
});
for(const fps of [30,60,120]) test(`ramps always launch a fast truck at ${fps} fps`,async o=>{
  const p=await o.page(); assert.equal(await p.evaluate(fps=>{let miss=0;for(let k=0;k<60;k++){const step=road('trail',[{type:'ramp',x:500+k*.37}],640);let j=false;step(fps*2,fps,()=>{DRV.vx=640;j=j||DRV.jumped});if(!j)miss++}return miss},fps),0);
});
test('slow ramp drives off the end without a "jump"; reversing never teleports up',async o=>{
  const p=await o.page(); const r=await p.evaluate(()=>{let j=false,top=0;let s=road('trail',[{type:'ramp',x:300}],100);s(260,60,()=>{DRV.vx=100;j=j||DRV.jumped});const settled=DRV.yOff;
    s=road('trail',[{type:'ramp',x:-300}],-200);s(200,60,()=>{DRV.vx=-200;top=Math.min(top,DRV.yOff)});return {j,settled,top}});
  assert.deepEqual(r,{j:false,settled:0,top:0});
});
test('cars: fast crushes, slow pushes, flying over leaves it alone',async o=>{
  const p=await o.page(); const r=await p.evaluate(()=>{let s=road('trail',[{type:'car',x:600}],600);s(40,60,()=>{DRV.vx=600});const fast=DRV.props[0].done;
    s=road('trail',[{type:'car',x:500}],100);s(200,60,()=>{DRV.vx=100});const c=DRV.props[0],slow=[c.done,c.x>560,Math.abs(DRV.wx+DRV.x1-30-c.x)<4];
    s=road('trail',[{type:'car',x:430}],640);DRV.air=true;DRV.yOff=-220;DRV.vy=-300;s(14,60,()=>{DRV.vx=640});return {fast,slow,air:DRV.props[0].done}});
  assert.deepEqual(r,{fast:true,slow:[false,true,true],air:false});
});
test('nothing spawns on top of the vehicle',async o=>{
  const p=await o.page(); assert.equal(await p.evaluate(()=>{let bad=0;for(let i=0;i<60;i++){openDrive(truck('trail'),'garage');for(let k=-1;k<=2;k++)genSegment(k);bad+=DRV.props.filter(q=>q.x<430&&q.x+200>30).length;closeDrive()}return bad}),0);
});
test('mission timers stop with Drive Mode',async o=>{
  const p=await o.page(); await p.evaluate(()=>{openDrive(truck('trail'),'garage');DRV.mission={type:'car',goal:1,count:0,label:'x'};missionTick('car');closeDrive()}); await p.waitForTimeout(3500);
  assert.equal(await p.evaluate(()=>$('missionChip').textContent),'');
});
test('vehicles react to taps in the garage and while driving',async o=>{
  const p=await o.page(); assert.deepEqual(await p.evaluate(()=>{let n=0;window.doSurprise=()=>{n++;return true};activeProfile().built.trail=true;renderGarage();document.querySelector('.truckCard [data-part=wheelF]').dispatchEvent(new MouseEvent('click',{bubbles:true}));const g=n;clearTimeout(openT);openDrive(truck('trail'),'garage');pe('pointerdown',document.querySelector('#dvVehInner [data-part=wheelF]'),200,400);const held=DRV.holdL;return [g,n-g,held]}),[1,1,true]);
});
test('full storage: photos give way, progress is always saved',async o=>{
  const p=await o.page(); assert.deepEqual(await p.evaluate(()=>{const big='x'.repeat(1200*1024);activeProfile().photos=[1,2,3,4].map(i=>({url:big+i,ts:i}));persist();createProfile('SIB','pro');localStorage.setItem('fill','y'.repeat(300*1024));
    activeProfile().built.trail=true;activeProfile().junk='z'.repeat(400*1024);const ok=persist();const d=JSON.parse(localStorage[SAVE_KEY]);return [ok,!!d.profiles.p2?.built.trail,d.profiles.p1.photos.length>0]}),[true,true,true]);
});
test('storage blocked: play goes on and grown-ups are told',async o=>{
  const p=await o.page(); assert.deepEqual(await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('QuotaExceeded')};const ok=persist();return [ok,isOn('saveWarn')]}),[false,true]);
});
test('48 photos (4 builders x 12) use under half of a 5 MB store',async o=>{
  const p=await o.page(); const kb=await p.evaluate(async()=>{let m=0;for(const t of TRUCKS)for(const b of Object.keys(PHOTO_BACKDROPS)){photoTruck=t;photoBackdrop=b;await renderPhoto();m=Math.max(m,photoDataUrl.length)}return m/1024});
  assert(kb*48<2560,'largest photo '+kb.toFixed(0)+' KB');
});
test('sound comes back after an interruption',async o=>{
  const p=await o.page(); assert.equal(await p.evaluate(async()=>{audio();await AC.suspend();pe('pointerdown',document.body,1,1);await new Promise(r=>setTimeout(r,400));return AC.state}),'running');
});
test('mute works from garage, build, finale and drive, and stays in sync',async o=>{
  const p=await o.page(); assert.deepEqual(await p.evaluate(()=>['garageScreen','buildScreen','finale','drive'].map(s=>{const b=document.querySelector('#'+s+' .muteBtn');const was=muted;b.click();const ok=muted!==was&&[...document.querySelectorAll('.muteBtn')].every(x=>x.textContent===(muted?'🔇':'🔊'))&&activeProfile().muted===muted;return ok})),[true,true,true,true]);
});
test('Cyber Volt: headlight leads, tail light trails',async o=>{
  const p=await o.page(); const r=await p.evaluate(()=>{openDrive(truck('volt'),'garage');const x=i=>document.querySelector(`#dvVehInner [data-part=${i}]`).getBoundingClientRect().x;return x('lightF')>x('lightR')+100}); assert(r);
});
test('headlight beams start at each truck\'s own lamps',async o=>{
  const p=await o.page(); const r=await p.evaluate(()=>TRUCKS.filter(t=>!isDinoVehicle(t)&&t.id!=='rexrider').map(t=>{current=t;runFinale();cancelAnimationFrame(finRAF);
    const lamp=document.querySelector('#finVeh [data-part=grille],#finVeh [data-part=guard],#finVeh [data-part=lightF]').getBoundingClientRect(),b=[...document.querySelectorAll('#beamG polygon')].map(q=>q.getBoundingClientRect());
    return b.length&&b.every(q=>q.left>=lamp.left-2&&q.left<=lamp.right+2&&q.top<lamp.bottom&&q.bottom>lamp.top)?null:t.id}).filter(Boolean)); assert.deepEqual(r,[]);
});
test('long names never collide with the truck name on photos',async o=>{
  const p=await o.page(1180,820,'WWWWWWWWWWWWWW'); assert.deepEqual(await p.evaluate(()=>TRUCKS.filter(t=>{const d=document.createElement('div');d.innerHTML=buildPhotoSVG(t,'city');document.body.appendChild(d);const [a,b]=[...d.querySelectorAll('svg>text')].map(x=>x.getBoundingClientRect());const star=[...d.querySelectorAll('svg>path')].pop().previousElementSibling.previousElementSibling.getBoundingClientRect();d.remove();return a.right>=b.left||b.right>=star.left}).map(t=>t.id)),[]);
});
test('every part of every vehicle can be painted; spare tire paints its rim',async o=>{
  const p=await o.page(); assert.deepEqual(await p.evaluate(()=>[TRUCKS.flatMap(t=>t.parts.filter(q=>tintSVG(q.svg,'#123456')===q.svg).map(q=>t.id+'.'+q.id)),baseTint(truck('trail').parts.find(q=>q.id==='spare').svg)]),[[],'#cdd6e3']);
});
test('names are shown as typed, never run as HTML',async o=>{
  const p=await o.page(1180,820,'<U>&BO'); assert.equal(await p.evaluate(()=>{openProfilePicker();return document.querySelector('.pname').textContent}),'<U>&BO');
});
for(const [w,h] of [[1180,820],[844,390],[667,375],[390,844],[375,667]]) test(`all controls are on screen at ${w}x${h}`,async o=>{
  const p=await o.page(w,h,null); const bad=await p.evaluate(async()=>{const bad=[];
    const chk=(s,sels)=>sels.forEach(q=>document.querySelectorAll(q).forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push(s+' '+q+' '+[r.left,r.top,r.right,r.bottom].map(Math.round))}));
    chk('name',['#startBtn','#nameInput','.modeCard','#nameScreen h1']);
    createProfile('KAI','pro');onProfileReady();activeProfile().built.trail=true;renderGarage();chk('garage',['#gearBtn','#garageMute','.tab']);
    for(const m of ['pro','little']){activeProfile().mode=m;for(const t of ['trex','mega','fire']){startBuild(truck(t));chk(m+' '+t,['.trayItem','#backBtn','#buildScreen .muteBtn'])}}
    openPaintShop(truck('trail'));chk('paint',['#paintBack','#paintPhoto','.swatch']);if($('paintStage').getBoundingClientRect().height<120)bad.push('paint stage tiny');
    openPhotoMode(truck('trail'),'garage');await renderPhoto();chk('photo',['#photoSave','#photoShare','#photoBack','.chip']);
    show(null);$('finale').classList.add('on');$('finaleBtns').classList.add('show');chk('finale',['#finaleBtns button','#finale .muteBtn']);
    openDrive(truck('trail'),'garage');missionChip('⭐ LAND 2 BIG JUMPS! 0/2');chk('drive',['#driveDone','#drive .muteBtn','#missionChip']);
    const a=$('missionChip').getBoundingClientRect();for(const q of ['#driveDone','#drive .muteBtn']){const b=document.querySelector(q).getBoundingClientRect();if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)bad.push('chip overlaps '+q)}
    return bad}); assert.deepEqual(bad,[]);
});
for(const [w,h] of [[390,844],[820,1180]]) test(`upright ${w}x${h}: whole vehicle visible in Drive Mode and finale`,async o=>{
  const p=await o.page(w,h); assert.deepEqual(await p.evaluate(()=>{const inView=q=>{const r=document.querySelector(q).getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>0&&r.bottom<innerHeight};
    return TRUCKS.filter(t=>{openDrive(t,'garage');cancelAnimationFrame(DRV.raf);driveFrame(1000);cancelAnimationFrame(DRV.raf);const a=inView('#dvVehInner');closeDrive();
      current=t;$('finale').classList.add('on');runFinale();cancelAnimationFrame(finRAF);const v=document.querySelector('#finVeh').getBoundingClientRect(),ok=v.width<=innerWidth;leaveFinale();return !(a&&ok)}).map(t=>t.id)}),[]);
});
test('settings: voice, mode, sound, switch and hold-to-erase all work',async o=>{
  const p=await o.page(); const saved=()=>p.evaluate(()=>JSON.parse(localStorage[SAVE_KEY]).profiles.p1);
  await p.click('#gearBtn'); await p.click('#setVoice'); await p.click('#setMode'); await p.click('#setSound');
  const s=await saved(); assert.deepEqual([s.voice,s.mode,s.muted],[false,'little',true]);
  await p.click('#setSwitch'); assert(await p.evaluate(()=>isOn('profileScreen')));
  await p.evaluate(()=>{show('garageScreen');$('gearBtn').click()});
  const b=await p.locator('#eraseProfile').boundingBox(); await p.mouse.move(b.x+20,b.y+15); await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up(); await p.waitForTimeout(2400); assert(await saved(),'short press erased');
  await p.mouse.down(); await p.waitForTimeout(3300); await p.mouse.up(); assert.equal(await saved(),undefined); assert(await p.evaluate(()=>isOn('nameScreen')));
});
test('tray labels sit under the art, centered',async o=>{
  const p=await o.page(); assert.deepEqual(await p.evaluate(()=>{startBuild(truck('fire'));return [...document.querySelectorAll('.trayItem')].filter(i=>{const s=i.querySelector('svg').getBoundingClientRect(),l=i.querySelector('.lbl');return l.getBoundingClientRect().top<s.bottom-1||getComputedStyle(l).textAlign!=='center'}).length}),0);
});
test('profile, paint, stars and level survive a reload',async o=>{
  const p=await o.page(); await p.evaluate(()=>{const q=activeProfile();q.built.trail=true;q.stars.trail=3;q.paint.trail={body:'#3b82f6'};addXP(95)}); await p.reload();
  assert.deepEqual(await p.evaluate(()=>{const q=SAVE.profiles.p1;return [q.name,q.stars.trail,q.paint.trail.body,levelInfo(q.xp).n]}),['KAI',3,'#3b82f6',3]);
});
test('works offline; a new version applies on the first launch',async o=>{
  const p=await o.page(1180,820,null,null,{serviceWorkers:'allow'}); await p.waitForFunction(()=>navigator.serviceWorker.controller);
  await p.evaluate(()=>caches.open('someone-elses-app'));
  o.server.bump=true; const re=p.waitForEvent('load',{timeout:12000}); await p.reload(); await re; await p.waitForEvent('load',{timeout:12000});
  const keys=await p.evaluate(()=>caches.keys()); o.server.bump=false;
  assert(keys.includes('bcg-TEST')&&keys.includes('someone-elses-app')&&keys.length===2,keys.join());
  await p.context().setOffline(true); await p.reload(); assert.equal(await p.evaluate(()=>TRUCKS.length),15);
});

(async()=>{
  const browser=await chromium.launch(); let failed=0; const t0=Date.now();
  const list=tests.filter(t=>!ONLY||t.name.includes(ONLY)); let next=0;
  const worker=async()=>{ while(next<list.length){ const t=list[next++]; const ctxs=[],errs=[]; let srv;
    try{
      const server={bump:false};
      srv=http.createServer((q,r)=>{let u=q.url.split('?')[0]; if(u==='/')u='/index.html'; const f=path.join(ROOT,u);
        if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.statusCode=404;return r.end()}
        r.setHeader('content-type',MIME[path.extname(f)]||'text/plain'); let b=fs.readFileSync(f);
        if(server.bump&&u==='/sw.js') b=String(b).replace(/const CACHE='[^']+'/,"const CACHE='bcg-TEST'"); r.end(b)});
      await new Promise(r=>srv.listen(0,r));
      await t.fn({server,page:async(w=1180,h=820,name='KAI',mode='pro',opts={})=>{
        const c=await browser.newContext({viewport:{width:w,height:h},serviceWorkers:'block',...opts}); ctxs.push(c);
        const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.addInitScript(helpers);
        await p.goto(`http://localhost:${srv.address().port}/`); if(name) await p.evaluate(([n,m])=>{createProfile(n,m);onProfileReady()},[name,mode]); return p}});
      assert.deepEqual(errs,[],'page errors'); console.log('ok   '+t.name);
    }catch(e){ failed++; console.log('FAIL '+t.name+'\n       '+String(e.message).split('\n').filter(Boolean).slice(0,14).join(' | ').slice(0,700)); }
    for(const c of ctxs) await c.close(); if(srv) srv.close();
  }};
  await Promise.all([1,2,3,4].map(worker)); await browser.close();
  console.log(`${list.length-failed}/${list.length} passed in ${Math.round((Date.now()-t0)/1000)}s`); process.exit(failed?1:0);
})();
