'use strict';
const LVL=['Easy','Medium','Hard'];
/* Shared shell for the four board duels. d: {G, ai, piece count text, build(), paint(s,info,play)} */
const duel=d=>App.add(Object.assign({
  note(g){return g.mode==='friend'?'Two players':'Against the phone, '+LVL[g.lvl]},
  save(){if(this.g)store.set('g:'+this.id,this.g)},
  menu(){return[['New game',()=>this.choose()],['Reset the score',()=>{if(this.g){this.g.tally=[0,0];this.paint()}}],['Statistics',()=>{const t=App.stats.get(this.id);App.showStats(this.name,LVL.map((l,i)=>['Against '+l,`${t['w'+i]||0} won, ${t['l'+i]||0} lost, ${t['d'+i]||0} drawn`]).concat([['Games with a friend',t.friend||0]]))}]]},
  mount(){this.g=App.saved(this.id);if(this.g){this.build0();this.go()}else this.choose(true)},
  choose(lock){chooseRival(this.name,(mode,lvl)=>{this.g={mode,lvl,tally:[0,0],starter:1,s:this.begin(1),hist:[]};this.build0();this.go()},lock,this.id)},
  begin(starter){const s=this.G.init();s.turn=starter;return s},
  again(){const g=this.g;g.starter=-g.starter;g.s=this.begin(g.starter);g.hist=[];g.over=false;g.end=null;this.build0();this.go()},
  names(){return this.g.net?this.g.net.names.map((n,i)=>i===NET.seat()?'You':n):this.g.mode==='friend'?['Player 1','Player 2']:['You','Phone']},
  build0(){App.stop();this.busy=false;this.pick=null;this.vs=$('div',{class:'vs'});this.say=$('div',{class:'say','aria-live':'polite'});this.act=$('div',{class:'row'});this.tipEl=$('div',{class:'tip',role:'status'});this.ui.info(this.g.net?'':this.g.mode==='friend'?'Two players':LVL[this.g.lvl]);const bd=this.build();if(this.flip&&this.g.net&&NET.seat()===1)bd.classList.add('flip');
    this.ui.play.replaceChildren(this.vs,this.say,$('div',{class:'stage'},bd),App.opt.tips?this.tipEl:'',this.act);this.paint()},
  hint(){const g=this.g;this.tipEl.textContent=g.over?'Swap who goes first and play again?':this.human()?this.next(g.s):'\u00a0'},
  human(){return!this.busy&&!this.g.over&&(this.g.net?this.g.s.turn===(NET.seat()?-1:1):this.g.mode==='friend'||this.g.s.turn===1)},
  paint(anim){const g=this.g,s=g.s,n=this.names(),c=this.score?this.score(s):null;
    this.vs.replaceChildren(...[1,-1].map((p,i)=>$('div',{class:`pl p${i+1}${!g.over&&s.turn===p?' on':''}`},$('i'),$('span',{},n[i],$('small',{},g.tally[i]+(g.tally[i]===1?' win':' wins'))),c&&$('b',{class:'num'},c[i]))));
    let t;const why=g.over&&this.why?this.why(s):null;if(g.over)t=(why?why+'. ':'')+(g.end===0?'A draw':g.net?(n[g.end===1?0:1]==='You'?'You win':n[g.end===1?0:1]+' wins'):g.mode==='friend'?n[g.end===1?0:1]+' wins':g.end===1?'You win':'The phone wins');else{const who=s.turn===1?0:1;t=g.net?(n[who]==='You'?'Your turn':n[who]+"'s turn"):g.mode==='friend'?n[who]+"'s turn":who?'Thinking…':'Your turn';const x=this.extra&&this.extra(s);if(x)t=x+' '+t}
    this.say.textContent=t;this.act.replaceChildren(...(g.over?[btn(g.net?'Leave':'Change players',()=>this.choose()),btn('Play again',()=>this.again(),'go')]:this.controls&&this.controls(s)||(g.net?[]:[tool('undo','Undo',()=>this.undo()),btn('New game',()=>this.choose())])));
    this.show(s,anim);this.hint();this.save()},
  play(m){const g=this.g;this.pick=null;g.hist.push(JSON.stringify(g.s));if(g.hist.length>130)g.hist.shift();const prev=g.s;g.s=this.G.play(prev,m);buzz();const e=this.G.end(g.s);
    if(e!==null){g.over=true;g.end=e;if(e)g.tally[e===1?0:1]++;if(g.mode==='friend')App.stats.add(this.id,'friend');else App.stats.add(this.id,(e===1?'w':e?'l':'d')+g.lvl);buzz(50)}
    this.paint({m,prev});this.go()},
  go(){const g=this.g;if(g.over||g.mode==='friend'||g.s.turn===1)return;this.busy=true;App.later(()=>{const m=this.ai(g.s,g.lvl);this.busy=false;this.play(m)},620+(this.animMs||0))},
  undo(){const g=this.g;if(this.busy||!g.hist.length)return;if(g.mode==='phone'){let k=g.hist.length-1;while(k>=0&&JSON.parse(g.hist[k]).turn!==1)k--;if(k<0)return;g.s=JSON.parse(g.hist[k]);g.hist.length=k}else g.s=JSON.parse(g.hist.pop());this.pick=null;this.paint()}
},d));
const chooseRival=(name,fn,lock,id)=>App.sheet(name,null,[['Pass the phone with a friend',()=>fn('friend',0),1],...(id&&NET.on()?[['Play a friend online',()=>NET.start(id)]]:[]),...LVL.map((l,i)=>['Against the phone, '+l,()=>fn('phone',i)])],lock);

