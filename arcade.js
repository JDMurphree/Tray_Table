'use strict';
/* ---------- Block Drop rules. Board 10 wide, 22 tall; rows 0-1 are hidden above the top ---------- */
const BD={
  SH:{I:[[0,1],[1,1],[2,1],[3,1]],O:[[0,0],[1,0],[0,1],[1,1]],T:[[1,0],[0,1],[1,1],[2,1]],S:[[1,0],[2,0],[0,1],[1,1]],Z:[[0,0],[1,0],[1,1],[2,1]],J:[[0,0],[0,1],[1,1],[2,1]],L:[[2,0],[0,1],[1,1],[2,1]]},
  N:{I:4,O:2},
  cells(p){const n=BD.N[p.k]||3;return BD.SH[p.k].map(([x,y])=>{for(let r=0;r<p.r;r++)[x,y]=[n-1-y,x];return[p.x+x,p.y+y]})},
  fits(b,p){return BD.cells(p).every(([x,y])=>x>=0&&x<10&&y>=0&&y<22&&!b[y*10+x])},
  /* standard wall kicks, written with y pointing up */
  KJ:{'01':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],'10':[[0,0],[1,0],[1,-1],[0,2],[1,2]],'12':[[0,0],[1,0],[1,-1],[0,2],[1,2]],'21':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],'23':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],'32':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],'30':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],'03':[[0,0],[1,0],[1,1],[0,-2],[1,-2]]},
  KI:{'01':[[0,0],[-2,0],[1,0],[-2,-1],[1,2]],'10':[[0,0],[2,0],[-1,0],[2,1],[-1,-2]],'12':[[0,0],[-1,0],[2,0],[-1,2],[2,-1]],'21':[[0,0],[1,0],[-2,0],[1,-2],[-2,1]],'23':[[0,0],[2,0],[-1,0],[2,1],[-1,-2]],'32':[[0,0],[-2,0],[1,0],[-2,-1],[1,2]],'30':[[0,0],[1,0],[-2,0],[1,-2],[-2,1]],'03':[[0,0],[-1,0],[2,0],[-1,2],[2,-1]]},
  rotate(b,p,d){if(p.k==='O')return null;const r=(p.r+d+4)%4;for(const[dx,dy]of(p.k==='I'?BD.KI:BD.KJ)[p.r+''+r]){const q={...p,r,x:p.x+dx,y:p.y-dy};if(BD.fits(b,q))return q}return null},
  bag:(r=Math.random)=>shuffle([...'IOTSZJL'],r),
  spawn:k=>({k,r:0,x:k==='O'?4:3,y:1}),
  drop(b,p){let q=p;while(BD.fits(b,{...q,y:q.y+1}))q={...q,y:q.y+1};return q},
  lock(b,p){b=b.slice();BD.cells(p).forEach(([x,y])=>b[y*10+x]=p.k);return b},
  full:b=>range(22).filter(y=>range(10).every(x=>b[y*10+x])),
  clear(b,rows){const o=Array(rows.length*10).fill(0);range(22).forEach(y=>{if(!rows.includes(y))o.push(...b.slice(y*10,y*10+10))});return o},
  speed:l=>Math.max(.035,Math.pow(.8-(Math.min(l,20)-1)*.007,Math.min(l,20)-1)),
  PTS:[0,100,300,500,800]
};
const BCOL={I:'#ff8b3d',O:'#ffd75e',T:'#a9d6e5',S:'#8fd3a3',Z:'#ff8f80',J:'#b9a6f0',L:'#5fc4c9'};
const bdIcon=p=>svg(`<path d="${p}" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`);

