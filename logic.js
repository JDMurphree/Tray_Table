'use strict';
/* Pure game rules, no screen code. */
const rnd32=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const shuffle=(a,r=Math.random)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const range=n=>Array.from({length:n},(_,i)=>i);
const pick=(a,r=Math.random)=>a[r()*a.length|0];
const clone=o=>JSON.parse(JSON.stringify(o));
/* cards: 0-51, suit 0 spade 1 heart 2 diamond 3 club, rank 0=A..12=K */
const suit=c=>c%52/13|0, rank=c=>c%13, isRed=c=>{const s=suit(c);return s===1||s===2};
const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

/* ---------- Solitaire ---------- */
const Klon={
  deal(seed,drawN){const d=shuffle(range(52),rnd32(seed));const tab=[];
    for(let i=0;i<7;i++)tab.push({d:d.splice(0,i+1),n:i});
    return{seed,k:drawN,stock:d,waste:[],found:[0,0,0,0],tab,moves:0,t:0}},
  fitsTab(s,c,i){const p=s.tab[i].d;if(!p.length)return rank(c)===12;const t=p[p.length-1];return rank(t)===rank(c)+1&&isRed(t)!==isRed(c)},
  fitsFound(s,c){return s.found[suit(c)]===rank(c)},
  draw(s){if(!s.stock.length){if(!s.waste.length)return false;s.stock=s.waste.reverse();s.waste=[];}
    else for(let i=0;i<s.k&&s.stock.length;i++)s.waste.push(s.stock.pop());
    s.moves++;return true},
  /* from: {z:'w'} | {z:'t',i,j} | {z:'f',i}; to: {z:'t',i} | {z:'f'} */
  cards(s,f){if(f.z==='w')return s.waste.slice(-1);if(f.z==='f')return s.found[f.i]?[f.i*13+s.found[f.i]-1]:[];return f.j>=s.tab[f.i].n?s.tab[f.i].d.slice(f.j):[]},
  can(s,f,to){const c=Klon.cards(s,f);if(!c.length)return false;
    if(to.z==='f')return f.z!=='f'&&c.length===1&&Klon.fitsFound(s,c[0]);
    if(f.z==='t'&&f.i===to.i)return false;return Klon.fitsTab(s,c[0],to.i)},
  move(s,f,to){if(!Klon.can(s,f,to))return false;const c=Klon.cards(s,f);
    if(f.z==='w')s.waste.pop();else if(f.z==='f')s.found[f.i]--;
    else{const p=s.tab[f.i];p.d.length=f.j;if(p.n&&p.n===p.d.length)p.n--}
    if(to.z==='f')s.found[suit(c[0])]++;else s.tab[to.i].d.push(...c);
    s.moves++;return true},
  won:s=>s.found.every(n=>n===13),
  open:s=>!s.stock.length&&!s.waste.length&&s.tab.every(p=>!p.n),
  /* useful moves, best first */
  ideas(s){const out=[];const src=[];s.tab.forEach((p,i)=>{if(p.d.length){src.push({z:'t',i,j:p.d.length-1});if(p.n<p.d.length-1)src.push({z:'t',i,j:p.n})}});if(s.waste.length)src.push({z:'w'});
    const low=Math.min(...s.found);
    for(const f of src){const c=Klon.cards(s,f);const whole=f.z==='t'&&f.j===s.tab[f.i].n;
      if(Klon.can(s,f,{z:'f'}))out.push({f,to:{z:'f'},v:rank(c[0])<=low+1?100:(whole&&s.tab[f.i].n?60:30)});
      if(f.z==='t'&&!whole)continue;
      for(let i=0;i<7;i++)if(Klon.can(s,f,{z:'t',i})){
        if(f.z==='t'&&!s.tab[f.i].n&&!s.tab[i].d.length)continue;
        if(!s.tab[i].d.length&&out.some(o=>o.f===f&&o.to.z==='t'))continue;
        out.push({f,to:{z:'t',i},v:f.z==='w'?40:s.tab[f.i].n?70+s.tab[f.i].n:20})}}
    return out.sort((a,b)=>b.v-a.v)},
  /* random playout, used to collect deals that are proven winnable */
  playout(seed,k,r){const s=Klon.deal(seed,k);let idle=0;
    for(let n=0;n<900;n++){if(Klon.won(s)||s.tab.every(p=>!p.n)&&k===1)return true;
      const m=Klon.ideas(s).filter(o=>o.v>20||r()<.12);
      if(m.length&&(m[0].v>=70||r()<.75)){const x=m[0].v>=100||r()<.7?m[0]:pick(m,r);Klon.move(s,x.f,x.to);if(x.v>20)idle=0}
      else{if(!Klon.draw(s))return Klon.won(s);if(++idle>40)return false}}
    return Klon.won(s)}
};

