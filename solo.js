'use strict';
/* ================= Solitaire ================= */
App.add({id:'solitaire',name:'Solitaire',
  pic:'<rect x="7" y="9" width="22" height="31" rx="3"/><rect class="a" x="19" y="6" width="23" height="33" rx="3"/><path d="M30.500 14c-2 4-6.500 6-6.500 9.500 0 3.300 4 3.900 5.500 1.500 0 2-.5 3.500-1.800 4.500h5.600c-1.300-1-1.800-2.500-1.800-4.500 1.500 2.400 5.500 1.800 5.500-1.500 0-3.500-4.500-5.500-6.500-9.500z" fill="var(--panel)" stroke="none"/>',
  note:s=>`Draw ${s.k}, ${s.found.reduce((a,b)=>a+b,0)} of 52 cards home`,
  help:['Move all 52 cards to the four piles at the top, by suit, from ace up to king.','In the columns, build down in alternating colors. Only a king can fill an empty column.','Tap a card to send it to the best spot, or drag it where you want it. Tap the deck to draw.','With "Winnable deals only" on, every deal has been tested and can be won.'],
  opt:()=>Object.assign({k:1,win:true},store.get('o:solitaire',{})),
  save(){if(this.s)store.set('g:solitaire',this.s)},
  menu(){const o=this.opt(),set=x=>store.set('o:solitaire',Object.assign(o,x));return[['New deal, draw 1',()=>{set({k:1});this.fresh()}],['New deal, draw 3',()=>{set({k:3});this.fresh()}],['Restart this deal',()=>{const s=Klon.deal(this.s.seed,this.s.k);this.hist=[];this.s=s;this.build()}],[(o.win?'Allow any random deal':'Winnable deals only'),()=>{set({win:!o.win});App.toast(o.win?'Next deals are tested and winnable':'Next deals are fully random')}],['Statistics',()=>{const s=App.stats.get('solitaire');App.showStats('Solitaire',[['Deals played',s.played||0],['Won',s.won||0],['Win rate',s.played?Math.round(100*(s.won||0)/s.played)+'%':'None yet'],['Best time, draw 1',s.b1?clock(s.b1):'None yet'],['Best time, draw 3',s.b3?clock(s.b3):'None yet']])}]]},
  mount(){this.s=App.saved('solitaire');this.hist=[];if(!this.s)this.fresh();else this.build()},
  fresh(){App.stop();const o=this.opt();this.s=Klon.deal(o.win?pick(WINNABLE[o.k]):Math.random()*4e9>>>0,o.k);this.hist=[];this.build()},
  tick(){if(!this.s.over&&this.s.moves){this.s.t++;this.head();if(this.s.t%5===0)this.save()}},
  head(){this.ui.info(`${this.s.moves} moves  ${clock(this.s.t)}`)},
  build(){App.stop();this.busy=false;const b=this.b=$('div',{class:'kl'});const stage=$('div',{class:'stage'},b);
    this.slots={};const slot=(k,h)=>{b.append(this.slots[k]=$('div',{class:'slot',html:h||''}))};
    for(let i=0;i<4;i++)slot('f'+i,`<svg><use href="#s${i}"/></svg>`);slot('s',ICON.undo);for(let i=0;i<7;i++)slot('t'+i);
    this.el=range(52).map(c=>{const e=cardEl(c);b.append(e);return e});
    this.tipEl=App.tip('\u00a0');this.fin=btn('Finish',()=>this.finish(),'go');
    this.ui.play.replaceChildren(stage,this.tipEl||'',$('div',{class:'row'},tool('undo','Undo',()=>this.undo()),tool('hint','Hint',()=>this.hint()),this.fin));
    this.layout();this.save();
    if(this.ro)this.ro.disconnect();this.ro=new ResizeObserver(()=>this.layout());this.ro.observe(b);
    b.onpointerdown=e=>this.down(e);b.onpointermove=e=>this.mv(e);b.onpointerup=e=>this.up(e);b.onpointercancel=()=>{this.g=null;this.layout()}},
  layout(){const W=this.b.clientWidth,H=this.b.clientHeight;if(!W)return;const s=this.s,gap=Math.max(3,W*.011),w=Math.min((W-gap*6)/7,(H-20)/5.500),h=w*1.420,x0=(W-w*7-gap*6)/2,X=i=>x0+i*(w+gap),top=2,ty=h+16;
    this.m={w,h,X,ty,gap};this.b.style.setProperty('--w',w+'px');this.pos={};
    const put=(c,x,y,z,up)=>{const e=this.el[c];e.style.setProperty('--w',w+'px');e.style.transform=`translate(${x}px,${y}px)`;e.style.zIndex=z;e.classList.toggle('dn',!up);e.classList.remove('drag','hint');e.style.visibility='';this.pos[c]=[x,y]};
    const sl=(k,x,y)=>{this.slots[k].style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;this.slots[k].classList.remove('hint')};
    for(let i=0;i<4;i++){sl('f'+i,X(i),top);for(let r=0;r<s.found[i];r++){put(i*13+r,X(i),top,r,true);if(r<s.found[i]-2)this.el[i*13+r].style.visibility='hidden'}}
    sl('s',X(6),top);s.stock.forEach((c,i)=>{put(c,X(6),top,i,false);if(i<s.stock.length-2)this.el[c].style.visibility='hidden'});
    const n=s.waste.length,fan=s.k===3?3:1;s.waste.forEach((c,i)=>{const back=Math.min(n-1-i,fan-1);put(c,X(5)-back*w*.42,top,i,true);if(i<n-fan-1)this.el[c].style.visibility='hidden'});
    s.tab.forEach((p,i)=>{sl('t'+i,X(i),ty);const up=p.d.length-p.n,avail=H-ty-h-2;let du=h*.36,dd=h*.17;const need=p.n*dd+Math.max(0,up-1)*du;if(need>avail){const f=avail/need;du*=f;dd*=f}
      let y=ty;p.d.forEach((c,j)=>{put(c,X(i),y,j,j>=p.n);y+=j<p.n?dd:du})});
    const open=Klon.open(s)&&!s.over;this.fin.style.display=open?'':'none';if(this.tipEl)this.tipEl.textContent=open?'Every card is face up. Tap Finish to send them all home.':this.advise();this.head()},
  advise(){const s=this.s,m=Klon.ideas(s).some(o=>o.v>20);return m?'Tap a card to move it. Tap Hint to see a good move.':s.stock.length?'Nothing obvious on the board. Tap the deck at top right.':s.waste.length?'Tap the empty deck spot to go through the cards again.':'No moves left. Try Undo, or deal again from the menu.'},
  locate(c){const s=this.s;if(s.stock.includes(c))return{z:'s'};const k=s.waste.indexOf(c);if(k>=0)return k===s.waste.length-1?{z:'w'}:null;for(let i=0;i<7;i++){const j=s.tab[i].d.indexOf(c);if(j>=0)return j>=s.tab[i].n?{z:'t',i,j}:null}return{z:'f',i:suit(c)}},
  down(e){if(this.busy||this.s.over||this.g)return;const r=this.b.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,{w,h,X}=this.m;
    if(y<=h+10&&x>=X(6)-4){this.act(()=>Klon.draw(this.s));return}
    const c=this.el.indexOf(e.target.closest('.card'));if(c<0)return;const f=this.locate(c);if(!f||f.z==='s')return;const cs=Klon.cards(this.s,f);if(!cs.length)return;
    this.b.setPointerCapture(e.pointerId);this.g={f,cs,x:e.clientX,y:e.clientY,on:false}},
  mv(e){const g=this.g;if(!g)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.on&&Math.hypot(dx,dy)<8)return;g.on=true;g.dx=dx;g.dy=dy;g.cs.forEach((c,i)=>{const k=this.el[c];k.classList.add('drag');k.style.zIndex=500+i;k.style.transform=`translate(${this.pos[c][0]+dx}px,${this.pos[c][1]+dy}px)`})},
  up(){const g=this.g;this.g=null;if(!g)return;const{w,h,X,ty,gap}=this.m;
    if(!g.on){const to=this.best(g.f,g.cs);if(to)this.act(()=>Klon.move(this.s,g.f,to));else{const e=this.el[g.cs[0]];e.classList.add('shake');setTimeout(()=>e.classList.remove('shake'),260)}return}
    const cx=this.pos[g.cs[0]][0]+g.dx+w/2,cy=this.pos[g.cs[0]][1]+g.dy;const col=Math.max(0,Math.min(6,Math.floor((cx-X(0)+gap/2)/(w+gap))));
    const to=cy<ty-h*.45?(col<4?{z:'f'}:null):{z:'t',i:col};if(!to||!this.act(()=>Klon.move(this.s,g.f,to)))this.layout()},
  best(f,cs){const s=this.s;if(Klon.can(s,f,{z:'f'}))return{z:'f'};const t=range(7).filter(i=>Klon.can(s,f,{z:'t',i}));if(!t.length||(f.z==='t'&&f.j===0&&!s.tab[t[0]].d.length))return null;return{z:'t',i:t.find(i=>s.tab[i].d.length)??t[0]}},
  act(fn){const before=JSON.stringify(this.s),m=this.s.moves;if(!fn())return false;if(!m&&!this.s.counted){this.s.counted=1;App.stats.add('solitaire','played')}this.hist.push(before);if(this.hist.length>400)this.hist.shift();buzz(8);this.layout();this.save();if(Klon.won(this.s))this.win();return true},
  undo(){if(this.busy||!this.hist.length)return;const t=this.s.t;this.s=JSON.parse(this.hist.pop());this.s.t=t;this.s.counted=1;this.layout();this.save()},
  hint(){if(this.busy)return;const s=this.s,m=Klon.ideas(s).find(o=>o.v>20);this.layout();if(m){Klon.cards(s,m.f).forEach(c=>this.el[c].classList.add('hint'));const t=m.to.z==='f'?this.slots['f'+suit(Klon.cards(s,m.f)[0])]:s.tab[m.to.i].d.length?this.el[s.tab[m.to.i].d.at(-1)]:this.slots['t'+m.to.i];t.classList.add('hint')}
    else if(s.stock.length||s.waste.length){(s.stock.length?this.el[s.stock.at(-1)]:this.slots.s).classList.add('hint')}else App.toast('No moves left. Try undo.')},
  finish(){this.busy=true;const step=()=>{const i=this.s.tab.findIndex((p,i)=>p.d.length&&Klon.can(this.s,{z:'t',i,j:p.d.length-1},{z:'f'}));if(i<0){this.busy=false;return}Klon.move(this.s,{z:'t',i,j:this.s.tab[i].d.length-1},{z:'f'});this.layout();if(Klon.won(this.s)){this.busy=false;this.win()}else App.later(step,60)};step()},
  win(){const s=this.s;s.over=true;this.save();this.fin.style.display='none';App.stats.add('solitaire','won');const b=App.stats.best('solitaire','b'+s.k,s.t,true);buzz(60);App.later(()=>App.sheet('You won',`${s.moves} moves in ${clock(s.t)}.${b?' That is your best time.':''}`,[['Deal again',()=>this.fresh(),1],['Back to games',App.home]]),500)}
});

