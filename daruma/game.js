(()=>{
const $=s=>document.querySelector(s), app=$('#app'), cv=$('#c'), g=cv.getContext('2d');
const IM={}, NAMES='h0 h1 h2 t0 t1 kim ishi nasu dai m_normal m_panic m_happy m_drink'.split(' ');
const load=(n,e)=>new Promise(r=>{const i=IM[n]=new Image();i.onload=i.onerror=r;i.src=`img/${n}.${e}`});
const ready=Promise.all([...NAMES.map(n=>load(n,'webp')),load('bg','jpg')]);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W=390,H=800,Z=1,dpr=1;
function size(){const r=app.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2.5);cv.width=r.width*dpr;cv.height=r.height*dpr;Z=r.width/390;H=r.height/Z;setCam()}
// ---- 記録 ----
let mode=0,sel=0,best=[[],[]];
try{const s=JSON.parse(localStorage.nasuDaruma||'null');if(s){best=s.best;mode=s.mode}}catch(e){}
const save=()=>{try{localStorage.nasuDaruma=JSON.stringify({best,mode})}catch(e){}};
const open=()=>Math.min(best[mode].length,LEVELS.length-1), total=()=>best[mode].reduce((a,b)=>a+b,0);
// ---- 音 ----
let AC,mute=false,nb;
function ac(){if(!AC){try{AC=new (window.AudioContext||webkitAudioContext)();nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){}}if(AC&&AC.state==='suspended')AC.resume()}
function tone(f,d,v,type='sine',f2,at=0){if(!AC||mute)return;const t=AC.currentTime+at,o=AC.createOscillator(),a=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(a).connect(AC.destination);o.start(t);o.stop(t+d)}
function hiss(f,d,v,q=1,at=0){if(!AC||mute)return;const t=AC.currentTime+at,s=AC.createBufferSource(),b=AC.createBiquadFilter(),a=AC.createGain();s.buffer=nb;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b).connect(a).connect(AC.destination);s.start(t,Math.random()*.4);s.stop(t+d)}
const SE={hit(p,k){tone(k==='s'?150:420+p*260,.09,.5,'triangle',k==='s'?70:180);hiss(k==='s'?700:2400,.07,.5,1.2);hiss(5200,.12,.18+.2*p,.8,.01)},land(v){tone(150,.13,Math.min(.5,v/900),'sine',60);hiss(420,.08,.25)},spill(){for(let i=0;i<4;i++)tone(500+Math.random()*700,.06,.10,'sine',1200,i*.04);hiss(3000,.2,.12)},sip(){for(let i=0;i<3;i++)tone(190,.09,.28,'sine',330,i*.17)},ouch(){tone(700,.16,.25,'square',260)},best(n){tone([784,880,988,1175,1319,1568][Math.min(n,5)],.35,.16,'triangle')},fall(){for(let i=0;i<7;i++){tone(210-i*12,.12,.4,'triangle',70,.45+i*.09);hiss(600,.1,.3,1,.45+i*.09)}},clear(){[523,587,784,880,1175].forEach((f,i)=>tone(f,.5,.2,'triangle',0,i*.11));tone(98,.5,.5,'sine',60)},slow(){hiss(700,.12,.2)}};
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
// ---- 状態 ----
let S=null,cam={z:1},fly=[],bits=[],words=[],shake=0,ham={x:-120,y:120,dir:1,a:0,strike:0},demo=true,tT=0,endAt=0,fall=null,joy=0,face='normal',ouchT=0,bmL=500,hopY=0;
const floorY=()=>H-128;
function setCam(){if(!S)return;let h=0;for(const k of S.L.s)h+=KIND[k].T;const room=demo?H*.42:floorY()-86;cam.z=Math.min(1,room/(h+(demo?150:165)));cam.fy=demo?H*.665:floorY()}
function start(i,d=false){sel=i;demo=d;S=new Sim(i,!!mode);fly=[];bits=[];words=[];fall=null;endAt=0;joy=0;hopY=0;ham.a=0;bmL=500;face='normal';setCam();
 $('#title').hidden=!d;$('#end').hidden=true;$('#hud').hidden=d;$('#lv').textContent=S.L.name;const t=$('#tip');t.style.opacity=1;
 t.textContent=d?'':S.L.tip||(i===0?'輪切りを、指で横にすばやく払う':'');hud()}
