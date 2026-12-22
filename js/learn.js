/* ============================================================
   LEARN — reading + math woven into the build loop.
   A finished vehicle needs a KEY (a word) and FUEL (a number)
   before the finale. Eight small steps in each subject; each
   child's step moves up or down with how they are doing.
   Rules: no fail state, no timer, no ads, nothing leaves the
   device. A miss gives help, a second miss shows the answer.
============================================================ */
const READ_STEPS=[
  {name:'Match big and small letters', tip:'Point out letters on signs and cereal boxes. Can they find the first letter of their name?'},
  {name:'First letter of a word', tip:'Play "I spy something that starts with B" in the car.'},
  {name:'Read a short word', tip:'Write CAR, BUS and VAN on sticky notes and put them on toys to read.'},
  {name:'Tell look-alike words apart', tip:'Write CAT, CAR and CAP. Ask which one says CAR, and how they can tell.'},
  {name:'Missing middle letter', tip:'Say a word slowly, like c-a-t, and ask what sound is in the middle.'},
  {name:'Spell short words', tip:'Spell three-letter words together with magnets or on paper.'},
  {name:'Spell longer words', tip:'Let them write a shopping list or label a drawing. Close guesses are great.'},
  {name:'Read a sentence', tip:'Take turns reading: you read one page, they read the next short line.'},
];
const MATH_STEPS=[
  {name:'Count to 5', tip:'Count stairs, snacks or toy cars out loud, touching each one.'},
  {name:'Count to 10', tip:'Ask for "seven crackers, please" and count them together.'},
  {name:'What comes next, what is biggest', tip:'Count from a number that is not 1: "Start at 6. What comes next?"'},
  {name:'Add up to 5', tip:'Put 2 cars and 1 car together. How many now?'},
  {name:'How many more?', tip:'Setting the table: "We need 4 forks. You have 1. How many more?"'},
  {name:'Take away', tip:'At snack time: "You had 6 grapes and ate 2. How many are left?"'},
  {name:'Add and take away to 10', tip:'Show 7 fingers. How many more to make 10?'},
  {name:'Numbers to 20', tip:'Ask doubles: 3 and 3, 6 and 6. Then 10 and 4.'},
];
const STEPS={r:READ_STEPS,m:MATH_STEPS};

function newLearn(mode){
  const little=mode==='little';
  return {on:!little, r:{lvl:little?1:3,win:[]}, m:{lvl:little?1:2,win:[]},
    hist:{r:[],m:[]}, words:{}, review:[], facts:{}, total:0, assist:0};
}
function learnState(){ const p=activeProfile(); return p?p.learn:null; }

/* ---------- small helpers ---------- */
const rnd=n=>Math.floor(Math.random()*n);
const pick=a=>a[rnd(a.length)];
function shuffle(a){ a=[...a]; for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];} return a; }
const NUM_WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];

/* ---------- word bank (picture + word) ---------- */
const SHORT_WORDS={CAR:'🚗',BUS:'🚌',VAN:'🚐',KEY:'🔑',SUN:'☀️',DOG:'🐶',CAT:'🐱',HAT:'🎩',BOX:'📦',CUP:'☕',BED:'🛏️',EGG:'🥚',
  BEE:'🐝',PIG:'🐷',COW:'🐮',FOX:'🦊',BAT:'🦇',BUG:'🐞',PEN:'🖊️',MAP:'🗺️',NET:'🥅',ANT:'🐜',OWL:'🦉'};
const LONG_WORDS={TRUCK:'🚚',TRAIN:'🚂',ROCKET:'🚀',BOAT:'⛵',DOOR:'🚪',FIRE:'🔥',STAR:'⭐',TREE:'🌳',FISH:'🐟',FROG:'🐸',
  DUCK:'🦆',BIKE:'🚲',MOON:'🌙',DINO:'🦕',BONE:'🦴',CAKE:'🎂',BALL:'⚽'};