/* ---------- Four in a Row ---------- */
duel({id:'four',name:'Four in a Row',G:Four,next:()=>'Tap a column to drop your disc',
  pic:'<circle class="a" cx="10" cy="38" r="6"/><circle class="a" cx="19.300" cy="28.700" r="6"/><circle class="a" cx="28.700" cy="19.300" r="6"/><circle class="a" cx="38" cy="10" r="6"/><circle cx="38" cy="38" r="5"/><circle cx="26" cy="38" r="5"/>',
  help:['Take turns dropping a disc into a column. It falls to the lowest open spot.','First to line up four wins: across, up and down, or on a diagonal.'],
  ai:(s,l)=>think(Four,s,[60,250,800][l],[2,4,11][l],[.22,.03,0][l]),
  build(){this.cells=range(42).map(i=>$('button',{'aria-label':`Column ${i%7+1}`,onclick:()=>{if(this.human()&&!this.g.s.b[i%7])this.play(i%7)}},$('div',{class:'hole'})));return $('div',{class:'four'},this.cells)},
  show(s,an){const L=Four.line(s)||[];this.cells.forEach((b,i)=>{const h=b.firstChild,v=s.b[i];h.replaceChildren();if(v){const d=$('div',{class:`disc p${v===1?1:2}${L.includes(i)?' win':''}`});if(an&&s.last===i){const r=i/7|0;d.style.setProperty('--y',-(r+1)*122+'%');d.style.setProperty('--t',.13+r*.05+'s');d.classList.add('fall')}h.append(d)}})}
});

/* ---------- Tic-Tac-Toe ---------- */
const XO=v=>v===1?'<svg viewBox="0 0 10 10"><path d="M2 2l6 6M8 2L2 8"/></svg>':'<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="3.200"/></svg>';
duel({id:'ttt',name:'Tic-Tac-Toe',G:TTT,next:()=>'Tap an empty square',
  pic:'<path d="M18 6v36M30 6v36M6 18h36M6 30h36" opacity=".5"/><path class="a" d="M8.500 8.500l7 7M15.500 8.500l-7 7M32.500 32.500l7 7M39.500 32.500l-7 7"/><circle cx="24" cy="24" r="3.800"/><circle cx="36" cy="12" r="3.800"/>',
  help:['Take turns putting your mark in an empty square. Player 1 is X and player 2 is O. Who goes first swaps each game.','Three in a row across, up and down, or on a diagonal wins. A full board with no line is a draw.'],
  ai:(s,l)=>think(TTT,s,[40,80,300][l],[1,2,9][l],[.45,.12,0][l]),
  build(){this.cells=range(9).map(i=>$('button',{'aria-label':`Square ${i+1}`,onclick:()=>{if(this.human()&&!this.g.s.b[i])this.play(i)}}));return $('div',{class:'ttt'},this.cells)},
  show(s,an){const L=TTT.line(s)||[];this.cells.forEach((b,i)=>{const v=s.b[i];b.className=(v?'p'+(v===1?1:2):'')+(L.includes(i)?' win':'')+(an&&s.last===i?' new':'');b.innerHTML=v?XO(v):''})}
});