let hv;function hud(){const b=Math.round(S.beer);if(hv===b&&!demo)return;hv=b;$('#beer i').style.transform=`scaleX(${b/500})`;$('#beer b').textContent=b+' ml';$('#beer').classList.toggle('low',b<120)}
const say=(t,x,y,s=30,c='#fff3dc')=>words.push({t,x,y,s,c,l:1});
// ワールド: x=中心から, y=床からの高さ -> 画面
const sx=x=>195+x*cam.z, sy=y=>cam.fy-y*cam.z;
// ---- 操作 ----
let pt=null;
const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/Z,y:(e.clientY-r.top)/Z,t:e.timeStamp}};
const wy=y=>(cam.fy-y)/cam.z;
cv.addEventListener('pointerdown',e=>{if(demo||!S||pt)return;ac();e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}const p=pos(e);pt={id:e.pointerId,h:[p],x0:p.x,peak:0,done:false,cross:0,x:p.x,y:p.y};ham.dir=p.x<195?1:-1});
cv.addEventListener('pointermove',e=>{if(!pt||e.pointerId!==pt.id)return;for(const q of (e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e]))track(pos(q))});
function track(p){const h=pt.h;h.push(p);while(h.length>2&&p.t-h[0].t>38)h.shift();const a=h[0],dt=Math.max(8,p.t-a.t),vx=(p.x-a.x)/dt*1000;
 if(!pt.done&&!pt.cross){const o=target(p.y);const ex=o?R*cam.z:70,cx=o?sx(o.x+S.leanNow*(o.y+o.T/2)):195,inside=Math.abs(pt.x0-cx)<ex;
  const d=Math.sign(p.x-pt.x0);let c=false;
  if(inside)c=Math.abs(p.x-pt.x0)>16; else c=d>0?(pt.x0<cx&&p.x>=cx-ex):(pt.x0>cx&&p.x<=cx+ex);
  if(c){pt.cross=performance.now();pt.dir=d||1;pt.hy=pt.x===p.x?p.y:p.y;ham.dir=pt.dir}}
 if(pt.cross&&!pt.done){pt.peak=Math.max(pt.peak,vx*pt.dir);}
 pt.x=p.x;pt.y=p.y}