const ALL_WORDS={...SHORT_WORDS,...LONG_WORDS};
/* never offer two of these together: a picture could honestly be either */
const LOOK_SAME=[['BUG','BEE','ANT'],['CAR','VAN','BUS','CAB','TRUCK','BODY','HOOD','FRAME','DOOR'],['FIRE','FLAME'],['CAT','FOX'],['CUP','CAKE'],['EGG','BALL']];
const clash=(a,b)=>LOOK_SAME.some(g=>g.includes(a)&&g.includes(b));
/* one-word parts of the vehicle just built (DOOR, HOOD, LADDER…) */
function partWords(truck){
  const out={};
  (truck?truck.parts:[]).forEach(p=>{
    const w=p.label.toUpperCase();
    if(/^[A-Z]{3,6}$/.test(w)&&!/BODY|BELLY|FRAME/.test(w)) out[w]=p;
  });
  return out;
}
function partPic(part){
  const m=document.createElementNS('http://www.w3.org/2000/svg','svg');
  m.setAttribute('viewBox','0 0 800 520'); m.style.cssText='position:fixed;left:-9999px;width:800px;height:520px';
  m.innerHTML=part.svg; document.body.appendChild(m);
  let b; try{ b=m.getBBox(); }catch(e){ b={x:0,y:0,width:800,height:520}; } m.remove();
  return `<svg viewBox="${b.x-8} ${b.y-8} ${b.width+16} ${b.height+16}">${part.svg}</svg>`;
}
function wordPic(w,truck){ const pw=partWords(truck)[w]; return pw?partPic(pw):`<span class="emo">${ALL_WORDS[w]||'⭐'}</span>`; }
/* never hand over the letters already in order */
function mixTiles(w,extra){ let t; do{ t=shuffle([...w,...extra]); }while(t.filter(c=>!extra.includes(c)).join('')===w&&new Set(w).size>1); return t; }
const spellable=n=>/^[A-Z]{2,7}$/.test(n||'');

