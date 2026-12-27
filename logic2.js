'use strict';
/* ---------- Mancala (Kalah). Pits 0-5 and store 6 belong to player 1, 7-12 and store 13 to player -1 ---------- */
const Mancala={
  init:()=>({b:[4,4,4,4,4,4,0,4,4,4,4,4,4,0],turn:1,last:null}),
  mine:(p,t)=>t===1?p>=0&&p<6:p>6&&p<13,
  moves(s){const o=s.turn===1?[5,4,3,2,1,0]:[12,11,10,9,8,7];return o.filter(p=>s.b[p])},
  play(s,p){const b=s.b.slice(),t=s.turn,home=t===1?6:13,skip=t===1?13:6;let n=b[p],i=p;b[p]=0;const path=[];
    while(n){i=(i+1)%14;if(i===skip)continue;b[i]++;path.push(i);n--}
    let took=0;if(Mancala.mine(i,t)&&b[i]===1&&b[12-i]){took=b[12-i]+1;b[home]+=took;b[i]=0;b[12-i]=0}
    const again=i===home;const side=q=>b.slice(q,q+6).reduce((a,x)=>a+x,0);
    if(!side(0)||!side(7)){b[6]+=side(0);b[13]+=side(7);for(let k=0;k<14;k++)if(k!==6&&k!==13)b[k]=0}
    return{b,turn:again?t:-t,last:{from:p,path,took,again,by:t}}},
  end(s){if(Mancala.moves(s).length||Mancala.moves({b:s.b,turn:-s.turn}).length)return null;return Math.sign(s.b[6]-s.b[13])},
  worth(s,me){let v=(s.b[6]-s.b[13])*10;for(let i=0;i<6;i++)v+=s.b[i]-s.b[i+7];return v*me}};

/* ---------- Nine Men's Morris. Move: {f: from or -1, t: to, x: captured or -1} ---------- */
const Morris={
  AT:[[0,0],[3,0],[6,0],[1,1],[3,1],[5,1],[2,2],[3,2],[4,2],[0,3],[1,3],[2,3],[4,3],[5,3],[6,3],[2,4],[3,4],[4,4],[1,5],[3,5],[5,5],[0,6],[3,6],[6,6]],
  MILLS:[[0,1,2],[3,4,5],[6,7,8],[9,10,11],[12,13,14],[15,16,17],[18,19,20],[21,22,23],[0,9,21],[3,10,18],[6,11,15],[1,4,7],[16,19,22],[8,12,17],[5,13,20],[2,14,23]],
  init:()=>({b:Array(24).fill(0),hand:[9,9],turn:1,quiet:0,last:null}),
  on:(b,p)=>b.reduce((a,v)=>a+(v===p),0),
  mill:(b,c,p)=>Morris.OF[c].some(m=>m.every(k=>b[k]===p)),
  moves(s){const t=s.turn,b=s.b,h=s.hand[t===1?0:1],out=[];const add=(f,to)=>{const q=b.slice();if(f>=0)q[f]=0;q[to]=t;if(Morris.mill(q,to,t)){const foe=range(24).filter(c=>q[c]===-t),free=foe.filter(c=>!Morris.mill(q,c,-t));const x=free.length?free:foe;if(x.length)return x.forEach(c=>out.unshift({f,t:to,x:c}))}out.push({f,t:to,x:-1})};
    if(h){for(let c=0;c<24;c++)if(!b[c])add(-1,c)}else{const fly=Morris.on(b,t)===3;for(let c=0;c<24;c++)if(b[c]===t)for(const d of fly?range(24):Morris.ADJ[c])if(!b[d])add(c,d)}return out},
  play(s,m){const b=s.b.slice(),hand=s.hand.slice();if(m.f<0)hand[s.turn===1?0:1]--;else b[m.f]=0;b[m.t]=s.turn;if(m.x>=0)b[m.x]=0;return{b,hand,turn:-s.turn,quiet:m.f<0||m.x>=0?0:s.quiet+1,last:m}},
  left:s=>[Morris.on(s.b,1)+s.hand[0],Morris.on(s.b,-1)+s.hand[1]],
  end(s){const n=Morris.left(s);if(n[s.turn===1?0:1]<3)return -s.turn;if(!s.hand[s.turn===1?0:1]&&!Morris.moves(s).length)return -s.turn;return s.quiet>=60?0:null},
  worth(s,me){const n=Morris.left(s);let v=(n[0]-n[1])*60;for(const m of Morris.MILLS){const t=s.b[m[0]]+s.b[m[1]]+s.b[m[2]],z=m.filter(c=>!s.b[c]).length;if(!z&&Math.abs(t)===3)v+=Math.sign(t)*14;else if(z===1&&Math.abs(t)===2)v+=Math.sign(t)*9}
    for(let c=0;c<24;c++)if(s.b[c])v+=s.b[c]*(Morris.ADJ[c].length+2*Morris.ADJ[c].filter(d=>!s.b[d]).length);return v*me}};
