'use strict';
/* ---------- Tile Rummy. Tiles 0-103: colour, number, two copies; 104 and 105 are jokers ---------- */
const TR={
  joker:t=>t>103,num:t=>t%13+1,col:t=>t%52/13|0,pts:t=>t>103?30:t%13+1,
  /* is this a legal set? returns {order, value} or null */
  read(a){if(a.length<3)return null;const J=a.filter(TR.joker),N=a.filter(t=>!TR.joker(t));if(!N.length)return null;const c=new Set(N.map(TR.col)),n=new Set(N.map(TR.num));let best=null;
    if(n.size===1&&c.size===N.length&&a.length<=4)best={kind:'group',order:[...N.sort((x,y)=>TR.col(x)-TR.col(y)),...J],value:TR.num(N[0])*a.length};
    if(c.size===1&&n.size===N.length&&a.length<=13){const S=N.slice().sort((x,y)=>TR.num(x)-TR.num(y)),j=J.slice(),o=[S[0]];let ok=true;for(let i=1;i<S.length&&ok;i++){for(let g=TR.num(S[i])-TR.num(S[i-1])-1;g>0;g--){if(!j.length){ok=false;break}o.push(j.pop())}o.push(S[i])}
      if(ok){let lo=TR.num(S[0]),hi=TR.num(S[S.length-1]);while(j.length){if(hi<13){hi++;o.push(j.pop())}else{lo--;o.unshift(j.pop())}}const v=(lo+hi)*(hi-lo+1)/2;if(!best||v>best.value)best={kind:'run',order:o,value:v}}}
    return best},
  /* tidy a pile after tiles move: order it, or split a run that now has a gap or a doubled number */
  tidy(a){if(!a.length)return[];const r=TR.read(a);if(r)return[r.order];if(a.some(TR.joker)||new Set(a.map(TR.col)).size>1)return[a];const S=a.slice().sort((x,y)=>TR.num(x)-TR.num(y));
    const seg=[[S[0]]];for(let i=1;i<S.length;i++){const d=TR.num(S[i])-TR.num(S[i-1]);if(d===0){const k=S.slice(i);const u=S.slice(0,i);if(TR.read(u)&&TR.read(k))return[TR.read(u).order,TR.read(k).order];return[S]}if(d===1)seg.at(-1).push(S[i]);else seg.push([S[i]])}
    return seg},
  init(o){const p=shuffle(range(106));const s={...o,racks:range(o.n).map(()=>p.splice(0,14)),pool:p,table:[],turn:o.first||0,met:Array(o.n).fill(false),passes:0,over:false};return TR.begin(s)},
  begin(s){s.start={rack:s.racks[s.turn].slice(),table:clone(s.table)};return s},
  played:s=>s.start.rack.filter(t=>!s.racks[s.turn].includes(t)),
  /* null when the turn may end, otherwise the reason */
  problem(s){const pl=TR.played(s);if(!pl.length)return'nothing';if(s.table.some(a=>!TR.read(a)))return'broken';if(!s.met[s.turn]){const v=s.table.filter(a=>a.every(t=>pl.includes(t))).reduce((x,a)=>x+TR.read(a).value,0);if(v<30)return'low:'+v}return null},
  next(s){s.turn=(s.turn+1)%s.n;return TR.begin(s)},
  finish(s,w){const v=s.racks.map(r=>r.reduce((a,t)=>a+TR.pts(t),0)),sum=v.reduce((a,x)=>a+x-v[w],0);s.over=true;s.win=w;s.gain=v.map((x,i)=>i===w?sum:v[w]-x);s.tot=s.tot.map((x,i)=>x+s.gain[i]);s.wins[w]++;return s},
  done(s){s.met[s.turn]=true;s.passes=0;if(!s.racks[s.turn].length)return TR.finish(s,s.turn);return TR.next(s)},
  draw(s){s.racks[s.turn]=s.start.rack.slice();s.table=clone(s.start.table);if(s.pool.length){s.racks[s.turn].push(s.pool.pop());s.passes=0}else if(++s.passes>=s.n){const v=s.racks.map(r=>r.reduce((a,t)=>a+TR.pts(t),0));return TR.finish(s,v.indexOf(Math.min(...v)))}return TR.next(s)},
  /* Best arrangement: must use every tile in `must`, may use any in `may`. Works number by number, tracking how long each colour's runs are. */
  solve(must,may,byValue){const M=range(4).map(()=>range(14).map(()=>[])),R=range(4).map(()=>range(14).map(()=>[]));must.forEach(t=>M[TR.col(t)][TR.num(t)].push(t));may.forEach(t=>R[TR.col(t)][TR.num(t)].push(t));
    let cur=new Map([['00000000',{v:0}]]);const hist=[];
    for(let n=1;n<=14;n++){const nx=new Map();for(const[k,node]of cur){const per=[];let dead=false;
        for(let c=0;c<4;c++){const a=+k[c*2],b=+k[c*2+1],o=[],lo=n<14?M[c][n].length:0,hi=n<14?Math.min(2,lo+R[c][n].length):0;const ea=a===0||a===3,eb=b===0||b===3;
          for(let u=lo;u<=hi;u++)for(let g=0;g<=u;g++){const r=u-g,w=byValue?(u-lo)*n:(u-lo)*100+(u-lo)*n/13;if(r===0){if(ea&&eb)o.push([u,g,0,0,'',w])}else if(r===1){if(eb)o.push([u,g,Math.min(3,a+1),0,'a',w]);if(ea&&(b||!eb))o.push([u,g,Math.min(3,b+1),0,'b',w])}else o.push([u,g,Math.min(3,a+1),Math.min(3,b+1),'ab',w])}
          if(!o.length){dead=true;break}per.push(o)}
        if(dead)continue;
        for(const p of per[0])for(const q of per[1])for(const r of per[2])for(const t of per[3]){const G=p[1]+q[1]+r[1]+t[1];if(G&&!(G>=6||(G>=3&&G<=4&&p[1]<2&&q[1]<2&&r[1]<2&&t[1]<2)))continue;
          let key='',flip=[];for(const x of[p,q,r,t]){if(x[2]>=x[3]){key+=x[2]+''+x[3];flip.push(0)}else{key+=x[3]+''+x[2];flip.push(1)}}
          const v=node.v+p[5]+q[5]+r[5]+t[5],old=nx.get(key);if(!old||v>old.v)nx.set(key,{v,from:node,mv:[p,q,r,t],flip,n})}}
      if(!nx.size)return null;cur=nx}
    let e=cur.get('00000000');if(!e)return null;const steps=[];while(e.from){steps.unshift(e);e=e.from}
    const sets=[],runs=range(4).map(()=>[[],[]]);const used=[];
    for(const st of steps){const n=st.n,grp=[];for(let c=0;c<4;c++){const[u,g,,,how]=st.mv[c];const tiles=n<14?[...M[c][n],...R[c][n]].slice(0,u):[];used.push(...tiles);grp.push(tiles.slice(0,g));const rt=tiles.slice(g);let[A,B]=runs[c];const shut=x=>{if(x.length)sets.push(x);return[]};
          if(how===''){A=shut(A);B=shut(B)}else if(how==='a'){A=[...A,rt[0]];B=shut(B)}else if(how==='b'){const b2=[...B,rt[0]];shut(A);A=b2;B=[]}else{A=[...A,rt[0]];B=[...B,rt[1]]}
          runs[c]=st.flip[c]?[B,A]:[A,B]}
      const tot=grp.reduce((a,g)=>a+g.length,0);if(tot){if(tot<=4)sets.push(grp.flat());else{const g1=[],g2=[];const two=grp.filter(g=>g.length===2),one=grp.filter(g=>g.length===1);two.forEach(g=>{g1.push(g[0]);g2.push(g[1])});one.forEach(g=>(g1.length<=g2.length?g1:g2).push(g[0]));sets.push(g1,g2)}}}
    return{sets,used:used.filter(t=>may.includes(t)),v:steps.length?steps.at(-1).v:0}},
  /* the phone's turn (also used for hints): returns {table, rack} or null to draw */
  plan(s,hard){const rack=s.start.rack,table=clone(s.start.table),J=rack.filter(TR.joker),N=rack.filter(t=>!TR.joker(t));
    const withJoker=(must,byValue,good)=>{let best=null;if(!J.length)return null;const have=x=>must.filter(t=>t%52===x).length+N.filter(t=>t%52===x).length;for(let x=0;x<52;x++){if(have(x)>1)continue;const fake=have(x)&&[...must,...N].includes(x)?x+52:x;const r=TR.solve(must,[...N,fake],byValue);if(r&&r.used.includes(fake)&&good(r)&&(!best||r.v>best.v)){best={...r,sets:r.sets.map(a=>a.map(t=>t===fake?J[0]:t)),used:r.used.map(t=>t===fake?J[0]:t)}}}return best};
    if(!s.met[s.turn]){const ok=r=>r.sets.reduce((a,x)=>a+TR.read(x).value,0)>=30;let r=TR.solve([],N,true);if(!r||!r.sets.length||!ok(r))r=withJoker([],true,q=>q.sets.reduce((a,x)=>a+x.reduce((b,t)=>b+TR.num(t),0),0)>=30);if(!r)return null;return{table:[...table,...r.sets.map(a=>TR.read(a).order)],rack:rack.filter(t=>!r.used.includes(t))}}
    const iced=hard?table.filter(a=>a.some(TR.joker)):table,loose=hard?table.filter(a=>!a.some(TR.joker)).flat():[];
    let r=TR.solve(loose,N,false);if(!r)r={sets:table.filter(a=>!iced.includes(a)),used:[]};
    const tack=(sets,left)=>{let go=true;const out=sets.map(a=>a.slice());while(go){go=false;for(const t of left.slice())for(let i=0;i<out.length;i++){const q=TR.read([...out[i],t]);if(q){out[i]=q.order;left.splice(left.indexOf(t),1);go=true;break}}}return out};
    const wrap=r=>{const left=rack.filter(t=>!r.used.includes(t)&&!TR.joker(t));const T=tack([...iced,...r.sets.map(a=>TR.read(a).order)],left);return{table:T,rack:[...left,...J.filter(j=>!r.used.includes(j))]}};
    let w=wrap(r);if(J.length&&(w.rack.length===rack.length||w.rack.length<=J.length+2||rack.length<8)){const q=withJoker(loose,false,()=>true);if(q){const z=wrap(q);if(z.rack.length<w.rack.length-1||!z.rack.length||w.rack.length===rack.length)w=z}
      const js=w.rack.filter(TR.joker);if(js.length&&w.rack.length===js.length){for(const j of js)for(let i=0;i<w.table.length;i++){const q=TR.read([...w.table[i],j]);if(q){w.table[i]=q.order;w.rack=w.rack.filter(t=>t!==j);break}}}}
    return w.rack.length<rack.length?w:null}
};