/* ---------- Blackjack ---------- */
const BJ={
  val:c=>Math.min(rank(c)+1,10),
  total(h){let t=0,a=0;for(const c of h){t+=BJ.val(c);if(rank(c)===0)a=1}return a&&t+10<=21?{t:t+10,soft:true}:{t,soft:false}},
  natural:h=>h.length===2&&BJ.total(h).t===21,
  /* standard 6-deck, dealer stands on all 17s, double after split */
  /* one deck: same rules, but a handful of plays change because each card you see matters more */
  advice1(h,d,t,soft,v,D,canS){const pair=h.length===2&&v===BJ.val(h[1]);
    if(canS&&pair){if((v===2||v===6)&&d===7||v===3&&d===8||v===7&&d===8||v===4&&d===4)return'split'}
    else if(pair&&v===7&&d===10)return'stand';
    if(canS&&pair&&v===7&&d===10)return'stand';
    if(canS&&pair)return null;
    if(soft){if(t===19&&d===6)return D('stand');if(t===18&&d===11)return'stand';if(t===17&&d===2)return D('hit');if(t<=14&&d===4)return D('hit');return null}
    if(t===11)return D('hit');if(t===9&&d===2)return D('hit');if(t===8&&(d===5||d===6)&&!h.some(c=>BJ.val(c)===6))return D('hit');return null},
  advice(h,up,canD,canS,decks,canG){const d=up===1?11:up,{t,soft}=BJ.total(h),D=(x)=>canD?'double':x,v=BJ.val(h[0]);
    if(canG&&h.length===2&&!soft){const e=v===8&&BJ.val(h[1])===8;const ten=h.some(c=>BJ.val(c)===10),one=decks===1;if(t===16&&!e&&(d===10||d===11&&(!one||ten)||d===9&&!one)||t===15&&d===10&&!(one&&(v===7||v===8))||one&&v===7&&t===14&&d===10)return'surrender'}
    if(decks===1){const x=BJ.advice1(h,d,t,soft,v,D,canS);if(x)return x}
    if(canS&&h.length===2&&v===BJ.val(h[1])){
      if(v===1||v===8)return'split';
      if(v===9&&d!==7&&d<10)return'split';
      if((v===2||v===3||v===7)&&d<=7)return'split';
      if(v===6&&d<=6)return'split';
      if(v===4&&(d===5||d===6))return'split'}
    if(soft){if(t>=19)return'stand';
      if(t===18)return d<=2?'stand':d<=6?D('stand'):d<=8?'stand':'hit';
      if(t===17)return d>=3&&d<=6?D('hit'):'hit';
      if(t>=15)return d>=4&&d<=6?D('hit'):'hit';
      return d>=5&&d<=6?D('hit'):'hit'}
    if(t>=17)return'stand';if(t>=13)return d<=6?'stand':'hit';if(t===12)return d>=4&&d<=6?'stand':'hit';
    if(t===11)return d<=10?D('hit'):'hit';if(t===10)return d<=9?D('hit'):'hit';if(t===9)return d>=3&&d<=6?D('hit'):'hit';return'hit'},
  /* returns chips handed back for a hand whose bet was already paid in */
  pay(hand,dealer,split){const p=BJ.total(hand.c).t,d=BJ.total(dealer).t,pn=!split&&BJ.natural(hand.c),dn=BJ.natural(dealer);
    if(p>21)return['Bust',0];if(pn&&!dn)return['Blackjack',hand.bet*2.5];if(dn&&!pn)return['Lose',0];
    if(d>21||p>d)return['Win',hand.bet*2];if(p===d)return['Push',hand.bet];return['Lose',0]}
};