/* ================= Blackjack ================= */
App.add({id:'blackjack',name:'Blackjack',
  pic:'<rect x="5" y="10" width="22" height="31" rx="3" transform="rotate(-8 16 25)"/><rect class="a" x="20" y="7" width="23" height="33" rx="3" transform="rotate(7 31 24)"/><path d="M26 30l5.500-15L37 30M28 25h7" style="stroke:var(--panel)" transform="rotate(7 31 24)"/>',
  note:s=>`${money(s.bank)} chips`,
  help:['Get closer to 21 than the dealer without going over. Face cards count 10, aces count 1 or 11.','Pick 1 deck or 6 decks at the top, between hands. The gauge by the dealer shows the cards left. Tap it to choose when the deck is shuffled: like Vegas, or dealt to the end.','The dealer stands on every 17. Blackjack pays 3 to 2.','Double takes one more card for twice the bet. Split a pair into separate hands, up to four.','When the dealer shows an ace, you can insure for half your bet. It pays 2 to 1 if the dealer has blackjack, and is lost if not.','Surrender gives up your first two cards for half your bet back. You can only do it before you hit, stand, double or split.','Not sure? Tap Advice for the by-the-book play. It knows how many decks you picked.'],
  save(){if(this.s)store.set('g:blackjack',this.s)},
  menu(){return[['When to shuffle',()=>this.when()],['Start over with 1,000 chips',()=>{App.stop();this.s=this.blank();this.draw()}],['Statistics',()=>{const s=App.stats.get('blackjack');App.showStats('Blackjack',[['Hands played',s.hands||0],['Won',s.w||0],['Pushed',s.p||0],['Lost',s.l||0],['Blackjacks',s.bj||0],['Surrendered',s.gave||0],['Most chips held',money(s.top||1000)]])}]]},
  blank:()=>({decks:store.get('o:blackjack',6),bank:1000,bet:50,phase:'bet',shoe:[],hands:[],cur:0,dealer:[],msg:'Place your bet'}),
  mount(){this.s=App.saved('blackjack')||this.blank();if(!this.s.decks)this.s.decks=6;this.draw();if(this.s.phase==='dealer')this.dealer()},
  /* Vegas: one deck gets 5 hands (the rule of six: players + rounds = 6), six decks are dealt to a cut card about 1.5 decks from the end.
     To the end: shuffle only when fewer than 10 cards are left, which covers more than 99 hands in 100. */
  deep:()=>store.get('o:bjshuffle','vegas')==='end',
  due(){const s=this.s;return !s.shoe.length||!!s.spent||(this.deep()?s.shoe.length<10:s.decks===1?(s.hn||0)>=5:s.shoe.length<=79)},
  gauge(){const s=this.s,all=52*s.decks,fresh=!s.shoe.length,n=fresh?all:s.shoe.length,due=!fresh&&this.due(),note=fresh?'new shuffle':due?'shuffle next hand':this.deep()?'deals to the end':s.decks===1?`hand ${s.hn||1} of 5`:'shuffles at 79';
    return $('button',{class:'shoe'+(due?' out':''),'aria-label':`${n} cards left, ${note}. Change when it shuffles`,onclick:()=>this.when()},$('div',{class:'lvl'},$('i',{style:`height:${100*n/all}%`}),s.decks===6&&!this.deep()?$('u',{style:`bottom:${100*79/all}%`}):null),$('b',{class:'num'},n),$('small',{class:'cl'},'cards left'),$('small',{},note))},
  when(){const d=this.deep(),set=v=>()=>{store.set('o:bjshuffle',v);this.draw();App.toast(v==='end'?'Now dealing to the end of the deck':'Now shuffling like Vegas')};App.sheet('When to shuffle',[$('p',{},'Like Vegas: a single deck is shuffled after 5 hands, and six decks when about a deck and a half is left.'),$('p',{},'To the end: keeps dealing until there are fewer than 10 cards, not enough to be sure of another hand.')],[['Like Vegas'+(d?'':'  (now)'),set('vegas'),!d],['Deal to the end'+(d?'  (now)':''),set('end'),d]])},
  /* shuffle everything except cards already on the table */
  mix(){const s=this.s,d=range(52*s.decks);[...s.dealer,...s.hands.flatMap(h=>h.c)].forEach(c=>{const i=d.findIndex(x=>x%52===c);if(i>=0)d.splice(i,1)});s.shoe=shuffle(d)},
  card(){const s=this.s;if(!s.shoe.length){this.mix();s.spent=true}return s.shoe.pop()%52},
  decks(n){const s=this.s;if(n===s.decks)return;if(s.phase!=='bet'&&s.phase!=='done')return App.toast('Finish this hand first, then switch decks');s.decks=n;s.shoe=[];s.hn=0;s.hands=[];s.dealer=[];s.phase='bet';s.msg=n===1?'Playing with a single deck':'Playing with six decks';store.set('o:blackjack',n);buzz();this.draw()},
  draw(pop){const s=this.s,p=this.ui.play,bet=s.phase==='bet'||s.phase==='done',won=s.phase==='done'&&s.net>0,star=won&&s.hands.some(h=>h.res==='Blackjack');pop=won&&pop===true;this.ui.info('');this.ui.play.parentNode.querySelector('.info').append($('div',{class:'dk2',role:'group','aria-label':'Number of decks'},[[1,'1 deck'],[6,'6 decks']].map(([n,t])=>$('button',{class:s.decks===n?'on':'','aria-pressed':String(s.decks===n),onclick:()=>this.decks(n)},t))));this.save();
    const hide=s.phase==='play'||s.phase==='ins';const cs=(a,w,hole)=>$('div',{class:'cs'},a.map((c,i)=>{const e=cardEl(c,!(hole&&i===1));e.style.setProperty('--w',w+'px');return e}));
    const tot=h=>{const t=BJ.total(h);return BJ.natural(h)?'Blackjack':(t.soft&&t.t<21?'Soft ':'')+t.t};const n=s.hands.length,big=innerHeight<670?64:78,most=Math.max(2,...s.hands.map(h=>h.c.length)),w=Math.min(n>2?46:n===2?60:big,((Math.min(innerWidth,620)-20-6*(n-1))/Math.max(1,n)-14)/(1+.48*(most-1)));
    const felt=$('div',{class:'felt bjf'},this.gauge(),
      $('div',{class:'hand'},$('div',{class:'tot',html:s.dealer.length?'<em>Dealer</em> '+(hide?BJ.total([s.dealer[0]]).t:tot(s.dealer)):'<em>Dealer</em>'}),cs(s.dealer,Math.min(big,(Math.min(innerWidth,620)-150)/(1+.48*Math.max(1,s.dealer.length-1))),hide)),
      won?$('div',{class:'win'+(pop?' pop':'')+(star?' big':''),'aria-live':'polite'},$('b',{},star?'Blackjack!':BJ.total(s.dealer).t>21?'Dealer busts!':'You win!'),$('span',{class:'num'},`+${money(s.net)} chips`)):$('div',{class:'say','aria-live':'polite'},s.msg),
      $('div',{class:'hands'},s.hands.map((h,i)=>$('div',{class:'hand'+(n>1&&hide&&i===s.cur?' act':'')+(won||s.phase==='done'&&s.hands.some(x=>x.res==='Win')?(h.res==='Win'||h.res==='Blackjack'?' made':h.res==='Push'?'':' dull')+(pop?' pop':''):'')},cs(h.c,w),$('div',{class:'tot',html:(h.res?(h.res==='Win'||h.res==='Lose'||h.res==='Push'?`${h.res}, ${BJ.total(h.c).t}`:h.res):tot(h.c))+`<br><em>${money(h.bet)} bet</em>`})))));
    if(!s.hands.length)felt.lastChild.append($('div',{class:'hand',style:'height:150px'}));
    if(pop&&star)felt.append(App.party());
    const bank=$('div',{class:'bank'},$('div',{},this.crEl=$('b',{class:won?'up':''},money(pop?s.was:s.bank)),' ',$('span',{},'chips')),bet&&$('div',{},$('span',{},'Bet '),$('b',{},money(s.bet))));
    let ctl;if(bet){if(s.bank<10)ctl=[$('div',{class:'row'},btn('You are out. Borrow 1,000 chips',()=>{s.bank+=1000;s.bet=50;s.phase='bet';s.hands=[];s.dealer=[];s.msg='Fresh stack. Place your bet';App.stats.add('blackjack','loans');this.draw()},'go'))];
      else{if(s.bet>s.bank)s.bet=Math.floor(s.bank/10)*10;const add=v=>()=>{s.bet+=v;buzz();this.draw()};ctl=[$('div',{class:'chips'},[[10,'#2f7d94'],[50,'#a83a2c'],[100,'#222f36'],[500,'#6a4a8c']].map(([v,c])=>$('button',{class:'chip',style:'--c:'+c,disabled:s.bet+v>s.bank,onclick:add(v)},v))),$('div',{class:'row'},btn('Clear bet',()=>{s.bet=0;this.draw()}),btn('Deal',()=>this.deal(),'go',s.bet<10))]}}
    else if(s.phase==='ins')ctl=[$('div',{class:'row'},btn('Advice',()=>App.toast('The book says skip insurance'))),$('div',{class:'row'},btn(`Insure for ${money(s.hands[0].bet/2)}`,()=>{s.ins=s.hands[0].bet/2;s.bank-=s.ins;buzz();this.peek()}),btn('No thanks',()=>this.peek(),'go'))];
    else if(s.phase==='play'){const h=s.hands[s.cur],two=h.c.length===2,can=s.bank>=h.bet,D=two&&can&&!h.aces,S=two&&can&&n<4&&BJ.val(h.c[0])===BJ.val(h.c[1])&&!h.aces,G=two&&n===1&&!s.split;
      ctl=[$('div',{class:'row'+(G?' four4':'')},btn('Double',()=>this.dbl(),'',!D),btn('Split',()=>this.split(),'',!S),G&&btn('Surrender',()=>this.giveUp()),btn('Advice',()=>App.toast('The book says '+BJ.advice(h.c,BJ.val(s.dealer[0]),D,S,s.decks,G)))),$('div',{class:'row'},btn('Stand',()=>this.next()),btn('Hit',()=>this.hit(),'go'))]}
    else ctl=[$('div',{class:'row'},btn('Dealer is playing',null,'',true)),$('div',{class:'row'},btn(' ',null,'',true))];
    const tip=bet?(s.bank<10?'':s.bet<10?'Tap the chips to set a bet.':s.phase==='done'?'Tap Deal to play again with the same bet, or change it first.':'Tap chips to raise your bet, then tap Deal.'):s.phase==='ins'?'Insurance is a side bet that the dealer has 21. It pays 2 to 1.':s.phase==='play'?'Hit takes another card. Stand stops here. Not sure? Tap Advice.':'\u00a0';p.replaceChildren(felt,bank,App.tip(tip)||'',...ctl)},
  deal(){const s=this.s;const cut=this.due();s.hands=[];s.dealer=[];if(cut){this.mix();s.hn=0;s.spent=false}s.hn=(s.hn||0)+1;s.bank-=s.bet;s.hands=[{c:[this.card()],bet:s.bet}];s.dealer=[this.card()];s.hands[0].c.push(this.card());s.dealer.push(this.card());s.cur=0;s.split=false;s.ins=0;s.phase='play';s.msg=cut?'Fresh shuffle. Your move':'Your move';App.stats.add('blackjack','hands');buzz();
    if(BJ.val(s.dealer[0])===1&&s.bank>=s.bet/2){s.phase='ins';s.msg='Dealer shows an ace. Insurance?';this.draw()}else this.peek(true)},
  /* the dealer checks for blackjack before anyone plays */
  peek(first){const s=this.s;if(BJ.natural(s.hands[0].c)||BJ.natural(s.dealer)){s.phase='dealer';s.msg=BJ.natural(s.dealer)?'Dealer has blackjack':'Blackjack!';this.draw();App.later(()=>this.settle(),700)}else{s.phase='play';if(!first)s.msg=(s.ins?'No dealer blackjack, so insurance is gone.':'No dealer blackjack.')+' Your move';this.draw()}},
  giveUp(){const s=this.s,h=s.hands[0];s.bank+=h.bet/2;h.res='Surrendered';s.phase='done';s.net=-h.bet/2;s.msg=`You surrendered and got ${money(h.bet/2)} back`;App.stats.add('blackjack','l');App.stats.add('blackjack','gave');buzz();this.draw()},
  hit(){const h=this.s.hands[this.s.cur];h.c.push(this.card());buzz();if(BJ.total(h.c).t>=21){if(BJ.total(h.c).t>21)h.res='Bust';this.next()}else this.draw()},
  dbl(){const s=this.s,h=s.hands[s.cur];s.bank-=h.bet;h.bet*=2;h.c.push(this.card());buzz();if(BJ.total(h.c).t>21)h.res='Bust';this.next()},
  split(){const s=this.s,h=s.hands[s.cur],a=rank(h.c[0])===0;s.bank-=h.bet;s.split=true;const k={c:[h.c.pop(),this.card()],bet:h.bet,aces:a};h.c.push(this.card());h.aces=a;s.hands.splice(s.cur+1,0,k);buzz();if(a){s.cur+=1;this.next()}else if(BJ.total(h.c).t===21)this.next();else this.draw()},
  next(){const s=this.s;while(++s.cur<s.hands.length)if(BJ.total(s.hands[s.cur].c).t<21){this.draw();return}
    s.phase='dealer';s.msg='Dealer turns over';this.draw();App.later(()=>this.dealer(),600)},
  dealer(){const s=this.s;if(s.hands.some(h=>!h.res)&&!BJ.natural(s.dealer)&&!(s.hands.length===1&&!s.split&&BJ.natural(s.hands[0].c))&&BJ.total(s.dealer).t<17){s.dealer.push(this.card());this.draw();App.later(()=>this.dealer(),600)}else this.settle()},
  settle(){const s=this.s,was=s.bank;let net=0;for(const h of s.hands){const[r,back]=BJ.pay(h,s.dealer,s.split);h.res=r;s.bank+=back;net+=back-h.bet;App.stats.add('blackjack',r==='Push'?'p':back?'w':'l');if(r==='Blackjack')App.stats.add('blackjack','bj')}
    const dn=BJ.natural(s.dealer);if(s.ins&&dn){s.bank+=s.ins*3;net+=s.ins*2}App.stats.best('blackjack','top',s.bank);const d=BJ.total(s.dealer).t;s.msg=(d>21?'Dealer busts. ':dn?`Dealer has blackjack. ${s.ins?`Insurance pays ${money(s.ins*2)}. `:''}`:'')+(net>0?`You win ${money(net)}`:net<0?`You lose ${money(-net)}`:s.ins&&dn||s.hands.some(h=>h.res!=='Push')?'You break even':'Push, bet returned');s.phase='done';s.net=net;s.was=was;if(net>0)buzz(s.hands.some(h=>h.res==='Blackjack')?[60,60,60,60,200]:[40,50,90]);this.draw(true);if(net>0)App.tally(this.crEl,was,s.bank)}
});

