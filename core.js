'use strict';
const $=(tag,props,...kids)=>{const e=document.createElement(tag);for(const k in props||{}){const v=props[k];if(v===undefined||v===null||v===false)continue;if(k==='class')e.className=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='style')e.style.cssText=v;else e.setAttribute(k,v===true?'':v)}
  for(const c of kids.flat(9))if(c!==null&&c!==undefined&&c!==false)e.append(c);return e};
const svg=(p,c='',vb='0 0 24 24')=>`<svg class="${c}" viewBox="${vb}" aria-hidden="true">${p}</svg>`;
const ln=p=>svg(`<path d="${p}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`);
const ICON={back:ln('M15 5l-7 7 7 7'),more:svg('<circle cx="5" cy="12" r="2.200" fill="currentColor"/><circle cx="12" cy="12" r="2.200" fill="currentColor"/><circle cx="19" cy="12" r="2.200" fill="currentColor"/>'),set:ln('M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5'),undo:ln('M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3'),hint:ln('M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15h7v-1.100A6 6 0 0 0 12 3z'),pen:ln('M4 20l1-4L16 5l3 3L8 19zM13.500 7.500l3 3'),erase:ln('M8 19h12M4 14l9-9 6 6-8 8H8z')};
const store={get(k,d){try{const v=localStorage.getItem('tt:'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('tt:'+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem('tt:'+k)}catch(e){}}};
const clock=t=>(t/60|0)+':'+String(t%60).padStart(2,'0');
const money=n=>n.toLocaleString('en-US');
const buzz=n=>{if(App.opt.buzz&&navigator.vibrate)try{navigator.vibrate(n||12)}catch(e){}};
const cardEl=(c,up=true)=>{const i=suit(c);return $('div',{class:'card'+(isRed(c)?' r':'')+(up?'':' dn'),html:`<b>${RANKS[rank(c)]}</b><svg class="s"><use href="#s${i}"/></svg><svg class="l"><use href="#s${i}"/></svg>`})};

const App={games:{},cur:null,timers:[],sheets:[],
  opt:Object.assign({day:false,buzz:true,awake:true,tips:true},store.get('opt',{})),
  add(g){App.games[g.id]=g},
  theme(){document.documentElement.dataset.theme=App.opt.day?'day':'night';if(window.Phone){Phone.look(App.opt.day);Phone.awake(App.opt.awake)}},
  saveOpt(){store.set('opt',App.opt);App.theme()},
  root:()=>document.getElementById('app'),
  start(){App.theme();App.home();setInterval(()=>{if(App.cur&&App.cur.tick&&!document.hidden&&!App.sheets.length)App.cur.tick()},1000);
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&App.cur&&App.cur.save)App.cur.save()})},
  later(fn,ms){const t=setTimeout(fn,ms);App.timers.push(t);return t},
  stop(){App.timers.forEach(clearTimeout);App.timers=[]},
  saved:id=>{const s=store.get('g:'+id);return s&&!s.over?s:null},
  home(){App.stop();if(App.cur&&App.cur.save)App.cur.save();App.cur=null;App.closeAll();
    const G=App.games,tile=id=>$('button',{class:'tile'+(App.saved(id)?' on':''),onclick:()=>App.open(id),'data-game':id,html:svg(G[id].pic,'pic','0 0 48 48')+`<span>${G[id].name}</span>`});
    const last=store.get('last'),s=last&&G[last]&&App.saved(last);
    App.root().replaceChildren($('div',{class:'home'},
      $('div',{class:'mast'},$('h1',{},'Tray Table'),$('button',{class:'ic','aria-label':'Settings',onclick:App.settings,html:ICON.set})),
      s&&$('button',{class:'resume',onclick:()=>App.open(last),html:svg(G[last].pic,'pic','0 0 48 48')+`<div><b>Keep playing ${G[last].name}</b><span>${G[last].note?G[last].note(s):'Game in progress'}</span></div>`}),
      $('h2',{},'Cards'),$('div',{class:'tiles'},['solitaire','blackjack','poker'].map(tile)),
      $('h2',{},'Puzzles'),$('div',{class:'tiles two'},['sudoku','words'].map(tile)),
      $('h2',{},'Arcade'),$('div',{class:'tiles'},['blocks','snake','pinball'].map(tile)),
      $('h2',{},'For up to 4 players'),$('div',{class:'tiles'},['dice','craps','rummy','train'].map(tile)),
      $('h2',{},'For 2, or against the phone'),$('div',{class:'tiles'},['checkers','chess','backgammon','four','ttt','dots','sea'].map(tile))))},
  open(id){App.stop();App.closeAll();const g=App.games[id];store.set('last',id);const play=$('div',{class:'play'}),info=$('div',{class:'info num'});
    const menu=()=>App.sheet(g.name,null,[['Back to main menu',App.home],...g.menu().map(([t,f])=>[t,f]),['How to play',()=>App.quick(id)]]);
    App.root().replaceChildren($('div',{class:'game'},$('div',{class:'bar'},$('button',{class:'ic','aria-label':'Back to games',onclick:App.home,html:ICON.back}),$('h1',{},g.name),info,$('button',{class:'ic','aria-label':'Menu',onclick:menu,html:ICON.more})),play));
    App.cur=g;g.ui={play,info:t=>info.textContent=t};g.mount(play);if(!store.get('seen:'+id)){store.set('seen:'+id,1);App.quick(id,true)}},
  quick(id,first){const g=App.games[id];App.sheet(g.name+' in three steps',$('ol',{class:'steps'},START[id].map((t,i)=>$('li',{},$('b',{},i+1),$('span',{},t)))),[[first?'Got it, let\'s play':'Got it',null,1],['Full rules',()=>App.rules(id)]])},
  rules(id){const g=App.games[id];App.sheet('Rules of '+g.name,g.help.map(t=>$('p',{},t)),[['Got it',null,1]])},
  tip(t){return App.opt.tips&&t?$('div',{class:'tip',role:'status'},t):''},
  party(){const c=['var(--accent)','var(--p2)','#ffd75e','var(--ink)'];return $('div',{class:'bits','aria-hidden':'true'},range(26).map(i=>$('i',{style:`left:${Math.random()*100}%;background:${c[i%4]};animation-delay:${.35+Math.random()*.7}s;--x:${(Math.random()*80-40)|0}px;--r:${(Math.random()*900)|0}deg`})))},
  /* run the credits up to the new total after the cards land */
  tally(el,from,to){const n=Math.min(24,to-from);for(let i=1;i<=n;i++)App.later(()=>{el.textContent=money(i===n?to:Math.round(from+(to-from)*i/n))},450+i*35)},
  /* opts: [label, fn, primary] */
  sheet(title,body,opts=[],locked){const close=()=>{v.remove();App.sheets=App.sheets.filter(x=>x!==me)};const me={close,locked};
    const v=$('div',{class:'veil',onclick:e=>{if(e.target===v&&!locked)close()}},$('div',{class:'sheet',role:'dialog'},title&&$('h2',{},title),typeof body==='string'?$('p',{},body):body,opts.length?$('div',{class:'opts'},opts.map(([t,f,p])=>$('button',{class:'btn'+(p?' go':''),onclick:()=>{close();f&&f()}},t))):null));
    document.body.append(v);App.sheets.push(me);return me},
  closeAll(){App.sheets.slice().forEach(s=>s.close());document.querySelectorAll('.toast').forEach(t=>t.remove())},
  toast(t){document.querySelectorAll('.toast').forEach(x=>x.remove());const e=$('div',{class:'toast',role:'status'},t);document.body.append(e);setTimeout(()=>e.remove(),2200)},
  /* Android back button: true = handled here */
  back(){if(App.sheets.length){const s=App.sheets[App.sheets.length-1];if(s.locked)App.home();else s.close();return true}if(App.cur){App.home();return true}return false},
  toggle(label,on,fn){const b=$('button',{class:'sw'+(on?' on':''),role:'switch','aria-checked':String(!!on),onclick:()=>{on=!on;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on));fn(on)}},label,$('i'));return b},
  settings(){const o=App.opt,t=(l,k)=>App.toggle(l,o[k],v=>{o[k]=v;App.saveOpt()});
    App.sheet('Settings',[t('Bright theme for daylight','day'),t('Show what to do next','tips'),t('Vibrate on taps','buzz'),t('Keep the screen on','awake')],[['Done',null,1]])},
  stats:{get:(id)=>store.get('s:'+id,{}),add(id,k,n=1){const s=store.get('s:'+id,{});s[k]=(s[k]||0)+n;store.set('s:'+id,s)},best(id,k,v,low){const s=store.get('s:'+id,{});const nw=s[k]===undefined||(low?v<s[k]:v>s[k]);if(nw){s[k]=v;store.set('s:'+id,s)}return nw}},
  showStats(title,rows){App.sheet(title,rows.map(([k,v])=>$('div',{class:'kv'},$('span',{},k),$('b',{},String(v)))),[['Close',null,1]])}
};
window.onBack=()=>App.back();
const tool=(icon,label,fn,cls='')=>$('button',{class:'btn '+cls,onclick:fn,html:ICON[icon]+`<span>${label}</span>`});
const btn=(label,fn,cls='',dis)=>$('button',{class:'btn '+cls,onclick:fn,disabled:dis},label);