/* ---------- Video poker ---------- */
const VP_PAY=[['Royal flush',250],['Straight flush',50],['Four of a kind',25],['Full house',9],['Flush',6],['Straight',4],['Three of a kind',3],['Two pair',2],['Jacks or better',1]];
const VP={
  rate(h){const rs=h.map(rank).sort((a,b)=>a-b),n={};rs.forEach(r=>n[r]=(n[r]||0)+1);const g=Object.values(n).sort((a,b)=>b-a);
    const fl=h.every(c=>suit(c)===suit(h[0]));const royal=rs.join()==='0,9,10,11,12';const st=g.length===5&&(rs[4]-rs[0]===4||royal);
    if(fl&&royal)return 0;if(fl&&st)return 1;if(g[0]===4)return 2;if(g[0]===3&&g[1]===2)return 3;if(fl)return 4;if(st)return 5;if(g[0]===3)return 6;if(g[0]===2&&g[1]===2)return 7;
    if(g[0]===2&&Object.keys(n).some(r=>n[r]===2&&(+r===0||+r>=10)))return 8;return -1},
  pays:(i,bet)=>i<0?0:i===0&&bet===5?4000:VP_PAY[i][1]*bet
};

/* ---------- Sudoku ---------- */
const SU=(()=>{
  const UNITS=[],PEERS=[];const bits=m=>{let n=0;while(m){m&=m-1;n++}return n};
  for(let i=0;i<9;i++){UNITS.push(range(9).map(j=>i*9+j));UNITS.push(range(9).map(j=>j*9+i));UNITS.push(range(9).map(j=>((i/3|0)*3+(j/3|0))*9+(i%3)*3+j%3))}
  for(let c=0;c<81;c++){const s=new Set();UNITS.forEach(u=>{if(u.includes(c))u.forEach(x=>x!==c&&s.add(x))});PEERS.push([...s])}
  const combos=(a,k)=>{if(!k)return[[]];const o=[];a.forEach((x,i)=>combos(a.slice(i+1),k-1).forEach(r=>o.push([x,...r])));return o};
  function count(g,limit,r){const R=Array(9).fill(0),C=Array(9).fill(0),B=Array(9).fill(0);g=g.slice();
    for(let i=0;i<81;i++)if(g[i]){const b=1<<g[i];R[i/9|0]|=b;C[i%9]|=b;B[(i/27|0)*3+(i%9/3|0)]|=b}
    let n=0,sol=null;
    (function go(){let best=-1,bm=0,bn=10;
      for(let i=0;i<81;i++)if(!g[i]){const m=1022&~(R[i/9|0]|C[i%9]|B[(i/27|0)*3+(i%9/3|0)]);const k=bits(m);if(k<bn){bn=k;best=i;bm=m;if(k<2)break}}
      if(best<0){n++;sol=g.slice();return}
      let ds=[];for(let d=1;d<10;d++)if(bm>>d&1)ds.push(d);if(r)shuffle(ds,r);
      const y=best/9|0,x=best%9,q=(y/3|0)*3+(x/3|0);
      for(const d of ds){const b=1<<d;g[best]=d;R[y]|=b;C[x]|=b;B[q]|=b;go();g[best]=0;R[y]&=~b;C[x]&=~b;B[q]&=~b;if(n>=limit)return}})();
    return{n,sol}}
  /* hardest technique needed: 1 singles, 2 pairs/pointing, 3 triples/X-wing, 4 beyond */
  function rate(p){const g=p.slice(),K=Array(81).fill(1022);let left=81;
    const put=(c,d)=>{g[c]=d;K[c]=0;left--;PEERS[c].forEach(x=>K[x]&=~(1<<d))};
    p.forEach((d,c)=>{if(d)put(c,d)});
    const kill=(c,m)=>{if(K[c]&m){K[c]&=~m;return true}return false};
    const singles=()=>{let hit=false;for(let c=0;c<81;c++)if(!g[c]&&bits(K[c])===1){put(c,Math.log2(K[c]));hit=true}
      for(const u of UNITS)for(let d=1;d<10;d++){const w=u.filter(c=>K[c]>>d&1);if(w.length===1){put(w[0],d);hit=true}}return hit};
    const pointing=()=>{let hit=false;for(const u of UNITS)for(let d=1;d<10;d++){const w=u.filter(c=>K[c]>>d&1);if(w.length<2||w.length>3)continue;
      for(const v of UNITS)if(v!==u&&w.every(c=>v.includes(c)))v.forEach(c=>{if(!w.includes(c)&&kill(c,1<<d))hit=true})}return hit};
    const subset=k=>{let hit=false;for(const u of UNITS){const o=u.filter(c=>!g[c]);
      for(const s of combos(o.filter(c=>bits(K[c])<=k),k)){const m=s.reduce((a,c)=>a|K[c],0);if(bits(m)===k)o.forEach(c=>{if(!s.includes(c)&&kill(c,m))hit=true})}
      const ds=range(9).map(i=>i+1).filter(d=>{const n=o.filter(c=>K[c]>>d&1).length;return n&&n<=k});
      for(const s of combos(ds,k)){const m=s.reduce((a,d)=>a|1<<d,0),w=o.filter(c=>K[c]&m);if(w.length===k)w.forEach(c=>{if(kill(c,1022&~m))hit=true})}}return hit};
    const xwing=()=>{let hit=false;for(let d=1;d<10;d++)for(const t of[0,1]){const at=(a,b)=>t?b*9+a:a*9+b;
      const L=range(9).map(a=>range(9).filter(b=>K[at(a,b)]>>d&1));
      for(let a=0;a<9;a++)for(let b=a+1;b<9;b++)if(L[a].length===2&&L[a].join()===L[b].join())for(let z=0;z<9;z++)if(z!==a&&z!==b)L[a].forEach(q=>{if(kill(at(z,q),1<<d))hit=true})}return hit};
    let lv=1;while(left){if(singles())continue;if(pointing()||subset(2)){lv=Math.max(lv,2);continue}if(subset(3)||xwing()){lv=3;continue}return 4}return lv}
  function dig(target,r){const sol=count(Array(81).fill(0),1,r).sol,p=sol.slice();let n=81;
    for(const c of shuffle(range(81),r)){if(n<=target)break;if(!p[c])continue;const m=80-c;const a=p[c],b=p[m];p[c]=0;p[m]=0;
      if(count(p,2).n===1)n-=c===m?1:2;else{p[c]=a;p[m]=b}}
    return{p,sol,n}}
  const PLAN={Easy:[40,1],Medium:[31,1],Hard:[26,2],Expert:[23,3]};
  function make(diff,r=Math.random){const[t,lv]=PLAN[diff];let best=null,bl=0;
    for(let i=0;i<90;i++){const x=dig(t,r),l=rate(x.p);if(l===lv)return{...x,lv:l};if(l<lv&&l>bl){best=x;bl=l}}
    return{...best,lv:bl}}
  return{make,rate,count,PEERS,UNITS}})();