/* ================= Video poker ================= */
App.add({id:'poker',name:'Video Poker',
  pic:'<rect x="4" y="8" width="40" height="32" rx="4"/><rect class="a" x="9" y="14" width="8" height="13" rx="1.500"/><rect class="a" x="20" y="14" width="8" height="13" rx="1.500"/><rect class="a" x="31" y="14" width="8" height="13" rx="1.500"/><path d="M10 34h6M21 34h6M32 34h6"/>',
  note:s=>`${money(s.cr)} credits`,
  help:['Deal five cards, tap the ones you want to keep, then draw to replace the rest.','The smallest winning hand is a pair of jacks. The table shows what each hand pays at your bet.','Betting 5 credits raises the royal flush to 4,000.'],
  save(){if(this.s)store.set('g:poker',this.s)},
  menu(){return[['Start over with 200 credits',()=>{this.s=null;store.del('g:poker');this.mount()}],['Statistics',()=>{const s=App.stats.get('poker');App.showStats('Video Poker',[['Hands played',s.hands||0],['Winning hands',s.w||0],...VP_PAY.slice(0,6).map((p,i)=>[p[0],s['h'+i]||0]),['Most credits held',money(s.top||200)]])}]]},
  mount(){this.s=App.saved('poker')||{cr:200,bet:5,phase:'deal',hand:[],held:[],deck:[],hit:-1,msg:'Pick a bet and deal'};this.draw()},
  /* which cards make the winning hand */
  part(h,r){if(r<0)return[];if([1,3,4,5,0].includes(r))return range(5);return range(5).filter(i=>{const k=rank(h[i]),n=h.filter(c=>rank(c)===k).length;return n>1&&(r!==8||k===0||k>=10)})},
  draw(fresh){const s=this.s,hold=s.phase==='hold',won=!hold&&s.hand.length&&s.hit>=0,pop=won&&!!fresh,amt=won?s.paid??VP.pays(s.hit,s.bet):0,made=won?this.part(s.hand,s.hit):[];App.stop();this.save();if(!hold&&s.cr>0&&s.bet>s.cr)s.bet=s.cr;const w=Math.min(96,(Math.min(innerWidth,620)-20-24)/5);const live=hold?VP.rate(s.hand):s.hit;
    const pt=$('table',{class:'pt'},VP_PAY.map((p,i)=>$('tr',{class:i!==live?'':hold?'got':pop?'hit flash':'hit'},$('td',{},p[0]),$('td',{},money(VP.pays(i,s.bet))))));
    const hs=$('div',{class:'vp'},range(5).map(i=>{const c=s.hand[i],e=cardEl(c??0,c!==undefined);e.style.setProperty('--w',w+'px');if(fresh&&fresh.includes(i))e.style.animation='dealt .2s '+i*.05+'s backwards';return $('div',{class:(hold&&s.held[i]?'held':'')+(won?made.includes(i)?' made':' dull':'')+(pop?' pop':''),onclick:()=>{if(s.phase==='hold'){s.held[i]=!s.held[i];buzz();this.draw()}}},$('span',{},hold&&s.held[i]?'Keep':''),e)}));
    const ctl=s.cr<1&&!hold?btn('Out of credits. Borrow 200',()=>{s.cr=200;s.bet=5;s.msg='Fresh start';this.draw()},'go'):btn(hold?'Draw':'Deal',()=>hold?this.draw2():this.deal(),'go');
    this.ui.play.replaceChildren(pt,$('div',{class:'felt'},won?$('div',{class:'win'+(pop?' pop':'')+(s.hit<=3?' big':''),'aria-live':'polite'},$('b',{},VP_PAY[s.hit][0]+'!'),$('span',{class:'num'},`You win ${money(amt)}`)):$('div',{class:'say','aria-live':'polite'},hold&&live>=0?`You already have ${VP_PAY[live][0].toLowerCase()}`:s.msg),hs,pop&&s.hit<=3?App.party():null),$('div',{class:'bank'},$('div',{},this.crEl=$('b',{class:won?'up':''},money(pop?s.cr-amt:s.cr)),' ',$('span',{},'credits')),$('div',{},$('span',{},'Bet '),$('b',{},s.bet))),App.tip(hold?(s.held.some(Boolean)?`Tap Draw to replace the other ${s.held.filter(x=>!x).length||'none'}.`:'Tap each card worth keeping. Pairs and high cards are a good start.'):s.hand.length?'Tap Deal for a new hand.':'Tap Deal to get five cards.')||'',$('div',{class:'row'},!hold&&s.cr>0&&[btn('Bet less',()=>{s.bet--;this.draw()},'',s.bet<2),btn('Bet more',()=>{s.bet++;this.draw()},'',s.bet>=Math.min(5,s.cr))],ctl))},
  deal(){const s=this.s;s.cr-=s.bet;s.deck=shuffle(range(52));s.hand=s.deck.splice(0,5);s.held=Array(5).fill(false);s.phase='hold';s.hit=-1;s.msg='Tap the cards to keep';App.stats.add('poker','hands');buzz();this.draw(range(5))},
  draw2(){const s=this.s,nw=range(5).filter(i=>!s.held[i]);nw.forEach(i=>s.hand[i]=s.deck.pop());s.phase='deal';s.hit=VP.rate(s.hand);const p=VP.pays(s.hit,s.bet);const was=s.cr;s.cr+=p;s.paid=p;s.msg=p?`${VP_PAY[s.hit][0]} pays ${money(p)}`:'No win. Deal again';if(p){App.stats.add('poker','w');App.stats.add('poker','h'+s.hit);App.stats.best('poker','top',s.cr);buzz(s.hit<=3?[60,60,60,60,200]:[40,50,90])}this.draw(nw);if(p)App.tally(this.crEl,was,s.cr)}
});