Morris.OF=range(24).map(c=>Morris.MILLS.filter(m=>m.includes(c)));
Morris.ADJ=range(24).map(c=>Morris.OF[c].flatMap(m=>{const i=m.indexOf(c);return i===1?[m[0],m[2]]:[m[1]]}));

/* ---------- Backgammon. b[0..23]: + is player 1 (moves down to 0), - is player -1 (moves up to 23). Bar is 24 / -1. ---------- */
const BG={
  init(){const b=Array(24).fill(0);b[23]=2;b[12]=5;b[7]=3;b[5]=5;b[0]=-2;b[11]=-5;b[16]=-3;b[18]=-5;return{b,bar:[0,0],off:[0,0],turn:1,phase:'roll',dice:[],roll:null,last:null}},
  k:t=>t===1?0:1,
  home(s){const t=s.turn;if(s.bar[BG.k(t)])return false;for(let i=0;i<24;i++)if(s.b[i]*t>0&&(t===1?i>5:i<18))return false;return true},
  /* destination for one die, or null. 'off' when bearing off */
  dest(s,f,d,home){const t=s.turn,to=f-t*d;if(to>=0&&to<24)return s.b[to]*t<-1?null:to;if(!home)return null;const dist=t===1?f+1:24-f;if(dist===d)return'off';for(let i=0;i<24;i++)if(s.b[i]*t>0&&(t===1?i>f:i<f))return null;return'off'},
  froms(s){const t=s.turn;if(s.bar[BG.k(t)])return[t===1?24:-1];const o=[];for(let i=0;i<24;i++)if(s.b[i]*t>0)o.push(i);return o},
  step(s,f,d,to){const t=s.turn,k=BG.k(t),b=s.b.slice(),bar=s.bar.slice(),off=s.off.slice(),dice=s.dice.slice();dice.splice(dice.indexOf(d),1);if(f===24||f===-1)bar[k]--;else b[f]-=t;let hit=false;if(to==='off')off[k]++;else{if(b[to]===-t){b[to]=0;bar[1-k]++;hit=true}b[to]+=t}return{...s,b,bar,off,dice,last:{f,to,d,hit}}},
  raw(s){const o=[],home=BG.home(s);for(const d of new Set(s.dice))for(const f of BG.froms(s)){const to=BG.dest(s,f,d,home);if(to!==null)o.push({f,d,to})}return o},
  deep(s){const n=s.dice.length;if(!n)return 0;let m=0;for(const x of BG.raw(s)){m=Math.max(m,1+BG.deep(BG.step(s,x.f,x.d,x.to)));if(m===n)break}return m},
  /* only steps that still let you use as many dice as possible, and the larger one if just one can be used */
  steps(s){if(s.phase!=='move')return[];const all=BG.raw(s);if(all.length<2)return all;const w=all.map(x=>1+BG.deep(BG.step(s,x.f,x.d,x.to))),m=Math.max(...w);let o=all.filter((x,i)=>w[i]===m);if(m===1&&s.dice.length===2&&s.dice[0]!==s.dice[1]){const big=Math.max(...s.dice);if(o.some(x=>x.d===big))o=o.filter(x=>x.d===big)}return o},
  moves:s=>s.phase==='roll'?[{roll:[1+(Math.random()*6|0),1+(Math.random()*6|0)]}]:s.phase==='done'?[{pass:1}]:BG.steps(s),
  play(s,m){let n;if(m.roll){const[a,c]=m.roll;n={...s,roll:m.roll,dice:a===c?[a,a,a,a]:[a,c],phase:'move',last:null}}else if(m.pass)return{...s,turn:-s.turn,phase:'roll',dice:[],last:null};else n=BG.step(s,m.f,m.d,m.to);
    n.stuck=false;if(n.off[BG.k(n.turn)]<15&&!BG.steps(n).length){n.phase='done';n.stuck=n.dice.length>0}return n},
  end:s=>s.off[0]===15?1:s.off[1]===15?-1:null,
  pips:s=>{let a=s.bar[0]*25,z=s.bar[1]*25;s.b.forEach((v,i)=>{if(v>0)a+=v*(i+1);else z-=v*(24-i)});return[a,z]},
  worth(s,me){if(BG.end(s)!==null)return BG.end(s)*me*1000;const one=t=>{const g=i=>t===1?s.b[i]:-s.b[23-i],k=BG.k(t);let v=s.off[k]*5-s.bar[k]*8;
      /* g(i): my men on my i-th point, foe men negative. I move down, they move up. */
      let back=-1;for(let i=0;i<24;i++)if(g(i)<0){back=i;break}if(s.bar[1-k])back=-1;const contact=range(24).some(i=>g(i)>0&&i>back);let run=0;
      for(let i=0;i<24;i++){const n=g(i);if(n===1&&contact){let sh=s.bar[1-k]?(i<6?11:0):0;for(let d=1;d<=11&&i-d>=0;d++)if(g(i-d)<0)sh+=d<=6?11+d:[0,6,6,5,3,2][d-6];v-=Math.min(sh,30)/36*(24-i)*.75+.4}
        if(n>=2){run++;v+=contact?(i<6?2.600:i<12?1.500:.5)+(run>2?1.500*run-2:0):0}else run=0;if(n>3&&contact)v-=(n-3)*.6}return v};
    const p=BG.pips(s);return(p[1]-p[0])*me*.9+(one(me)-one(-me))},
  plans(s){const out=new Map(),seen=new Set();const go=(q,path)=>{const st=q.dice.length?BG.steps(q):[];const k=q.b.join()+'|'+q.bar+'|'+q.off+'|'+q.dice;if(seen.has(k))return;seen.add(k);if(!st.length){out.set(k,{s:q,path});return}for(const x of st)go(BG.step(q,x.f,x.d,x.to),[...path,x])};go(s,[]);return[...out.values()]},
  ai(s,l){if(s.phase==='roll')return{roll:[1+(Math.random()*6|0),1+(Math.random()*6|0)]};if(s.phase==='done')return{pass:1};
    const key=JSON.stringify([s.b,s.bar,s.off,s.dice,s.turn]);if(BG.plan&&BG.plan.key===key&&BG.plan.path.length){const m=BG.plan.path.shift(),n=BG.step(s,m.f,m.d,m.to);BG.plan.key=JSON.stringify([n.b,n.bar,n.off,n.dice,n.turn]);return m}
    const me=s.turn;let P=BG.plans(s).map(p=>({...p,v:BG.worth(p.s,me)+(l===0?Math.random()*30:l===1?Math.random()*4:0)})).sort((a,b)=>b.v-a.v);
    if(l===2&&P.length>1&&P[0].v<900){const stop=Date.now()+1300;P=P.slice(0,6);for(const p of P){if(Date.now()>stop){p.w=-1e9;continue}let t=0;for(let a=1;a<7;a++)for(let c=a;c<7;c++){const q={...p.s,turn:-me,phase:'move',dice:a===c?[a,a]:[a,c]};let m=-1e9;for(const r of BG.plans(q))m=Math.max(m,BG.worth(r.s,-me));t-=m*(a===c?1:2)}p.w=t/36}P.sort((a,b)=>b.w-a.w)}
    BG.plan={key,path:P[0].path.slice()};return BG.ai(s,l)}};