/* ---------- reading questions ---------- */
function chooseWord(bank){
  const L=learnState(), due=(L?L.review:[]).filter(w=>bank.includes(w));
  if(due.length&&Math.random()<.4) return pick(due);       // bring back words that were tricky
  const fresh=bank.filter(w=>w!==lastWord);
  return pick(fresh.length?fresh:bank);
}
let lastWord='';
function readQ(lvl,truck){
  const name=(activeProfile()||{}).name;
  const pw=Object.keys(partWords(truck));
  const wordQ=(w,o)=>({skill:'r'+lvl,word:w,pic:wordPic(w,truck),after:w.toLowerCase()+'!',...o});
  if(lvl===1){
    const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ'.split(''), mine=(name||'').replace(/[^A-Z]|I/g,'').split('');
    const c=mine.length&&Math.random()<.4?pick(mine):pick(ABC);
    const tricky=['BDPQ','MNWU','EFL','CGOQ','VWY'];
    const others=shuffle(ABC.filter(x=>x!==c&&!tricky.some(t=>t.includes(x)&&t.includes(c)))).slice(0,2);
    return {skill:'r1',pic:`<span class="big">${c.toLowerCase()}</span>`,prompt:'Find the same letter!',say:`This is the letter ${c}. Find the big ${c}.`,
      after:`Yes, ${c}!`,help:`Look for ${c}.`,choices:shuffle([c,...others]).map(x=>({html:x,ok:x===c}))};
  }
  if(lvl===2){
    const w=chooseWord(Object.keys(ALL_WORDS).concat(pw)), c=w[0];
    const others=shuffle('BCDFGHKMNPRSTV'.split('').filter(x=>x!==c&&!(c+x).match(/CK|KC|BD|DB|BP|PB|MN|NM/)&&!ALL_WORDS[x+w.slice(1)])).slice(0,2);
    return wordQ(w,{prompt:`<b class="sp">_${w.slice(1)}</b>`,say:`${w.toLowerCase()}. What letter does ${w.toLowerCase()} start with?`,
      after:`${c}. ${w.toLowerCase()} starts with ${c}!`,help:`Listen: ${w.toLowerCase()}.`,choices:shuffle([c,...others]).map(x=>({html:x,ok:x===c}))});
  }
  if(lvl===3||lvl===4){
    const bank=(lvl===3?Object.keys(SHORT_WORDS):Object.keys(ALL_WORDS)).concat(pw,pw);
    const w=chooseWord(bank), pool=Object.keys(ALL_WORDS).filter(x=>x!==w&&!clash(x,w));
    const near=x=>(x[0]===w[0]?3:0)+(x.slice(-1)===w.slice(-1)?1:0)+(x[1]===w[1]?1:0)+(x.length===w.length?1:0);
    const others=lvl===3 ? shuffle(pool.filter(x=>x[0]!==w[0]&&x.length<=4)).slice(0,2)
                         : shuffle(pool).sort((a,b)=>near(b)-near(a)).slice(0,2);
    return wordQ(w,{prompt:'Which word is it?',say:`Which word says ${w.toLowerCase()}?`,
      help:`${w.toLowerCase()} starts with ${w[0]}.`,choices:shuffle([w,...others]).map(x=>({html:x.toLowerCase(),ok:x===w,wide:true}))});
  }
  if(lvl===5){
    const w=chooseWord(Object.keys(SHORT_WORDS).filter(x=>/^[^AEIOU][AEIOU][^AEIOUWY]$/.test(x))), v=w[1];
    const others=shuffle('AEIOU'.split('').filter(x=>x!==v)).slice(0,2);
    return wordQ(w,{prompt:`<b class="sp">${w[0]}_${w[2]}</b>`,say:`${w.toLowerCase()}. Which letter is missing?`,
      after:`${w.split('').join(', ')}. ${w.toLowerCase()}!`,help:`Listen to the middle: ${w.toLowerCase()}.`,choices:shuffle([v,...others]).map(x=>({html:x,ok:x===v}))});
  }
  if(lvl===6||lvl===7){
    const L=learnState(), nameOk=spellable(name)&&(lvl===7||name.length<=5);
    const useName=nameOk&&(!(L&&L.words[name])||Math.random()<.12);   // first word anyone wants to spell: their own name
    const w=useName?name:chooseWord(lvl===6?Object.keys(SHORT_WORDS):Object.keys(LONG_WORDS).concat(pw.filter(x=>x.length>3)));
    const extra=lvl===7?[pick('ABDEGLMNOPRST'.split('').filter(x=>!w.includes(x)))]:[];
    return {skill:'r'+lvl,word:w,pic:useName?'<span class="emo">👷</span>':wordPic(w,truck),prompt:useName?'Spell your name!':'Spell it!',
      say:useName?'Spell your name!':`Spell ${w.toLowerCase()}.`,spell:w,tiles:mixTiles(w,extra),after:`${w.split('').join(', ')}. ${titleCase(w)}!`};
  }
  // step 8: a whole sentence, read alone
  if(Math.random()<.5){
    const cols={red:'#ef4444',blue:'#3b82f6',green:'#22c55e',yellow:'#facc15',pink:'#f472b6',black:'#1f2937'};
    const ks=shuffle(Object.keys(cols)).slice(0,3), s=`The truck is ${ks[0]}.`;
    return sentenceQ(s,ks.map((k,i)=>({html:miniTruck(cols[k]),ok:!i,pic:true})));
  }
  const nouns=shuffle([['dogs','🐶'],['cats','🐱'],['cars','🚗'],['bees','🐝'],['ducks','🦆'],['eggs','🥚']]), ns=shuffle([2,3,4]);
  return sentenceQ(`I see ${NUM_WORDS[ns[0]]} ${nouns[0][0]}.`,[[ns[0],0],[ns[1],0],[ns[0],1]].map(([n,k],i)=>({html:`<span class="grp">${nouns[k][1].repeat(n)}</span>`,ok:!i,pic:true})));
}
function sentenceQ(s,ch){ return {skill:'r8',pic:'',prompt:`<b class="sent">${s}</b>`,say:'Read it. Then tap the picture that matches.',after:s,help:s,choices:shuffle(ch)}; }
function miniTruck(c){ return `<svg viewBox="0 0 120 70"><path d="M6 24 L66 24 L66 10 L92 10 L108 32 L114 34 L114 52 L6 52 Z" fill="${c}" stroke="#1a2233" stroke-width="4" stroke-linejoin="round"/><path d="M73 16 L89 16 L99 31 L73 31 Z" fill="#bae6fd"/><circle cx="30" cy="54" r="12" fill="#222a38"/><circle cx="90" cy="54" r="12" fill="#222a38"/><circle cx="30" cy="54" r="5" fill="#cdd6e3"/><circle cx="90" cy="54" r="5" fill="#cdd6e3"/></svg>`; }

