/* ============================================================
   REALISM — materials, light and fine detail for every vehicle.
   parts.js holds the shapes and base colors. This file runs once
   at load and gives each shape a finish: car paint, chrome, glass,
   rubber, lamp or dinosaur skin. The base color stays in the art,
   so the Paint Shop, ghosts, tray and matching all keep working.
   Overlays carry class "gl" and use shared gradients (FX_DEFS).
============================================================ */
const stop=(o,c,a)=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
const FX_DEFS=`
<linearGradient id="mPaint" x1="0" y1="0" x2="0" y2="1">${stop(0,'#fff',.62)}${stop(.07,'#fff',.34)}${stop(.2,'#fff',.1)}${stop(.42,'#fff',.03)}${stop(.47,'#000',.2)}${stop(.56,'#000',.08)}${stop(.8,'#000',.2)}${stop(1,'#000',.5)}</linearGradient>
<linearGradient id="mFlat" x1="0" y1="0" x2="0" y2="1">${stop(0,'#fff',.3)}${stop(.3,'#fff',.04)}${stop(1,'#000',.34)}</linearGradient>
<linearGradient id="mChrome" x1="0" y1="0" x2="0" y2="1">${stop(0,'#fff',.95)}${stop(.22,'#dfe8f2',.3)}${stop(.46,'#fff',.7)}${stop(.5,'#0c1420',.72)}${stop(.62,'#26323f',.4)}${stop(.8,'#fff',.45)}${stop(1,'#05080d',.6)}</linearGradient>
<linearGradient id="mChromeV" x1="0" y1="0" x2="1" y2="0">${stop(0,'#05080d',.6)}${stop(.18,'#fff',.85)}${stop(.36,'#fff',.1)}${stop(.6,'#0c1420',.6)}${stop(.82,'#fff',.35)}${stop(1,'#05080d',.6)}</linearGradient>
<linearGradient id="mGlass" x1="0" y1="0" x2="0" y2="1">${stop(0,'#0a1722',.9)}${stop(.55,'#17303f',.74)}${stop(1,'#5b7f92',.5)}</linearGradient>
<linearGradient id="mGlare" x1="0" y1="0" x2="1" y2=".55">${stop(0,'#fff',0)}${stop(.2,'#fff',0)}${stop(.21,'#fff',.42)}${stop(.38,'#fff',.2)}${stop(.39,'#fff',0)}${stop(.46,'#fff',0)}${stop(.47,'#fff',.22)}${stop(.53,'#fff',.14)}${stop(.54,'#fff',0)}</linearGradient>
<linearGradient id="mDark" x1="0" y1="0" x2="0" y2="1">${stop(0,'#fff',.3)}${stop(.16,'#fff',.06)}${stop(1,'#000',.5)}</linearGradient>
<radialGradient id="mLamp" cx=".42" cy=".38" r=".7">${stop(0,'#fff',1)}${stop(.45,'#fffbe6',.7)}${stop(.8,'#b98a2c',.35)}${stop(1,'#3a2c12',.7)}</radialGradient>
<radialGradient id="mTire">${stop(.52,'#000',.75)}${stop(.64,'#fff',.02)}${stop(.76,'#fff',.2)}${stop(.86,'#fff',.05)}${stop(.93,'#000',.35)}${stop(1,'#000',.65)}</radialGradient>
<radialGradient id="mRim">${stop(0,'#fff',.4)}${stop(.4,'#000',.18)}${stop(.78,'#fff',.22)}${stop(.9,'#fff',.55)}${stop(1,'#000',.55)}</radialGradient>
<radialGradient id="mDisc">${stop(0,'#222',1)}${stop(.5,'#6d747d',1)}${stop(.8,'#a5adb7',1)}${stop(1,'#4b525b',1)}</radialGradient>
<radialGradient id="mSkin" cx=".42" cy=".14" r=".95">${stop(0,'#fff',.42)}${stop(.32,'#fff',.1)}${stop(.6,'#000',.1)}${stop(1,'#000',.56)}</radialGradient>
<radialGradient id="mIris" cx=".5" cy=".5" r=".5">${stop(0,'#ffe08a',1)}${stop(.55,'#d98b16',1)}${stop(1,'#5a2f06',1)}</radialGradient>
<linearGradient id="mBone" x1="0" y1="0" x2="0" y2="1">${stop(0,'#fff',.5)}${stop(.5,'#fff',0)}${stop(1,'#5b3a12',.55)}</linearGradient>
<pattern id="mScale" width="17" height="14" patternUnits="userSpaceOnUse">
  <path d="M0 7 Q4.2 13 8.5 7 Q12.7 13 17 7 M-4.2 0 Q0 6 4.2 0 Q8.5 6 12.7 0 Q17 6 21.2 0" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1.5"/>
  <path d="M1 8.6 Q4.2 13.6 7.5 8.6 M9.5 8.6 Q12.7 13.6 16 8.6" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="1"/></pattern>
<pattern id="mAsphalt" width="110" height="134" y="426" patternUnits="userSpaceOnUse">${(()=>{let s=9,r=()=>(s=(s*16807)%2147483647)/2147483647,o='';for(let i=0;i<120;i++)o+=`<circle cx="${(r()*110).toFixed(1)}" cy="${(r()*134).toFixed(1)}" r="${(.5+r()*1.1).toFixed(1)}" fill="${r()<.5?'#fff':'#000'}" opacity="${(.06+r()*.13).toFixed(2)}"/>`;return o})()}</pattern>
<linearGradient id="mRoad" x1="0" y1="0" x2="0" y2="1">${stop(0,'#000',.5)}${stop(.14,'#000',.12)}${stop(.6,'#fff',.04)}${stop(1,'#000',.42)}</linearGradient>
<radialGradient id="mShadow">${stop(0,'#000',.62)}${stop(.6,'#000',.42)}${stop(1,'#000',0)}</radialGradient>
<radialGradient id="mSun">${stop(0,'#fff8dc',1)}${stop(.16,'#ffe2a0',.95)}${stop(.3,'#ffb867',.5)}${stop(1,'#ff8a4c',0)}</radialGradient>
<linearGradient id="skyCity" x1="0" y1="0" x2="0" y2="1">${stop(0,'#0f1c3f',1)}${stop(.34,'#38406f',1)}${stop(.56,'#99597a',1)}${stop(.7,'#ec8a5d',1)}${stop(.77,'#ffc98a',1)}</linearGradient>
<linearGradient id="skyDino" x1="0" y1="0" x2="0" y2="1">${stop(0,'#25354e',1)}${stop(.36,'#6b6273',1)}${stop(.6,'#c98459',1)}${stop(.76,'#f6c98b',1)}</linearGradient>
<radialGradient id="mPuff">${stop(0,'#ffe3c4',1)}${stop(.55,'#f0b795',.62)}${stop(1,'#b9788a',0)}</radialGradient>
<radialGradient id="mPuffDark">${stop(0,'#3d3038',1)}${stop(.6,'#4c3d45',.6)}${stop(1,'#4c3d45',0)}</radialGradient>
<linearGradient id="hazeUp" x1="0" y1="0" x2="0" y2="1">${stop(0,'#ffcf9c',0)}${stop(1,'#ffcf9c',.5)}</linearGradient>
<linearGradient id="lava" x1="0" y1="0" x2="0" y2="1">${stop(0,'#fff0a8',1)}${stop(.4,'#ff8a2a',1)}${stop(1,'#b3200c',.2)}</linearGradient>`;