/* ---------- Chess. b[0]=a8 .. b[63]=h1. 1 pawn 2 knight 3 bishop 4 rook 5 queen 6 king; + moves up the board ---------- */
const Chess=(()=>{
  const DN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],DB=[[1,1],[1,-1],[-1,1],[-1,-1]],DR=[[1,0],[-1,0],[0,1],[0,-1]],DQ=[...DB,...DR],DIR=[,,DN,DB,DR,DQ,DQ];
  const ray=(dirs,slide)=>range(64).map(c=>dirs.map(([dx,dy])=>{const o=[];let x=c%8+dx,y=(c>>3)+dy;while(x>=0&&y>=0&&x<8&&y<8){o.push(y*8+x);if(!slide)break;x+=dx;y+=dy}return o}).filter(r=>r.length));
  const RAY=[,,ray(DN,0),ray(DB,1),ray(DR,1),ray(DQ,1),ray(DQ,0)];
  const hit=(b,c,by)=>{const x=c%8,y=c>>3,py=y+by;if(py>=0&&py<8){if(x>0&&b[py*8+x-1]===by)return true;if(x<7&&b[py*8+x+1]===by)return true}
    for(const r of RAY[2][c])if(b[r[0]]===2*by)return true;for(const r of RAY[6][c])if(b[r[0]]===6*by)return true;
    for(const r of RAY[3][c])for(const q of r)if(b[q]){if(b[q]===3*by||b[q]===5*by)return true;break}
    for(const r of RAY[4][c])for(const q of r)if(b[q]){if(b[q]===4*by||b[q]===5*by)return true;break}return false};
  /* cr: bit1 K, 2 Q (player 1), 4 k, 8 q */
  function gen(b,t,cr,ep,caps){const o=[];for(let c=0;c<64;c++){const v=b[c]*t;if(v<=0)continue;
      if(v===1){const y=c>>3,x=c%8,f=c-8*t,pr=f<8||f>55;const add=to=>{if(pr){o.push({f:c,t:to,p:5});if(!caps)o.push({f:c,t:to,p:2},{f:c,t:to,p:4},{f:c,t:to,p:3})}else o.push({f:c,t:to})};
        if(!b[f]&&(!caps||pr)){add(f);if(!caps&&y===(t===1?6:1)&&!b[f-8*t])o.push({f:c,t:f-8*t})}
        if(x>0&&(b[f-1]*t<0||f-1===ep))add(f-1);if(x<7&&(b[f+1]*t<0||f+1===ep))add(f+1);continue}
      for(const r of RAY[v][c])for(const q of r){const w=b[q]*t;if(w>0)break;if(w<0||!caps)o.push({f:c,t:q});if(w)break}
      if(v===6&&!caps){const K=t===1?1:4,Q=t===1?2:8;if(cr&(K|Q)&&!hit(b,c,-t)){if(cr&K&&!b[c+1]&&!b[c+2]&&!hit(b,c+1,-t))o.push({f:c,t:c+2});if(cr&Q&&!b[c-1]&&!b[c-2]&&!b[c-3]&&!hit(b,c-1,-t))o.push({f:c,t:c-2})}}}
    return o}
  const KEEP=new Uint8Array(64).fill(15);KEEP[60]=12;KEEP[63]=14;KEEP[56]=13;KEEP[4]=3;KEEP[7]=11;KEEP[0]=7;
  /* apply in place, return undo info */
  function make(b,m,t,ep){const v=b[m.f],w=b[m.t];b[m.f]=0;b[m.t]=m.p?m.p*t:v;let e=-1,x=-1;if(v===t){if(m.t===ep&&!w){x=m.t+8*t;b[x]=0}if(Math.abs(m.t-m.f)===16)e=(m.t+m.f)/2}
    if(v===6*t&&Math.abs(m.t-m.f)===2){const k=m.t>m.f;b[k?m.t+1:m.t-2]=0;b[k?m.t-1:m.t+1]=4*t}return[v,w,x,e]}
  function undo(b,m,t,u){b[m.f]=u[0];b[m.t]=u[1];if(u[2]>=0)b[u[2]]=-t;if(u[0]===6*t&&Math.abs(m.t-m.f)===2){const k=m.t>m.f;b[k?m.t+1:m.t-2]=4*t;b[k?m.t-1:m.t+1]=0}}
  const legal=s=>{const b=s.b.slice(),t=s.turn;return gen(b,t,s.cr,s.ep,false).filter(m=>{const u=make(b,m,t,s.ep),ok=!hit(b,b.indexOf(6*t),-t);undo(b,m,t,u);return ok})};
  const key=s=>{const k=s.b.join()+'|'+s.turn+'|'+s.cr+'|'+(s.ep>=0&&legal(s).some(m=>m.t===s.ep&&s.b[m.f]===s.turn)?s.ep:'');let a=0x811c9dc5,z=0x1b873593;for(let i=0;i<k.length;i++){const c=k.charCodeAt(i);a=Math.imul(a^c,0x01000193);z=Math.imul(z^c,0x5bd1e995);z^=z>>>15}return(a>>>0).toString(36)+(z>>>0).toString(36)};
  const VAL=[0,100,320,330,500,900,0];
  const T=a=>a.split(' ').map(Number);
  const PST=[,T('0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0'),
    T('-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50'),
    T('-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20'),
    T('0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0'),
    T('-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20'),
    T('-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20')];
  function evalb(b,t){let v=0,big=0,wk=0,bk=0;for(let c=0;c<64;c++){const p=b[c];if(!p)continue;const a=p>0?p:-p;if(a===6){if(p>0)wk=c;else bk=c;continue}if(a>1)big+=VAL[a];v+=p>0?VAL[a]+PST[a][c]:-VAL[a]-PST[a][c^56]}
    if(big>2600)v+=PST[6][wk]-PST[6][bk^56];else{const mid=c=>{const x=c%8,y=c>>3;return 3*(Math.min(x,7-x)+Math.min(y,7-y))*4};v+=mid(wk)-mid(bk);if(Math.abs(v)>300){const d=Math.abs(wk%8-bk%8)+Math.abs((wk>>3)-(bk>>3)),e=v>0?mid(bk):mid(wk);v+=Math.sign(v)*((14-d)*5+(36-e)*2)}}return v*t}
  function ai(s,l){const root=legal(s);if(root.length===1)return root[0];if(l===0&&Math.random()<.3)return pick(root);
    const b=Int8Array.from(s.b),stop=Date.now()+[200,500,1500][l],deep=[1,2,9][l],OUT={};let n=0;const seen=new Set((s.rep||[]));
    const order=(ms,first)=>{for(const m of ms)m.o=(first&&m.f===first.f&&m.t===first.t&&m.p===first.p?1e5:0)+(b[m.t]?VAL[Math.abs(b[m.t])]*10-VAL[Math.abs(b[m.f])]+5000:0)+(m.p===5?8000:0);return ms.sort((x,y)=>y.o-x.o)};
    const quiet=(t,a,z,ep,d)=>{if((++n&255)===0&&Date.now()>stop)throw OUT;const e=evalb(b,t);if(e>=z||d<-8)return e;if(e>a)a=e;for(const m of order(gen(b,t,0,ep,true))){if(b[m.t]===-6*t)return 9e5;const u=make(b,m,t,ep),v=-quiet(-t,-z,-a,u[3],d-1);undo(b,m,t,u);if(v>a)a=v;if(a>=z)break}return a};
    const kill=[];
    const go=(t,d,a,z,cr,ep,ply)=>{if((++n&255)===0&&Date.now()>stop)throw OUT;const k=b.indexOf(6*t);if(k<0)return-9e5;const chk=hit(b,k,-t);if(chk&&ply<12)d++;if(d<=0)return quiet(t,a,z,ep,0);let any=false;const ms=order(gen(b,t,cr,ep,false),kill[ply]);
      for(const m of ms){const u=make(b,m,t,ep);if(hit(b,b.indexOf(6*t),-t)){undo(b,m,t,u);continue}any=true;const v=-go(-t,d-1,-z,-a,cr&KEEP[m.f]&KEEP[m.t],u[3],ply+1);undo(b,m,t,u);if(v>a)a=v;if(a>=z){kill[ply]=m;break}}
      return any?a:chk?-1e5+ply:0};
    const keep=b.slice();let best=pick(root),list=shuffle(root.slice());list=order(list);
    try{for(let d=1;d<=deep;d++){let a=-1e9,bm=null;for(const m of order(list,d>1?best:null)){const nx=play(s,m);const u=make(b,m,s.turn,s.ep);let v=seen.has(nx.rep.at(-1))?0:-go(-s.turn,d-1,-1e9,l===1?1e9:-a,s.cr&KEEP[m.f]&KEEP[m.t],u[3],1);undo(b,m,s.turn,u);if(l===1)v+=Math.random()*24;if(v>a){a=v;bm=m}}best=bm;if(a>9e4)break}}catch(e){if(e!==OUT)throw e;b.set(keep)}
    ai.nodes=n;return{f:best.f,t:best.t,...(best.p?{p:best.p}:{})}}
  function play(s,m){const b=s.b.slice(),t=s.turn,pawn=b[m.f]===t,u=make(b,m,t,s.ep);const q=u[1]||pawn;const n={b,turn:-t,cr:s.cr&KEEP[m.f]&KEEP[m.t],ep:u[3],half:q?0:s.half+1,last:{f:m.f,t:m.t}};n.rep=[...(q?[]:s.rep),key(n)];return n}
  const check=s=>hit(s.b,s.b.indexOf(6*s.turn),-s.turn);
  const thin=s=>{const r=s.b.map(Math.abs).filter(v=>v&&v!==6);return!r.length||r.length===1&&(r[0]===2||r[0]===3)};
  const why=s=>{if(!legal(s).length)return check(s)?'Checkmate':'Stalemate';if(s.half>=100)return'Fifty moves without progress';if(s.rep.filter(k=>k===s.rep.at(-1)).length>=3)return'Same position three times';if(thin(s))return'Not enough pieces to win';return null};
  return{init:()=>{const s={b:[-4,-2,-3,-5,-6,-3,-2,-4,...Array(8).fill(-1),...Array(32).fill(0),...Array(8).fill(1),4,2,3,5,6,3,2,4],turn:1,cr:15,ep:-1,half:0,rep:[],last:null};s.rep=[key(s)];return s},
    moves:legal,play,check,why,ai,end(s){const w=why(s);return w===null?null:w==='Checkmate'?-s.turn:0},
    fen(f){const[p,t,c,e]=f.split(' ');const b=[];for(const ch of p.replace(/\//g,''))if(+ch)b.push(...Array(+ch).fill(0));else{const k=' pnbrqk'.indexOf(ch.toLowerCase());b.push(ch===ch.toLowerCase()?-k:k)}return{b,turn:t==='w'?1:-1,cr:(c.includes('K')?1:0)|(c.includes('Q')?2:0)|(c.includes('k')?4:0)|(c.includes('q')?8:0),ep:e==='-'?-1:(8-+e[1])*8+e.charCodeAt(0)-97,half:0,rep:[],last:null}}}})();