/* ---------- math questions ---------- */
const THINGS={truck:[['🔧','wrenches'],['🔩','bolts'],['🚗','cars'],['⛽','gas pumps']],dino:[['🥚','eggs'],['🦴','bones'],['🌿','plants'],['🍎','apples']]};
function numChoices(ans,min,max){
  const near=shuffle([ans-1,ans+1,ans+2,ans-2]).filter(n=>n>=min&&n<=max);
  return shuffle([ans,...near.slice(0,2)]).map(n=>({html:String(n),ok:n===ans}));
}
/* tappable things, five to a row so they are easy to count */
function things(e,n,cls){ return Array.from({length:n},(_,i)=>`<i class="cnt ${cls?cls(i):''}">${e}</i>`+(i%5===4&&i<n-1?'<br>':'')).join(''); }
function mathQ(lvl,truck){
  const [e,many]=pick(THINGS[truck&&isDinoVehicle(truck)?'dino':'truck']);
  const Q=o=>({skill:'m'+lvl,...o});
  if(lvl<=2){
    const n=lvl===1?1+rnd(5):6+rnd(5);
    return Q({pic:things(e,n),prompt:'How many?',say:`How many ${many}? Tap to count them.`,after:`${n}!`,help:'Tap each one and count.',choices:numChoices(n,1,lvl===1?6:12)});
  }
  if(lvl===3){
    if(Math.random()<.6){ const a=2+rnd(6);
      return Q({pic:'',prompt:`<b class="sp">${a}, ${a+1}, ${a+2}, ?</b>`,say:`${a}, ${a+1}, ${a+2}. What comes next?`,after:`${a+3}!`,help:`Count with me. ${a}, ${a+1}, ${a+2}…`,choices:numChoices(a+3,1,12)}); }
    const ns=shuffle([1,2,3,4,5,6,7,8,9,10]).slice(0,3), top=Math.max(...ns);
    return Q({pic:'',prompt:'Which is the biggest number?',say:`Which is the biggest number?`,after:`${top} is the biggest!`,help:'The biggest number comes last when you count.',choices:ns.map(n=>({html:String(n),ok:n===top}))});
  }
  if(lvl===4){
    const s=2+rnd(4), a=1+rnd(s-1), b=s-a;
    return Q({pic:`${things(e,a)}<b class="op">+</b>${things(e,b)}`,prompt:`<b class="sp">${a} + ${b} = ?</b>`,say:`${a} plus ${b}. How many altogether?`,after:`${a} plus ${b} is ${s}!`,help:'Count them all.',choices:numChoices(s,1,7)});
  }
  if(lvl===5){
    const s=3+rnd(4), a=1+rnd(s-1);
    return Q({pic:things(e,s,i=>i<a?'':'gone'),prompt:`We need ${s}. We have ${a}.<br>How many more?`,say:`We need ${s} ${many}. We have ${a}. How many more?`,after:`${a} and ${s-a} more makes ${s}!`,help:'Count the empty ones.',choices:numChoices(s-a,1,7)});
  }
  if(lvl===6){
    const s=4+rnd(7), b=1+rnd(Math.min(4,s-2));
    return Q({pic:things(e,s,i=>i>=s-b?'out':''),prompt:`<b class="sp">${s} − ${b} = ?</b>`,say:`${s} ${many}. Take away ${b}. How many are left?`,after:`${s} take away ${b} is ${s-b}!`,help:'Count the ones that are not crossed out.',choices:numChoices(s-b,1,10)});
  }
  if(lvl===7){
    if(Math.random()<.55){ const s=6+rnd(5), a=1+rnd(s-1), b=s-a;
      return Q({pic:'',prompt:`<b class="sp">${a} + ${b} = ?</b>`,say:`What is ${a} plus ${b}?`,after:`${a} plus ${b} is ${s}!`,help:'Count these.',hintPic:`${things(e,a)}<b class="op">+</b>${things(e,b)}`,choices:numChoices(s,1,12)}); }
    const s=5+rnd(6), b=1+rnd(s-1);
    return Q({pic:'',prompt:`<b class="sp">${s} − ${b} = ?</b>`,say:`What is ${s} take away ${b}?`,after:`${s} take away ${b} is ${s-b}!`,help:'Count the ones that are left.',hintPic:things(e,s,i=>i>=s-b?'out':''),choices:numChoices(s-b,0,10)});
  }
  const [a,b]=pick([()=>[10,1+rnd(10)],()=>{const d=6+rnd(5);return [d,d]},()=>[7+rnd(3),4+rnd(3)]])();
  return Q({pic:'',prompt:`<b class="sp">${a} + ${b} = ?</b>`,say:`What is ${a} plus ${b}?`,after:`${a} plus ${b} is ${a+b}!`,help:`Start at ${a} and count up ${b} more.`,hintPic:`${things(e,a)}<b class="op">+</b>${things(e,b)}`,choices:numChoices(a+b,1,22)});
}
function makeQuestion(kind,lvl,truck){ return kind==='r'?readQ(lvl,truck):mathQ(lvl,truck); }

