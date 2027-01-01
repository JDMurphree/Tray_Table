'use strict';
/* ---------- Craps: rules ---------- */
const CR={
  NUMS:[4,5,6,8,9,10],HARD:[4,6,8,10],START:1000,
  ODDS:{4:2,10:2,5:1.5,9:1.5,6:1.2,8:1.2},          // pass and come odds pay true odds
  PLACE:{4:9/5,10:9/5,5:7/5,9:7/5,6:7/6,8:7/6},
  HARDPAY:{4:7,10:7,6:9,8:9},
  blank:()=>({pass:0,dpass:0,po:0,dpo:0,come:0,dcome:0,field:0,comes:{},co:{},dcomes:{},place:{},hard:{}}),
  init(names){const n=names.length;return{n,names,bank:Array(n).fill(CR.START),bets:range(n).map(CR.blank),point:0,shooter:0,dice:[3,4],rid:0,res:[],seq:Array(n).fill(0),best:Array(n).fill(CR.START)}},
  on:b=>b.pass+b.dpass+b.po+b.dpo+b.come+b.dcome+b.field+[b.comes,b.co,b.dcomes,b.place,b.hard].reduce((t,o)=>t+Object.values(o).reduce((a,v)=>a+v,0),0),
  /* can this chip go there now? returns '' when fine, otherwise why not */
  can(s,i,k,n){const b=s.bets[i],p=s.point;
    if(k==='pass'||k==='dpass')return p?'Line bets go down before the point is set':'';
    if(k==='po')return !p?'Odds come after a point is set':!b.pass?'Odds go behind a Pass Line bet':'';
    if(k==='dpo')return !p?'Odds come after a point is set':!b.dpass?'Odds go behind a Don\'t Pass bet':'';
    if(k==='come'||k==='dcome')return p?'':'Come bets work once there is a point. Use the Pass Line now';
    if(k==='co')return b.comes[n]?'':'Put a Come bet down first. When it moves to a number, you can add odds there';
    return ''},
  /* most you can have on one spot */
  cap(s,i,k,n){const b=s.bets[i];if(k==='po')return b.pass*5;if(k==='dpo')return b.dpass*6;if(k==='co')return(b.comes[n]||0)*5;return 5000},
  get(b,k,n){return n?(b[k][n]||0):b[k]},
  put(b,k,n,v){if(n){if(v)b[k][n]=v;else delete b[k][n]}else b[k]=v},
  /* bets you may take back right now */
  loose(s,i,k){if(k==='pass')return !s.point;return k!=='comes'&&k!=='dcomes'},
  dice(){const a=new Uint32Array(2);crypto.getRandomValues(a);return[a[0]%6+1,a[1]%6+1]},
  /* settle one roll for everyone. Returns a new state; res[i] = {net, items:[[label, amount]]} */
  roll(s0,d){const s=JSON.parse(JSON.stringify(s0)),t=d[0]+d[1],hard=d[0]===d[1],p=s.point,out=[];
    s.dice=d;s.rid++;s.hist=s.hist||Array(13).fill(0);s.hist[t]++;
    s.bets.forEach((b,i)=>{const it=[],win=(l,v)=>{v=Math.floor(v);if(v){s.bank[i]+=v;it.push([l,v])}},back=v=>{s.bank[i]+=v},lose=(l,v)=>{if(v)it.push([l,-v])};
      // field: one roll
      if(b.field){if([3,4,9,10,11].includes(t))win('Field',b.field);else if(t===2)win('Field',b.field*2);else if(t===12)win('Field',b.field*3);else{lose('Field',b.field);b.field=0}}
      // these only work when there is a point
      if(p){for(const n of CR.HARD){const v=b.hard[n];if(!v)continue;if(t===n&&hard)win('Hard '+n,v*CR.HARDPAY[n]);else if(t===7||t===n){lose('Hard '+n,v);delete b.hard[n]}}
        for(const n of CR.NUMS){const v=b.place[n];if(!v)continue;if(t===n)win('Place '+n,v*CR.PLACE[n]);else if(t===7){lose('Place '+n,v);delete b.place[n]}}}
      // come bets sitting on numbers (their odds are off on the come-out roll)
      for(const n of CR.NUMS){const v=b.comes[n],o=b.co[n]||0;if(!v)continue;
        if(t===n){win('Come '+n,v+(p?o*CR.ODDS[n]:0));back(v+o);delete b.comes[n];delete b.co[n]}
        else if(t===7){lose('Come '+n,v+(p?o:0));if(!p)back(o);delete b.comes[n];delete b.co[n]}}
      for(const n of CR.NUMS){const v=b.dcomes[n];if(!v)continue;if(t===7){win('Don\'t Come '+n,v);back(v);delete b.dcomes[n]}else if(t===n){lose('Don\'t Come '+n,v);delete b.dcomes[n]}}
      // new come bets
      if(b.come){const v=b.come;if(t===7||t===11){win('Come',v);back(v);b.come=0}else if([2,3,12].includes(t)){lose('Come',v);b.come=0}else{b.comes[t]=(b.comes[t]||0)+v;b.come=0}}
      if(b.dcome){const v=b.dcome;if(t===2||t===3){win('Don\'t Come',v);back(v);b.dcome=0}else if(t===7||t===11){lose('Don\'t Come',v);b.dcome=0}else if(t!==12){b.dcomes[t]=(b.dcomes[t]||0)+v;b.dcome=0}}
      // line bets
      if(!p){if(t===7||t===11){win('Pass Line',b.pass);lose('Don\'t Pass',b.dpass);b.dpass=0}
        else if([2,3,12].includes(t)){lose('Pass Line',b.pass);b.pass=0;if(t!==12)win('Don\'t Pass',b.dpass)}}
      else if(t===p){win('Pass Line',b.pass+b.po*CR.ODDS[p]);back(b.po);b.po=0;lose('Don\'t Pass',b.dpass+b.dpo);b.dpass=b.dpo=0}
      else if(t===7){lose('Pass Line',b.pass+b.po);b.pass=b.po=0;win('Don\'t Pass',b.dpass+b.dpo/CR.ODDS[p]);back(b.dpass+b.dpo);b.dpass=b.dpo=0}
      out[i]={net:it.reduce((a,x)=>a+x[1],0),items:it};s.best[i]=Math.max(s.best[i]||0,s.bank[i]+CR.on(b))});
    if(!p){if(CR.NUMS.includes(t))s.point=t}else if(t===p)s.point=0;else if(t===7){s.point=0;s.out=true;s.shooter=(s.shooter+1)%s.n}
    if(!(p&&t===7))s.out=false;
    s.res=out;s.roll={t,hard,p};return s},
  /* what just happened, in words */
  said(s){const r=s.roll;if(!r)return'';const{t,hard,p}=r;const h=hard&&[4,6,8,10].includes(t)?' the hard way':'';
    if(!p)return t===7||t===11?`${t}, a winner on the come-out`:[2,3,12].includes(t)?`${t}, craps`:`${t}${h}. The point is ${t}`;
    if(t===p)return`${t}${h}. The point is made`;if(t===7)return'7 out';return`${t}${h}`}
};

