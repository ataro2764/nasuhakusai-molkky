'use strict';
const $=q=>document.querySelector(q), app=$('#app'), wait=ms=>new Promise(r=>setTimeout(r,ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const PAGE='https://ataro2764.github.io/nasuhakusai-molkky/omikuji/';
const LEVEL={大吉:0,中吉:0,小吉:1,吉:1,末吉:1,凶:2,大凶:2};

/* ---------- 保存（1日1回） ---------- */
const KEY='nasuhakusai-omikuji';
let mem={};
try{mem=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
mem.recent??=[];mem.knots??=0;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem))}catch{}};
const today=()=>{const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
const drawn=()=>mem.day===today()&&mem.slip;
const rnd=n=>Math.floor(Math.random()*n);
function draw(){
  const pool=KUJI.map((_,i)=>i).filter(i=>!mem.recent.includes(i)), no=pool[rnd(pool.length)], lv=LEVEL[KUJI[no][0]];
  // 運の良し悪しに合わせつつ、項目ごとに少しばらつかせる
  const it=ITEMS.map(()=>{const r=Math.random();const t=r<.68?lv:lv===1?(r<.84?0:2):1;return [t,rnd(3)]});
  Object.assign(mem,{day:today(),slip:{no,it},tied:false,recent:[no,...mem.recent].slice(0,10)});save();
}
const KAN='〇一二三四五六七八九';
const kan=n=>n<10?KAN[n]:(n<20?'':KAN[n/10|0])+'十'+(n%10?KAN[n%10]:'');

/* ---------- 音 ---------- */
let ac,mute=false,noiseBuf;
function audio(){
  if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)();noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{}}
  if(ac&&ac.state!=='running')ac.resume();
}
function env(v,a,d,t){const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(ac.destination);return g}
function hit(f,q,v,d,at=0){if(!ac||mute)return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=noiseBuf;b.type='bandpass';b.frequency.value=f;b.Q.value=q;s.connect(b).connect(env(v,.001,d,t));s.start(t,Math.random()*.5,d+.05)}
function tone(f,v,a,d,at=0,type='sine',to){if(!ac||mute)return;const t=ac.currentTime+at,o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);o.connect(env(v,a,d,t));o.start(t);o.stop(t+a+d+.05)}
const S={
  rattle(p){for(let i=0;i<4;i++)hit(1500+Math.random()*1800,7,.5+.5*p,.035,i*.018+Math.random()*.012)},
  clack(){hit(1900,9,1.4,.07);hit(900,6,1,.09,.09);hit(2300,9,.6,.05,.19)},
  suzu(){for(let k=0;k<7;k++)for(const f of[2310,3190,4470])tone(f*(1+Math.random()*.02),.035,.002,.35,k*.09)},
  taiko(at=0){tone(120,.8,.003,.5,at,'sine',52);hit(300,1,.35,.06,at)},
  sho(){for(const f of[440,493.9,587.3,659.3,880,987.8])tone(f,.028,.7,3,0,'sawtooth')},
  gan(){tone(98,.35,.01,1.6,0,'sawtooth',60);tone(104,.3,.01,1.6,0,'sawtooth',62);this.taiko()},
  paper(){for(let i=0;i<4;i++)hit(4200,1,.16,.10,i*.13)}
};
$('#snd').onclick=e=>{mute=!mute;const b=e.currentTarget;b.classList.toggle('off',mute);b.setAttribute('aria-pressed',!mute);audio()};

/* ---------- 画面 ---------- */
function show(id){for(const s of['home','shake','slip','tie'])$('#'+s).hidden=s!==id;$('#rank').hidden=true;app.classList.toggle('away',id!=='home')}
function peach(p,vis=true){for(const i of $('#peach').children)i.classList.toggle('show',i.dataset.p===p);const s=$('#peach').style;s.opacity=vis?1:0;s.pointerEvents='none'}
function home(){
  show('home');const d=drawn();
  if(d){const r=KUJI[mem.slip.no][0];peach(LEVEL[r]===2?'drink':'happy');
    $('#say').textContent=`今日は${r}でした。次は明日引けます。`;$('#go').textContent=mem.tied?'結んだおみくじを見る':'今日のおみくじを見る'}
  else{peach('idle');$('#say').textContent='2027年の運勢を、1日1回。';$('#go').textContent='おみくじを引く'}
}
$('#go').onclick=()=>{audio();S.suzu();if(drawn())openSlip(false);else startShake()};