/* ---------- Word search ---------- */
const WS={
  DIRS:[[1,0],[0,1],[1,1],[1,-1],[-1,0],[0,-1],[-1,-1],[-1,1]],
  LEVELS:{Easy:{n:8,w:6,d:3},Medium:{n:10,w:9,d:4},Hard:{n:12,w:13,d:8}},
  BAD:/FUCK|SHIT|CUNT|COCK|DICK|TITS|CLIT|SLUT|FAG|NIG|KKK|RAPE|PUSSY|PISS|CRAP|WANK|TWAT|ARSE|ASS/,
  lines(g,n){const o=[];for(const[dx,dy]of[[1,0],[0,1],[1,1],[1,-1]])for(let y=0;y<n;y++)for(let x=0;x<n;x++){const px=x-dx,py=y-dy;if(px>=0&&py>=0&&py<n)continue;let s='';for(let a=x,b=y;a<n&&b<n&&b>=0;a+=dx,b+=dy)s+=g[b*n+a]||' ';o.push(s,[...s].reverse().join(''))}return o},
  make(words,level,r=Math.random){const{n,w,d}=WS.LEVELS[level];
    for(let tries=0;tries<400;tries++){
      const list=[];for(const x of shuffle(words.slice(),r)){if(x.length<=n&&!list.some(y=>y.includes(x)||x.includes(y)))list.push(x);if(list.length===w)break}
      const g=Array(n*n).fill('');let ok=true;
      for(const x of list.slice().sort((a,b)=>b.length-a.length)){let best=[],bs=-1;
        for(let t=0;t<120;t++){const[dx,dy]=WS.DIRS[r()*d|0],X=r()*n|0,Y=r()*n|0,ex=X+dx*(x.length-1),ey=Y+dy*(x.length-1);if(ex<0||ey<0||ex>=n||ey>=n)continue;
          let sc=r();for(let i=0;i<x.length;i++){const c=g[(Y+dy*i)*n+X+dx*i];if(c===x[i])sc+=1;else if(c){sc=-1;break}}
          if(sc>bs){bs=sc;best=[X,Y,dx,dy]}}
        if(bs<0){ok=false;break}for(let i=0;i<x.length;i++)g[(best[1]+best[3]*i)*n+best[0]+best[2]*i]=x[i]}
      if(!ok)continue;
      for(let f=0;f<30;f++){const q=g.map(c=>c||pick([...'AAABCDEEEEFGHIIILMNNOOOPRRRSSSTTTUVWY'],r));const L=WS.lines(q,n);
        if(L.some(s=>WS.BAD.test(list.reduce((a,x)=>a.split(x).join('.'),s))))continue;
        if(list.every(x=>L.reduce((a,s)=>a+s.split(x).length-1,0)===1))return{n,g:q.join(''),list:list.sort()}}}
    return null}
};