/* ---------- Craps: table ---------- */
const crPips=v=>`<svg viewBox="0 0 100 100"><rect x="3" y="3" width="94" height="94" rx="18"/>${PIPS[v].map(k=>`<circle cx="${25+k%3*25}" cy="${25+(k/3|0)*25}" r="9.500"/>`).join('')}</svg>`;
App.add({id:'craps',name:'Craps',
  pic:'<rect x="4" y="14" width="20" height="20" rx="4" transform="rotate(-12 14 24)"/><rect class="a" x="24" y="10" width="20" height="20" rx="4" transform="rotate(10 34 20)"/><circle class="f" cx="10" cy="19" r="1.800"/><circle class="f" cx="18" cy="28" r="1.800"/><circle class="f" cx="14" cy="23.500" r="1.800"/>',
  note:s=>s.net?`Online, ${s.n} players`:`$${money(s.bank[0])} in chips`,
  save(){if(this.s)store.set('g:craps',this.s)},
  menu(){return[['Add $1,000 in chips',()=>this.more()],['Dice history',()=>this.history()],['New table',()=>this.choose()],['Statistics',()=>{const t=App.stats.get('craps');App.showStats('Craps',[['Rolls',t.rolls||0],['Biggest stack',`$${money(Math.max(t.best||0,CR.START))}`],['Refills',t.refill||0]])}]]},
  more(){const s=this.s,i=this.me(),o={t:'refill'};this.apply(s,i,o);App.stats.add('craps','refill');this.act(o);App.toast('Added $1,000. You have $'+money(s.bank[i]))},
  history(){const h=this.s.hist||Array(13).fill(0),n=h.reduce((a,v)=>a+v,0),W=[0,0,1,2,3,4,5,6,5,4,3,2,1],top=Math.max(1,...h.slice(2));
    const rows=range(11).map(k=>{const t=k+2,c=h[t]||0;return $('div',{class:'crhist'},$('b',{class:'num'},t),$('div',{class:'bar'},$('i',{style:`width:${c/top*100}%`})),$('span',{class:'num'},n?`${c} · ${Math.round(c/n*100)}%`:'0'),$('small',{class:'num'},Math.round(W[t]/36*100)+'%'))});
    App.sheet('Dice history',[$('p',{},n?`${n} roll${n>1?'s':''} at this table. The last column is how often each total comes up in the long run.`:'No rolls yet at this table.'),$('div',{class:'crhists'},rows),$('p',{class:'lbs'},'7 is the most common total: 6 of the 36 ways two dice can land make 7, so about 1 roll in 6 is a 7. The dice use your phone\'s secure random number generator, the same kind used for passwords.')],[['OK',null,1]])},
  me(){return this.s&&this.s.net?NET.seat():0},
  mount(){this.chip=this.chip||store.get('o:chip',5);this.s=App.saved('craps');if(!this.s)return this.choose(true);this.show()},
  choose(lock){App.sheet('Craps',null,[['Just me',()=>{App.stop();this.s=CR.init(['You']);this.show()},1],...(NET.on()?[['Play friends online',()=>NET.start('craps')]]:[])],lock)},
  pn(i){return this.s.net?(i===this.me()?'You':this.s.names[i]):'You'},
  /* every local change is recorded so it can be replayed if a friend's bet lands first */
  act(op){LOG.add('craps',op.t,op.k||'',op.x||'',op.v||'',op.d?op.d.join('+'):'','roll#'+this.s.rid);const s=this.s,i=this.me();if(!this.ops)this.ops=[];s.seq[i]=(s.seq[i]||0)+1;op.n=s.seq[i];this.ops.push(op);this.save();this.show()},
  netAcked(st){const n=(st.seq||[])[this.me()]||0;this.ops=(this.ops||[]).filter(o=>o.n>n)},
  netMerge(st){const i=this.me(),n=(st.seq||[])[i]||0,keep=(this.ops||[]).filter(o=>o.n>n);let s=st;
    for(const o of keep){if(o.t==='roll'){if(s.rid!==o.rid)continue;s=CR.roll(s,o.d)}else if(!this.apply(s,i,o))continue;s.seq[i]=o.n}
    this.ops=keep;return s},
  /* a bet change on state s for player i; false if it no longer fits */
  apply(s,i,o){const b=s.bets[i];
    if(o.t==='bet'){if(CR.can(s,i,o.k,o.x))return false;const cur=CR.get(b,o.k,o.x),v=Math.min(o.v,s.bank[i],CR.cap(s,i,o.k,o.x)-cur);if(v<=0)return false;CR.put(b,o.k,o.x,cur+v);s.bank[i]-=v;return true}
    if(o.t==='take'){if(!CR.loose(s,i,o.k))return false;const cur=CR.get(b,o.k,o.x);if(!cur)return false;CR.put(b,o.k,o.x,0);s.bank[i]+=cur;
      if(o.k==='pass'&&b.po){s.bank[i]+=b.po;b.po=0}if(o.k==='dpass'&&b.dpo){s.bank[i]+=b.dpo;b.dpo=0}return true}
    if(o.t==='clear'){let any=false;for(const k of['po','dpo','come','dcome','field'])if(b[k]){s.bank[i]+=b[k];b[k]=0;any=true}
      for(const k of['place','hard','co'])for(const n in b[k]){s.bank[i]+=b[k][n];delete b[k][n];any=true}if(!s.point&&(b.pass||b.dpass)){s.bank[i]+=b.pass+b.dpass;b.pass=b.dpass=0;any=true}return any}
    if(o.t==='refill'){s.bank[i]+=CR.START;return true}
    return false},
  tap(k,x){const s=this.s,i=this.me();if(this.rolling)return;
    if(this.take){const w=CR.loose(s,i,k);if(!CR.get(s.bets[i],k,x))return;if(!w)return App.toast(k==='pass'?'The Pass Line bet stays up until the point is decided':'That bet stays up until it wins or loses');const o={t:'take',k,x};this.apply(s,i,o);buzz(10);return this.act(o)}
    const why=CR.can(s,i,k,x);if(why)return App.toast(why);
    if(s.bank[i]<1)return App.toast('You are out of chips');
    const room=CR.cap(s,i,k,x)-CR.get(s.bets[i],k,x);if(room<=0)return App.toast(k==='po'||k==='co'?'That is the most odds allowed: 5 times the bet':k==='dpo'?'That is the most odds allowed: 6 times the bet':'That spot is full');
    const o={t:'bet',k,x,v:this.chip};if(!this.apply(s,i,o))return;buzz(8);this.act(o)},
  /* online with friends the dice roll by themselves: a betting countdown starts once anyone has a bet down */
  CD:12,
  left(){const s=this.s;if(!s.net||s.n<2)return null;if(!s.bets.some(b=>CR.on(b)))return null;this.cdSeen=this.cdSeen||{};if(!this.cdSeen[s.rid]){this.cdSeen[s.rid]=Date.now();LOG.add('craps countdown start roll#'+s.rid)}return Math.max(0,this.CD-Math.floor((Date.now()-this.cdSeen[s.rid])/1000))},
  late(){const t=(this.cdSeen||{})[this.s.rid];return t?(Date.now()-t)/1000-this.CD:0},
  tick(){const s=this.s;if(!s)return;const l=this.left();if(l===null)return;const txt=l?`Dice roll in ${l}`:'Rolling…',el=this.ui.play.querySelector('.crcd');if(el)el.textContent=txt;
    const b=this.ui.play.querySelector('.row .btn.go:disabled');if(b)b.textContent=txt;
    if(!l&&!this.rolling&&(s.shooter===this.me()||this.late()>4)){LOG.add('craps auto roll',s.shooter===this.me()?'as shooter':'for absent shooter '+s.shooter,'roll#'+s.rid);this.roll(true)}},
  roll(now){const s=this.s,i=this.me();if(this.rolling||(s.shooter!==i&&!now))return;const on=CR.on(s.bets[i]);if(!s.net&&!on)return App.toast('Put a bet down first. The Pass Line is the place to start');
    const d=CR.dice(),rid=s.rid;this.rolling=true;this.shake(d,()=>{this.rolling=false;this.s=CR.roll(this.s,d);App.stats.add('craps','rolls');App.stats.best('craps','best',this.s.best[i]);
      this.act({t:'roll',d,rid});this.result()})},
  shake(d,done){const D=this.ui.play.querySelectorAll('.crd .cdie');let k=0;buzz(20);const step=()=>{if(k++<8){D.forEach(e=>{e.innerHTML=crPips(1+Math.random()*6|0);e.style.transform=`rotate(${Math.random()*40-20}deg)`});App.later(step,65)}else{D.forEach((e,j)=>{e.innerHTML=crPips(d[j]);e.style.transform=''});done()}};step()},
  result(){const s=this.s,r=s.res[this.me()];this.seen=s.rid;if(!r||!r.items.length)return;const net=r.net;
    if(net>0){buzz([25,40,25]);const el=this.ui.play.querySelector('.crwin');if(el){el.textContent='+$'+money(net);el.classList.remove('go');void el.offsetWidth;el.classList.add('go')}}},
  show(){const s=this.s,i=this.me(),b=s.bets[i],p=s.point,mine=s.shooter===i;this.save();this.ui.info(s.net?'':'$'+money(s.bank[i]));
    if(s.rid!==this.seen&&this.seen!==undefined&&s.net){this.seen=s.rid;setTimeout(()=>this.result(),50)}this.seen=s.rid;
    const chipv=v=>v?$('i',{class:'chipv num'},'$'+money(v)):null,on=CR.on(b);
    const ini=j=>(s.names[j]||'?').trim()[0].toUpperCase();
    const theirs=(k,x)=>{if(!s.net)return null;const l=range(s.n).filter(j=>j!==i).map(j=>[j,CR.get(s.bets[j],k,x)]).filter(v=>v[1]);return l.length?$('span',{class:'crot'},l.map(([j,v])=>$('i',{class:'seatc s'+j+' num'},ini(j)+' $'+money(v)))):null};
    const spot=(k,x,label,sub,cls='')=>{const v=CR.get(b,k,x),why=this.take?'':CR.can(s,i,k,x);return $('button',{class:'crs '+cls+(why&&!v?' off':'')+(v?' has':''),onclick:()=>this.tap(k,x)},$('b',{},label),sub?$('small',{},sub):null,chipv(v),theirs(k,x))};
    const num=n=>{const c=b.comes[n],dc=b.dcomes[n],o=b.co[n],v=b.place[n];
      return $('button',{class:'crn'+(p===n?' pt':'')+(v?' has':''),onclick:()=>this.tap(this.oddsMode&&c?'co':'place',n)},$('b',{class:'num'},n===6?'SIX':n===9?'NINE':n),p===n?$('span',{class:'puck'},'ON'):null,
        chipv(v),c?$('i',{class:'chipc num'},'C $'+money(c)+(o?' +'+money(o):'')):null,dc?$('i',{class:'chipc dc num'},'DC $'+money(dc)):null,theirs('place',n),theirs('comes',n))};
    const r=s.res[i],last=s.rid?CR.said(s):'',net=r&&r.items.length?r.net:null;
    const next=this.take?'Tap a bet to take it back':!p?(on?(s.net&&s.n>1?'Dice roll when the countdown ends. Add bets now':mine?'Tap Roll for the come-out':`Waiting for ${this.pn(s.shooter)} to roll`):s.net&&s.n>1?(s.bets.some(x=>CR.on(x))?'Dice roll when the countdown ends. Bet the Pass Line':'Bet the Pass Line. The dice roll 12 seconds after the first bet'):'Put chips on the Pass Line to start'):(b.pass&&!b.po?`Point is ${p}. Add odds behind your Pass bet, or roll`:s.net&&s.n>1||mine?`Point is ${p}. A ${p} before a 7 wins the Pass Line`:`Point is ${p}. Waiting for ${this.pn(s.shooter)}`);
    const tip=!App.opt.tips?null:this.take?'Line bets and Come bets on a number have to stay up.':!p?'The come-out: 7 or 11 wins the Pass Line, 2, 3 or 12 loses. Anything else becomes the point.':b.pass&&!b.po?`Odds pay true odds with no house edge: ${({4:'2 to 1',10:'2 to 1',5:'3 to 2',9:'3 to 2',6:'6 to 5',8:'6 to 5'})[p]} on a ${p}.`:'Place bets and hardways are off on the come-out roll. Bet the 6 or 8 in $6 steps for full pay.';
    const players=s.net?$('div',{class:'crp'},range(s.n).map(j=>$('div',{class:'seat'+(s.shooter===j?' on':'')},$('span',{},$('i',{class:'seatdot s'+j}),this.pn(j)+(s.shooter===j?' 🎲':'')),$('small',{class:'num'},'$'+money(s.bank[j])+(CR.on(s.bets[j])?' · $'+money(CR.on(s.bets[j]))+' bet':''))))):null;
    const broke=s.bank[i]<5&&!on;
    this.ui.play.replaceChildren(players||'',
      $('div',{class:'crh'},$('div',{class:'crd'},s.dice.map(v=>$('div',{class:'cdie',html:crPips(v)}))),
        $('div',{class:'crt'},$('b',{},p?'Point '+p:'Come-out roll'),$('span',{},last||'Place your bets'),net!==null?$('span',{class:'crnet num '+(net>0?'up':net<0?'dn':'')},(net>0?'+$':net<0?'−$':'±$')+money(Math.abs(net))):null),$('div',{class:'crwin num'})),
      $('div',{class:'say'},next),this.left()!==null?$('div',{class:'crcd num'},this.left()?`Dice roll in ${this.left()}`:'Rolling…'):'',tip?$('p',{class:'tip'},tip):'',
      $('div',{class:'crtab'},
        $('div',{class:'crnums'},CR.NUMS.map(num)),
        $('div',{class:'crrow'},spot('come',0,'Come','',`w2`),spot('dcome',0,"Don't Come",'','w1')),
        spot('field',0,'Field','2 · 3 · 4 · 9 · 10 · 11 · 12   (2 pays double, 12 triple)','full fld'),
        $('div',{class:'crrow'},spot('pass',0,'Pass Line','','w2 line'),spot('dpass',0,"Don't Pass",'Bar 12','w1')),
        $('div',{class:'crrow'},spot('po',0,'Pass odds','','w2'),spot('dpo',0,"Don't odds",'','w1')),
        $('div',{class:'crhard'},CR.HARD.map(n=>spot('hard',n,'Hard '+n,`${n/2}+${n/2} pays ${CR.HARDPAY[n]}:1`)))),
      $('div',{class:'crchips'},[1,5,25,100,500].map(v=>$('button',{class:'crc'+(this.chip===v&&!this.take?' sel':''),onclick:()=>{this.chip=v;this.take=false;store.set('o:chip',v);this.show()}},'$'+v)),
        Object.keys(b.comes).length?$('button',{class:'crc t'+(this.oddsMode?' sel':''),onclick:()=>{this.oddsMode=!this.oddsMode;this.show()}},'Come odds'):null,
        $('button',{class:'crc t'+(this.take?' sel':''),onclick:()=>{this.take=!this.take;this.show()}},'Take back')),
      $('div',{class:'row'},$('div',{class:'crbank'},$('b',{class:'num'},'$'+money(s.bank[i])),$('small',{},on?`$${money(on)} on the table`:'Your chips')),
        broke?btn('Refill $1,000',()=>{const o={t:'refill'};this.apply(s,i,o);App.stats.add('craps','refill');this.act(o)},'go')
          :this.left()!==null?(mine?btn('Roll now',()=>this.roll(true),'go'):btn(this.left()?`Dice roll in ${this.left()}`:'Rolling…',null,'go',true)):btn(mine?'Roll':s.net&&s.n>1?'Bet to start':`${this.pn(s.shooter)} rolls`,()=>this.roll(),'go',!mine)))}
});