/* ---------- 筒を振る ---------- */
let sh=null;
const rig=$('#rig'),stick=$('#stick');
function startShake(){
  motion();show('shake');peach('idle',false);
  $('#hint').innerHTML='筒を振ってください<small>指で上下に動かすか、スマホごと振る</small>';
  stick.firstChild.textContent='';sh={e:0,y:0,vy:0,ty:0,r:0,dir:0,last:null,run:0,out:false,peek:0};
  rig.focus({preventScroll:true});requestAnimationFrame(tick);
}
function jolt(p){ // ひと振り分
  if(!sh||sh.out)return;
  sh.e+=p;sh.r=(Math.random()-.5)*16;sh.peek=1;S.rattle(Math.min(1,sh.e));
  if(navigator.vibrate)try{navigator.vibrate(12)}catch{}
  if(sh.e>=1)drop();
}
function tick(){
  if(!sh)return;const h=app.clientHeight;
  sh.vy+=(sh.ty-sh.y)*.22;sh.vy*=.66;sh.y+=sh.vy;sh.r*=.86;sh.peek*=.93;
  rig.style.transform=`translateY(${sh.y.toFixed(1)}px) rotate(${(sh.r+sh.vy*.12).toFixed(2)}deg)`;
  if(!sh.out)stick.style.transform=`translateY(${(Math.min(1,sh.e)*5+sh.peek*4)/100*h*.6}px)`;
  requestAnimationFrame(tick);
}
const pad=$('#shake');
pad.onpointerdown=e=>{if(!sh||sh.out)return;pad.setPointerCapture(e.pointerId);sh.last=e.clientY;sh.run=0;sh.moved=false;audio()};
pad.onpointermove=e=>{
  if(!sh||sh.out||sh.last===null)return;
  const d=e.clientY-sh.last;sh.last=e.clientY;const m=app.clientHeight*.13;sh.ty=Math.max(-m,Math.min(m,sh.ty+d));
  if(d*sh.run<0){if(Math.abs(sh.run)>28){jolt(.085);sh.moved=true}sh.run=0}
  sh.run+=d;
};
pad.onpointerup=pad.onpointercancel=e=>{if(!sh||sh.last===null)return;const tap=!sh.moved;sh.last=null;if(!sh.out){sh.ty=0;if(tap&&e.type==='pointerup'){sh.vy-=30;jolt(.07)}}};
rig.onkeydown=e=>{if(sh&&!sh.out&&[' ','Enter','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();sh.vy+=e.key==='ArrowDown'?30:-30;jolt(.09)}};
let motionOn=false,lastJ=0,prev=0;
function motion(){
  if(motionOn||!window.DeviceMotionEvent)return;motionOn=true;
  const on=()=>addEventListener('devicemotion',e=>{
    const a=e.acceleration;if(!sh||sh.out||!a||a.y===null)return;
    const v=Math.abs(a.y)>Math.abs(a.x)?a.y:a.x, t=performance.now();
    if(Math.abs(v)>9&&v*prev<=0&&t-lastJ>90){prev=v;lastJ=t;sh.vy+=v>0?-26:26;audio();jolt(.08)}
  });
  if(DeviceMotionEvent.requestPermission)DeviceMotionEvent.requestPermission().then(r=>r==='granted'&&on()).catch(()=>{});else on();
}
async function drop(){
  sh.out=true;sh.ty=0;draw();const no=mem.slip.no+1;
  fontsReady();
  stick.firstChild.textContent=kan(no);
  const h=rig.clientHeight;
  $('#hint').textContent='';
  const a=stick.animate([{transform:stick.style.transform},{transform:`translateY(${h*.325}px)`,offset:.72,easing:'ease-out'},{transform:`translateY(${h*.305}px)`,offset:.86},{transform:`translateY(${h*.318}px)`}],{duration:520,easing:'cubic-bezier(.5,0,.9,.6)',fill:'forwards'});
  await wait(330);S.clack();$('#hint').textContent=`第${kan(no)}番`;
  await wait(1500);
  sh=null;await reveal();a.cancel();stick.style.transform='';
}
async function reveal(){
  const r=KUJI[mem.slip.no][0],bad=LEVEL[r]===2,k=$('#rank');
  show('');peach('drink');k.className=bad?'bad':'';k.textContent='';
  for(let i=0;i<3;i++)S.taiko(i*.42);
  await wait(1450);
  peach(bad?'katsu':'happy');k.hidden=false;k.textContent=r;
  k.animate([{transform:'scale(2.4)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'});
  if(bad)S.gan();else{S.taiko();S.sho();S.suzu()}
  if(!bad)confetti(r==='大吉'?70:22);
  await wait(1900);openSlip(true);
}
function confetti(n){
  if(calm)return;
  for(let i=0;i<n;i++){const e=document.createElement('i');e.className='fx';e.style.left=Math.random()*100+'%';e.style.background=['#e8b040','#d8322c','#fff','#f4a7b4'][i%4];app.append(e);
    const h=app.clientHeight*1.1,x=(Math.random()-.5)*160;
    e.animate([{transform:'translate(0,0)'},{transform:`translate(${x}px,${h}px) rotate3d(1,.6,.2,${900+Math.random()*900}deg)`}],{duration:2400+Math.random()*2200,delay:Math.random()*900,easing:'cubic-bezier(.3,.3,.7,1)'}).onfinish=()=>e.remove()}
}

/* ---------- おみくじの紙（canvasに縦書き） ---------- */
const BR='"Yuji Boku","Hiragino Mincho ProN","Noto Serif JP",serif',BD='"Zen Old Mincho","Hiragino Mincho ProN","Noto Serif JP",serif';
let fontP;
function fontsReady(){
  if(!fontP){const all=[...new Set(JSON.stringify([KUJI,ITEMS])+'茄子白菜神社令和九年御神籤第番開運の一皿〇十')].join('');
    const p=document.fonts?Promise.all([document.fonts.load('400 40px "Yuji Boku"',all),document.fonts.load('700 40px "Zen Old Mincho"',all)]).catch(()=>{}):Promise.resolve();
    fontP=Promise.race([p,wait(6000)])}
  return fontP;
}
const HEAD='、。」っゃゅょー';
function wrap(s,n){const o=[];let c='';for(const ch of s){if([...c].length>=n&&!HEAD.includes(ch)){o.push(c);c=''}c+=ch}if(c)o.push(c);return o}
function halve(s){ // 11字以上は意味の切れ目で2行に
  const a=[...s];if(a.length<=10)return [s];
  let b=0,bs=1e9;for(let i=3;i<a.length-1;i++){const p=a[i-1];if(HEAD.includes(a[i])||i>10||a.length-i>10)continue;
    const c=Math.abs(i-a.length/2)+(p==='、'?-6:'をにがのはでともりば'.includes(p)?-1.5:0);if(c<bs){bs=c;b=i}}
  return [a.slice(0,b).join(''),a.slice(b).join('')]}
function vline(g,s,x,y,z,p=1.04){
  g.textAlign='center';g.textBaseline='middle';
  for(const ch of s){const cy=y+z/2;
    if('、。'.includes(ch))g.fillText(ch,x+z*.62,cy-z*.58);
    else if('っゃゅょッャュョァィゥェォ'.includes(ch))g.fillText(ch,x+z*.1,cy-z*.1);
    else if('ー〜「」（）'.includes(ch)){g.save();g.translate(x,cy);g.rotate(Math.PI/2);g.fillText(ch,0,0);g.restore()}
    else g.fillText(ch,x,cy);
    y+=z*p}
  return y;
}
const W=1080,H=1720;let shot=null;
async function paint(){
  const {no,it}=mem.slip,id=JSON.stringify(mem.slip);if(shot&&shot.id===id)return shot;
  await fontsReady();
  const [rank,ku,sum,dish]=KUJI[no],c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const RED='#a81e12',INK='#221713';
  g.fillStyle='#fbf5e6';g.fillRect(0,0,W,H);
  // 和紙の繊維
  let s=no*97+13;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  g.lineWidth=1.4;for(let i=0;i<420;i++){const x=R()*W,y=R()*H,a=R()*6.28,l=14+R()*46;g.strokeStyle=R()<.5?'#e9dcbd88':'#ffffffcc';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*Math.cos(a),y+l*Math.sin(a),x+l*1.5*Math.cos(a+.7),y+l*1.5*Math.sin(a+.7));g.stroke()}
  g.strokeStyle=RED;g.lineWidth=7;g.strokeRect(30,30,W-60,H-60);g.lineWidth=2;g.strokeRect(43,43,W-86,H-86);
  // 見出し
  g.fillStyle=RED;g.fillRect(43,43,W-86,150);g.fillStyle='#fbf5e6';g.textAlign='center';g.textBaseline='middle';g.font=`400 92px ${BR}`;g.fillText('茄子白菜神社',W/2,120);
  g.fillStyle=INK;g.font=`400 50px ${BR}`;g.fillText(`令和九年　御神籤　第${kan(no+1)}番`,W/2,246);
  g.fillStyle=RED;g.fillRect(43,298,W-86,2);
  // 句・運勢・総評
  g.fillStyle=INK;g.font=`400 60px ${BR}`;ku.forEach((l,i)=>vline(g,l,968-i*84,338+i*62,60,1.06));
  g.fillStyle=RED;const n=[...rank].length,z=n===1?300:232;g.font=`400 ${z}px ${BR}`;vline(g,rank,555,n===1?455:350,z,1.02);
  g.fillStyle=INK;g.font=`700 41px ${BD}`;wrap(sum,13).forEach((l,i)=>vline(g,l,374-i*66,344,41,1.06));
  g.fillStyle=RED;g.fillRect(43,930,W-86,2);
  // 九つの項目
  const cw=(W-86)/9;
  ITEMS.forEach(([h,t],i)=>{const x=W-43-cw*(i+.5);
    if(i){g.fillStyle='#a81e1255';g.fillRect(x+cw/2,932,1.5,632)}
    g.fillStyle=RED;g.font=`400 52px ${BR}`;vline(g,h,x,h.length===1?978:952,52);
    const L=halve(t[it[i][0]][it[i][1]]);g.fillStyle=INK;g.font=`700 42px ${BD}`;
    L.forEach((l,j)=>vline(g,l,x+(L.length===1?0:24-j*48),1084,42,1.06));});
  g.fillStyle=RED;g.fillRect(43,1564,W-86,2);
  g.font=`400 44px ${BR}`;g.textAlign='left';g.fillText('開運の一皿',84,1622);g.fillStyle=INK;g.font=`400 58px ${BR}`;g.textAlign='right';g.fillText(dish,W-84,1621,640);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  if(shot)URL.revokeObjectURL(shot.url);
  return shot={id,blob,url:URL.createObjectURL(blob)};
}
function alt(){const {no,it}=mem.slip,k=KUJI[no];return `第${no+1}番 ${k[0]}。${k[1].join(' ')}。${k[2]} `+ITEMS.map(([h,t],i)=>`${h}：${t[it[i][0]][it[i][1]]}`).join('。')+`。開運の一皿：${k[3]}`}
async function openSlip(anim){
  const s=await paint(),p=$('#paper');p.textContent='';
  const im=new Image();im.src=s.url;im.alt=alt();try{await im.decode()}catch{}
  show('slip');peach('idle',false);$('#tieb').textContent=mem.tied?'ハクサイを見る':'ハクサイに結ぶ';$('#share').disabled=false;
  if(!anim||calm){p.append(im);return}
  S.paper();
  const an=[];for(let i=0;i<4;i++){const f=document.createElement('i');f.style.cssText=`top:${i*25}%;background-image:url(${s.url});background-position:0 ${i*100/3}%`;p.append(f);
    an.push(f.animate([{transform:`rotateX(${i?-100:-88}deg)`,filter:'brightness(.6)'},{transform:'none',filter:'none'}],{duration:260,delay:i*170,fill:'backwards',easing:'ease-out'}).finished)}
  await Promise.all(an).catch(()=>{});p.textContent='';p.append(im);
}
$('#close').onclick=home;
$('#share').onclick=async()=>{
  const s=shot,k=KUJI[mem.slip.no];if(!s)return;
  const f=new File([s.blob],'omikuji2027.png',{type:'image/png'}),text=`ナスハクサイ神社のおみくじ、2027年は「${k[0]}」でした。\n${PAGE}`;
  try{
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text});return}
  }catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=s.url;a.download=f.name;a.click();$('#share').textContent='画像を保存しました';setTimeout(()=>$('#share').textContent='画像で送る',2500);
};