/* ---------- Crazy Train dominoes, double-nine set. trains[n] is the Crazy Train anyone can use ---------- */
const DT={
  deal(s){const set=[];for(let a=0;a<10;a++)for(let b=a;b<10;b++)if(!(a===s.engine&&b===s.engine))set.push([a,b]);shuffle(set);s.hands=range(s.n).map(()=>set.splice(0,10));s.bone=set;s.trains=range(s.n+1).map(i=>({t:[],open:i===s.n}));s.must=-1;s.drew=false;s.passes=0;s.phase='play';s.last=null;return s},
  init(o){return DT.deal({...o,round:1,engine:9,turn:0,tot:Array(o.n).fill(0),over:false})},
  tail:(s,i)=>s.trains[i].t.length?s.trains[i].t.at(-1)[1]:s.engine,
  mayUse:(s,i)=>s.must>=0?i===s.must:i===s.turn||s.trains[i].open,
  moves(s){const o=[];s.hands[s.turn].forEach((d,i)=>{for(let k=0;k<=s.n;k++)if(DT.mayUse(s,k)){const e=DT.tail(s,k);if(d[0]===e||d[1]===e)o.push({i,k})}});return o},
  sum:h=>h.reduce((a,d)=>a+d[0]+d[1],0),
  close(s){s.phase='round';s.gain=s.hands.map(DT.sum);s.tot=s.tot.map((x,i)=>x+s.gain[i]);if(s.round>=s.rounds){s.over=true;const m=Math.min(...s.tot);s.winners=range(s.n).filter(i=>s.tot[i]===m)}return s},
  pass(s){s.turn=(s.turn+1)%s.n;s.drew=false;return s},
  play(s,m){const h=s.hands[s.turn],d=h.splice(m.i,1)[0],e=DT.tail(s,m.k),t=d[0]===e?d:[d[1],d[0]],dbl=d[0]===d[1];s.trains[m.k].t.push(t);if(m.k===s.turn)s.trains[m.k].open=false;s.passes=0;s.last={by:s.turn,k:m.k,d:t};s.must=dbl?m.k:m.k===s.must?-1:s.must;if(!h.length){s.out=s.turn;return DT.close(s)}if(dbl){s.drew=false;return s}return DT.pass(s)},
  draw(s){s.drew=true;if(s.bone.length)s.hands[s.turn].push(s.bone.pop());return s},
  give(s){s.trains[s.turn].open=true;s.last={by:s.turn,pass:true};if(!s.bone.length&&++s.passes>=s.n){s.out=-1;return DT.close(s)}return DT.pass(s)},
  nextRound(s){s.round++;s.engine=10-s.round;const f=s.round-1;s.turn=f%s.n;return DT.deal(s)},
  chain(h,e){let best=[],n=0;const used=Array(h.length).fill(false),path=[];(function go(e){if(path.length>best.length)best=path.slice();if(++n>3000)return;for(let i=0;i<h.length;i++)if(!used[i]&&(h[i][0]===e||h[i][1]===e)){used[i]=true;path.push(i);go(h[i][0]===e?h[i][1]:h[i][0]);path.pop();used[i]=false}})(e);return best},
  ai(s,hard){const ms=DT.moves(s);if(!ms.length)return null;if(!hard)return pick(ms);const h=s.hands[s.turn],me=s.turn,plan=DT.chain(h,DT.tail(s,me)),low=Math.min(...s.hands.map(x=>x.length))<=3;let best=null,bv=-1e9;
    for(const m of ms){const d=h[m.i],p=d[0]+d[1];let v=p*(low?3:1);const inPlan=plan.includes(m.i);if(m.k===me){v+=inPlan&&plan[0]===m.i?18:-12;if(s.trains[me].open)v+=25}else v+=inPlan?-22:16;
      if(d[0]===d[1]){const rest=h.filter((_,i)=>i!==m.i);v+=!rest.length?100:rest.some(x=>x.includes(d[0]))?14:-20}if(v>bv){bv=v;best=m}}return best}
};