/* ---------- Checkers ---------- */
duel({id:'checkers',name:'Checkers',G:Checkers,flip:true,next(s){return this.pick===null?(Checkers.moves(s)[0].caps.length?'You have a jump and must take it. Tap the ringed piece':'Tap a ringed piece to pick it up'):'Now tap an orange dot to move there'},
  pic:'<rect x="5" y="5" width="38" height="38" rx="4"/><path class="f" d="M5 5h12.700v12.700H5zM30.300 5H43v12.700H30.300zM17.700 17.700h12.600v12.600H17.700zM5 30.300h12.700V43H5zM30.300 30.300H43V43H30.300z" opacity=".45"/><circle class="a" cx="24" cy="24" r="10"/>',
  help:['Move one square diagonally forward onto a dark square. Jump an enemy piece to capture it, and keep jumping if you can.','If you can jump, you must. Pieces that can move have a dark ring.','Reach the far side to become a king, which moves both ways. You win when the other side has no pieces or no moves. Forty moves each with no capture and no plain piece moved is a draw.'],
  ai:(s,l)=>think(Checkers,s,[80,300,900][l],[2,4,14][l],[.2,.03,0][l]),
  score:s=>[s.b.filter(v=>v>0).length,s.b.filter(v=>v<0).length],
  extra(s){return Checkers.moves(s)[0]?.caps.length?'Must jump.':''},
  build(){this.cells=range(64).map(i=>$('button',{class:((i>>3)+i%8)%2?'dk':'lt','aria-label':'Square '+(i+1),onclick:()=>this.tap(i)}));return this.bd=$('div',{class:'sq chk'},this.cells)},
  tap(i){if(!this.human())return;const ms=Checkers.moves(this.g.s);if(this.pick!==null){const mine=ms.filter(m=>m.path[0]===this.pick);const m=mine.find(m=>m.path.at(-1)===i)||mine.find(m=>m.path.slice(1).includes(i));if(m){this.play(m);return}}
    this.pick=ms.some(m=>m.path[0]===i)&&this.pick!==i?i:null;this.show(this.g.s);this.hint()},
  show(s,an){this.bd.querySelectorAll('.pc').forEach(e=>e.remove());const ms=this.g.over?[]:Checkers.moves(s),mine=this.g.mode==='friend'||s.turn===1;const to=this.pick===null?[]:ms.filter(m=>m.path[0]===this.pick).map(m=>m.path.at(-1));
    const at=c=>`translate(${c%8*100}%,${(c>>3)*100}%)`;this.cells.forEach((b,i)=>{b.classList.toggle('to',to.includes(i));b.classList.toggle('from',!!s.last&&s.last.path.includes(i))});
    const piece=(v,c)=>{const e=$('div',{class:`pc${mine&&ms.some(m=>m.path[0]===c)?' mv':''}${this.pick===c?' sel':''}`},$('div',{class:`disc p${v>0?1:2}`}));if(Math.abs(v)===2)e.insertAdjacentHTML('beforeend','<svg viewBox="0 0 20 16"><path d="M1 3l5 4 4-6 4 6 5-4-2 12H3z"/></svg>');e.style.transform=at(c);this.bd.append(e);return e};
    s.b.forEach((v,c)=>{if(!v)return;const e=piece(v,c);if(an&&c===an.m.path.at(-1)){e.style.zIndex=5;e.animate(an.m.path.map(p=>({transform:at(p)})),{duration:190*(an.m.path.length-1),easing:'linear'})}});
    if(an)an.m.caps.forEach(c=>{const e=piece(an.prev.b[c],c);e.animate([{opacity:1},{opacity:1,offset:.5},{opacity:0}],{duration:190*an.m.caps.length}).onfinish=()=>e.remove()})}
});