/* live page copy; photos carry their own because they are drawn outside the page */
document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${FX_DEFS}</defs></svg>`);

/* ---------- which finish does a color get? ---------- */
const MAT_GLASS=/^#(bae6fd|a5f3fc)$/i, MAT_LAMP=/^#(fef3c7|fde68a|fde047|ffe9a8)$/i;
const MAT_CHROME=/^#(cbd5e1|cdd6e3|e5e7eb|94a3b8|e2e8f0|8a93a3|64748b)$/i, MAT_BONE=/^#(fef9c3|fff|e7e5e4)$/i;
function lum(h){ if(h.length===4) h='#'+[...h.slice(1)].map(c=>c+c).join(''); const n=parseInt(h.slice(1),16); return .3*(n>>16)+.59*(n>>8&255)+.11*(n&255); }
function finish(hex,kind,tag,attrs){
  if(kind==='dino') return MAT_BONE.test(hex)?['mBone']:lum(hex)<40?[]:['mSkin','mScale'];
  if(MAT_GLASS.test(hex)) return ['mGlass','mGlare'];
  if(MAT_LAMP.test(hex)) return ['mLamp'];
  if(MAT_CHROME.test(hex)){
    const w=+(attrs.match(/\swidth="([\d.]+)"/)||[])[1], h=+(attrs.match(/\sheight="([\d.]+)"/)||[])[1];
    return [w&&h&&h>w*1.5?'mChromeV':'mChrome'];
  }
  if(lum(hex)<78) return ['mDark'];
  return [tag==='path'||tag==='rect'?'mPaint':'mFlat'];
}
/* add the finish on top of every filled shape */
function realize(svg,kind){
  return svg.replace(/<(path|rect|circle|polygon|ellipse)\b([^>]*?)\/>/g,(all,tag,a)=>{
    const f=a.match(/\sfill="(#[0-9a-fA-F]{3,6})"/);
    if(!f||/data-raw|opacity=/.test(a.replace(/stroke-opacity="[^"]*"/,''))) return all;
    const geo=a.replace(/\s(fill|stroke|stroke-[a-z]+|data-tint)="[^"]*"/g,'');
    return all+finish(f[1],kind,tag,a).map(id=>`<${tag} class="gl" fill="url(#${id})"${geo}/>`).join('');
  });
}

/* ---------- fine detail: seams, handles, mirrors, rivets, drivers ---------- */
const seam=d=>`<path class="gl" d="${d}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="2"/><path class="gl" d="${d}" transform="translate(1.6 1.2)" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1"/>`;
const handle=(x,y,w=26)=>`<rect class="gl" x="${x}" y="${y}" width="${w}" height="7" rx="3.5" fill="#1b222d"/><rect class="gl" x="${x+1}" y="${y}" width="${w-2}" height="2.4" rx="1.2" fill="#fff" opacity=".75"/>`;
const mirror=(x,y,h=30)=>`<path class="gl" d="M${x} ${y+h*.6} L${x+12} ${y+h*.4}" stroke="#12161d" stroke-width="4"/><rect class="gl" x="${x+9}" y="${y}" width="13" height="${h}" rx="5" fill="#161b23"/><rect class="gl" x="${x+10.5}" y="${y+2}" width="3.4" height="${h-6}" rx="1.7" fill="#fff" opacity=".5"/>`;
const rivets=(x1,x2,y,n,r=2)=>Array.from({length:n},(_,i)=>`<circle class="gl" cx="${(x1+(x2-x1)*i/(n-1)).toFixed(1)}" cy="${y}" r="${r}" fill="#000" opacity=".38"/><circle class="gl" cx="${(x1+(x2-x1)*i/(n-1)-.6).toFixed(1)}" cy="${y-.7}" r="${r*.45}" fill="#fff" opacity=".7"/>`).join('');
const slats=(x,y,w,h,n)=>Array.from({length:n},(_,i)=>`<rect class="gl" x="${x}" y="${(y+i*h/n).toFixed(1)}" width="${w}" height="${(h/n*.5).toFixed(1)}" rx="1.5" fill="#05080d" opacity=".72"/>`).join('');
const seatWheel=(x,y)=>`<path class="gl" d="M${x-34} ${y+22} q2 -34 18 -34 q15 0 16 34 Z" fill="#05090e" opacity=".55"/><ellipse class="gl" cx="${x+16}" cy="${y+12}" rx="4.5" ry="13" transform="rotate(22 ${x+16} ${y+12})" fill="none" stroke="#05090e" stroke-opacity=".7" stroke-width="3.5"/>`;
const mud=(x1,x2,y)=>Array.from({length:26},(_,i)=>{const t=(i*.61803)%1,u=(i*.37)%1;return `<circle class="gl" cx="${(x1+(x2-x1)*t).toFixed(1)}" cy="${(y-u*u*34).toFixed(1)}" r="${(1+((i*7)%5)*.6).toFixed(1)}" fill="#4a3521" opacity=".5"/>`}).join('');
const arch=(cx,cy,r)=>`<path class="gl" d="M${cx-r} ${cy} A${r} ${r} 0 0 1 ${cx+r} ${cy}" fill="none" stroke="#11151b" stroke-width="9" stroke-linecap="butt"/><path class="gl" d="M${cx-r-3} ${cy-2} A${r+3} ${r+3} 0 0 1 ${cx+r+3} ${cy-2}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.6"/>`;

const DETAIL={
  trail:{
    body:arch(225,372,73)+arch(565,372,73)+seam('M322 256 L322 366 M470 256 L470 366')+rivets(166,310,268,7)+mud(160,480,370)+`<rect class="gl" x="598" y="306" width="54" height="17" rx="3" fill="#0b0f14" opacity=".75"/>`+slats(602,309,46,14,3),
    hood:seam('M552 248 L678 248')+`<rect class="gl" x="596" y="225" width="46" height="8" rx="3" fill="#15191f"/>`,
    door:handle(424,330)+seam('M338 322 L454 322')+seatWheel(404,284)+rivets(338,338.1,270,2),
    roof:seam('M404 158 L398 250')+`<path class="gl" d="M340 176 Q440 166 548 176" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="5"/>`,
    grille:slats(681,304,18,30,4),
    bumperF:rivets(678,710,366,3),
  },
  mega:{
    body:seam('M426 198 L426 262 M600 198 L604 262')+seam('M164 206 L404 206')+handle(574,208,22)+mud(156,670,262)+rivets(170,390,201,10,1.7),
    window:seatWheel(548,150),
    susp:Array.from({length:6},(_,i)=>`<ellipse class="gl" cx="235" cy="${276+i*14}" rx="19" ry="6" fill="none" stroke="#e11d48" stroke-width="5"/><ellipse class="gl" cx="585" cy="${276+i*14}" rx="19" ry="6" fill="none" stroke="#e11d48" stroke-width="5"/>`).join('')+rivets(214,606,262,12),
    guard:slats(664,234,14,8,1),
  },
  volt:{
    body:seam('M392 384 L388 252 M540 384 L540 250 M250 384 L250 300')+`<path class="gl" d="M112 330 L388 176 L706 252" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3"/><path class="gl" d="M114 338 L706 300 L706 330 L114 372 Z" fill="#fff" opacity=".22"/>`+handle(350,322,26)+handle(500,318,26),
    skirt:rivets(300,512,402,8),
  },
  rig:{
    sleeper:seam('M256 256 L398 256 M256 340 L398 340')+rivets(258,396,178,9)+rivets(258,396,374,9)+`<path class="gl" d="M250 300 L402 286" stroke="#fff" stroke-opacity=".7" stroke-width="4"/><path class="gl" d="M250 309 L402 295" stroke="#fbbf24" stroke-opacity=".9" stroke-width="3"/>`,
    cab:seam('M414 250 L414 374 L508 374 L508 250')+handle(424,284,24)+mirror(496,196,42)+seatWheel(478,214)+`<path class="gl" d="M408 286 L518 276" stroke="#fff" stroke-opacity=".7" stroke-width="4"/><path class="gl" d="M408 295 L518 285" stroke="#fbbf24" stroke-opacity=".9" stroke-width="3"/>`,
    hood:seam('M604 268 L604 380')+slats(546,300,44,34,5)+`<path class="gl" d="M548 382 A54 54 0 0 1 654 382" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="5"/>`,
    grille:slats(664,310,18,54,8),
    tank:rivets(332,390,404,4)+`<rect class="gl" x="352" y="390" width="16" height="8" rx="3" fill="#12161d"/>`,
    stacks:Array.from({length:7},(_,i)=>`<circle class="gl" cx="406" cy="${206+i*5}" r="1.7" fill="#05080d" opacity=".8"/>`).join(''),
    frame:rivets(140,670,391,18),
  },
  fire:{
    bodybox:handle(180,350,24)+handle(280,350,24)+`<rect class="gl" x="132" y="366" width="326" height="11" fill="#f8fafc" opacity=".9"/><rect class="gl" x="132" y="369" width="326" height="4" fill="#facc15"/>`+rivets(140,452,208,16),
    cab:seam('M472 268 L472 374 L578 374 L578 268')+handle(486,300,24)+mirror(580,212,40)+seatWheel(550,228)+`<rect class="gl" x="462" y="340" width="142" height="11" fill="#f8fafc" opacity=".9"/><rect class="gl" x="462" y="343" width="142" height="4" fill="#facc15"/>`,
    hose:`<circle class="gl" cx="392" cy="340" r="20" fill="none" stroke="#a16207" stroke-width="5" stroke-dasharray="3 1.4"/><circle class="gl" cx="392" cy="340" r="5" fill="#b91c1c"/>`,
    grille:slats(602,304,18,56,8),
  },
  garbage:{
    hopper:rivets(142,432,222,14)+rivets(142,432,376,14)+`<path class="gl" d="M170 384 q8 -40 4 -70 M352 384 q-6 -30 2 -60" stroke="#3b2f1b" stroke-opacity=".35" stroke-width="7" fill="none"/>`,
    cab:seam('M462 270 L462 376 L572 376 L572 270')+handle(476,300,24)+mirror(576,216,40)+seatWheel(544,234),
    arm:rivets(612,690,262,4)+`<path class="gl" d="M616 268 L696 248" stroke="#e5e7eb" stroke-width="5"/>`,
    grille:slats(596,310,16,46,6),
  },
  icecream:{
    body:seam('M416 182 L416 374 M544 210 L548 374')+rivets(150,510,184,16)+handle(556,300,24),
    window:`<rect class="gl" x="214" y="306" width="182" height="11" rx="3" fill="#cbd5e1"/><rect class="gl" x="214" y="306" width="182" height="4" rx="2" fill="#fff"/>`,
    cabwin:seatWheel(612,236),
    grille:slats(642,312,14,40,5),
  },
  tow:{
    bed:rivets(148,432,316,13)+`<rect class="gl" x="140" y="362" width="300" height="8" fill="#fde047" opacity=".9"/>`,
    boom:rivets(172,196,300,2)+`<path class="gl" d="M174 200 L204 312" stroke="#000" stroke-opacity=".35" stroke-width="5"/>`,
    cab:seam('M462 266 L462 370 L586 370 L586 266')+handle(480,284,24)+mirror(586,212,40)+seatWheel(552,230),
    grille:slats(610,306,16,46,6),
  },
  rocket:{
    body:seam('M452 284 L452 372 M604 276 L604 340')+handle(470,300,22)+arch(226,376,67)+arch(574,376,67),
    canopy:seatWheel(548,232),
    booster:rivets(200,366,198,9)+rivets(200,366,256,9),
  },
  gold:{
    body:seam('M426 198 L426 262 M600 198 L604 262')+handle(574,208,22)+rivets(170,390,201,10,1.7),
    window:seatWheel(548,150),
    susp:Array.from({length:6},(_,i)=>`<ellipse class="gl" cx="235" cy="${276+i*14}" rx="19" ry="6" fill="none" stroke="#fde68a" stroke-width="5"/><ellipse class="gl" cx="585" cy="${276+i*14}" rx="19" ry="6" fill="none" stroke="#fde68a" stroke-width="5"/>`).join(''),
  },
  rexrider:{ window:seatWheel(562,152) },
};