App.add({id:'blocks',name:'Block Drop',
  pic:'<rect class="a" x="13" y="5" width="9" height="9" rx="1.500"/><rect class="a" x="22" y="5" width="9" height="9" rx="1.500"/><rect class="a" x="22" y="14" width="9" height="9" rx="1.500"/><rect class="a" x="31" y="14" width="9" height="9" rx="1.500"/><rect x="6" y="33" width="9" height="9" rx="1.500"/><rect x="15" y="33" width="9" height="9" rx="1.500"/><rect x="33" y="33" width="9" height="9" rx="1.500"/><rect x="33" y="24" width="9" height="9" rx="1.500"/><rect x="6" y="24" width="9" height="9" rx="1.500"/>',
  note:s=>`Level ${s.lvl}, ${money(s.score)} points`,
  help:['Pieces fall one at a time. Slide and turn them to fill complete rows across the board. Full rows disappear and score points.','Clearing more rows at once scores more: 100 for one, 300 for two, 500 for three and 800 for four, times your level. Speeding a piece down adds a little too.','Every 10 rows the level goes up and pieces fall faster. The game ends when the stack reaches the top.','Hold sets the current piece aside to use later, once per piece. The faint outline shows where the piece will land.','You can also play on the board itself: tap to turn, drag sideways to slide, drag down to speed up, and flick down to drop.','Tap Pause to stop. The game also pauses by itself when you open the menu or leave the app.'],
  save(){if(this.s)store.set('g:blocks',this.s)},
  menu(){return[['New game',()=>this.fresh()],...(LB.on()?[['Global leaderboard',()=>LB.show('blocks')]]:[]),['Statistics',()=>{const t=App.stats.get('blocks');App.showStats('Block Drop',[['Games played',t.games||0],['High score',t.best?money(t.best):'None yet'],['Most rows in a game',t.rows||0],['Highest level',t.lvl||0]])}]]},
  mount(){this.clr=null;this.soft=false;this.s=App.saved('blocks');if(this.s){this.build();this.pause()}else this.fresh()},
  fresh(){this.s={b:Array(220).fill(0),q:[],hold:null,held:false,score:0,lines:0,lvl:1,t:0,lk:0,lm:0,cur:null};this.clr=null;this.soft=false;this.paused=false;this.fill();App.stats.add('blocks','games');this.build();this.spawn()},
  fill(){while(this.s.q.length<7)this.s.q.push(...BD.bag())},
  reset(p){const s=this.s;s.cur=p;s.t=0;s.lk=0;s.lm=0;if(!BD.fits(s.b,p))this.end()},
  spawn(){const s=this.s,k=s.q.shift();this.fill();s.held=false;this.reset(BD.spawn(k));this.draw();this.side()},
  live(){return this.s&&!this.s.over&&!this.paused&&!this.clr&&this.s.cur},
  ground(){const s=this.s;return!BD.fits(s.b,{...s.cur,y:s.cur.y+1})},
  touch(){const s=this.s;if(this.ground()&&s.lm<15){s.lk=0;s.lm++}},
  move(dx,dy){const s=this.s,q={...s.cur,x:s.cur.x+dx,y:s.cur.y+dy};if(!BD.fits(s.b,q))return false;s.cur=q;if(dx)this.touch();return true},
  slide(dx){if(this.live()&&this.move(dx,0))this.draw()},
  down(){if(this.live()&&this.move(0,1)){this.s.score++;this.s.t=0;this.draw();this.side()}},
  turn(d){if(!this.live())return;const q=BD.rotate(this.s.b,this.s.cur,d);if(q){this.s.cur=q;this.touch();buzz(5);this.draw()}},
  hard(){if(!this.live())return;const s=this.s,q=BD.drop(s.b,s.cur);s.score+=2*(q.y-s.cur.y);s.cur=q;this.lockNow()},
  hold(){if(!this.live()||this.s.held)return;const s=this.s,k=s.cur.k;if(s.hold){const h=s.hold;s.hold=k;this.reset(BD.spawn(h))}else{s.hold=k;this.spawn()}s.held=true;buzz(8);this.draw();this.side()},
  lockNow(){const s=this.s,top=BD.cells(s.cur).every(([,y])=>y<2);s.b=BD.lock(s.b,s.cur);s.cur=null;if(top)return this.end();const rows=BD.full(s.b),n=rows.length;
    if(n){s.score+=BD.PTS[n]*s.lvl;s.lines+=n;const up=1+Math.floor(s.lines/10)>s.lvl;s.lvl=1+Math.floor(s.lines/10);this.clr={rows,t:.3};this.say(up?'Level '+s.lvl+'!':['','Single','Double','Triple','Four rows!'][n],n===4||up);buzz(n===4?[50,40,50,40,120]:[30,40,30])}else{buzz(10);this.spawn()}this.draw();this.side();this.save()},
  say(t,big){const e=this.pop;e.textContent=t;e.className='bdpop'+(big?' big':'');void e.offsetWidth;e.classList.add('go')},
  step(dt){const s=this.s;if(this.clr){this.clr.t-=dt;if(this.clr.t<=0){s.b=BD.clear(s.b,this.clr.rows);this.clr=null;this.spawn()}return}if(!s.cur)return;
    const rate=this.soft?Math.min(.04,BD.speed(s.lvl)):BD.speed(s.lvl);s.t+=dt;while(s.t>=rate){s.t-=rate;if(BD.fits(s.b,{...s.cur,y:s.cur.y+1})){s.cur={...s.cur,y:s.cur.y+1};if(this.soft)s.score++}else{s.t=0;break}}
    if(this.ground()){s.lk+=dt;if(s.lk>=.5)this.lockNow()}else s.lk=0},
  run(){cancelAnimationFrame(this.raf);let last=performance.now(),k=0;const f=now=>{if(App.cur!==this||!this.cv.isConnected)return;const dt=Math.min(.1,(now-last)/1000);last=now;
      if(!this.s.over&&!this.paused&&(App.sheets.length||document.hidden))this.pause();else if(!this.paused&&!this.s.over){this.step(dt);this.draw();this.side();if(++k%300===0)this.save()}this.raf=requestAnimationFrame(f)};this.raf=requestAnimationFrame(f)},
  pause(){if(!this.s||this.s.over)return;this.paused=true;this.soft=false;this.save();this.ov.classList.add('on')},
  resume(){this.paused=false;this.ov.classList.remove('on');this.colors();this.draw()},
  end(){const s=this.s;if(s.over)return;s.over=true;s.cur=null;this.save();App.stats.add('blocks','gamesDone');const b=App.stats.best('blocks','best',s.score);App.stats.best('blocks','rows',s.lines);App.stats.best('blocks','lvl',s.lvl);buzz([80,60,160]);this.draw();this.side();
    const lb=LB.over('blocks','',s.score);App.later(()=>App.sheet('Game over',`${money(s.score)} points, ${s.lines} row${s.lines===1?'':'s'}, level ${s.lvl}.${b&&s.score?' That is your high score!':''}`+lb.note,lb.opts(()=>this.fresh())),700)},
  colors(){const c=getComputedStyle(document.documentElement),v=k=>c.getPropertyValue(k).trim();this.col={well:v('--well'),line:v('--line'),ink:v('--ink'),panel:v('--panel'),rule:v('--rule'),accent:v('--accent'),p2:v('--p2'),day:!!App.opt.day}},
  build(){App.stop();this.colors();this.cv=$('canvas',{class:'bdc','aria-label':'Board'});this.pop=$('div',{class:'bdpop'});this.ov=$('div',{class:'bdov'},$('h2',{},'Paused'),btn('Resume',()=>this.resume(),'go'));
    this.nx=$('canvas',{class:'bdn'});this.hd=$('canvas',{class:'bdh'});this.st=$('div',{class:'bdst'});this.sk='';
    const hold=(label,icon,go,stop,repeat,cls='')=>{const b=$('button',{class:'btn bdb '+cls,'aria-label':label,html:icon});let t=null;const up=()=>{clearTimeout(t);t=null;stop&&stop()};
      b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(x){}go();if(repeat){const r=()=>{go();t=setTimeout(r,45)};t=setTimeout(r,170)}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=up;b.onclick=e=>{if(e.detail===0)go()};return b};
    const L='M15 5l-7 7 7 7',R='M9 5l7 7-7 7',D='M5 9l7 7 7-7',CW='M19 12a7 7 0 1 1-2.100-5M19 4v4.500h-4.500',CC='M5 12a7 7 0 1 0 2.100-5M5 4v4.500h4.500';
    this.ui.play.replaceChildren($('div',{class:'stage bdstage'},$('div',{class:'bdw'},this.cv,this.pop,this.ov),$('div',{class:'bds'},$('small',{},'Next'),this.nx,$('small',{},'Hold'),this.hd,this.st,btn('Pause',()=>{if(!this.paused)this.pause()},'bdp'))),
      App.tip('Tap the board to turn a piece, or use the buttons.'),
      $('div',{class:'row'},hold('Move left',bdIcon(L),()=>this.slide(-1),null,true),hold('Speed up',bdIcon(D),()=>{if(this.live()){this.soft=true;this.down()}},()=>this.soft=false,false),hold('Move right',bdIcon(R),()=>this.slide(1),null,true)),
      $('div',{class:'row'},hold('Hold piece','<span>Hold</span>',()=>this.hold()),hold('Turn left',bdIcon(CC),()=>this.turn(-1)),hold('Turn right',bdIcon(CW),()=>this.turn(1)),hold('Drop','<span>Drop</span>',()=>this.hard(),null,false,'go')));
    const cv=this.cv;let p=null;
    cv.onpointerdown=e=>{if(!this.live())return;try{cv.setPointerCapture(e.pointerId)}catch(x){}p={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,t:performance.now(),moved:false}};
    cv.onpointermove=e=>{if(!p||!this.live())return;const z=cv.clientWidth/10;while(e.clientX-p.x>=z*.85){this.slide(1);p.x+=z*.85;p.moved=true}while(p.x-e.clientX>=z*.85){this.slide(-1);p.x-=z*.85;p.moved=true}while(e.clientY-p.y>=z){this.down();p.y+=z;p.moved=true}};
    cv.onpointerup=e=>{if(!p)return;const dt=performance.now()-p.t,dy=e.clientY-p.oy,dx=e.clientX-p.ox,z=cv.clientWidth/10;if(!p.moved&&Math.hypot(dx,dy)<z*.7&&dt<400)this.turn(1);else if(dy>z*2&&dt<280&&Math.abs(dx)<dy*.6)this.hard();p=null};cv.onpointercancel=()=>p=null;
    if(this.ro)this.ro.disconnect();this.ro=new ResizeObserver(()=>{this.fit();this.draw();this.side(true)});this.ro.observe(cv);this.fit();this.draw();this.side(true);this.run()},
  fit(){const d=devicePixelRatio||1;for(const c of[this.cv,this.nx,this.hd]){c.width=Math.round(c.clientWidth*d);c.height=Math.round(c.clientHeight*d)}},
  block(g,X,Y,z,col){g.fillStyle=col;g.fillRect(X+1,Y+1,z-2,z-2);if(this.col&&this.col.day){g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.strokeRect(X+1.5,Y+1.5,z-3,z-3)}g.fillStyle='rgba(255,255,255,.3)';g.fillRect(X+1,Y+1,z-2,z*.17);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(X+1,Y+z*.8,z-2,z*.19)},
  draw(){const c=this.cv;if(!c||!c.width)return;const g=c.getContext('2d'),W=c.width,H=c.height,z=W/10,s=this.s;g.fillStyle=this.col.well;g.fillRect(0,0,W,H);
    g.strokeStyle=this.col.line;g.lineWidth=1;g.beginPath();for(let x=1;x<10;x++){g.moveTo(x*z,0);g.lineTo(x*z,H)}for(let y=1;y<20;y++){g.moveTo(0,y*z);g.lineTo(W,y*z)}g.stroke();
    for(let y=2;y<22;y++)for(let x=0;x<10;x++){const v=s.b[y*10+x];if(v)this.block(g,x*z,(y-2)*z,z,s.over?'#55666b':BCOL[v])}
    if(this.clr){g.fillStyle=`rgba(255,255,255,${.35+.6*Math.abs(Math.sin(this.clr.t*20))})`;this.clr.rows.forEach(y=>g.fillRect(0,(y-2)*z,W,z))}
    if(s.cur){const gh=BD.drop(s.b,s.cur),lw=Math.max(2,z*.11);BD.cells(gh).forEach(([x,y])=>{if(y<2)return;const X=x*z,Y=(y-2)*z;g.globalAlpha=this.col.day?.45:.3;g.fillStyle=BCOL[s.cur.k];g.fillRect(X+1,Y+1,z-2,z-2);g.globalAlpha=.9;g.strokeStyle=this.col.ink;g.lineWidth=lw;g.strokeRect(X+lw/2+1,Y+lw/2+1,z-lw-2,z-lw-2)});g.globalAlpha=1;
      BD.cells(s.cur).forEach(([x,y])=>{if(y>=2)this.block(g,x*z,(y-2)*z,z,BCOL[s.cur.k])})}},
  mini(c,ks,dim){if(!c.width)return;const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);const n=Math.max(1,ks.length),slot=c.height/n,z=Math.min(c.width/5,slot/2.7);g.globalAlpha=dim?.35:1;
    ks.forEach((k,i)=>{if(!k)return;const cs=BD.SH[k],xs=cs.map(a=>a[0]),ys=cs.map(a=>a[1]),w=Math.max(...xs)-Math.min(...xs)+1,h=Math.max(...ys)-Math.min(...ys)+1,ox=(c.width-w*z)/2-Math.min(...xs)*z,oy=i*slot+(slot-h*z)/2-Math.min(...ys)*z;cs.forEach(([x,y])=>this.block(g,ox+x*z,oy+y*z,z,BCOL[k]))});g.globalAlpha=1},
  side(force){const s=this.s,k=[s.score,s.lines,s.lvl,s.q.slice(0,3).join(''),s.hold,s.held].join();if(k===this.sk&&!force)return;this.sk=k;this.mini(this.nx,s.q.slice(0,3));this.mini(this.hd,[s.hold],s.held);
    this.st.replaceChildren(...[['Score',money(s.score)],['Rows',s.lines],['Level',s.lvl]].map(([a,b])=>$('div',{},$('small',{},a),$('b',{class:'num'},b))))}
});