/* ---------- Dots and Boxes ---------- */
duel({id:'dots',name:'Dots and Boxes',G:Dots,next:s=>s.last>=0&&Dots.BOX.some((q,i)=>s.o[i]===s.turn&&q.includes(s.last))?'You closed a box, so draw another line':'Tap between two dots to draw a line',
  pic:'<rect class="a" x="9" y="9" width="15" height="15"/><path d="M9 9h15v15H9zM24 24h15M24 39V24"/><g class="f"><circle class="f" cx="9" cy="9" r="3.400"/><circle class="f" cx="24" cy="9" r="3.400"/><circle class="f" cx="39" cy="9" r="3.400"/><circle class="f" cx="9" cy="24" r="3.400"/><circle class="f" cx="24" cy="24" r="3.400"/><circle class="f" cx="39" cy="24" r="3.400"/><circle class="f" cx="9" cy="39" r="3.400"/><circle class="f" cx="24" cy="39" r="3.400"/><circle class="f" cx="39" cy="39" r="3.400"/></g>',
  help:['Take turns drawing one line between two dots.','Draw the fourth side of a box and it is yours, and you go again. Most boxes wins.','Late in the game, count the long chains before you open one up.'],
  ai:(s,l)=>Dots.ai(s,l),score:Dots.count,
  ends:i=>i<30?[i%5,i/5|0,i%5+1,i/5|0]:[(i-30)%6,(i-30)/6|0,(i-30)%6,((i-30)/6|0)+1],
  build(){const b=this.bd=$('div',{class:'dots'});b.onclick=e=>{if(!this.human())return;const r=b.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*5.800-.4,y=(e.clientY-r.top)/r.height*5.800-.4;let best=null,bd=.45;for(let i=0;i<60;i++){const[a,c,d,f]=this.ends(i),q=Math.hypot(x-(a+d)/2,y-(c+f)/2);if(q<bd){bd=q;best=i}}if(best!==null&&!this.g.s.l[best])this.play(best)};return b},
  show(s){const C=v=>`var(--p${v===1?1:2})`;let h='<svg viewBox="-.4 -.4 5.800 5.800" width="100%" height="100%">';s.o.forEach((v,i)=>{if(v)h+=`<rect x="${i%5}" y="${i/5|0}" width="1" height="1" fill="${C(v)}" opacity=".38"/><text x="${i%5+.5}" y="${(i/5|0)+.52}" fill="${C(v)}">${this.g.mode==='friend'?(v===1?1:2):v===1?'U':'P'}</text>`});
    s.l.forEach((v,i)=>{const[a,b,c,d]=this.ends(i);h+=`<line class="ln${v?'':' off'}" x1="${a}" y1="${b}" x2="${c}" y2="${d}" ${v?`style="stroke:${C(v)};stroke-width:${i===s.last?.17:.1}"`:''}/>`});for(let y=0;y<6;y++)for(let x=0;x<6;x++)h+=`<circle cx="${x}" cy="${y}" r=".095"/>`;this.bd.innerHTML=h+'</svg>'}
});