/* ================= Sudoku ================= */
App.add({id:'sudoku',name:'Sudoku',
  pic:'<rect x="6" y="6" width="36" height="36" rx="4"/><path d="M18 6v36M30 6v36M6 18h36M6 30h36"/><rect class="a" x="19.500" y="19.500" width="9" height="9"/><rect class="a" x="31.500" y="7.500" width="8" height="9"/><rect class="a" x="7.500" y="31.500" width="9" height="8"/>',
  note:s=>`${s.diff}, ${s.v.filter(x=>!x).length} squares left, ${clock(s.t)}`,
  help:['Fill the grid so every row, column and 3 by 3 box holds the numbers 1 to 9.','Tap a square, then a number. Turn on Notes to pencil in possibilities; they clear themselves as you fill numbers in.','Every puzzle has exactly one answer. Easy and Medium never need more than one-step logic. Hard needs pairs, and Expert needs triples or an X-wing.'],
  save(){if(this.s)store.set('g:sudoku',this.s)},
  menu(){const s=this.s;return[['New puzzle',()=>this.choose()],['Clear my answers',()=>{this.push();s.v=s.p.slice();s.n=Array(81).fill(0);this.paint()}],[this.check()?'Stop marking mistakes':'Mark mistakes',()=>{store.set('o:sudoku',{check:!this.check()});this.paint()}],['Statistics',()=>{const t=App.stats.get('sudoku');App.showStats('Sudoku',['Easy','Medium','Hard','Expert'].flatMap(d=>[[d+' solved',t[d]||0],[d+' best time',t['b'+d]?clock(t['b'+d]):'None yet']]))}]].slice(s?0:0,s?4:1)},
  check:()=>store.get('o:sudoku',{check:true}).check,
  mount(){this.sel=40;this.notes=false;this.s=App.saved('sudoku');if(this.s)this.build();else this.choose(true)},
  choose(first){App.sheet('New puzzle',null,['Easy','Medium','Hard','Expert'].map(d=>[d,()=>this.make(d)]),first)},
  make(d){let x;if(d==='Expert'){const g=pick(EXPERT).split('').map(Number),m=[0,...shuffle(range(9).map(i=>i+1))],t=Math.random()<.5,fx=Math.random()<.5,fy=Math.random()<.5;const p=range(81).map(i=>{let r=i/9|0,c=i%9;if(fx)c=8-c;if(fy)r=8-r;return m[g[t?c*9+r:r*9+c]]});x={p,sol:SU.count(p,2).sol}}else x=SU.make(d);
    this.s={diff:d,p:x.p,sol:x.sol,v:x.p.slice(),n:Array(81).fill(0),t:0,h:0};this.hist=[];this.sel=x.p.indexOf(0);this.build()},
  tick(){if(this.s&&!this.s.over){this.s.t++;this.head();if(this.s.t%5===0)this.save()}},
  head(){this.ui.info(`${this.s.diff}  ${clock(this.s.t)}`)},
  build(){this.hist=this.hist||[];this.cells=range(81).map(i=>$('div',{onclick:()=>{this.sel=i;this.paint()}}));
    this.pad=range(9).map(i=>$('button',{onclick:()=>this.put(i+1)}));this.nb=tool('pen','Notes',()=>{this.notes=!this.notes;this.paint()});
    this.ui.play.replaceChildren($('div',{class:'stage'},$('div',{class:'su'},this.cells)),this.tipEl=App.tip('\u00a0')||'',$('div',{class:'pad'},this.pad),$('div',{class:'row tools'},tool('undo','Undo',()=>{if(this.hist.length&&!this.s.over){Object.assign(this.s,JSON.parse(this.hist.pop()));this.paint()}}),tool('erase','Erase',()=>this.put(0)),this.nb,tool('hint','Hint',()=>this.hint())));this.paint()},
  push(){this.hist.push(JSON.stringify({v:this.s.v,n:this.s.n}));if(this.hist.length>200)this.hist.shift()},
  paint(){const s=this.s,k=this.sel,v=s.v[k],chk=this.check();this.cells.forEach((e,i)=>{const d=s.v[i],x=i%9,y=i/9|0;const clash=d&&SU.PEERS[i].some(j=>s.v[j]===d);
      e.className=[s.p[i]?'g':'',x===2||x===5?'x3':'',y===2||y===5?'y3':'',i===k?'sel':d&&d===v?'same':SU.PEERS[k].includes(i)?'peer':'',!s.p[i]&&d&&(chk?d!==s.sol[i]:clash)?'bad':''].join(' ');
      if(d)e.textContent=d;else if(s.n[i])e.innerHTML='<small>'+range(9).map(j=>`<i style="font-style:normal">${s.n[i]>>j+1&1?j+1:''}</i>`).join('')+'</small>';else e.textContent=''});
    this.pad.forEach((b,i)=>{const left=9-s.v.filter(x=>x===i+1).length;b.innerHTML=`${i+1}<small>${left>0?left:''}</small>`;b.disabled=left<=0&&!this.notes});this.nb.classList.toggle('on',this.notes);if(this.tipEl)this.tipEl.textContent=s.p[k]?'That number came with the puzzle. Tap an empty square.':this.notes?'Notes are on. Numbers you tap are just pencil marks.':v?'Tap another number to change it, or Erase.':'Tap a number below to put it in the square.';this.head();this.save()},
  put(d){const s=this.s,k=this.sel;if(s.over||s.p[k])return;if(d&&this.notes){if(s.v[k])return;this.push();s.n[k]^=1<<d}else{if(!d&&!s.v[k]&&!s.n[k])return;this.push();if(s.v[k]===d)d=0;s.v[k]=d;if(!d)s.n[k]=0;else{s.n[k]=0;SU.PEERS[k].forEach(j=>s.n[j]&=~(1<<d))}}buzz(8);this.paint();this.done()},
  hint(){const s=this.s;if(s.over)return;let k=this.sel;if(s.v[k]===s.sol[k]){const o=range(81).filter(i=>s.v[i]!==s.sol[i]);k=this.sel=pick(o)}this.push();s.h++;s.v[k]=s.sol[k];s.n[k]=0;SU.PEERS[k].forEach(j=>s.n[j]&=~(1<<s.sol[k]));this.paint();this.done()},
  done(){const s=this.s;if(s.v.some((x,i)=>x!==s.sol[i])){if(s.v.every(Boolean))App.toast('The grid is full, but something is off');return}s.over=true;this.save();App.stats.add('sudoku',s.diff);const b=!s.h&&App.stats.best('sudoku','b'+s.diff,s.t,true);buzz(60);App.later(()=>App.sheet('Solved',`${s.diff} in ${clock(s.t)}${s.h?` with ${s.h} hint${s.h>1?'s':''}`:''}.${b?' That is your best time.':''}`,[['Next '+s.diff+' puzzle',()=>this.make(s.diff),1],['Change difficulty',()=>this.choose()],['Back to games',App.home]]),400)}
});