/* ---------- Snake. Grid 15 x 21; directions 0 up, 1 right, 2 down, 3 left ---------- */
const SN={W:15,H:21,DX:[0,1,0,-1],DY:[-1,0,1,0]};
App.add({id:'snake',name:'Snake',
  pic:'<path class="al" d="M8 38h14a6 6 0 0 0 6-6v-6a6 6 0 0 1 6-6h4a5 5 0 0 0 5-5v-3" stroke-width="6" fill="none"/><circle class="f" cx="43" cy="9.500" r="1.200"/><circle cx="13" cy="15" r="5"/><path d="M13 10c1-2.500 3-3 4.500-3"/>',
  note:s=>`${s.score} points, ${s.body.length} long`,
  help:['Steer the snake to the apples. Each one makes it longer and a little faster.','Swipe anywhere on the screen in the direction you want to go, or use the game pad. You can roll your thumb around the pad without lifting it. The snake cannot turn straight back on itself.','After every fifth apple, a gold star appears for a few seconds. Grab it for 50 points.','Run into yourself, or into a wall, and the game is over. In the menu you can turn the walls off, so the snake wraps around to the other side instead.','The game pauses by itself when you open the menu or leave the app.'],
  opt:()=>store.get('o:snake',{walls:true}),
  save(){if(this.s)store.set('g:snake',this.s)},
  menu(){const o=this.opt();return[['New game',()=>this.fresh()],...(LB.on()?[['Global leaderboard',()=>LB.show('snake',this.s&&!this.s.walls?'wrap':'walls')]]:[]),[o.walls?'Turn walls off (wrap around)':'Turn walls on',()=>{store.set('o:snake',{walls:!o.walls});App.toast(o.walls?'From the next game, the snake wraps around the edges':'From the next game, the edges are walls')}],['Statistics',()=>{const t=App.stats.get('snake');App.showStats('Snake',[['Games played',t.games||0],['High score with walls',t.bw||'None yet'],['High score, wrapping around',t.bn||'None yet'],['Longest snake',t.len||0]])}]]},
  mount(){this.s=App.saved('snake');if(this.s){this.build();this.s.started?this.pause():this.ready()}else this.fresh()},
  fresh(){const W=SN.W,mid=(SN.H>>1)*W+(W>>1);this.s={walls:this.opt().walls,body:[mid,mid-1,mid-2,mid-3],dir:1,q:[],food:-1,bonus:null,eaten:0,score:0,t:0,started:false,over:false};this.place();this.paused=false;this.build();this.ready()},
  empty(){const s=this.s,used=new Set(s.body);if(s.bonus)used.add(s.bonus.c);used.add(s.food);return range(SN.W*SN.H).filter(c=>!used.has(c))},
  place(){const e=this.empty();if(!e.length)return this.end(true);this.s.food=pick(e)},
  rate(){return Math.max(.07,.17-this.s.eaten*.003)},
  ready(){this.paused=false;this.ov.replaceChildren($('h2',{},this.s.walls?'Ready?':'Ready? No walls'),$('p',{},'Swipe anywhere, or press the pad, to start.'));this.ov.classList.add('on')},
  turn(d){const s=this.s;if(!s||s.over||this.paused)return;if(!s.started){s.started=true;this.ov.classList.remove('on');App.stats.add('snake','games')}const last=s.q.length?s.q[s.q.length-1]:s.dir;if(d===last||d===(last+2)%4)return;if(s.q.length<2){s.q.push(d);buzz(4)}},
  advance(){const s=this.s,W=SN.W,H=SN.H;if(s.q.length)s.dir=s.q.shift();const h=s.body[0];let x=h%W+SN.DX[s.dir],y=(h/W|0)+SN.DY[s.dir];
    if(x<0||y<0||x>=W||y>=H){if(s.walls)return this.end(false,-1);x=(x+W)%W;y=(y+H)%H}const n=y*W+x,grow=n===s.food;if(!grow)s.body.pop();if(s.body.includes(n)){if(!grow)s.body.push(-1);return this.end(false,n)}s.body.unshift(n);
    if(grow){s.score+=10;s.eaten++;buzz(15);if(s.eaten%5===0){const e=this.empty().filter(c=>c!==n);if(e.length)s.bonus={c:pick(e),life:Math.round(5/this.rate())}}this.place()}
    if(s.bonus){if(n===s.bonus.c){s.score+=50;s.bonus=null;buzz([30,30,30]);this.say('+50')}else if(--s.bonus.life<=0)s.bonus=null}
    if(s.body[s.body.length-1]===-1)s.body.pop()},
  step(dt){const s=this.s;if(!s.started||s.over)return;s.t+=dt;let r=this.rate();while(s.t>=r&&!s.over){s.t-=r;this.advance();r=this.rate()}},
  end(won,hit){const s=this.s;if(s.over)return;s.over=true;s.won=won;s.hit=hit;this.save();const b=App.stats.best('snake',s.walls?'bw':'bn',s.score);App.stats.best('snake','len',s.body.length);buzz(won?[60,60,60,60,200]:[80,60,160]);this.draw();this.stat();
    const lb=LB.over('snake',s.walls?'walls':'wrap',s.score);App.later(()=>App.sheet(won?'You filled the board!':'Game over',`${s.score} points, ${s.body.length} long.${b&&s.score?' That is your high score!':''}`+lb.note,lb.opts(()=>this.fresh())),900)},
  run(){cancelAnimationFrame(this.raf);let last=performance.now();const f=now=>{if(App.cur!==this||!this.cv.isConnected)return;const dt=Math.min(.1,(now-last)/1000);last=now;
      if(this.s.started&&!this.s.over&&!this.paused&&(App.sheets.length||document.hidden))this.pause();else if(!this.paused&&!this.s.over&&!App.sheets.length){this.step(dt);this.draw();this.stat()}this.raf=requestAnimationFrame(f)};this.raf=requestAnimationFrame(f)},
  pause(){if(!this.s||this.s.over)return;this.paused=true;this.save();this.ov.replaceChildren($('h2',{},'Paused'),btn('Resume',()=>this.resume(),'go'));this.ov.classList.add('on')},
  resume(){this.paused=false;this.ov.classList.remove('on');App.games.blocks.colors.call(this);this.draw()},
  say(t){const e=this.pop;e.textContent=t;e.className='bdpop';void e.offsetWidth;e.classList.add('go')},
  build(){App.stop();App.games.blocks.colors.call(this);this.cv=$('canvas',{class:'bdc','aria-label':'Board'});this.pop=$('div',{class:'bdpop'});this.ov=$('div',{class:'bdov snov'});this.st=$('div',{class:'snst'});this.sk='';
    /* game pad: press an arm, or roll your thumb around it like a real pad */
    const arm=(d,label,path)=>$('div',{class:'arm a'+d,'aria-label':label,role:'button',html:bdIcon(path)});
    const pad=$('div',{class:'sndpad'},arm(0,'Up','M5 15l7-7 7 7'),arm(3,'Left','M15 5l-7 7 7 7'),$('div',{class:'hub'}),arm(1,'Right','M9 5l7 7-7 7'),arm(2,'Down','M5 9l7 7 7-7'));
    const lit=d=>pad.querySelectorAll('.arm').forEach(e=>e.classList.toggle('on',e.classList.contains('a'+d)));
    const aim=e=>{const r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);if(Math.max(Math.abs(dx),Math.abs(dy))<r.width*.1)return;const d=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);if(d!==pad.cur){pad.cur=d;lit(d);buzz(6);this.turn(d)}};
    pad.onpointerdown=e=>{e.preventDefault();e.stopPropagation();try{pad.setPointerCapture(e.pointerId)}catch(x){}pad.cur=-1;aim(e)};
    pad.onpointermove=e=>{if(pad.cur!==undefined&&pad.cur!==null)aim(e)};
    pad.onpointerup=pad.onpointercancel=()=>{pad.cur=null;lit(-1)};
    pad.onkeydown=null;
    this.ui.play.classList.add('snplay');
    this.ui.play.replaceChildren(this.st,$('div',{class:'stage snstage'},$('div',{class:'snw'},this.cv,this.pop,this.ov)),App.tip('Swipe anywhere on the screen, or use the pad.'),pad);
    /* swipe anywhere on the game screen, not just the board */
    const zone=this.ui.play;let p=null;
    zone.onpointerdown=e=>{if(e.target.closest('button,.sndpad'))return;p={x:e.clientX,y:e.clientY,id:e.pointerId}};
    zone.onpointermove=e=>{if(!p||e.pointerId!==p.id)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.max(Math.abs(dx),Math.abs(dy))<14)return;this.turn(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0));p={x:e.clientX,y:e.clientY,id:e.pointerId}};
    zone.onpointerup=zone.onpointercancel=()=>p=null;
    const cv=this.cv;
    if(this.ro)this.ro.disconnect();this.ro=new ResizeObserver(()=>{const d=devicePixelRatio||1;cv.width=Math.round(cv.clientWidth*d);cv.height=Math.round(cv.clientHeight*d);this.draw()});this.ro.observe(cv);this.draw();this.stat();this.run()},
  stat(){const s=this.s,t=App.stats.get('snake'),best=Math.max(s.score,(s.walls?t.bw:t.bn)||0),k=[s.score,s.body.length,best].join();if(k===this.sk)return;this.sk=k;this.st.replaceChildren(...[['Score',s.score],['Length',s.body.length],['Best',best]].map(([a,b])=>$('div',{},$('small',{},a),$('b',{class:'num'},b))))},
  draw(){const c=this.cv,s=this.s;if(!c||!c.width)return;const g=c.getContext('2d'),W=SN.W,z=c.width/W,P=c=>[(c%W)*z,(c/W|0)*z];g.fillStyle=this.col.well;g.fillRect(0,0,c.width,c.height);
    g.fillStyle=this.col.line;for(let y=0;y<SN.H;y++)for(let x=(y%2);x<W;x+=2)g.fillRect(x*z,y*z,z,z);
    if(!s.walls){g.strokeStyle='#ffd75e';g.globalAlpha=.5;g.setLineDash([z*.3,z*.3]);g.lineWidth=2;g.strokeRect(1,1,c.width-2,c.height-2);g.setLineDash([]);g.globalAlpha=1}
    if(s.food>=0){const[x,y]=P(s.food);g.fillStyle='#ff8f80';g.beginPath();g.arc(x+z/2,y+z*.56,z*.36,0,7);g.fill();g.fillStyle='#8fd3a3';g.beginPath();g.ellipse(x+z*.62,y+z*.2,z*.16,z*.08,-.6,0,7);g.fill()}
    if(s.bonus){const[x,y]=P(s.bonus.c),k=s.bonus.life<12?(s.bonus.life%2?.35:1):1;g.globalAlpha=k;g.fillStyle='#ffd75e';g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?z*.2:z*.46;g.lineTo(x+z/2+r*Math.cos(a),y+z/2+r*Math.sin(a))}g.fill();g.globalAlpha=1}
    const B=s.body,col=s.over&&!s.won?'#8a9a9f':'#ff8b3d',dark=s.over&&!s.won?'#5f6f74':'#d9631c',adj=(a,b)=>Math.abs(a%W-b%W)+Math.abs((a/W|0)-(b/W|0))===1;
    for(let i=B.length-1;i>=0;i--){const[x,y]=P(B[i]),m=z*.12;g.fillStyle=i?col:dark;g.beginPath();g.roundRect(x+m,y+m,z-2*m,z-2*m,z*.3);g.fill();if(i&&adj(B[i],B[i-1])){const[a,b]=P(B[i-1]);g.fillRect(Math.min(x,a)+m+(x===a?0:z*.3),Math.min(y,b)+m+(y===b?0:z*.3),x===a?z-2*m:Math.abs(x-a)+z-2*m-z*.6,y===b?z-2*m:Math.abs(y-b)+z-2*m-z*.6)}}
    const[hx,hy]=P(B[0]),d=s.dir,ex=SN.DX[d],ey=SN.DY[d];g.fillStyle='#0b1c23';for(const k of[-1,1]){g.beginPath();g.arc(hx+z/2+ex*z*.14-ey*k*z*.17,hy+z/2+ey*z*.14+ex*k*z*.17,z*.075,0,7);g.fill()}
    if(s.over&&!s.won){const tx=s.hit>=0?P(s.hit):[hx+ex*z,hy+ey*z];g.strokeStyle='#ff5a4a';g.lineWidth=Math.max(2,z*.14);g.beginPath();g.moveTo(tx[0]+z*.25,tx[1]+z*.25);g.lineTo(tx[0]+z*.75,tx[1]+z*.75);g.moveTo(tx[0]+z*.75,tx[1]+z*.25);g.lineTo(tx[0]+z*.25,tx[1]+z*.75);g.stroke()}}
});