/* ---------- ハクサイに結ぶ ---------- */
const spot=i=>{ // しめ縄から葉の上へ、らせん状に増えていく
  const row=(i/5|0)%4,c=(i*2)%5;return [27+c*11.5+(row%2)*4,[69,55,42,29][row]+(c%2)*3.5+(i/20|0)*4]};
function knot(i){const e=new Image();e.src='img/knot.webp';e.alt='';e.className='k';const [x,y]=spot(i);e.style.left=x+'%';e.style.top=y+'%';e.style.rotate=((i*47)%30-15)+'deg';return e}
$('#tieb').onclick=async()=>{
  audio();const neu=!mem.tied,bad=LEVEL[KUJI[mem.slip.no][0]]===2,t=$('#tree');
  if(neu){$('#tieb').disabled=true;S.paper();
    if(!calm)await $('#paper').animate([{transform:'none'},{transform:'scale(1,.05)',offset:.55},{transform:'scale(.22,.05) rotate(25deg)'}],{duration:620,easing:'ease-in'}).finished;
    $('#tieb').disabled=false;mem.tied=true;mem.knots++;save()}
  t.querySelectorAll('.k').forEach(e=>e.remove());show('tie');peach('idle',false);
  const from=Math.max(0,mem.knots-40);
  for(let i=from;i<mem.knots;i++)t.append(knot(i));
  $('#say2').textContent=bad?`${KUJI[mem.slip.no][0]}はハクサイが引き受けました。もう安心です。`:'良い運が、葉の芯まで届きますように。';
  if(neu){const e=t.lastElementChild;e.animate([{transform:'translateY(60cqh) scale(2.2) rotate(-40deg)'},{transform:'scale(1.25)',offset:.75},{transform:'none'}],{duration:760,easing:'cubic-bezier(.2,.7,.3,1)'});setTimeout(()=>S.suzu(),600)}
};
$('#tieok').onclick=home;

document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('#home').hidden)home()});
home();setTimeout(fontsReady,800);
