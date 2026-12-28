'use strict';
/* ---------- Chess ---------- */
const MEN=[,'<circle cx="20" cy="12.500" r="6"/><path d="M14.500 19h11l-2 3c.3 4.500 2.500 6.500 3 10h-13c.5-3.500 2.700-5.500 3-10zM11 32h18v4H11z"/>',
 '<path d="M13 32c0-6 2-9 6-12.500-3 1-5 3-8 3-2 0-3-2-2-4l5-8 1-5.500 4 3c8 0 12 7 12 15 0 4-1 6-1 9zM10 32h21v4H10z"/><circle class="eye" cx="16.500" cy="13" r="1.500"/>',
 '<circle cx="20" cy="5.500" r="2.500"/><path d="M20 8c6 5 8 9 8 13 0 3-2 5-4 6l2 5H14l2-5c-2-1-4-3-4-6 0-4 2-8 8-13zM10 32h20v4H10z"/><path class="cut" d="M20 14v8M16.500 17.500h7"/>',
 '<path d="M11 6h4v4h3V6h4v4h3V6h4v9l-3 3v11l3 3H11l3-3V18l-3-3zM9 32h22v4H9z"/>',
 '<path d="M8 11l5.500 9L15 8l5 11 5-11 1.500 12L32 11l-3.500 21h-17zM10 32h20v4H10z"/><circle cx="8" cy="10" r="2"/><circle cx="15" cy="7" r="2"/><circle cx="25" cy="7" r="2"/><circle cx="32" cy="10" r="2"/>',
 '<path d="M18.500 2.500h3v3h3v3h-3V12h-3V8.500h-3v-3h3zM20 14c3-4.500 12-3.500 12 4 0 5-4 8-5 11l1 3H12l1-3c-1-3-5-6-5-11 0-7.500 9-8.500 12-4zM10 32h20v4H10z"/>'];
const MAN_NAME=['','pawn','knight','bishop','rook','queen','king'];
duel({id:'chess',name:'Chess',G:Chess,flip:true,
  pic:'<path class="a" d="M16 38c0-8 2.500-11 7-15-3.500 1-6 3.500-9.500 3.500-2.500 0-3.500-2.500-2.500-5l6-9.500 1-6.500 5 3.500c9.500 0 14 8 14 18 0 5-1 7-1 11z"/><path d="M11 42h28"/>',
  help:['Orange plays first in the first game, then you swap. Tap a piece to see where it can go.','Castling: move the king two squares toward a rook and the rook hops over. En passant and promotion are included.','A game is drawn by stalemate, by the same position three times, after fifty moves with no capture or pawn move, or when neither side has enough left to win.'],
  ai:(s,l)=>Chess.ai(s,l),why:s=>Chess.why(s),extra:s=>Chess.check(s)?'Check!':'',
  next(s){return this.pick===null?(Chess.check(s)?'Your king is under attack. Tap a ringed piece that can help.':'Tap one of your pieces'):'Tap a dot to move there, or tap another piece'},
  score:null,
  build(){this.cells=range(64).map(i=>$('button',{class:((i>>3)+i%8)%2?'dk':'lt','aria-label':'abcdefgh'[i%8]+(8-(i>>3)),onclick:()=>this.tap(i)}));return this.bd=$('div',{class:'sq chk chs'},this.cells)},
  tap(i){if(!this.human())return;const s=this.g.s,ms=Chess.moves(s);if(this.pick!==null){const m=ms.filter(m=>m.f===this.pick&&m.t===i);if(m.length>1)return void App.sheet('Promote your pawn',null,[5,4,3,2].map((p,k)=>[MAN_NAME[p][0].toUpperCase()+MAN_NAME[p].slice(1),()=>this.play(m.find(x=>x.p===p)),k===0]));if(m.length)return this.play(m[0])}
    if(s.b[i]*s.turn>0&&this.pick!==i){if(ms.some(m=>m.f===i))this.pick=i;else{this.pick=null;App.toast(Chess.check(s)?'That piece cannot stop the check':'That piece has no moves right now')}}else this.pick=null;this.show(s);this.hint()},
  show(s,an){this.bd.querySelectorAll('.pc').forEach(e=>e.remove());const mine=this.human(),ms=this.g.over||!mine?[]:Chess.moves(s),to=this.pick===null?[]:ms.filter(m=>m.f===this.pick).map(m=>m.t),chk=Chess.check(s);
    const at=c=>`translate(${c%8*100}%,${(c>>3)*100}%)`;this.cells.forEach((b,i)=>{b.classList.toggle('to',to.includes(i)&&!s.b[i]);b.classList.toggle('from',!!s.last&&(s.last.f===i||s.last.t===i));b.classList.toggle('chkd',chk&&s.b[i]===6*s.turn)});
    s.b.forEach((v,c)=>{if(!v)return;const e=$('div',{class:`pc man p${v>0?1:2}${this.pick===c?' sel':''}${to.includes(c)?' prey':''}${chk&&ms.some(m=>m.f===c)&&this.pick===null?' mv':''}`,html:`<svg viewBox="0 0 40 40">${MEN[Math.abs(v)]}</svg>`});e.style.transform=at(c);this.bd.append(e);if(an&&an.m.t===c){e.style.zIndex=5;e.animate([{transform:at(an.m.f)},{transform:at(c)}],{duration:200,easing:'ease-out'})}})}
});