/* ---------- Sea Battle ---------- */
App.add({id:'sea',name:'Sea Battle',
  pic:'<path d="M4 40c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3"/><path class="a" d="M5 27h38l-5 7H10z"/><path d="M14 27v-7h14v7M19 20v-8h5v8M28 23h9"/>',
  note:g=>(g.mode==='friend'?'Two players':'Against the phone, '+LVL[g.lvl]),
  help:['Each side hides five ships on a 10 by 10 grid, then takes turns firing at the other grid.','A hit lets you fire again. A miss ends your turn. Sink all five ships to win.','With a friend, the screen covers itself between turns so you can hand over the phone without showing your fleet.'],
  save(){if(this.g)store.set('g:sea',this.g)},
  menu(){return[['New game',()=>this.choose()],['Statistics',()=>{const t=App.stats.get('sea');App.showStats('Sea Battle',LVL.map((l,i)=>['Against '+l,`${t['w'+i]||0} won, ${t['l'+i]||0} lost`]).concat([['Games with a friend',t.friend||0]]))}]]},
  mount(){this.g=App.saved('sea');if(!this.g)return this.choose(true);if(this.g.mode==='friend'&&!this.g.net)this.g.phase==='over'||(this.g.ready=false);this.show()},
  choose(lock){chooseRival('Sea Battle',(mode,lvl)=>{App.stop();this.g={mode,lvl,step:'place',who:0,ready:true,f:[Sea.place(),Sea.place()],shots:[[],[]],msg:'',last:-1};this.show()},lock,'sea')},
  nm(i){return this.g.net?this.g.net.names[i]:this.g.mode==='friend'?'Player '+(i+1):i?'Phone':'You'},
  show(){const g=this.g;this.save();this.ui.info(g.net?'':g.mode==='friend'?'Two players':LVL[g.lvl]);if(g.over)return this.end();if(g.net&&g.step==='place'&&g.who!==NET.seat())return this.ui.play.replaceChildren($('div',{class:'cover'},$('h2',{},`${this.nm(g.who)} is hiding their fleet`),$('p',{},g.who?'Your fleet is set. The game starts as soon as they are ready.':'You hide yours next.')));if(!g.ready&&!g.net)return this.cover();if(g.step==='place')return this.place();this.turn()},
  cover(){const g=this.g;this.ui.play.replaceChildren($('div',{class:'cover'},$('h2',{},`Pass the phone to ${this.nm(g.who)}`),$('p',{},g.step==='place'?'Time to hide your fleet. No peeking from the other seat.':(g.msg||'Your turn to fire.')),btn(`I am ${this.nm(g.who)}`,()=>{g.ready=true;g.msg='';g.last=-1;this.show()},'go')))},
  place(){const g=this.g,f=g.f[g.who];const bd=$('div',{class:'sea big set'});
    const cells=range(100).map(()=>$('div'));bd.append(...cells);const paint=()=>cells.forEach((e,c)=>e.className=Sea.hit(f,c)?'ship':'');paint();
    let d=null;const at=e=>{const r=bd.getBoundingClientRect();return[Math.floor((e.clientX-r.left)/r.width*10),Math.floor((e.clientY-r.top)/r.height*10)]};
    bd.onpointerdown=e=>{const[x,y]=at(e),k=f.findIndex(s=>Sea.cells(s).includes(y*10+x));if(k<0)return;bd.setPointerCapture(e.pointerId);d={k,ox:x-f[k].x,oy:y-f[k].y,moved:false,x,y}};
    bd.onpointermove=e=>{if(!d)return;const[x,y]=at(e);if(x===d.x&&y===d.y)return;d.x=x;d.y=y;d.moved=true;const s={...f[d.k],x:x-d.ox,y:y-d.oy};if(Sea.fits(f,d.k,s)){f[d.k]=s;paint()}};
    bd.onpointerup=()=>{if(!d)return;if(!d.moved){const s=f[d.k],t={...s,v:!s.v};let ok=null;for(let o=0;o<s.n&&!ok;o++){const q={...t,x:t.x-(t.v?0:o),y:t.y-(t.v?o:0)};if(Sea.fits(f,d.k,q))ok=q}if(ok){f[d.k]=ok;buzz();paint()}else App.toast('No room to turn that ship here')}d=null;this.save()};bd.onpointercancel=()=>d=null;
    this.ui.play.replaceChildren($('div',{class:'say'},g.mode==='friend'&&!g.net?this.nm(g.who)+', hide your fleet':'Hide your fleet'),$('div',{class:'stage'},bd),App.tip('Drag a ship to move it. Tap it to turn it. Tap Ready when you like the layout.'),
      $('div',{class:'row'},btn('Shuffle',()=>{g.f[g.who]=Sea.place();this.place()}),btn('Ready',()=>{if(g.mode==='friend'&&g.who===0){g.who=1;g.ready=false}else{g.step='fire';g.who=0;g.ready=g.mode==='phone';g.msg=''}this.show()},'go')))},
  grid(f,shots,open,cls,fire,last){const dead=new Set(Sea.sunk(f,shots).flatMap(Sea.cells));return $('div',{class:'sea '+cls},range(100).map(c=>{const h=Sea.hit(f,c),s=shots.includes(c);return $(fire?'button':'div',{class:[s?(dead.has(c)?'hit dead':h?'hit':'miss'):open&&h?'ship':'',c===last?'new':''].join(' '),'aria-label':fire?'ABCDEFGHIJ'[c/10|0]+(c%10+1):null,onclick:fire&&!s?()=>fire(c):null})}))},
  turn(){const g=this.g,me=g.net?NET.seat():g.mode==='phone'?0:g.who,foe=1-me,mine=g.who===me&&!g.wait;const down=Sea.sunk(g.f[foe],g.shots[me]);
    const btnrow=g.wait?$('div',{class:'row'},btn(`Pass to ${this.nm(foe)}`,()=>{g.wait=false;g.who=foe;g.ready=false;this.show()},'go')):null;
    this.ui.play.replaceChildren($('div',{class:'say','aria-live':'polite'},g.net?this.netSay(me,mine):g.msg||(mine?'Pick a square to fire at':'The phone is aiming')),
      $('div',{class:'stage'},this.grid(g.f[foe],g.shots[me],false,'big',mine?c=>this.fire(c):null,g.who===me?g.last:-1)),
      $('div',{class:'under'},this.grid(g.f[me],g.shots[foe],true,'sm',null,g.who===foe?g.last:g.back??-1),$('div',{class:'fl'},$('b',{},'Enemy ships'),Sea.NAMES.map((n,i)=>$('div',{class:down.includes(g.f[foe][i])?'done':''},n+' ',$('span',{class:'num'},Sea.FLEET[i]))))),App.tip(g.wait?'That ends your turn. Hand the phone over.':mine?'Tap any square on the big grid to fire. The small grid is your own fleet.':'Watch your fleet on the small grid.'),btnrow||'');
    if(g.mode==='phone'&&g.who===1&&!g.over)App.later(()=>this.fire(Sea.aim(g.f[0],g.shots[1],g.lvl)),900)},
  netSay(me,mine){const g=this.g,m=g.msg?(g.by===me?'You'+g.msg.slice(this.nm(g.by).length):g.msg):'';if(!mine)return m?m+'. '+this.nm(1-me)+' is aiming':this.nm(1-me)+' is aiming';return !m?'Pick a square to fire at':g.by===me?m+'. Fire again':m+'. Your turn to fire'},
  fire(c){const g=this.g,w=g.who,f=g.f[1-w],sh=g.shots[w];if(sh.includes(c)||g.wait||g.over)return;const before=Sea.sunk(f,sh).length;sh.push(c);g.last=c;const hit=Sea.hit(f,c),now=Sea.sunk(f,sh);const ph=g.mode==='phone'&&w===1;buzz(hit?40:10);
    if(now.length===5){g.over=true;if(g.mode==='friend')App.stats.add('sea','friend');else App.stats.add('sea',(w?'l':'w')+g.lvl);return this.show()}
    if(hit){const name=now.length>before?Sea.NAMES[f.findIndex(s=>Sea.cells(s).includes(c))].toLowerCase():'';g.by=w;g.msg=g.net?(name?`${this.nm(w)} sank the ${name}`:`${this.nm(w)} hit`):ph?(name?`The phone sank your ${name}`:'The phone hit you'):(name?`You sank the ${name}. Fire again`:'Hit. Fire again')}
    else if(g.net){g.by=w;g.msg=this.nm(w)+' missed';g.back=c;g.last=-1;g.who=1-w}
    else if(g.mode==='friend'){g.msg='Miss';g.wait=true;this.save();this.show();g.msg=`${this.nm(w)} missed. Your turn to fire.`;return this.save()}
    else{g.msg=ph?'The phone missed. Your turn':'Miss. The phone is aiming';if(ph)g.back=c;g.who=1-w;if(!ph){this.ui.play.querySelector('.say').textContent='Miss';g.last=-1}else g.last=-1}
    this.show()},
  end(){const g=this.g,w=Sea.sunk(g.f[1],g.shots[0]).length===5?0:1;this.ui.play.replaceChildren($('div',{class:'say'},g.net?(w===NET.seat()?'You win':this.nm(w)+' wins'):g.mode==='friend'?this.nm(w)+' wins':w?'The phone wins':'You win'),
      $('div',{class:'stage'},this.grid(g.f[1-w],g.shots[w],true,'big',null,g.last)),$('div',{class:'say',style:'font-weight:400;color:var(--mute);font-size:15px'},`The winning board, after ${g.shots[w].length} shots`),
      $('div',{class:'row'},btn(g.net?'Leave':'Change players',()=>this.choose()),btn('Play again',()=>{this.g={mode:g.mode,lvl:g.lvl,step:'place',who:0,ready:true,f:[Sea.place(),Sea.place()],shots:[[],[]],msg:'',last:-1,net:g.net};this.show()},'go')));this.save()}
});