/* ---------- Two-player games: state {b,turn(1|-1),...}; moves(s), play(s,m)->new state, end(s)->null|1|-1|0, worth(s,side) ---------- */
function think(G,s0,ms,depthMax,blunder=0,r=Math.random){
  const me=s0.turn,first=G.moves(s0);if(first.length===1)return first[0];if(r()<blunder)return pick(first,r);
  const stop=Date.now()+ms;const OUT={};let order=shuffle(first.slice(),r),best=order[0],nodes=0;
  const go=(s,d,a,b)=>{if((++nodes&127)===0&&Date.now()>stop)throw OUT;const e=G.end(s);if(e!==null)return e===0?0:(e===s.turn?1:-1)*(1e6+d);
    if(d<=0&&!(G.loud&&G.loud(s)&&d>-6))return G.worth(s,s.turn);
    for(const m of G.moves(s)){const n=G.play(s,m),v=n.turn===s.turn?go(n,d-1,a,b):-go(n,d-1,-b,-a);if(v>a)a=v;if(a>=b)break}return a};
  try{for(let d=1;d<=depthMax;d++){let a=-1e9,bm=null;const sc=[];for(const m of order){const n=G.play(s0,m),v=n.turn===me?go(n,d-1,a,1e9):-go(n,d-1,-1e9,-a);sc.push([m,v]);if(v>a){a=v;bm=m}}
    best=bm;order=sc.sort((x,y)=>y[1]-x[1]).map(x=>x[0]);if(Math.abs(a)>=1e6)break}}catch(e){if(e!==OUT)throw e}
  return best}

const TTT={LINES:[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],
  init:()=>({b:Array(9).fill(0),turn:1,last:-1}),
  moves:s=>[4,0,2,6,8,1,3,5,7].filter(c=>!s.b[c]),
  play(s,c){const b=s.b.slice();b[c]=s.turn;return{b,turn:-s.turn,last:c}},
  line:s=>TTT.LINES.find(l=>s.b[l[0]]&&l.every(c=>s.b[c]===s.b[l[0]]))||null,
  end(s){const l=TTT.line(s);return l?s.b[l[0]]:s.b.every(Boolean)?0:null},
  worth(s,me){let v=0;for(const l of TTT.LINES){let a=0,z=0;for(const c of l){if(s.b[c]===me)a++;else if(s.b[c])z++}if(!z)v+=[0,1,8][a]||0;else if(!a)v-=[0,1,8][z]||0}return v}};