/* ---------- adapting to the child ----------
   first try right = 1, needed help = 0. New builders move quickly to find
   their step. After that: five in a row steps up; two misses in a row, or one
   right out of four, steps down. In simulation this settles near 70% right
   first try for fast and slow learners alike: hard enough, not discouraging. */
function recordAnswer(kind,q,first){
  const L=learnState(); if(!L)return 0;
  const s=L[kind], finding=L.total<10;
  L.total++;
  s.win.push(first?1:0); if(s.win.length>5) s.win.shift();
  L.hist[kind].push(first?1:0); if(L.hist[kind].length>20) L.hist[kind].shift();
  if(q.word){
    L.review=L.review.filter(w=>w!==q.word);
    if(first) L.words[q.word]=(L.words[q.word]||0)+1;
    else { L.review.push(q.word); if(L.review.length>10) L.review.shift(); }
    lastWord=q.word;
  }
  const w=s.win, sum=a=>a.reduce((x,y)=>x+y,0), n=w.length;
  let step=0;
  if(finding){ if(n>=2&&sum(w.slice(-2))===2) step=1; else if(n>=2&&sum(w.slice(-2))===0) step=-1; }
  else if(n>=5&&sum(w)>=5) step=1;
  else if((n>=2&&sum(w.slice(-2))===0)||(n>=4&&sum(w.slice(-4))<=1)) step=-1;
  if(step) setStep(kind,s.lvl+step);
  persist();
  return step;
}
function setStep(kind,lvl){
  const s=learnState()[kind]; s.lvl=Math.max(1,Math.min(STEPS[kind].length,lvl)); s.win=[];
}