/* ---------- Pinball. Table is 100 wide, 180 tall, y down. The launch lane is on the right (x 90-96) ---------- */
const PB=(()=>{const cx=47,S=[],seg=(a,b,o={})=>S.push({a,b,e:o.e??.45,kick:o.kick||0,id:o.id}),poly=p=>{for(let i=0;i<p.length-1;i++)seg(p[i],p[i+1])};
  const arc=[];for(let i=0;i<=28;i++){const t=Math.PI+i*Math.PI/28;arc.push([50+46*Math.cos(t),40+36*Math.sin(t)])}poly(arc);
  seg([4,40],[4,128]);seg([96,40],[96,176]);seg([90,48],[90,176]);seg([90,176],[96,176],{e:.15});
  seg([4,128],[cx-19.500,150.500]);seg([90,128],[cx+19.500,150.500]);
  const SL=[[12,104],[12,124],[25,136]],SR=SL.map(([x,y])=>[2*cx-x,y]);
  for(const[T,id]of[[SL,'sl'],[SR,'sr']]){seg(T[0],T[1]);seg(T[1],T[2]);seg(T[0],T[2],{kick:48,id})}
  for(const x of[30,42,54,66])seg([x,15],[x,26],{e:.5});
  const near=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));return[ax+dx*t,ay+dy*t]};
  const P={cx,R:2.200,G:150,L:16,S,SL,SR,BUMP:[[34,58],[60,58],[47,80]],BR:6,LANES:[36,48,60],GATE:{a:[90,48],b:[96,48],e:.4},
    FL:[{p:[cx-18.500,152],rest:.55,up:-.4},{p:[cx+18.500,152],rest:Math.PI-.55,up:Math.PI+.4}],
    lane:()=>({x:93,y:173.700,vx:0,vy:0}),
    init(){return{score:0,balls:3,ball:P.lane(),inLane:true,launched:false,mult:1,lit:[0,0,0],save:0,saved:false,idle:0,over:false,fl:[P.FL[0].rest,P.FL[1].rest],w:[0,0]}},
    ready:s=>!s.over&&s.inLane&&s.ball.y>170&&Math.abs(s.ball.vy)<15,
    launch(s,p){if(P.ready(s))s.ball.vy=-(215+75*Math.max(0,Math.min(1,p)))},
    tip:(s,i)=>{const F=P.FL[i];return[F.p[0]+P.L*Math.cos(s.fl[i]),F.p[1]+P.L*Math.sin(s.fl[i])]},
    /* push the ball out of a contact and bounce it; returns the impact speed */
    hit(b,qx,qy,rad,e,ux,uy,kick){const dx=b.x-qx,dy=b.y-qy,d=Math.hypot(dx,dy),m=P.R+rad;if(d>=m||d<1e-6)return 0;const nx=dx/d,ny=dy/d;b.x=qx+nx*m;b.y=qy+ny*m;const vn=(b.vx-ux)*nx+(b.vy-uy)*ny;if(vn<0){b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny}if(kick&&vn<-12){b.vx+=nx*kick;b.vy+=ny*kick}return vn<0?-vn:.001},
    step(s,h,held){const b=s.ball,ev=[];
      for(let i=0;i<2;i++){const F=P.FL[i],t=held[i]?F.up:F.rest,a0=s.fl[i],sp=26*h;s.fl[i]=a0+Math.max(-sp,Math.min(sp,t-a0));s.w[i]=(s.fl[i]-a0)/h}
      const py=b.y;b.vy+=P.G*h;b.x+=b.vx*h;b.y+=b.vy*h;
      for(const g of S){const[qx,qy]=near(b.x,b.y,g.a[0],g.a[1],g.b[0],g.b[1]),k=P.hit(b,qx,qy,0,g.e,0,0,g.kick);if(k>12&&g.kick)ev.push(g.id)}
      if(!s.inLane){const g=P.GATE,[qx,qy]=near(b.x,b.y,g.a[0],g.a[1],g.b[0],g.b[1]);P.hit(b,qx,qy,0,g.e,0,0,0)}
      P.BUMP.forEach(([x,y],i)=>{if(P.hit(b,x,y,P.BR,.85,0,0,58)>1)ev.push('b'+i)});
      for(let i=0;i<2;i++){const F=P.FL[i],[tx,ty]=P.tip(s,i),[qx,qy]=near(b.x,b.y,F.p[0],F.p[1],tx,ty),w=s.w[i];P.hit(b,qx,qy,1.700,.3,-w*(qy-F.p[1]),w*(qx-F.p[0]),0)}
      if((py-21)*(b.y-21)<=0&&py!==b.y)P.LANES.forEach((x,i)=>{if(Math.abs(b.x-x)<5.500)ev.push('l'+i)});
      const v=Math.hypot(b.vx,b.vy);if(v>330){b.vx*=330/v;b.vy*=330/v}
      if(s.inLane&&b.x<88){s.inLane=false;if(!s.launched){s.launched=true;s.save=6}}
      if(!s.inLane){if(s.save>0)s.save-=h;if(v<4&&b.y<138){s.idle+=h;if(s.idle>2.500){b.vy=-70;b.vx=(Math.random()-.5)*60;s.idle=0;ev.push('nudge')}}else s.idle=0}
      if(b.y>184)ev.push('drain');return ev},
    /* scoring; returns messages worth showing */
    apply(s,ev){const out=[];for(const e of ev){if(e[0]==='b')s.score+=100*s.mult;else if(e==='sl'||e==='sr')s.score+=10*s.mult;
      else if(e[0]==='l'){const i=+e[1];if(!s.lit[i]){s.lit[i]=1;s.score+=500*s.mult;if(s.lit.every(Boolean)){s.lit=[0,0,0];s.score+=1000*s.mult;s.mult=Math.min(5,s.mult+1);out.push('x'+s.mult+' points!')}}else s.score+=50*s.mult}
      else if(e==='drain'){if(s.save>0&&!s.saved){s.saved=true;s.ball=P.lane();s.inLane=true;out.push('Ball saved!')}else{s.balls--;s.mult=1;if(s.balls<=0){s.over=true;s.balls=0;out.push('over')}else{s.ball=P.lane();s.inLane=true;s.launched=false;s.saved=false;s.save=0;out.push('Ball '+(4-s.balls))}}}}return out}};
  return P})();