/* ---------- dinosaurs: animal colors and real anatomy ---------- */
const HIDE={
  trex:{'#4ade80':'#7f8f4e','#22c55e':'#6b7a40','#16a34a':'#54602f','#166534':'#2f3719','#d9f99d':'#cfc79a'},
  trike:{'#fb923c':'#a9794a','#f97316':'#8f6239','#ea580c':'#6f4826','#c2410c':'#5a381c','#fed7aa':'#d9c19a','#9a3412':'#4a2c14'},
  stego:{'#a78bfa':'#7d8168','#8b5cf6':'#696d55','#f472b6':'#b5653a','#fb7185':'#a25730','#ddd6fe':'#cbc6a6','#6d28d9':'#3c402e'},
  bronto:{'#2dd4bf':'#74888c','#14b8a6':'#61757a','#0f766e':'#36474b','#ccfbf1':'#c6cdc4'},
  rexrider:{'#4ade80':'#7f8f4e','#22c55e':'#6b7a40','#16a34a':'#54602f','#166534':'#2f3719'},
};
const pillar=(x,top,w,h,c)=>{const b=top+h;return `<path d="M${x-8} ${top+10} Q${x+w*.5} ${top-22} ${x+w+10} ${top+8} Q${x+w+6} ${top+h*.42} ${x+w-4} ${top+h*.62} Q${x+w+2} ${b-14} ${x+w+7} ${b-3} Q${x+w*.5} ${b+3} ${x-7} ${b-2} Q${x-2} ${b-16} ${x+4} ${top+h*.6} Q${x-6} ${top+h*.4} ${x-8} ${top+10} Z" fill="${c}" ${STK}/>`
  +[.1,.42,.74].map(k=>`<path d="M${(x+w*k).toFixed(1)} ${b} q1 -13 ${(w*.13).toFixed(1)} -13 q${(w*.12).toFixed(1)} 0 ${(w*.14).toFixed(1)} 13 Z" fill="#fef9c3" ${STK3}/>`).join('')
  +`<path class="gl" d="M${x+4} ${top+h*.55} q${w*.4} 9 ${w-10} 0 M${x+5} ${top+h*.63} q${w*.4} 8 ${w-12} 0" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="2.4"/>`};