/* ================= Word search ================= */
App.add({id:'words',name:'Word Search',
  pic:'<rect class="a" x="3" y="17" width="42" height="14" rx="7"/><g fill="currentColor" stroke="none" font-family="BC" font-weight="700" font-size="13" text-anchor="middle"><text x="11" y="13">F</text><text x="24" y="13">O</text><text x="37" y="13">B</text><text x="11" y="43">Q</text><text x="24" y="43">E</text><text x="37" y="43">K</text></g><g fill="var(--on-accent)" stroke="none" font-family="BC" font-weight="700" font-size="13" text-anchor="middle"><text x="11" y="28.500">W</text><text x="24" y="28.500">I</text><text x="37" y="28.500">N</text></g>',
  note:s=>`${s.theme}, ${s.found.length} of ${s.list.length} found`,
  help:['Find every word in the list. Drag from the first letter to the last, in either direction.','Easy hides words across, down and one diagonal. Medium adds the other diagonal. Hard also runs words backward.'],
  save(){if(this.s)store.set('g:words',this.s)},
  menu(){return[['New puzzle',()=>this.choose()],['Pick a theme',()=>this.themes()],['Show me a word',()=>this.hint()],['Statistics',()=>{const t=App.stats.get('words');App.showStats('Word Search',['Easy','Medium','Hard'].flatMap(d=>[[d+' finished',t[d]||0],[d+' best time',t['b'+d]?clock(t['b'+d]):'None yet']]))}]]},
  mount(){this.s=App.saved('words');if(this.s)this.build();else this.choose(true)},
  choose(lock,theme){App.sheet(theme||'New puzzle',theme?null:'You get a surprise theme. To choose one, use Pick a theme in the menu.',['Easy','Medium','Hard'].map(d=>[d,()=>this.make(d,theme)]),lock)},
  themes(){App.sheet('Pick a theme',null,Object.keys(THEMES).map(t=>[t,()=>this.choose(false,t)]))},
  make(d,theme){const names=Object.keys(THEMES),seen=store.get('o:words',[]);theme=theme||pick(names.filter(n=>!seen.includes(n)));store.set('o:words',[...seen,theme].slice(-12));const x=WS.make(THEMES[theme],d);this.s={...x,diff:d,theme,found:[],lines:[],t:0};this.build()},
  tick(){if(this.s&&!this.s.over){this.s.t++;this.head();if(this.s.t%5===0)this.save()}},
  head(){this.ui.info(`${this.s.found.length}/${this.s.list.length}  ${clock(this.s.t)}`)},
  build(){const s=this.s,n=s.n;const box=this.box=$('div',{class:'ws'});this.wl=$('div',{class:'wl'});
    this.ui.play.replaceChildren($('div',{class:'say',style:'color:var(--mute)'},s.theme),$('div',{class:'stage'},box),this.wl,App.tip('Drag from the first letter of a word to its last letter.')||'');this.cur=null;this.paint();
    const at=e=>{const r=box.getBoundingClientRect();return[(e.clientX-r.left)/r.width*n,(e.clientY-r.top)/r.height*n]};
    box.onpointerdown=e=>{if(s.over)return;box.setPointerCapture(e.pointerId);const[x,y]=at(e);this.a=[Math.min(n-1,Math.max(0,x|0)),Math.min(n-1,Math.max(0,y|0))];this.cur=[...this.a,...this.a];this.stroke()};
    box.onpointermove=e=>{if(!this.a)return;const[x,y]=at(e),dx=x-this.a[0]-.5,dy=y-this.a[1]-.5,g=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4,ux=Math.round(Math.cos(g)),uy=Math.round(Math.sin(g));let k=Math.round((dx*ux+dy*uy)/(ux*ux+uy*uy));while(k>0&&(this.a[0]+ux*k<0||this.a[0]+ux*k>=n||this.a[1]+uy*k<0||this.a[1]+uy*k>=n))k--;k=Math.max(0,k);this.cur=[...this.a,this.a[0]+ux*k,this.a[1]+uy*k];this.stroke()};
    box.onpointerup=box.onpointercancel=()=>{if(!this.a)return;const c=this.cur;this.a=null;this.cur=null;const w=this.read(c),hit=[w,[...w].reverse().join('')].find(x=>s.list.includes(x)&&!s.found.includes(x));if(hit){s.found.push(hit);s.lines.push(c);buzz(25);this.paint();if(s.found.length===s.list.length)this.win()}else this.stroke()}},
  read([a,b,c,d]){const k=Math.max(Math.abs(c-a),Math.abs(d-b)),ux=Math.sign(c-a),uy=Math.sign(d-b);return range(k+1).map(i=>this.s.g[(b+uy*i)*this.s.n+a+ux*i]).join('')},
  stroke(){this.box.querySelector('.cur').innerHTML=this.cur?this.l(this.cur,''):''},
  l:([a,b,c,d],k)=>`<line class="${k}" x1="${a+.5}" y1="${b+.5}" x2="${c+.5001}" y2="${d+.5}"/>`,
  paint(){const s=this.s,n=s.n;this.box.innerHTML=`<svg viewBox="0 0 ${n} ${n}">${s.lines.map(c=>this.l(c,'fnd')).join('')}<g class="cur"></g>${[...s.g].map((c,i)=>`<text x="${i%n+.5}" y="${(i/n|0)+.53}">${c}</text>`).join('')}</svg>`;this.wl.replaceChildren(...s.list.map(w=>$('span',{class:s.found.includes(w)?'done':''},w)));this.head();this.save()},
  spot(w){const n=this.s.n;for(let i=0;i<n*n;i++)for(const[dx,dy]of WS.DIRS){const a=i%n,b=i/n|0,c=a+dx*(w.length-1),d=b+dy*(w.length-1);if(c<0||d<0||c>=n||d>=n)continue;if(this.read([a,b,c,d])===w)return[a,b,c,d]}},
  hint(){const s=this.s;if(!s||s.over)return;const w=pick(s.list.filter(x=>!s.found.includes(x)));s.found.push(w);s.lines.push(this.spot(w));s.h=(s.h||0)+1;App.toast('Found '+w+' for you');this.paint();if(s.found.length===s.list.length)this.win()},
  win(){const s=this.s;s.over=true;this.save();App.stats.add('words',s.diff);const b=!s.h&&App.stats.best('words','b'+s.diff,s.t,true);buzz(60);App.later(()=>App.sheet('All words found',`${s.theme}, ${s.diff}, in ${clock(s.t)}.${b?' That is your best time.':''}`,[['Next puzzle',()=>this.make(s.diff),1],['Change difficulty',()=>this.choose()],['Back to games',App.home]]),400)}
});