const Four={W:7,H:6,
  LINES:(()=>{const o=[];for(let y=0;y<6;y++)for(let x=0;x<7;x++)for(const[dx,dy]of[[1,0],[0,1],[1,1],[1,-1]]){const ex=x+dx*3,ey=y+dy*3;if(ex<7&&ey<6&&ey>=0)o.push([0,1,2,3].map(i=>(y+dy*i)*7+x+dx*i))}return o})(),
  init:()=>({b:Array(42).fill(0),turn:1,last:-1}),
  moves:s=>[3,2,4,1,5,0,6].filter(x=>!s.b[x]),
  play(s,x){const b=s.b.slice();let y=5;while(b[y*7+x])y--;b[y*7+x]=s.turn;return{b,turn:-s.turn,last:y*7+x}},
  line(s){if(s.last<0)return null;const p=s.b[s.last];return Four.LINES.find(l=>l.includes(s.last)&&l.every(c=>s.b[c]===p))||null},
  end(s){const l=Four.line(s);return l?s.b[l[0]]:s.b.every(Boolean)?0:null},
  worth(s,me){let v=0;for(const l of Four.LINES){let a=0,z=0;for(const c of l){if(s.b[c]===me)a++;else if(s.b[c])z++}if(!z)v+=[0,1,6,24][a];else if(!a)v-=[0,1,6,24][z]}return v}};

const Reversi={
  init(){const b=Array(64).fill(0);b[27]=b[36]=-1;b[28]=b[35]=1;return{b,turn:1,last:-1}},
  flips(b,c,p){if(b[c])return[];const o=[];const x=c%8,y=c>>3;for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++)if(dx||dy){const l=[];let a=x+dx,q=y+dy;while(a>=0&&q>=0&&a<8&&q<8&&b[q*8+a]===-p){l.push(q*8+a);a+=dx;q+=dy}if(l.length&&a>=0&&q>=0&&a<8&&q<8&&b[q*8+a]===p)o.push(...l)}return o},
  has:(b,p)=>b.some((v,c)=>!v&&Reversi.flips(b,c,p).length),
  W:(()=>{const q=[120,-20,20,5,-20,-40,-5,-5,20,-5,15,3,5,-5,3,3];return range(64).map(c=>{const x=Math.min(c%8,7-c%8),y=Math.min(c>>3,7-(c>>3));return q[y*4+x]})})(),
  moves:s=>range(64).filter(c=>Reversi.flips(s.b,c,s.turn).length).sort((a,b)=>Reversi.W[b]-Reversi.W[a]),
  play(s,c){const b=s.b.slice(),f=Reversi.flips(b,c,s.turn);b[c]=s.turn;f.forEach(x=>b[x]=s.turn);let turn=-s.turn,passed=false;if(!Reversi.has(b,turn)&&Reversi.has(b,s.turn)){turn=s.turn;passed=true}return{b,turn,last:c,passed}},
  count:s=>[s.b.filter(v=>v===1).length,s.b.filter(v=>v===-1).length],
  end(s){if(Reversi.has(s.b,s.turn))return null;const[a,z]=Reversi.count(s);return Math.sign(a-z)},
  worth(s,me){let v=0,n=0;s.b.forEach((p,c)=>{if(p){n++;v+=p*me*(Reversi.W[c]+(n>50?10:0))}});const mob=Reversi.moves(s).length;return v+(s.turn===me?4:-4)*mob}};