const BODY={ // organic outlines in place of plain ellipses, same footprint
  trike:{bodyMain:`<path d="M210 334 Q206 288 262 262 Q340 232 430 250 Q500 266 524 312 Q532 366 492 402 Q430 436 340 430 Q250 424 222 384 Q210 362 210 334 Z" fill="#fb923c" ${STK}/>`},
  stego:{bodyMain:`<path d="M188 350 Q196 292 268 266 Q350 238 432 264 Q506 290 530 352 Q524 398 470 422 Q380 444 288 432 Q210 416 188 350 Z" fill="#a78bfa" ${STK}/>`},
  bronto:{bodyMain:`<path d="M200 352 Q208 296 280 276 Q360 258 438 276 Q500 296 504 350 Q500 402 440 428 Q350 448 272 430 Q206 408 200 352 Z" fill="#2dd4bf" ${STK}/>`},
};
const fold=(d,o=.26)=>`<path class="gl" d="${d}" fill="none" stroke="#000" stroke-opacity="${o}" stroke-width="3.2" stroke-linecap="round"/>`;
const HIDE_DETAIL={
  trex:{bodyMain:fold('M300 262 q-14 60 6 118 M452 270 q26 50 4 104')+`<path class="gl" d="M250 270 Q350 224 480 268 M262 288 Q350 250 470 286" stroke="#2f3719" stroke-opacity=".42" stroke-width="9" fill="none" stroke-dasharray="34 22"/>`,
    head:fold('M520 196 q-14 26 -12 52')+`<path class="gl" d="M560 158 q14 -14 40 -10" stroke="#2f3719" stroke-width="7" stroke-linecap="round" fill="none"/>`,
    jaw:`<path class="gl" d="M530 250 Q600 244 700 214 L702 224 Q610 256 534 260 Z" fill="#6b1f24" opacity=".85"/>`},
  trike:{bodyMain:fold('M286 266 q-18 60 4 140 M470 266 q22 60 -6 134'),head:fold('M628 268 q-10 20 2 34')},
  stego:{bodyMain:fold('M280 276 q-18 60 6 140 M452 280 q22 60 -6 132')},
  bronto:{bodyMain:fold('M282 288 q-16 60 4 130 M438 288 q20 56 -4 130'),neck:fold('M470 300 q22 10 38 8 M488 254 q20 10 36 6 M508 208 q18 10 32 6 M528 166 q16 8 28 4',.2)},
};