const up=e=>{if(!pt||e.pointerId!==pt.id)return;if(pt.cross&&!pt.done)strike();pt=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
function target(y){const i=S.at(wy(y));return i<0?null:S.b[i]}
function strike(){pt.done=true;swing(wy(pt.hy),pt.dir,pt.peak)}
function swing(y,dir,sp){
 if(S.state!=='play')return;ham.dir=dir;ham.strike=1;ham.sy=y;
 if(sp<320){SE.slow();say('もっとすばやく',sx(0),sy(y)-40,24);S.lv+=dir*.04;S.start=true;return}
 hiss(1300,.12,.2,.7);if(!S.hit(y,dir,sp))return}
let kb=0;
addEventListener('keydown',e=>{if(demo||!S||!$('#end').hidden)return;const k=e.key;if(k==='ArrowUp')kb++;else if(k==='ArrowDown')kb--;else if(k==='ArrowLeft'||k==='ArrowRight'){if(e.repeat)return;ac();const o=S.b[kb];if(o)swing(o.y+o.T*(.5+(Math.random()-.5)*.3),k==='ArrowRight'?1:-1,1500);kb=0}else return;kb=Math.max(0,Math.min(S.b.length-1,kb));S.kb=1;e.preventDefault()});
// ---- 出来事 ----
function chips(x,y,dir,k,n){const c=k==='k'?['#c22a10','#e2622f','#7a9a2a']:k==='s'?['#8b8b90','#5f5f66']:['#f2f3dc','#bcd36a','#6fa02c'];for(let i=0;i<n&&bits.length<240;i++)bits.push({x,y,vx:dir*(80+Math.random()*420),vy:60+Math.random()*340,r:2+Math.random()*5,c:c[i%c.length],a:Math.random()*6,w:Math.random()*16-8,l:1})}
function drops(n,vx=0){const p=S.peach,x=p.x+S.leanNow*(p.y+90)-112,y=p.y+100;for(let i=0;i<n&&bits.length<240;i++)bits.push({x:x+Math.random()*36-18,y,vx:vx+(Math.random()-.5)*260,vy:140+Math.random()*300,r:2+Math.random()*4.5,c:i%4?'#f2a51f':'#fffaf0',d:1,l:1})}
function events(){for(const e of S.ev.splice(0)){const p=S.peach;
 if(e.type==='hit'){const o=S.b[e.i];SE.hit(e.V/2500,e.k);buzz(e.best?18:30);shake=calm?0:(e.best?5:3);if(o)chips(o.x-e.dir*R,o.y+o.T/2,e.dir,e.k,e.best?14:8);if(e.w>.2)say('ずれた!',sx(0),sy((o?o.y:0)+10)-30,26,'#ffb59a');$('#tip').style.opacity=0}
 else if(e.type==='out'){fly.push({...e.o,vy:120,rot:0,w:Math.sign(e.o.v)*(1+Math.random()*2.5)});if(e.best){SE.best(e.streak-1);say(e.streak>1?`会心 ${e.streak}連!`:'会心!',sx(0),sy(e.o.y)-4,34,'#ffd76a')}}
 else if(e.type==='land'){SE.land(e.v);if(e.i===0&&!calm)shake=Math.max(shake,2.5)}
 else if(e.type==='spill'){SE.spill();drops(Math.min(26,5+e.n/3|0));say(`-${e.n}ml`,sx(p.x)-96*cam.z,sy(p.y+140),22,'#ffcf66');if(e.n>12)ouchT=.5}
 else if(e.type==='sip'){SE.sip();say('ぐびっ',sx(p.x)+70,sy(p.y+160),26)}
 else if(e.type==='ouch'){SE.ouch();ouchT=1;say('いてっ!',sx(p.x)+40,sy(p.y+165),32,'#ff9a80')}
 else if(e.type==='topple'){topple(e);SE.fall();buzz([40,60,90]);endAt=1.75}
 else if(e.type==='empty'){endAt=.9}
 else if(e.type==='clear'){joy=1;SE.clear();buzz([20,40,20]);endAt=1.35;for(let i=0;i<46;i++)bits.push({x:(Math.random()-.5)*330,y:420+Math.random()*240,vx:(Math.random()-.5)*60,vy:-20,r:3+Math.random()*4,c:['#e2b551','#c1281b','#fff3dc'][i%3],a:Math.random()*6,w:Math.random()*10-5,l:1.6,f:1})}
}}
function topple(e){S.beer=0;const L=S.leanNow;fall={t:0,dir:e.dir,px:e.px,py:S.b[e.i].y,a:0,w:.5,i:e.i,free:false,b:S.b.slice(e.i).map(o=>({o,x:o.x+L*(o.y+o.T/2),y:o.y+(o.k==='p'?66:o.T/2),r:0,vx:0,vy:0,w:0}))}}
function stepFall(dt){const f=fall;f.t+=dt;
 if(!f.free){f.w+=(6+22*Math.abs(f.a))*dt;f.a+=f.w*dt;const c=Math.cos(f.a),s=Math.sin(f.a)*f.dir;for(const q of f.b){const x=q.x-f.px,y=q.y-f.py;q.dx=f.px+x*c+y*s;q.dy=f.py-x*s+y*c;q.r=f.a*f.dir}
  if(f.a>.5){f.free=true;for(const q of f.b){const x=q.dx-f.px,y=q.dy-f.py;q.x=q.dx;q.y=q.dy;q.vx=f.dir*f.w*y*.8+(Math.random()-.5)*50;q.vy=-f.dir*f.w*x*.8;q.w=f.dir*(f.w+Math.random()*2.5)}drops(26,f.dir*160)}}
 else for(const q of f.b){q.vy-=1900*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.w*dt;const m=q.o.k==='p'?62:q.o.T*.5+Math.abs(Math.sin(q.r))*(R-q.o.T*.5),lo=(Math.abs(q.x)>130?-46:0)+m;if(q.y<lo){q.y=lo;if(q.vy<-90){SE.land(-q.vy*.5);q.vy*=-.32}else q.vy=0;q.vx*=.82;q.w*=q.o.k==='p'?.9:.55}{const z=(q.o.k==='p'?118:176)/cam.z;if(Math.abs(q.x)>z){q.x=Math.sign(q.x)*z;q.vx*=-.4;q.w*=-.4}}}}
// ---- 描画 ----
const looks={h:['h0','h1','h2'],t:['t0','t1'],k:['kim'],s:['ishi']};
function sprite(o,x,y,r,a=1){const l=looks[o.k],im=IM[l[o.seed%l.length]];if(!im.width)return;const w=2.4*U,h=w*im.height/im.width;g.save();g.translate(x,y);if(r)g.rotate(r);if(o.seed%2)g.scale(-1,1);if(a<1)g.globalAlpha=a;g.drawImage(im,-w/2,-h/2,w,h);g.restore()}
const PS=.94*U;
function peach(x,y,r,f){const im=IM['m_'+f];if(!im||!im.width)return;const w=3.8*PS,h=3*PS;g.save();g.translate(x,y);g.rotate(r);g.drawImage(im,-w/2,-h/2+(-.776*PS),w,h);g.restore()}
function shadow(x,y,rx,a){g.save();g.translate(x,y);g.scale(1,.24);const q=g.createRadialGradient(0,0,rx*.5,0,0,rx);q.addColorStop(0,`rgba(20,6,0,${a})`);q.addColorStop(1,'rgba(20,6,0,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,rx,0,7);g.fill();g.restore()}
function draw(dt){
 if(!demo){const want=$('#end').hidden?floorY():H*.47;cam.fy+=(want-cam.fy)*Math.min(1,dt*7);if(Math.abs(want-cam.fy)<.5)cam.fy=want}
 g.setTransform(dpr*Z,0,0,dpr*Z,0,0);const b=IM.bg;
 const sh=shake>0?(Math.random()-.5)*shake:0;shake=Math.max(0,shake-dt*26);
 if(b.width){const k=Math.max(390/b.width,(H+20)/b.height),w=b.width*k,h=b.height*k;g.drawImage(b,195-w/2+sh*.4,(H-h)*1,w,h)}
 g.save();g.translate(195+sh,cam.fy);g.scale(cam.z,cam.z);
 { const im=IM.dai,w=3.3*U,h=w*im.height/im.width; if(im.width){shadow(0,58,190,.6);g.drawImage(im,-w/2,-h/2+.38*.97*1.1*U,w,h)} }
 const L=S.leanNow, n=S.b.length;
 shadow(S.b[0].x,0,R*1.25,.45);
 const cut=fall?fall.i:n;
 for(const o of fly)if(o.x*o.v<0||o.back)sprite(o,o.x,-(o.y+o.T/2),o.rot);
 const aim=pt&&!pt.done&&!fall?target(pt.y):S.kb&&!fall?S.b[kb]:null;
 for(let i=0;i<cut;i++){const o=S.b[i],x=o.x+L*(o.y+o.T/2);
  if(o.k==='p')drawPeach(o,L);
  else{sprite(o,x,-(o.y+o.T/2),L*.9);if(o===aim){g.save();g.translate(x,-(o.y+o.T/2)+.24*R*.8);g.fillStyle='#ffe9a0';const s=9;for(const d of[-1,1]){g.beginPath();g.moveTo(d*(R+6),-R*.16);g.lineTo(d*(R+6+s*1.5),-R*.16-s);g.lineTo(d*(R+6+s*1.5),-R*.16+s);g.fill()}g.restore()}}}
 if(fall)for(const q of fall.b){const x=fall.free?q.x:q.dx||q.x,y=fall.free?q.y:q.dy||q.y;if(q.o.k==='p'){g.save();g.translate(x,-y);g.rotate(q.r);peach(0,66,0,'panic');g.restore()}else sprite(q.o,x,-y,q.r)}
 for(const o of fly)if(!(o.x*o.v<0||o.back))sprite(o,o.x,-(o.y+o.T/2),o.rot);
 for(const p of bits){g.fillStyle=p.c;g.globalAlpha=Math.min(1,p.l*2);g.save();g.translate(p.x,-p.y);if(p.d){g.rotate(Math.atan2(-p.vy,p.vx));g.beginPath();g.ellipse(0,0,p.r*1.5,p.r*.8,0,0,7);g.fill()}else{g.rotate(p.a);g.fillRect(-p.r,-p.r*.4,p.r*2,p.r*.8)}g.restore()}
 g.globalAlpha=1;g.restore();
 hammer(dt);
 g.textAlign='center';g.lineJoin='round';for(const w of words){g.globalAlpha=Math.min(1,w.l*2.5);const k=1+Math.max(0,w.l-.88)*5;g.save();g.translate(Math.max(56,Math.min(334,w.x)),w.y-(1-w.l)*34);g.scale(k,k);g.font=`400 ${w.s}px "Yuji Boku","Noto Serif JP",serif`;g.lineWidth=7;g.strokeStyle='#2a0e06';g.strokeText(w.t,0,0);g.fillStyle=w.c;g.fillText(w.t,0,0);g.restore()}g.globalAlpha=1;
}
function drawPeach(o,L){let f='normal';if(joy)f='happy';else if(ouchT>0||S.margin<15)f='panic';else if(S.drink>0)f='drink';face=f;
 peach(o.x+L*o.y,-o.y-hopY,joy?0:L*1.5+Math.sin(tT*1.9)*S.sway*.7,f)}
function hammer(dt){const im=IM.nasu;if(!im.width||demo&&!pt)return;const s=58,w=4.6*s;let x,y,r=0;
 if(ham.strike>0){ham.strike=Math.max(0,ham.strike-dt*4.2);const u=1-ham.strike;const k=u<.18?u/.18:1-(u-.18)/.82*.0;x=195+ham.dir*(-R*cam.z-70+k*90-(u>.4?(u-.4)*260:0));y=sy(ham.sy);r=(u<.18?-.18+u:.0);ham.a=ham.strike>.25?1:ham.strike*4}
 else if(pt&&!pt.done){const e=R*cam.z+4;x=ham.dir>0?Math.min(pt.x,195-e):Math.max(pt.x,195+e);y=pt.y;r=-.14;ham.a=1}
 else if(S.kb&&S.state==='play'){x=195-R*cam.z-22;ham.dir=1;const o=S.b[kb]||S.b[0];y=sy(o.y+o.T/2);ham.a=.8}
 else if(sel===0&&!S.start&&S.state==='play'){ // 手本
  const u=(tT%1.7)/1.7,q=u<.45?0:Math.min(1,(u-.45)/.16);ham.dir=1;x=195-R*cam.z-26+q*q*30;y=sy(S.b[0].T*.5);ham.a=u>.85?(1-u)*6:1;r=-.12*(1-q);
  g.save();g.globalAlpha=q*(ham.a);g.strokeStyle='#fff3dc';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(195-R-10,y+58);g.lineTo(195-R-10+q*175,y+58);g.stroke();if(q>.9){g.beginPath();g.moveTo(335-20,y+46);g.lineTo(337-R+75,y+58);g.lineTo(335-20,y+70);g.stroke()}g.restore()}
 else return;
 g.save();g.globalAlpha=ham.a;g.translate(x,y);g.scale(ham.dir,1);g.rotate(r);g.drawImage(im,-w/2-1.55*s,-w/2+.0*s,w,w);g.restore()}
function tick(dt){tT+=dt;
 if(pt&&pt.cross&&!pt.done&&performance.now()-pt.cross>45)strike();
 if(!demo&&!S.paused)S.adv(dt);else if(demo)S.t+=dt;
 events();if(ouchT>0)ouchT-=dt;if(fall)stepFall(dt);if(joy)hopY=Math.abs(Math.sin(Math.min(tT*7,1e9)))*(calm?0:16);
 for(const o of fly){o.x+=o.v*dt;o.vy-=1500*dt;o.y+=o.vy*dt;o.rot+=o.w*dt}fly=fly.filter(o=>Math.abs(o.x)<900&&o.y>-700);
 for(const p of bits){p.vy-=(p.f?30:900)*dt;if(p.f){p.vy=Math.max(p.vy,-150);p.x+=Math.sin(tT*4+p.r*9)*22*dt}p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.a!==undefined)p.a+=p.w*dt;p.l-=dt*(p.f?.55:1.1)}bits=bits.filter(p=>p.l>0);
 for(const w of words)w.l-=dt*1.15;words=words.filter(w=>w.l>0);
 if(!demo)hud();
 if(endAt>0){endAt-=dt;if(endAt<=0)finish()}}
let last=0;function loop(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!window.__hold){tick(dt);draw(dt)}requestAnimationFrame(loop)}
// ---- 結果 ----
const RANK=[[3300,'免許皆伝'],[2800,'下戸も認める名人'],[2200,'ほろ酔い師範'],[1500,'千鳥足の門下生'],[0,'畳がビールまみれ']];
const rank=t=>RANK.find(r=>t>=r[0])[1];
function finish(){const ok=S.state==='clear',ml=Math.round(S.beer),lastL=sel===LEVELS.length-1;$('#tip').textContent='';let nb=false;
 if(ok){const p=best[mode][sel];if(p===undefined||ml>p){best[mode][sel]=ml;nb=p!==undefined;save()}}
 const all=best[mode].length===LEVELS.length;
 $('#et').textContent=ok?(lastL?rank(total()):'お見事!'):S.state==='topple'?'だるまさんがころんだ':'桃が飲みきった';
 $('#ml').textContent=ok?`残り ${ml} ml`:'';$('#ml').hidden=!ok;
 $('#why').textContent=ok?(all?`全八段の合計 ${total()} ml(4000 ml中)。${nb?'この段の自己最高です。':''}`:nb?'自己最高です。':ml>=470?'ほとんどこぼしていません。':ml>=350?'まん中を速く払うほど、こぼれません。':'だいぶ畳にこぼしました。'):S.state==='topple'?'かたむいた側から払うと、まっすぐに戻せます。':'こぼす前に、手早く抜きましょう。';
 $('#next').textContent=ok?(lastL?(mode?'段を選ぶ':'鬼にいどむ'):`${LEVELS[sel+1].name}へ`):'もう一度';
 $('#again').hidden=!ok;$('#share').hidden=!ok;$('#end').hidden=false;$('#hud').hidden=true}
$('#next').onclick=()=>{ac();if(S.state!=='clear')return start(sel);if(sel<LEVELS.length-1)return start(sel+1);if(!mode){mode=1;save()}title()};
$('#again').onclick=()=>{ac();start(sel)};$('#menu').onclick=()=>title();$('#quit').onclick=()=>title();
$('#snd').onclick=e=>{mute=!mute;e.currentTarget.classList.toggle('off',mute)};
$('#share').onclick=async()=>{const url=location.origin+location.pathname,t=`ハクサイだるま落とし ${mode?'鬼 ':''}${LEVELS[sel].name}クリア。桃のビール、残り ${Math.round(S.beer)} ml`;if(navigator.share)try{return await navigator.share({text:t,url})}catch(e){if(e.name==='AbortError')return}try{{await navigator.clipboard.writeText(t+' '+url);$('#share').textContent='コピーしました';setTimeout(()=>$('#share').textContent='結果を送る',1600)}}catch(e){}};
function menu(){document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.m===mode));$('#dan').innerHTML='';LEVELS.forEach((l,i)=>{const b=document.createElement('button'),v=best[mode][i];b.innerHTML=`${l.name}<small>${v!==undefined?v+' ml':i<=open()?'挑戦':'まだ'}</small>`;b.disabled=i>open();b.setAttribute('aria-pressed',i===sel);b.onclick=()=>{sel=i;start(i,true);menu()};$('#dan').append(b)});$('#go').textContent=best[mode].length?`${LEVELS[sel].name}にいどむ`:'はじめる'}
function title(){pt=null;sel=open();start(sel,true);menu()}
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{mode=+b.dataset.m;save();title()});
$('#go').onclick=()=>{ac();start(sel)};
addEventListener('resize',size);
window.__g={get S(){return S},start,swing,tick,draw,get cam(){return cam}};
title();size();ready.then(()=>{size();requestAnimationFrame(loop)});document.fonts&&document.fonts.load('30px "Yuji Boku"','会心').catch(()=>{});
})();