/* ---------- the question card ---------- */
const learnEl=document.getElementById('learn');
const lq=s=>learnEl.querySelector(s);
let LQ=null;   // the question on screen
function closeLearn(){ LQ=null; learnEl.classList.remove('on'); }
/* ask what this builder is due, then carry on to `done` */
function learnGate(truck,done){
  const L=learnState();
  if(!L||!L.on){ done(); return; }
  const kinds=activeProfile().mode==='little'?[L.total%2?'m':'r']:['r','m'];
  const dino=isDinoVehicle(truck);
  let i=0, xp=0;
  learnEl.style.top=document.getElementById('buildHead').offsetHeight+'px';
  learnEl.classList.add('on');
  const next=()=>{
    if(i>=kinds.length){ closeLearn(); done(xp); return; }
    const kind=kinds[i++];
    lq('.lTitle').textContent=kind==='r'?(dino?'👋 WAKE IT UP!':'🔑 TURN THE KEY!'):(dino?'🍎 FEED IT!':'⛽ FUEL IT UP!');
    askQuestion(kind,makeQuestion(kind,L[kind].lvl,truck),gain=>{ xp+=gain; next(); });
  };
  next();
}
const THINK_PRAISE=['Good thinking!','You worked it out!','You looked carefully!','Nice work!'];
const TRY_PRAISE=['You kept trying!','You stuck with it!','Now you know it!'];
function askQuestion(kind,q,done){
  const st=LQ={kind,q,misses:0,over:false,at:0,slotMiss:0,counted:0};
  const live=()=>LQ===st&&!st.over;
  lq('.lPic').innerHTML=q.pic; lq('.lPic').classList.toggle('none',!q.pic);
  lq('.lPrompt').innerHTML=q.prompt;
  const slots=lq('.lSlots'), box=lq('.lChoices'), skip=lq('.lSkip');
  slots.innerHTML=''; box.innerHTML=''; box.className='lChoices'+(q.spell?' tiles':'');
  skip.classList.remove('on');
  lq('.lSay').onclick=()=>say(q.say,{rate:.9});
  buildLater(()=>{ if(live()) skip.classList.add('on'); },12000);
  skip.onclick=()=>{ if(!live())return; st.over=true; sndPop(); done(0); };
  const wireCount=()=>lq('.lPic').querySelectorAll('.cnt').forEach(c=>c.onclick=()=>{
    if(!live()||c.dataset.n||c.classList.contains('out'))return;
    const empty=lq('.lPic .gone'); if(empty&&!c.classList.contains('gone'))return;   // "how many more" counts the gaps
    c.dataset.n=++st.counted; c.classList.add('hit'); sndPop(); say(String(st.counted));
  });
  wireCount();
  const finish=()=>{
    st.over=true;
    const first=q.spell?st.misses<=(q.spell.length>4?1:0):st.misses===0;
    recordAnswer(kind,q,first);
    sndSparkle(); sndYay();
    say(q.after+' '+pick(st.misses?TRY_PRAISE:THINK_PRAISE),{rate:.9});
    buildLater(()=>done(first?5:2),2600);
  };
  const missed=()=>{
    st.misses++; sndNope(); skip.classList.add('on');
    if(q.hintPic&&!lq('.lPic .cnt')){ lq('.lPic').innerHTML=q.hintPic; lq('.lPic').classList.remove('none'); st.counted=0; wireCount(); }
  };
  if(q.spell){
    [...q.spell].forEach(()=>slots.insertAdjacentHTML('beforeend','<span></span>'));
    q.tiles.forEach(ch=>{
      const b=document.createElement('button'); b.className='lTile'; b.textContent=ch;
      b.onclick=()=>{
        if(!live())return;
        if(ch===q.spell[st.at]){
          b.disabled=true; b.classList.add('used'); slots.children[st.at].textContent=ch; st.at++; st.slotMiss=0;
          box.querySelectorAll('.glow').forEach(x=>x.classList.remove('glow'));
          if(st.at===q.spell.length){ finish(); return; }
          sndPop(); say(ch);
        }else{
          missed(); st.slotMiss++;
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
          const want=q.spell[st.at];
          say(st.at?`Next is ${want}.`:`It starts with ${want}.`);
          if(st.slotMiss>=2){ const t=[...box.children].find(x=>!x.disabled&&x.textContent===want); if(t) t.classList.add('glow'); }
        }
      };
      box.appendChild(b);
    });
  }else{
    q.choices.forEach(c=>{
      const b=document.createElement('button'); b.className='lTile'+(c.wide?' wide':'')+(c.pic?' picT':''); b.innerHTML=c.html; if(c.ok) b.dataset.ok='1';
      b.onclick=()=>{
        if(!live()||b.disabled)return;
        if(c.ok){ b.classList.add('yes'); finish(); return; }
        missed(); b.disabled=true; b.classList.add('no');
        say(q.help,{rate:.85});
        if(st.misses>=2) box.querySelector('[data-ok]').classList.add('glow');
      };
      box.appendChild(b);
    });
  }
  say(q.say,{rate:.9});
}