/* ---------- apply ---------- */
TRUCKS.forEach(t=>{
  const animal=isDinoVehicle(t), hide=HIDE[t.id];
  t.parts.forEach(p=>{
    if(/wheel/i.test(p.id)) return;                       // wheel() already draws the real thing
    if(BODY[t.id]&&BODY[t.id][p.id]) p.svg=BODY[t.id][p.id];
    if(animal&&t.id!=='trex'&&/^leg/.test(p.id)){
      const m=p.svg.match(/x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" rx="\d+" fill="(#\w+)"/);
      if(m) p.svg=pillar(+m[1],+m[2],+m[3],+m[4],m[5]);
    }
    if(hide) for(const a in hide) p.svg=p.svg.split(a).join(hide[a]);
    const skin=animal||/^rex|tailfin/.test(p.id);
    if(p.id!=='spare'&&!/eye/i.test(p.id)) p.svg=realize(p.svg,skin?'dino':'truck');
    const extra=((DETAIL[t.id]||{})[p.id]||'')+((HIDE_DETAIL[t.id]||{})[p.id]||'');
    p.svg+=extra;
  });
});

/* ============================================================
   WORLD — golden-hour city, prehistoric valley, working garage
============================================================ */
function seeded(seed){ let s=seed; return ()=>(s=(s*16807)%2147483647)/2147483647; }
/* one 1000-wide strip of buildings that tiles without a seam */
function skyline(seed,base,minH,maxH,color,lit,wMin){
  const r=seeded(seed); let x=0,o='';
  while(x<1000){
    let w=Math.min(wMin+r()*wMin,1000-x); if(1000-x-w<wMin*.6) w=1000-x;
    const h=minH+r()*(maxH-minH), y=base-h;
    o+=`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(w+.6).toFixed(1)}" height="${h.toFixed(0)}" fill="${color}"/><rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(w*.24).toFixed(1)}" height="${h.toFixed(0)}" fill="#ffb27a" opacity=".13"/>`;
    if(r()<.4) o+=`<rect x="${(x+w*.4).toFixed(0)}" y="${(y-18).toFixed(0)}" width="${(w*.24).toFixed(0)}" height="18" fill="${color}"/><path d="M${(x+w*.52).toFixed(0)} ${(y-18).toFixed(0)} v-22" stroke="${color}" stroke-width="2.4"/>`;
    if(lit){ let d='',dk='';
      for(let wy=y+11;wy<base-14;wy+=14) for(let wx=x+7;wx<x+w-9;wx+=11){ const q=`M${wx.toFixed(0)} ${wy.toFixed(0)}h5v7h-5z`; if(r()<.34) d+=q; else if(r()<.5) dk+=q; }
      o+=`<path d="${d}" fill="#ffd999" opacity=".85"/><path d="${dk}" fill="#05070f" opacity=".28"/>`; }
    x+=w;
  }
  return o;
}
const CITY_FAR=skyline(77,428,70,170,'#6c4a69',false,58), CITY_NEAR=skyline(4242,428,90,215,'#2b2742',true,74);
const cloud=(x,y,s,o)=>`<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}">${[[0,8,62,17],[60,-2,74,26],[118,-10,66,32],[172,2,72,24],[232,9,60,15],[104,14,130,15]].map(([cx,cy,rx,ry])=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#mPuff)"/>`).join('')}</g>`;
const range=(seed,base,h,c)=>{const r=seeded(seed);let d=`M0 ${base}`,pts=[];for(let i=0;i<=20;i++)pts.push(base-h*(.35+.65*r()));pts[20]=pts[0];pts.forEach((y,i)=>d+=` L${i*50} ${y.toFixed(0)}`);return `<path d="${d} L1000 ${base} Z" fill="${c}"/>`;};
const tree=(x,s)=>`<g transform="translate(${x} 428) scale(${s})"><path d="M-7 0 Q-3 -70 4 -134 L12 -134 Q9 -66 13 0 Z" fill="#33251c"/>${[[-62,-122],[-46,-160],[6,-176],[58,-158],[70,-118]].map(([dx,dy])=>`<path d="M8 -134 Q${dx*.5+8} ${dy-18} ${dx+8} ${dy} Q${dx*.5+6} ${dy+4} 8 -130 Z" fill="#37502b"/><path d="M8 -134 Q${dx*.5+8} ${dy-18} ${dx+8} ${dy}" fill="none" stroke="#8fa35d" stroke-opacity=".5" stroke-width="2"/>`).join('')}</g>`;
const lampPost=x=>`<g><rect x="${x}" y="286" width="7" height="142" fill="#14161f"/><path d="M${x+3} 290 q0 -16 -34 -15" fill="none" stroke="#14161f" stroke-width="6"/><ellipse cx="${x-34}" cy="279" rx="13" ry="5" fill="#ffe9b0" data-raw="1"/><path d="M${x-46} 282 L${x-92} 426 L${x+24} 426 L${x-22} 282 Z" fill="#ffe2a0" opacity=".1"/></g>`;
const rail=`<rect y="398" width="1000" height="12" fill="#a9b0bb"/><rect y="398" width="1000" height="3" fill="#fff" opacity=".6"/><rect y="406" width="1000" height="4" fill="#000" opacity=".4"/>${Array.from({length:10},(_,i)=>`<rect x="${i*100+44}" y="396" width="9" height="32" fill="#5c6470"/>`).join('')}`;

farStrip=isDino=>isDino
  ? range(31,428,150,'#a27468')+`<path d="M90 428 L238 212 Q262 200 286 212 L452 428 Z" fill="#5b4346"/><path d="M238 212 Q262 200 286 212 L276 230 Q262 222 248 230 Z" fill="#ff9a3c"/><path d="M262 222 Q252 270 266 306 Q258 340 270 372" fill="none" stroke="url(#lava)" stroke-width="9" stroke-linecap="round"/><path d="M238 214 L90 428 L200 428 Z" fill="#ffb27a" opacity=".14"/>${[[262,186,20,.5],[272,158,27,.42],[258,126,34,.34],[280,90,42,.25],[262,52,50,.16]].map(([x,y,r,o])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#mPuffDark)" opacity="${o*1.7}"/>`).join('')}`
  : CITY_FAR;
midStrip=isDino=>isDino
  ? range(58,428,54,'#4c4a34')+tree(168,.95)+tree(248,.7)+tree(712,1.05)+`<path d="M420 428 q8 -30 40 -26 q16 -20 44 -8 q32 -4 34 34 Z" fill="#33452a"/>`
  : CITY_NEAR+lampPost(200)+lampPost(700)+rail;
function skyFor(isDino){
  return `<rect width="1000" height="560" fill="url(#${isDino?'skyDino':'skyCity'})"/><circle cx="${isDino?800:760}" cy="${isDino?270:330}" r="250" fill="url(#mSun)"/>`
    +cloud(70,150,1.2,.6)+cloud(430,96,.9,.42)+cloud(690,190,1.35,.6)+`<rect y="250" width="1000" height="178" fill="url(#hazeUp)"/>`;
}
const groundFor=isDino=>`<rect y="426" width="1000" height="134" fill="${isDino?'#7b5a3c':'#3b3e46'}"/>`;
const roadPaint=(isDino,w)=>`<rect y="426" width="${w}" height="134" fill="url(#mAsphalt)"/>`+(isDino
  ? Array.from({length:Math.ceil(w/110)},(_,i)=>`<ellipse cx="${i*110+30}" cy="476" rx="18" ry="4" fill="#4d3521" opacity=".5"/><ellipse cx="${i*110+82}" cy="522" rx="26" ry="5" fill="#4d3521" opacity=".5"/><path d="M${i*110+58} 452 l9 -7 l12 3 l4 6 Z" fill="#a48660"/>`).join('')
  : `<rect y="440" width="${w}" height="4" fill="#e8e6dc" opacity=".75"/>`+Array.from({length:Math.ceil(w/110)},(_,i)=>`<path d="M${i*110+4} 496 h58 l-5 10 h-60 Z" fill="#f0bf3b" opacity=".92"/>`).join(''));
const roadShade=`<rect y="426" width="1000" height="134" fill="url(#mRoad)" pointer-events="none"/>`;
const shadowAt=(x,w,o=1)=>`<ellipse cx="${x}" cy="431" rx="${w}" ry="11" fill="url(#mShadow)" opacity="${o}"/>`;

truckScene=()=>skyFor(false)+CITY_FAR+CITY_NEAR+lampPost(170)+lampPost(860)+rail+groundFor(false)+roadPaint(false,1000)+roadShade;
dinoScene=()=>skyFor(true)+farStrip(true)+midStrip(true)+groundFor(true)+roadPaint(true,1000)+roadShade;
garageScene=()=>`<rect width="1000" height="560" fill="#4a5058"/>
  ${Array.from({length:7},(_,r)=>Array.from({length:12},(_,i)=>`<rect x="${i*90-(r%2)*45}" y="${72+r*52}" width="87" height="49" fill="#fff" opacity="${(.025+((i*7+r*5)%6)*.011).toFixed(3)}"/>`).join('')).join('')}
  <rect width="1000" height="560" fill="url(#mFlat)"/><rect width="1000" height="46" fill="#23272e"/>
  ${[170,500,830].map(x=>`<rect x="${x-96}" y="44" width="192" height="12" rx="4" fill="#fff"/><path d="M${x-96} 56 L${x-210} 426 L${x+210} 426 L${x+96} 56 Z" fill="#eaf3ff" opacity=".1"/>`).join('')}
  <rect x="52" y="140" width="250" height="150" rx="4" fill="#2d333b"/><path d="M52 140 h250 v150 h-250 z" fill="url(#mDark)"/>
  ${[80,112,144].map((x,i)=>`<path d="M${x} 162 v${64+i*12}" stroke="#c5ccd6" stroke-width="7" stroke-linecap="round"/><circle cx="${x}" cy="${168}" r="9" fill="none" stroke="#c5ccd6" stroke-width="6"/>`).join('')}
  ${[190,226,262].map((x,i)=>`<rect x="${x-6}" y="162" width="12" height="34" rx="5" fill="${['#c02626','#d88a14','#2563a8'][i]}"/><rect x="${x-2.5}" y="196" width="5" height="46" fill="#c5ccd6"/>`).join('')}
  <rect x="706" y="196" width="190" height="230" rx="6" fill="#b91c1c"/><rect x="706" y="196" width="190" height="230" rx="6" fill="url(#mPaint)"/>
  ${[212,252,292,332,372].map(y=>`<rect x="718" y="${y}" width="166" height="34" rx="3" fill="#000" opacity=".22"/><rect x="752" y="${y+6}" width="98" height="6" rx="3" fill="#e5e7eb"/>`).join('')}
  <rect y="426" width="1000" height="134" fill="#6a7079"/><rect y="426" width="1000" height="134" fill="url(#mAsphalt)"/>
  <path d="M170 426 h660 l110 134 h-880 Z" fill="#fff" opacity=".1"/>`+roadShade;
PHOTO_BACKDROPS.garage.fn=garageScene; PHOTO_BACKDROPS.city.fn=truckScene; PHOTO_BACKDROPS.volcano.fn=dinoScene;
PHOTO_BACKDROPS.city.label='🌆 City';

/* a real little hatchback for crushing */
function hatchback(hue){
  const c=['#1f8a84','#b4426a','#c98a1b','#5b5fa8'][hue%4];
  return realize(`<path d="M2 -14 Q0 -40 26 -47 L52 -52 L76 -80 Q84 -90 100 -90 L140 -90 Q158 -90 168 -76 L184 -52 Q200 -48 201 -30 L200 -14 Q198 -6 188 -6 L14 -6 Q4 -6 2 -14 Z" fill="${c}" ${STK}/>
    <path d="M64 -54 L82 -76 Q88 -83 98 -83 L112 -83 L112 -54 Z" fill="#bae6fd" ${STK3}/><path d="M119 -83 L140 -83 Q152 -83 159 -73 L171 -54 L119 -54 Z" fill="#bae6fd" ${STK3}/>
    <circle cx="190" cy="-36" r="6" fill="#dc2626"/><ellipse cx="14" cy="-34" rx="8" ry="6" fill="#fef3c7"/>`,'truck')
    +seam('M115 -52 L115 -12 M60 -50 Q54 -30 62 -12')+handle(124,-44,16)+wheel(46,0,22)+wheel(156,0,22);
}
victimCar=()=>`<g id="victim" transform="translate(700,0)">${shadowAt(100,118)}<g id="victimBody"><g transform="translate(0 404)">${hatchback(0)}</g></g></g>`;
victimCarBody=hue=>`<g class="carBody">${hatchback(hue)}</g>`;
coneSVG=dx=>`<rect x="${dx-4}" y="-7" width="52" height="7" rx="2" fill="#1b1e24"/><path d="M${dx+18} -54 h8 L${dx+40} -7 h-36 Z" fill="#f26a14"/><path d="M${dx+14.4} -42 h15.2 l3.6 12 h-22.4 Z" fill="#f5f7fa"/><path d="M${dx+18} -54 h8 L${dx+40} -7 h-36 Z" fill="url(#mChromeV)" opacity=".45"/>`;
barrelSVG=dx=>`<rect x="${dx}" y="-72" width="52" height="72" rx="6" fill="#28588f"/>${[-72,-49,-26,-5].map(y=>`<rect x="${dx-2}" y="${y}" width="56" height="5" rx="2.5" fill="#1d3f68"/><rect x="${dx-2}" y="${y}" width="56" height="1.6" fill="#fff" opacity=".5"/>`).join('')}<rect x="${dx}" y="-72" width="52" height="72" rx="6" fill="url(#mChromeV)" opacity=".6"/><path d="M${dx+8} -22 q3 10 0 20 M${dx+38} -48 q-2 9 1 16" stroke="#6b3a1b" stroke-width="4" opacity=".6" fill="none"/>`;
const propFlat=propSVG;
propSVG=p=>p.type==='ramp'
  ? `<path d="M0 0 L190 0 L190 -85 Z" fill="#6b4a2c"/><path d="M0 0 L190 0 L190 -85 Z" fill="url(#mDark)"/><path d="M-4 0 L190 -87 L190 -77 L18 0 Z" fill="#b98a55"/><path d="M-4 0 L190 -87" stroke="#ecc48c" stroke-width="2.4"/>${[60,100,140,180].map(x=>`<rect x="${x-4}" y="${-x*.447+4}" width="8" height="${x*.447-4}" fill="#3d2816"/>`).join('')}<path d="M60 0 L140 -58 M100 0 L180 -74" stroke="#3d2816" stroke-width="6"/>`
  : p.type==='bush'
  ? `<path d="M0 0 Q-8 -40 20 -48 Q30 -72 58 -64 Q88 -74 94 -46 Q114 -34 102 -8 L100 0 Z" fill="#33502a"/>${Array.from({length:38},(_,i)=>{const t=(i*.618)%1,u=(i*.414)%1;return `<ellipse cx="${(8+t*88).toFixed(0)}" cy="${(-6-u*(56-Math.abs(t-.5)*50)).toFixed(0)}" rx="7" ry="3.6" transform="rotate(${(i*47)%180} ${(8+t*88).toFixed(0)} ${(-6-u*(56-Math.abs(t-.5)*50)).toFixed(0)})" fill="${['#4b6f37','#6d8f4a','#2a4322'][i%3]}"/>`}).join('')}`
  : p.type==='car' ? shadowAtProp(100,112)+propFlat(p) : shadowAtProp(80,96)+propFlat(p);
const shadowAtProp=(x,w)=>`<ellipse class="pshadow" cx="${x}" cy="4" rx="${w}" ry="9" fill="url(#mShadow)"/>`;