/* board index 0 = top left; player 1 moves up, player -1 moves down */
const Checkers={
  init(){const b=Array(64).fill(0);for(let c=0;c<64;c++)if(((c>>3)+c%8)%2)b[c]=c<24?-1:c>39?1:0;return{b,turn:1,quiet:0,last:null}},
  steps(v){return v===1?[[-1,-1],[1,-1]]:v===-1?[[-1,1],[1,1]]:[[-1,-1],[1,-1],[-1,1],[1,1]]},
  jumps(b,c,v,path,caps,out){let more=false;const x=c%8,y=c>>3;for(const[dx,dy]of Checkers.steps(v)){const ax=x+dx*2,ay=y+dy*2;if(ax<0||ay<0||ax>7||ay>7)continue;const mid=(y+dy)*8+x+dx,to=ay*8+ax;
      if(b[mid]*v<0&&!caps.includes(mid)&&(!b[to]||to===path[0])){more=true;const crown=Math.abs(v)===1&&(v>0?ay===0:ay===7);if(crown)out.push({path:[...path,to],caps:[...caps,mid]});else Checkers.jumps(b,to,v,[...path,to],[...caps,mid],out)}}
    if(!more&&caps.length)out.push({path,caps})},
  moves(s){if(s.mv)return s.mv;const J=[],M=[];s.b.forEach((v,c)=>{if(v*s.turn<=0)return;Checkers.jumps(s.b,c,v,[c],[],J);if(!J.length){const x=c%8,y=c>>3;for(const[dx,dy]of Checkers.steps(v)){const a=x+dx,q=y+dy;if(a>=0&&q>=0&&a<8&&q<8&&!s.b[q*8+a])M.push({path:[c,q*8+a],caps:[]})}}});return s.mv=J.length?J:M},
  play(s,m){const b=s.b.slice(),from=m.path[0],to=m.path[m.path.length-1];let v=b[from];b[from]=0;m.caps.forEach(c=>b[c]=0);const man=Math.abs(v)===1;if(man&&(v>0?to<8:to>55))v*=2;b[to]=v;return{b,turn:-s.turn,quiet:m.caps.length||man?0:s.quiet+1,last:m}},
  end(s){if(!Checkers.moves(s).length)return -s.turn;return s.quiet>=80?0:null},
  loud:s=>Checkers.moves(s)[0].caps.length>0,
  worth(s,me){let v=0;s.b.forEach((p,c)=>{if(!p)return;const y=c>>3,x=c%8,a=Math.abs(p),side=Math.sign(p);let w=a===2?165:100+(p>0?7-y:y)*3;if(a===1&&(p>0?y===7:y===0))w+=9;if(x>1&&x<6&&y>1&&y<6)w+=a===2?8:3;v+=w*side*me});return v}};

/* lines: h[y][x] index y*5+x (y 0..5), then 30 + y*6+x for verticals (y 0..4) */
const Dots={N:5,
  BOX:range(25).map(i=>{const x=i%5,y=i/5|0;return[y*5+x,(y+1)*5+x,30+y*6+x,30+y*6+x+1]}),
  init:()=>({l:Array(60).fill(0),o:Array(25).fill(0),turn:1,last:-1}),
  moves:s=>range(60).filter(i=>!s.l[i]),
  play(s,i){const l=s.l.slice(),o=s.o.slice();l[i]=s.turn;let got=0;Dots.NEAR[i].forEach(q=>{if(Dots.BOX[q].every(k=>l[k])){o[q]=s.turn;got++}});return{l,o,turn:got?s.turn:-s.turn,last:i}},
  count:s=>[s.o.filter(v=>v===1).length,s.o.filter(v=>v===-1).length],
  end(s){if(s.l.some(v=>!v))return null;const[a,z]=Dots.count(s);return Math.sign(a-z)},
  worth:(s,me)=>{const[a,z]=Dots.count(s);return(a-z)*me*10},
  ai(s,lvl){const free=Dots.moves(s),sides=q=>Dots.BOX[q].filter(k=>s.l[k]).length;
    if(lvl===0&&Math.random()<.35)return pick(free);
    if(lvl===2&&free.length<=13)return think(Dots,s,900,20);
    const take=free.filter(i=>Dots.NEAR[i].some(q=>sides(q)===3));if(take.length)return pick(take);
    const safe=free.filter(i=>Dots.NEAR[i].every(q=>sides(q)<2));if(safe.length)return pick(safe);
    if(lvl===0)return pick(free);
    const cost=i=>{let t=Dots.play(s,i),n=0;for(;;){const k=Dots.moves(t).find(j=>Dots.NEAR[j].some(q=>Dots.BOX[q].filter(e=>t.l[e]).length===3));if(k===undefined)return n;const u=Dots.play(t,k);n+=Dots.count(u)[0]+Dots.count(u)[1]-Dots.count(t)[0]-Dots.count(t)[1];t=u}};
    return free.map(i=>[i,cost(i)+Math.random()*.5]).sort((a,b)=>a[1]-b[1])[0][0]}};