/* ---------- Dice ---------- */
const PIPS=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
App.add({id:'dice',name:'Five Dice',
  pic:'<rect x="5" y="17" width="25" height="25" rx="5"/><circle class="f" cx="12" cy="24" r="2.600"/><circle class="f" cx="23" cy="35" r="2.600"/><circle class="f" cx="17.500" cy="29.500" r="2.600"/><rect class="a" x="24" y="5" width="20" height="20" rx="4" transform="rotate(12 34 15)"/><g fill="var(--on-accent)" stroke="none"><circle cx="30" cy="9.500" r="2"/><circle cx="38" cy="20.500" r="2"/><circle cx="39.500" cy="11.500" r="2"/><circle cx="28.500" cy="18.500" r="2"/></g>',
  note:g=>(g.n===1?'Solo':g.n+' players')+`, round ${Math.min(13,g.cards[g.p].filter(x=>x!==null).length+1)} of 13`,
  help:['Roll up to three times a turn. Tap dice between rolls to keep them.','Then tap a box in your column to score it. The colored numbers show what your dice are worth right now. Each box is used once, so sometimes you take a zero.','Score 63 or more in the top six boxes for a 35 point bonus. Extra five of a kinds after your first 50 are worth 100 each.'],
  save(){if(this.g)store.set('g:dice',this.g)},
  menu(){return[['New game',()=>this.choose()],['Statistics',()=>{const t=App.stats.get('dice');App.showStats('Five Dice',[['Games finished',t.games||0],['Best score',t.best||'None yet'],['Five of a kinds',t.five||0]])}]]},
  mount(){this.g=App.saved('dice');if(this.g)this.paint();else this.choose(true)},
  choose(lock){App.sheet('How many players?','Pass the phone around after each turn.',[...[1,2,3,4].map(n=>[n===1?'Just me':n+' players',()=>this.begin(n)]),...(NET.on()?[['Play friends online',()=>NET.start('dice')]]:[])],lock)},
  begin(n,net){this.g={n,p:0,cards:range(n).map(()=>Array(13).fill(null)),bonus:Array(n).fill(0),d:[1,2,3,4,5],h:Array(5).fill(false),left:3,net};this.paint()},
  pn(p){const g=this.g;return g.net?(p===NET.seat()?'You':g.net.names[p]):'Player '+(p+1)},
  paint(rolled){const g=this.g,fresh=g.left===3,P=range(g.n),me=this.pn(g.p),wait=!!g.net&&g.p!==NET.seat()&&!g.over;this.ui.info(g.over?'':`Round ${Math.min(13,g.cards[g.p].filter(x=>x!==null).length+1)} of 13`);
    const row=(label,cells,cls='')=>$('div',{class:cls},$('div',{},label),cells);
    const cat=i=>row(DICE[i],P.map(p=>{const v=g.cards[p][i],on=p===g.p&&!g.over,just=g.did&&g.did.p===p&&g.did.i===i&&fresh;if(v!==null)return $('div',{class:(on?'cur ':'')+(just?'just':'')},v);if(!on||fresh||wait)return $('div',{class:on?'cur':''});const s=Dice.score(g.d,i,g.cards[p]);return $('button',{class:s?'pts':'pts zero','aria-label':`Score ${s} in ${DICE[i]}`,onclick:()=>this.take(i)},$('span',{},s))}));
    const sc=$('div',{class:'sc'+(g.left?'':' must'),style:`--n:${g.n}`},g.n>1&&row('',P.map(p=>$('div',{class:p===g.p&&!g.over?'cur who':''},g.net?this.pn(p).slice(0,4):'P'+(p+1)))),range(6).map(cat),row('Bonus at 63',P.map(p=>{const u=Dice.upper(g.cards[p]);return $('div',{},u>=63?'+35':u+'/63')}),'sum'),range(7).map(i=>cat(i+6)),row('Total',P.map(p=>$('div',{style:'font-weight:700'},Dice.total(g.cards[p],g.bonus[p]))),'sum'));
    if(g.over){const t=P.map(p=>Dice.total(g.cards[p],g.bonus[p])),m=Math.max(...t),w=P.filter(p=>t[p]===m);this.ui.play.replaceChildren(sc,$('div',{class:'say'},g.n===1?`Final score ${m}`:w.length>1?'A tie at '+m:g.net?(w[0]===NET.seat()?`You win with ${m}`:`${this.pn(w[0])} wins with ${m}`):`Player ${w[0]+1} wins with ${m}`),$('div',{class:'row'},btn(g.net?'Leave':'Change players',()=>this.choose()),btn('Play again',()=>this.begin(g.n,g.net),'go')));return this.save()}
    const kept=g.h.filter(Boolean).length,d=g.did;
    const say=wait?(fresh?(d?`${this.pn(d.p)} scored ${d.s} in ${DICE[d.i]}. `:'')+`${me} to roll`:`${me} ${g.left?'rolled':'rolled for the last time'}`):fresh?(d?`${g.n>1?this.pn(d.p)+' scored':'You scored'} ${d.s} in ${DICE[d.i]}`:g.net?'You go first':g.n>1?me+' goes first':'Ready to roll'):g.net?(g.left?'Keep dice or take points':'Last roll. Pick your points'):g.left?(g.n>1?me+', keep':'Keep')+' dice or take points':(g.n>1?me+', last':'Last')+' roll. Pick your points';
    const tip=wait?'Watch their dice. Your turn comes up by itself.':fresh?(g.n>1&&d&&!g.net?`Pass the phone to ${me}, then tap Roll.`:'Tap Roll to throw all five dice.'):g.left?(kept?'Roll again for something better, or tap a glowing number to take those points.':'Tap dice to keep them, then roll the others. Or tap a glowing number to take those points.'):'Tap one glowing number to write it on your sheet. Each row can be used only once.';
    const dice=$('div',{class:'dc'},g.d.map((v,i)=>$('button',{class:fresh?'blank':(g.h[i]&&g.left?'held ':'')+(g.left?'':'spent ')+(rolled&&rolled[i]?'roll':''),'aria-label':fresh?'Not rolled':`${v}${g.h[i]?', kept':''}`,html:fresh?'':svg(PIPS[v].map(k=>`<circle cx="${25+k%3*25}" cy="${25+(k/3|0)*25}" r="9.500"/>`).join(''),'','0 0 100 100')+`<em>${g.h[i]&&g.left?'Keep':''}</em>`,onclick:()=>{if(fresh||wait)return;if(!g.left)return App.toast('No rolls left. Tap a glowing number above');g.h[i]=!g.h[i];buzz(8);this.paint()}})));
    const go=wait?btn(`Waiting for ${me}`,null,'',true):fresh?btn(g.n>1&&!g.net?me+', roll':'Roll',()=>this.roll(),'go'):g.left?btn(kept===5?'All five kept. Pick your points':kept?`Roll the other ${5-kept} (${g.left} left)`:`Roll all five again (${g.left} left)`,()=>this.roll(),'go',kept===5):btn('Tap a glowing number above',null,'',true);
    const un=fresh&&g.prev&&!g.net?tool('undo','Undo',()=>this.undo()):null;
    this.ui.play.replaceChildren(sc,$('div',{class:'say','aria-live':'polite'},say),dice,$('div',{class:'tipbox'},App.tip(tip)),$('div',{class:'row'},un,go));this.save()},
  undo(){const p=this.g.prev;if(!p)return;const g=JSON.parse(p);this.g=g;this.paint()},
  roll(){const g=this.g;if(!g.left)return;g.prev=null;const r=g.h.map(h=>!h);g.d=g.d.map((v,i)=>g.h[i]?v:1+(Math.random()*6|0));g.left--;buzz(25);this.paint(r)},
  take(i){const g=this.g,c=g.cards[g.p],five=g.d.every(x=>x===g.d[0]);const s=Dice.score(g.d,i,c);g.prev=null;g.prev=JSON.stringify({...g,did:g.did});if(five){App.stats.add('dice','five');if(c[11]===50)g.bonus[g.p]++}c[i]=s;g.did={p:g.p,i,s};g.p=(g.p+1)%g.n;g.left=3;g.h=Array(5).fill(false);buzz();
    if(g.cards.every(c=>c.every(x=>x!==null))){g.over=true;App.stats.add('dice','games');g.cards.forEach((c,p)=>App.stats.best('dice','best',Dice.total(c,g.bonus[p])));buzz(60)}this.paint()}
});