App.add({id:'pinball',name:'Pinball',
  pic:'<path class="al" d="M8 40l13-5M40 40l-13-5" stroke-width="4.500"/><circle class="a" cx="24" cy="15" r="6"/><circle cx="24" cy="15" r="9"/><circle class="f" cx="34" cy="27" r="3"/><path d="M8 40V8M40 40V8"/>',
  note:s=>`Ball ${4-s.balls} of 3, ${money(s.score)} points`,
  help:['Hold Launch to pull back the plunger, then let go to fire the ball. The longer you hold, the harder it goes.','Use the left and right buttons to flip, or touch the left or right half of the table. Keep the ball from draining between the flippers.','Bumpers score 100 and the slingshots above the flippers kick the ball back up. Roll through all three lanes at the top to raise your multiplier, up to x5.','If the ball drains in the first few seconds after a launch, you get it back once. You have three balls.','The game pauses by itself when you open the menu or leave the app.'],
  save(){if(this.s)store.set('g:pinball',this.s)},
  menu(){return[['New game',()=>this.fresh()],...(LB.on()?[['Global leaderboard',()=>LB.show('pinball')]]:[]),['Statistics',()=>{const t=App.stats.get('pinball');App.showStats('Pinball',[['Games played',t.games||0],['High score',t.best?money(t.best):'None yet'],['Best multiplier',t.mult?'x'+t.mult:'None yet']])}]]},
  mount(){this.held=[false,false];this.pw=0;this.charge=false;this.fx={};this.s=App.saved('pinball');if(this.s){this.s.w=[0,0];this.build();if(!this.s.inLane)this.pause()}else this.fresh()},
  fresh(){this.s=PB.init();this.held=[false,false];this.pw=0;this.charge=false;this.fx={};this.paused=false;App.stats.add('pinball','games');this.build();this.say('Hold Launch, then let go')},
  say(t,big){const e=this.pop;e.textContent=t;e.className='bdpop'+(big?' big':'');void e.offsetWidth;e.classList.add('go')},
  frame(dt){const s=this.s;if(this.charge)this.pw=Math.min(1,this.pw+dt*1.100);const n=Math.ceil(dt/(1/600)),h=dt/n;let ev=[];for(let i=0;i<n&&!s.over;i++){const e=PB.step(s,h,this.held);if(e.length){ev=ev.concat(e);const m=PB.apply(s,e);m.forEach(t=>this.tell(t));if(e.includes('drain'))break}}
    for(const e of ev){if(e[0]==='b'||e[0]==='s'||e[0]==='l'){this.fx[e]=.18;if(e[0]==='b')buzz(8)}}for(const k in this.fx){this.fx[k]-=dt;if(this.fx[k]<=0)delete this.fx[k]}},
  tell(t){if(t==='over')return this.end();if(t.startsWith('x')){App.stats.best('pinball','mult',this.s.mult);buzz([30,30,30]);this.say(t,true)}else{buzz(t.startsWith('Ball saved')?[40,40,40]:[60,40,60]);this.say(t)}this.save()},
  end(){const s=this.s;this.held=[false,false];this.charge=false;this.save();const b=App.stats.best('pinball','best',s.score);buzz([80,60,160]);this.draw();this.stat();
    const lb=LB.over('pinball','',s.score);App.later(()=>App.sheet('Game over',`${money(s.score)} points.${b&&s.score?' That is your high score!':''}`+lb.note,lb.opts(()=>this.fresh())),900)},
  run(){cancelAnimationFrame(this.raf);let last=performance.now(),k=0;const f=now=>{if(App.cur!==this||!this.cv.isConnected)return;const dt=Math.min(.05,(now-last)/1000);last=now;
      if(!this.s.over&&!this.paused&&!this.s.inLane&&(App.sheets.length||document.hidden))this.pause();else if(!this.paused&&!this.s.over&&!App.sheets.length){this.frame(dt);this.draw();this.stat();if(++k%300===0)this.save()}this.raf=requestAnimationFrame(f)};this.raf=requestAnimationFrame(f)},
  pause(){if(!this.s||this.s.over)return;this.paused=true;this.held=[false,false];this.charge=false;this.pw=0;this.save();this.ov.replaceChildren($('h2',{},'Paused'),btn('Resume',()=>this.resume(),'go'));this.ov.classList.add('on')},
  resume(){this.paused=false;this.ov.classList.remove('on');App.games.blocks.colors.call(this);this.draw()},
  fire(){if(this.charge){PB.launch(this.s,this.pw);buzz(20)}this.charge=false;this.pw=0},
  build(){App.stop();App.games.blocks.colors.call(this);this.cv=$('canvas',{class:'bdc','aria-label':'Pinball table'});this.pop=$('div',{class:'bdpop'});this.ov=$('div',{class:'bdov'});this.st=$('div',{class:'snst'});this.sk='';
    const hb=(label,html,down,up,cls='')=>{const b=$('button',{class:'btn bdb pbb '+cls,'aria-label':label,html});b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(x){}down()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>up();return b};
    this.lb=hb('Launch','<span>Launch</span><i class="pw"></i>',()=>{if(!this.paused&&PB.ready(this.s))this.charge=true},()=>this.fire(),'go pbl');
    this.ui.play.replaceChildren(this.st,$('div',{class:'stage snstage'},$('div',{class:'pbw'},this.cv,this.pop,this.ov)),
      $('div',{class:'row'},hb('Left flipper',bdIcon('M4 17l14-6'),()=>this.held[0]=true,()=>this.held[0]=false),this.lb,hb('Right flipper',bdIcon('M20 17L6 11'),()=>this.held[1]=true,()=>this.held[1]=false)));
    const cv=this.cv,act={};cv.onpointerdown=e=>{if(this.paused||this.s.over)return;try{cv.setPointerCapture(e.pointerId)}catch(x){}const r=cv.getBoundingClientRect(),right=e.clientX-r.left>r.width/2;
      if(right&&PB.ready(this.s)){this.charge=true;act[e.pointerId]='L'}else{const i=right?1:0;this.held[i]=true;act[e.pointerId]=i}};
    cv.onpointerup=cv.onpointercancel=e=>{const a=act[e.pointerId];delete act[e.pointerId];if(a==='L')this.fire();else if(a!==undefined)this.held[a]=false};
    if(this.ro)this.ro.disconnect();this.ro=new ResizeObserver(()=>{const d=devicePixelRatio||1;cv.width=Math.round(cv.clientWidth*d);cv.height=Math.round(cv.clientHeight*d);this.draw()});this.ro.observe(cv);this.draw();this.stat();this.run()},
  stat(){const s=this.s,ready=PB.ready(s),k=[s.score,s.balls,s.mult,ready,Math.round(this.pw*20)].join();if(k===this.sk)return;this.sk=k;
    this.st.replaceChildren(...[['Score',money(s.score)],['Ball',s.over?'-':`${4-s.balls}/3`],['Bonus','x'+s.mult]].map(([a,b])=>$('div',{},$('small',{},a),$('b',{class:'num'},b))));
    this.lb.classList.toggle('dim',!ready);this.lb.querySelector('.pw').style.width=(this.pw*100)+'%'},
  draw(){const c=this.cv,s=this.s;if(!c||!c.width)return;const g=c.getContext('2d'),k=c.width/100,C=this.col,fx=this.fx;g.setTransform(k,0,0,k,0,0);g.fillStyle=C.well;g.fillRect(0,0,100,180);
    g.fillStyle=C.panel;g.fillRect(90,48,6,128);
    g.save();g.globalAlpha=.5;g.fillStyle=C.line;g.font='700 22px BC, sans-serif';g.textAlign='center';g.fillText('x'+s.mult,PB.cx,118);g.restore();
    PB.LANES.forEach((x,i)=>{g.beginPath();g.arc(x,21,2.600,0,7);if(s.lit[i]||fx['l'+i]){g.fillStyle=fx['l'+i]?'#ffd75e':C.accent;g.fill()}else{g.strokeStyle=C.rule;g.lineWidth=.8;g.stroke()}});
    for(const[T,id]of[[PB.SL,'sl'],[PB.SR,'sr']]){g.beginPath();g.moveTo(...T[0]);g.lineTo(...T[1]);g.lineTo(...T[2]);g.closePath();g.fillStyle=fx[id]?'#ffd75e':C.p2;g.globalAlpha=fx[id]?.9:.45;g.fill();g.globalAlpha=1}
    g.strokeStyle=C.ink;g.lineWidth=1.400;g.lineCap='round';g.lineJoin='round';g.beginPath();for(const q of PB.S){g.moveTo(...q.a);g.lineTo(...q.b)}if(!s.inLane){g.moveTo(...PB.GATE.a);g.lineTo(...PB.GATE.b)}g.stroke();
    PB.BUMP.forEach(([x,y],i)=>{const on=fx['b'+i];g.beginPath();g.arc(x,y,PB.BR+(on?.8:0),0,7);g.fillStyle=on?'#ffd75e':C.accent;g.fill();g.beginPath();g.arc(x,y,PB.BR*.55,0,7);g.fillStyle=C.well;g.globalAlpha=.55;g.fill();g.globalAlpha=1});
    for(let i=0;i<2;i++){const F=PB.FL[i],[tx,ty]=PB.tip(s,i);g.strokeStyle=C.accent;g.lineWidth=3.400;g.beginPath();g.moveTo(...F.p);g.lineTo(tx,ty);g.stroke();g.fillStyle=C.ink;g.beginPath();g.arc(...F.p,.9,0,7);g.fill()}
    const py=175.500+this.pw*3;g.fillStyle=C.rule;g.fillRect(91.200,py-1,3.600,180-py+1);
    if(!s.over){const b=s.ball,gr=g.createRadialGradient(b.x-.8,b.y-.9,.3,b.x,b.y,PB.R);gr.addColorStop(0,'#ffffff');gr.addColorStop(1,'#8fa5ab');g.fillStyle=gr;g.beginPath();g.arc(b.x,b.y,PB.R+.3,0,7);g.fill();g.strokeStyle=C.day?'#10262e':'rgba(0,0,0,.5)';g.lineWidth=C.day?.6:.4;g.stroke()}
    g.setTransform(1,0,0,1,0,0)}
});