Dots.NEAR=range(60).map(i=>range(25).filter(q=>Dots.BOX[q].includes(i)));

/* ---------- Sea Battle ---------- */
const Sea={N:10,FLEET:[5,4,3,3,2],NAMES:['Carrier','Battleship','Cruiser','Submarine','Patrol boat'],
  cells:(sh)=>range(sh.n).map(i=>sh.v?(sh.y+i)*10+sh.x:sh.y*10+sh.x+i),
  fits(f,k,sh){if(sh.x<0||sh.y<0||(sh.v?sh.x:sh.x+sh.n-1)>9||(sh.v?sh.y+sh.n-1:sh.y)>9)return false;const u=new Set(f.flatMap((s,i)=>i===k?[]:Sea.cells(s)));return Sea.cells(sh).every(c=>!u.has(c))},
  place(r=Math.random){const f=[];for(const n of Sea.FLEET){let s;do s={n,v:r()<.5,x:r()*10|0,y:r()*10|0};while(!Sea.fits(f,-1,s));f.push(s)}return f},
  sunk:(f,shots)=>f.filter(s=>Sea.cells(s).every(c=>shots.includes(c))),
  hit:(f,c)=>f.some(s=>Sea.cells(s).includes(c)),
  /* lvl 0 random, 1 finishes ships it finds, 2 also picks the likeliest square. Uses only what a player could see. */
  aim(f,shots,lvl,r=Math.random){const open=range(100).filter(c=>!shots.includes(c));if(lvl===0&&r()<.6)return pick(open,r);
    const down=Sea.sunk(f,shots),dead=new Set(down.flatMap(Sea.cells)),hot=new Set(shots.filter(c=>Sea.hit(f,c)&&!dead.has(c))),miss=new Set(shots.filter(c=>!hot.has(c)));
    const left=f.filter(s=>!down.includes(s)).map(s=>s.n);if(!hot.size&&lvl<2)return pick(open,r);
    const W=Array(100).fill(0);for(const n of left)for(const v of[0,1])for(let c=0;c<100;c++){const s={n,v,x:c%10,y:c/10|0};if((v?s.y:s.x)+n>10)continue;const q=Sea.cells(s);if(q.some(k=>miss.has(k)))continue;const h=q.filter(k=>hot.has(k)).length;if(hot.size&&!h)continue;q.forEach(k=>{if(!hot.has(k))W[k]+=h?Math.pow(12,h):1})}
    const m=Math.max(...open.map(c=>W[c]));return pick(open.filter(c=>W[c]===m),r)}};

/* ---------- Dice ---------- */
const DICE=['Ones','Twos','Threes','Fours','Fives','Sixes','Three of a kind','Four of a kind','Full house','Small straight','Large straight','Five of a kind','Chance'];
const Dice={
  score(d,i,card){const n=Array(7).fill(0);let sum=0;d.forEach(x=>{n[x]++;sum+=x});const m=Math.max(...n),five=m===5,joker=five&&card&&card[11]!==null&&card[d[0]-1]!==null;
    const run=k=>[1,2,3].some(a=>a+k<=7&&range(k).every(j=>n[a+j]));
    if(i<6)return n[i+1]*(i+1);
    return[m>=3?sum:0,m>=4?sum:0,joker||n.includes(3)&&n.includes(2)?25:0,joker||run(4)?30:0,joker||run(5)?40:0,five?50:0,sum][i-6]},
  upper:c=>c.slice(0,6).reduce((a,x)=>a+(x||0),0),
  total:(c,bonus)=>{const u=Dice.upper(c);return u+(u>=63?35:0)+c.slice(6).reduce((a,x)=>a+(x||0),0)+bonus*100}};