/* ---------- how things work: short true facts, by part ---------- */
const TRUCK_FACTS=[
  [/^frame/i,'The frame is like a skeleton. It holds everything up.'],
  [/suspension/i,'Suspension makes bumps feel softer.'],
  [/spare/i,'A spare tire is for when one goes flat.'],
  [/mega wheel|gold wheel|dino wheel/i,'Giant wheels help a monster truck roll over cars.'],
  [/drive wheel/i,'The engine turns the drive wheels.'],
  [/wheel/i,'Round wheels roll, so heavy trucks can move.'],
  [/pipes|stacks/i,'Pipes carry the engine smoke away.'],
  [/guard/i,'The guard protects the front from bumps.'],
  [/bumper/i,'The bumper takes the bump in a little crash.'],
  [/grille/i,'The grille lets air in to cool the engine.'],
  [/hood/i,'The hood covers the front of the truck.'],
  [/door/i,'Doors keep the driver safe inside.'],
  [/soft top/i,'A soft top can fold down on sunny days.'],
  [/sleeper/i,'Drivers sleep in the sleeper cab on long trips.'],
  [/^cab$/i,'The cab is where the driver sits.'],
  [/fuel tank/i,'The fuel tank holds what makes the engine go.'],
  [/windshield/i,'The windshield blocks wind and bugs.'],
  [/serving/i,'The ice cream comes out of the serving window.'],
  [/window/i,'Windows let the driver see all around.'],
  [/tail light/i,'Red tail lights tell the car behind: I am here!'],
  [/siren/i,'Flashing lights say: please move over!'],
  [/light/i,'Bright lights help the driver see at night.'],
  [/bed cover/i,'The cover keeps things in the back dry.'],
  [/steel/i,'Steel is a very strong metal.'],
  [/fender/i,'Fenders stop mud from splashing.'],
  [/rescue box/i,'Firefighters keep their tools in here.'],
  [/ladder/i,'Ladders help firefighters reach high places.'],
  [/shield/i,'F D stands for Fire Department.'],
  [/hose/i,'The hose rolls up on a reel so it does not tangle.'],
  [/hopper/i,'Trash gets dumped into the hopper.'],
  [/lid/i,'The lid keeps trash from blowing away.'],
  [/lift arm/i,'The strong arm lifts heavy trash bins.'],
  [/recycle/i,'Recycling turns old things into new things.'],
  [/awning/i,'An awning makes shade.'],
  [/cone/i,'The giant cone says: ice cream here!'],
  [/menu/i,'A menu shows what you can buy.'],
  [/tow bed/i,'The bed can carry a car that will not start.'],
  [/boom/i,'The boom is a strong arm for lifting.'],
  [/hook/i,'The hook and chain pull broken cars.'],
  [/beacon/i,'Amber is an orange-yellow color. It says: be careful!'],
  [/diamond/i,'Diamond is one of the hardest things on Earth.'],
  [/decal/i,'A decal is a big sticker.'],
  [/canopy/i,'The canopy is a clear cover over the driver.'],
  [/booster/i,'A booster gives a big extra push.'],
  [/fin/i,'A fin helps it go straight.'],
  [/rocket flame/i,'Hot gas shoots back, and the rocket goes forward.'],
  [/gold body/i,'Gold does not rust.'],
];
const DINO_FACTS={
  trex:{tail:'A heavy tail helped T-Rex balance.',teeth:'Some T-Rex teeth were as long as a banana.',jaw:'T-Rex had one of the strongest bites ever.',arms:'T-Rex arms were tiny, but strong.',head:'A T-Rex head was longer than you are tall!',legB:'T-Rex walked on two big legs.'},
  trike:{horns:'Triceratops means three-horned face.',frill:'The frill was a big bony shield.',head:'Its beak snipped tough plants.',legF:'Triceratops walked on four legs.',spots:'Spots can help an animal hide.'},
  stego:{spikesTail:'Stegosaurus could swing its spiky tail to stay safe.',platesBig:'Stegosaurus had bony plates along its back.',head:'Stegosaurus had a very small brain.',legB:'Its back legs were longer than its front legs.'},
  bronto:{neck:'A long neck helped it reach lots of plants.',tail:'Its long tail was thin at the end, like a whip.',head:'Brontosaurus ate plants, not meat.',legB:'It took four strong legs to hold up that big body.'},
  rexrider:{rexhead:'A T-Rex head was longer than you are tall!',rexjaw:'T-Rex had one of the strongest bites ever.',tailfin:'A heavy tail helped T-Rex balance.'},
};
function partFact(truck,part){
  const d=DINO_FACTS[truck.id];
  if(d&&d[part.id]) return d[part.id];
  if(truck.cat==='dino'&&truck.id!=='rexrider') return null;
  const f=TRUCK_FACTS.find(([re])=>re.test(part.label));
  return f?f[1]:null;
}
/* new facts first; repeats only now and then */
function teachFact(truck,part){
  const L=learnState(); if(!L||!L.on)return false;
  const f=partFact(truck,part); if(!f)return false;
  if(L.facts[f]&&Math.random()>.2)return false;
  L.facts[f]=1; wordBar(f,'fact'); say(f,{rate:.95}); return true;
}
/* the word he hears is also the word he sees */
let wordBarT=null;
function wordBar(txt,cls){
  const el=document.getElementById('wordBar');
  el.textContent=txt; el.className='on '+(cls||'');
  clearTimeout(wordBarT); wordBarT=setTimeout(()=>{el.className='';},cls==='fact'?5000:2600);
}