/* ---------- Backgammon ---------- */
const dieSvg=(v,x,y,s,cls)=>`<g class="die ${cls}" transform="translate(${x} ${y}) scale(${s/100})"><rect width="100" height="100" rx="20"/>${PIPS[v].map(k=>`<circle cx="${25+k%3*25}" cy="${25+(k/3|0)*25}" r="9.500"/>`).join('')}</g>`;
duel({id:'backgammon',name:'Backgammon',G:BG,
  pic:'<rect x="4" y="6" width="40" height="36" rx="3"/><path d="M24 6v36"/><path class="a" d="M6 8h7l-3.500 14zM27 40h7l-3.500-14z"/><path d="M14 8h7l-3.500 13zM35 40h7l-3.500-13z"/>',
  help:['Orange travels counterclockwise from the top right, around the left side, to the bottom right. The pale side goes the other way.','You may land on any point that does not hold two or more enemy checkers. A single checker that gets hit goes to the middle bar and must come back in before anything else moves.','Doubles give you four moves. You must use both dice if you can.','Once all 15 of your checkers are in your home corner, move them off the board. First to clear all 15 wins. There is no doubling cube.'],
  ai:(s,l)=>BG.ai(s,l),
  extra(s){return s.phase==='move'&&!this.g.over&&s.last&&s.last.hit?'Hit!':''},
  next(s){if(s.phase==='roll')return'Tap Roll to throw the dice';if(s.phase==='done')return s.stuck?`No move fits the dice, so tap End turn`:'All done. Tap End turn, or Undo to change your mind';const bar=s.bar[s.turn===1?0:1];if(this.pick!==null)return this.dests().includes('off')?'Tap the tray on the right to take it off the board':'Now tap a glowing spot to move there';if(bar)return'You were hit. Tap your checker on the middle bar to bring it back in';return`Tap a ringed checker to move ${[...new Set(s.dice)].join(' or ')}`},
  dests(){return[...new Set(BG.steps(this.g.s).filter(m=>m.f===this.pick).map(m=>m.to))]},
  canUndo(){const g=this.g;if(g.s.phase==='roll'||!g.hist.length)return false;const p=JSON.parse(g.hist.at(-1));return p.turn===g.s.turn&&p.phase==='move'&&(g.mode==='friend'||g.s.turn===1)},
  undo(){if(this.busy||!this.canUndo())return;this.g.s=JSON.parse(this.g.hist.pop());this.pick=null;this.paint()},
  controls(s){const mine=this.human();if(!mine)return null;const u=tool('undo','Undo',()=>this.undo());u.disabled=!this.canUndo();return[u,s.phase==='roll'?btn('Roll the dice',()=>this.play(BG.moves(this.g.s)[0]),'go'):btn('End turn',()=>this.play({pass:1}),s.phase==='done'?'go':'',s.phase!=='done')]},
  build(){const b=this.bd=$('div',{class:'bgm'});b.onclick=e=>{const r=b.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*14.200-.1,y=(e.clientY-r.top)/r.height*14.200-.1,bot=y>7;let c=Math.floor(x);if(c<0||c>13)return;const z=c===13?'off':c===6?'bar':bot?11-c+(c>6?1:0):12+c-(c>6?1:0);this.tap(z)};return b},
  tap(z){if(!this.human()||this.g.s.phase!=='move')return;const s=this.g.s,st=BG.steps(s),t=s.turn;if(z==='bar')z=t===1?24:-1;
    if(this.pick!==null){const o=st.filter(m=>m.f===this.pick&&m.to===z).sort((a,b)=>a.d-b.d);if(o.length)return this.play(o[0])}
    if(st.some(m=>m.f===z)&&this.pick!==z)this.pick=z;else{this.pick=null;if(typeof z==='number'&&s.b[z]*t>0)App.toast(s.bar[t===1?0:1]?'Bring in the checker on the bar first':'That checker has no move with these dice')}this.show(s);this.hint()},
  xy:i=>{const bot=i<12,c=bot?11-i+(i<6?1:0):i-12+(i>17?1:0);return[c+.5,bot]},
  show(s,an){const mine=this.human()&&s.phase==='move',st=mine?BG.steps(s):[],fr=[...new Set(st.map(m=>m.f))],to=this.pick!==null&&mine?this.dests():[];
    let h='<svg viewBox="-.1 -.1 14.200 14.200" width="100%" height="100%"><rect class="bd" width="13" height="14" rx=".25"/><rect class="br" x="6" width="1" height="14"/><rect class="tr'+(to.includes('off')?' lit':'')+'" x="13.100" width=".9" height="14" rx=".2"/>';
    for(let i=0;i<24;i++){const[x,bot]=this.xy(i);h+=`<path class="pt${i%2}${to.includes(i)?' lit':''}" d="M${x-.46} ${bot?14:0}h.92L${x} ${bot?8.400:5.600}z"/>`}
    const ck=(x,y,v,cls,n)=>`<g class="p${v>0?1:2} ${cls}"><circle class="mn" cx="${x}" cy="${y}" r=".44"/><circle class="in" cx="${x}" cy="${y}" r=".27"/>${n?`<text x="${x}" y="${y+.02}">${n}</text>`:''}</g>`;
    s.b.forEach((v,i)=>{const n=Math.abs(v);if(!n)return;const[x,bot]=this.xy(i),k=Math.min(n,6),gap=n>6?.88:.92;for(let j=0;j<k;j++){const y=bot?13.500-j*gap:.5+j*gap,top=j===k-1;h+=ck(x,y,v,(top&&fr.includes(i)?'mv ':'')+(top&&this.pick===i?'sel ':'')+(top&&an&&an.m.f!==undefined&&s.last&&s.last.to===i?'lst':''),top&&n>6?n:0)}if(to.includes(i))h+=`<circle class="go" cx="${x}" cy="${bot?13.500-k*gap:.5+k*gap}" r=".24"/>`});
    to.forEach(i=>{if(typeof i==='number'&&!s.b[i]){const[x,bot]=this.xy(i);h+=`<circle class="go" cx="${x}" cy="${bot?13.500:.5}" r=".24"/>`}});
    [1,-1].forEach((t,k)=>{const n=s.bar[k];for(let j=0;j<Math.min(n,3);j++){const top=j===Math.min(n,3)-1,id=t===1?24:-1;h+=ck(6.500,t===1?4.600-j*.9:9.400+j*.9,t,(top&&fr.includes(id)?'mv ':'')+(top&&this.pick===id?'sel':''),top&&n>3?n:0)}
      for(let j=0;j<s.off[k];j++)h+=`<rect class="of p${k+1}" x="13.200" y="${k===0?13.600-j*.4:.1+j*.4}" width=".7" height=".32" rx=".08"/>`});
    if(s.roll&&s.phase!=='roll'){const[a,b]=s.roll,dbl=a===b,left=s.dice.slice(),ds=dbl?[a,a,a,a]:[a,b],x0=(s.turn===1?10:3)-(dbl?2.200:1.100);ds.forEach((d,i)=>{const used=dbl?i>=left.length:!left.includes(d);h+=dieSvg(d,x0+i*1.150,6.500,100*.01,(used?'used ':'')+(an&&an.m.roll?'new ':'')+`p${s.turn===1?1:2}`)})}
    this.bd.innerHTML=h+'</svg>'}
});