/* ---------- grown-ups: progress report ---------- */
function openReport(){ renderReport(); document.getElementById('learnPanel').classList.add('on'); }
function renderReport(){
  const p=activeProfile(), L=p.learn, box=document.getElementById('reportBody');
  const row=(k,title)=>{
    const s=L[k], st=STEPS[k][s.lvl-1], h=L.hist[k];
    return `<section><h3>${title}</h3><div class="rStep">Step ${s.lvl} of ${STEPS[k].length}: <b>${st.name}</b></div>
      <div class="rBar">${STEPS[k].map((_,i)=>`<i class="${i<s.lvl-1?'full':i===s.lvl-1?'now':''}"></i>`).join('')}</div>
      <div class="rSmall">${h.length?`Right on the first try: ${h.reduce((a,b)=>a+b,0)} of the last ${h.length}`:'No questions answered yet'}</div>
      <div class="rBtns"><button class="setBtn" data-k="${k}" data-d="-1" ${s.lvl===1?'disabled':''}>◀ Easier</button><button class="setBtn" data-k="${k}" data-d="1" ${s.lvl===STEPS[k].length?'disabled':''}>Harder ▶</button></div>
      <div class="rTip">💡 <b>Try together:</b> ${st.tip}</div></section>`;
  };
  const known=Object.keys(L.words).filter(w=>L.words[w]>=2&&!L.review.includes(w));
  box.innerHTML=`<div class="setWho">Builder: ${escHTML(p.name)}</div>${L.on?'':'<div class="rTip">Learning questions are OFF for this builder.</div>'}
    ${row('r','📖 Reading')}${row('m','🔢 Math')}
    <section><h3>⭐ Words</h3><div class="rSmall"><b>Knows (${known.length}):</b> ${known.map(escHTML).join(', ')||'none yet. A word counts after two first-try answers.'}</div>
    <div class="rSmall"><b>Practicing:</b> ${L.review.map(escHTML).join(', ')||'none right now'}</div></section>
    <div class="rSmall">Steps move by themselves as they play. This shows practice in the game. It is not a school test. Everything stays on this device.</div>`;
  box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ sndPop(); setStep(b.dataset.k,L[b.dataset.k].lvl+ +b.dataset.d); persist(); renderReport(); });
}
