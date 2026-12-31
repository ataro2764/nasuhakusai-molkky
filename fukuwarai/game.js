'use strict';
/* ビール桃の福笑い。座標は「顔の単位」(桃の半径がほぼ1)。画面は横720の世界座標 */
const META={"base":[2.094,2.318,0.008,-0.139],"brow0":[0.522,0.182,0.0,-0.019],"brow1":[0.584,0.284,-0.001,0.01],"brow2":[0.87,0.226,-0.01,-0.015],"brow3":[0.264,0.184,0.001,0.0],"eye0":[0.384,0.474,0.001,0.0],"eye1":[0.494,0.44,0.0,0.009],"eye2":[0.542,0.302,0.0,-0.01],"eye3":[0.682,0.73,0.0,-0.062],"eye4":[0.464,0.466,0.001,0.0],"eye5":[0.446,0.408,-0.01,-0.001],"mouth0":[0.614,0.218,0.0,0.03],"mouth1":[0.722,0.484,0.0,0.051],"mouth2":[0.78,0.378,0.001,0.008],"mouth3":[0.37,0.362,0.0,-0.012],"mouth4":[0.622,0.442,0.0,0.1],"mouth5":[0.722,0.334,0.0,0.0],"mugp":[0.786,0.896,0.021,0.0],"nose0":[0.462,0.324,0.0,-0.019],"nose1":[0.404,0.756,0.001,-0.047],"nose2":[0.484,0.366,-0.001,0.0],"top0":[1.002,0.568,0.375,0.128],"top2":[1.0,0.742,0.028,-0.009],"top1":[1.114,0.92,0,0]};
// 種類ごとの絵、正しい位置、手ざわりの言葉
const KINDS={
 browL:{name:'左のまゆ',img:['brow0','brow1','brow2','brow3'],x:-.32,y:-.50,feel:'もさっ'},
 browR:{name:'右のまゆ',pair:'browL',x:.32,y:-.50,feel:'もさっ'},
 eyeL:{name:'左の目',img:['eye0','eye1','eye2','eye3','eye4','eye5'],x:-.32,y:-.14,feel:'ぷにっ'},
 eyeR:{name:'右の目',pair:'eyeL',x:.32,y:-.14,feel:'ぷにっ'},
 nose:{name:'鼻',img:['nose0','nose1','nose2'],x:0,y:.17,feel:'こりっ'},
 mouth:{name:'口',img:['mouth0','mouth1','mouth2','mouth3','mouth4','mouth5'],x:0,y:.55,feel:'むにっ'},
 top:{name:'頭のかざり',img:['top0','top1','top2'],x:0,y:-1.08,feel:'ふさっ'},
 mug:{name:'ビール',img:['mugp'],x:.60,y:.72,feel:'ひやっ'}};
const ORDER=['browL','browR','eyeL','eyeR','nose','mouth'];
const S0=232;
const $=id=>document.getElementById(id), app=$('app'), cv=$('c'), cx=cv.getContext('2d');
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>1-(1-clamp(t))**3, inout=t=>(t=clamp(t))<.5?4*t*t*t:1-(-2*t+2)**3/2;
const back=t=>{t=clamp(t);return 1+2.7*(t-1)**3+1.7*(t-1)**2};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- 音 ---------- */
let ac,out,rubG,muted=false;
function audio(){
  if(ac){ac.resume();return}
  const A=window.AudioContext||window.webkitAudioContext; if(!A)return;
  ac=new A(); out=ac.createGain(); out.gain.value=muted?0:.8; out.connect(ac.destination);
  const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  audio.noise=n; const s=ac.createBufferSource(); s.buffer=n; s.loop=true; const f=ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=2600; f.Q.value=.8;
  rubG=ac.createGain(); rubG.gain.value=0; s.connect(f).connect(rubG).connect(out); s.start(); audio.f=f;
}
function tone(f0,f1,d,v=.3,type='sine',at=0){ if(!ac)return; const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(g).connect(out); o.start(t); o.stop(t+d+.02)}
function hiss(d,v,fr,q=1,at=0){ if(!ac)return; const t=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(); s.buffer=audio.noise; f.type='bandpass'; f.frequency.value=fr; f.Q.value=q; g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+d); s.connect(f).connect(g).connect(out); s.start(t,Math.random()); s.stop(t+d)}
const sfx={
  don:(v=.8,at=0)=>{tone(120,48,.35,v,'sine',at);hiss(.06,v*.5,400,1,at)},
  pon:()=>{tone(340,620,.10,.45);tone(620,430,.22,.35,'sine',.1)},
  peta:()=>{hiss(.07,.7,900,.8);tone(240,130,.10,.4)},
  cloth:()=>{hiss(.45,.5,1400,.5)},
  pick:()=>tone(520,760,.08,.18,'triangle'),
  touch:()=>tone(190,150,.07,.35,'triangle'),
  jan:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f*.998,.9,.16,'triangle',i*.05));hiss(.9,.25,7000,.6);sfx.don(.9)},
  boyon:()=>{for(let i=0;i<5;i++)tone(180+70*(i%2),260-60*(i%2),.12,.28/(1+i*.4),'triangle',i*.11)},
  burp:()=>{for(let i=0;i<14;i++)tone(95+rnd(30),70,.05,.35,'sawtooth',i*.034)}};
function rub(v,on){ if(!rubG)return; rubG.gain.setTargetAtTime(v,ac.currentTime,.03); audio.f.frequency.setTargetAtTime(on?1500:4200,ac.currentTime,.03)}
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
function speak(s){ try{ if(muted||!window.speechSynthesis)return; speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(s); u.lang='ja-JP'; u.rate=1.05; speechSynthesis.speak(u)}catch(e){}}

/* ---------- 絵 ---------- */
const IM={},SH={};
const load=n=>new Promise((ok,ng)=>{const i=new Image();i.onload=()=>{IM[n]=i;ok()};i.onerror=ng;i.src=`img/${n}.webp`});
function shade(n){ // ぼかした影を先に作っておく
  const i=IM[n],k=.4,p=24,c=document.createElement('canvas'); c.width=i.width*k+p*2; c.height=i.height*k+p*2; const x=c.getContext('2d');
  x.shadowColor='#2a1204'; x.shadowBlur=11; x.shadowOffsetX=5000; x.drawImage(i,p-5000,p,i.width*k,i.height*k); SH[n]={c,k,p}}
function drawImg(g,n,s,sh=0){ const m=META[n],w=m[0]*s,h=m[1]*s,x=m[2]*s-w/2,y=m[3]*s-h/2;
  if(sh){const q=SH[n],r=w/(IM[n].width*q.k); g.drawImage(q.c,x-q.p*r,y-q.p*r,q.c.width*r,q.c.height*r)} else g.drawImage(IM[n],x,y,w,h)}
function drawPart(g,p,s,o={}){
  const {lift=.03,alpha=1,mx=1,my=1,dr=0,dy=0}=o;
  for(const sh of [1,0]){ g.save(); g.globalAlpha=alpha*(sh?.42:1);
    const c=Math.cos(-(o.rot||0)),q=Math.sin(-(o.rot||0)),lx=lift*.5*s,ly=lift*s;
    g.translate(p.x*s+(sh?lx*c-ly*q:0),(p.y+dy)*s+(sh?lx*q+ly*c:0)); g.rotate(p.r+dr); g.scale((p.flip?-1:1)*mx,my); drawImg(g,p.img,s,sh); g.restore(); }
}
/* 顔ぜんたい。alive>0 で生きて動く */
function drawFace(g,parts,x,y,s,r,time=0,alive=0){
  const b=alive*(calm?0:1), sq=1+.018*b*Math.sin(time*4.2);
  g.save(); g.translate(x,y+s); g.rotate(r+b*.035*Math.sin(time*2.1)); g.scale(1/sq,sq); g.translate(0,-s);
  g.save(); g.globalAlpha=.4; g.translate(.04*s,.07*s); drawImg(g,'base',s,1); g.restore(); drawImg(g,'base',s);
  for(const p of parts){ const o={rot:r,lift:.028};
    if(b){ const k=p.k;
      if(k[0]==='e'){const c=(time+(k==='eyeR'?.04:0))%2.7; o.my=c<.16?1-.88*Math.sin(c/.16*Math.PI):1}
      else if(k[0]==='b')o.dy=-.045*Math.max(0,Math.sin(time*3.1))*b;
      else if(k==='mouth'){o.my=1+.13*Math.sin(time*7)*b;o.mx=1-.06*Math.sin(time*7)*b}
      else if(k==='nose'){o.mx=1+.07*Math.max(0,Math.sin(time*5.3))*b}
      else if(k==='top')o.dr=.09*Math.sin(time*2.6+1)*b;
      else {const c=time%3.4;o.dr=(c<1.2?-.34*Math.sin(c/1.2*Math.PI):.03*Math.sin(time*4))*b}}
    drawPart(g,p,s,o)}
  g.restore();
}

/* ---------- 点数と名前 ---------- */
function ideal(p){const k=KINDS[p.k];return{x:k.x,y:k.y}}
function partScore(p){const i=ideal(p),d=Math.hypot(p.x-i.x,p.y-i.y);return Math.exp(-((d/.42)**2))*(.5+.5*clamp((Math.cos(p.r)-.55)/.42))}
function judge(parts){
  const P={};parts.forEach(p=>P[p.k]=p); const score=Math.round(100*parts.reduce((a,p)=>a+partScore(p),0)/parts.length);
  const L=[],add=(w,n,t)=>L.push({w,n,t}), D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const {eyeL,eyeR,mouth,nose,mug,top,browL,browR}=P, ey=(eyeL.y+eyeR.y)/2, gap=eyeR.x-eyeL.x;
  for(const p of parts) if(p.k!=='mug'&&p.k!=='top'&&Math.hypot(p.x/1.04,p.y/.97)>1.02) add(92+Math.min(6,Math.hypot(p.x,p.y)),`${KINDS[p.k].name}が家出した桃`,`${KINDS[p.k].name}は実家に帰りました。`);
  if(mouth.y<ey-.1)add(90,'さかさま桃','ビールを飲むと頭から出ます。');
  if(gap<-.12)add(86,'右と左がわからない桃','道案内は頼まないほうがいいです。');
  else if(gap<.34)add(78,'寄り目すぎる桃','自分の鼻しか見えていません。');
  else if(gap>1.02)add(78,'視野が広すぎる桃','真後ろのビールにも気づきます。');
  if(Math.abs(eyeL.y-eyeR.y)>.34)add(74,'二階建ての目の桃','上の目で空を、下の目でつまみを見ています。');
  if(nose.y>mouth.y)add(76,'鼻であいさつする桃','口は鼻の上にあります。');
  if(browL.y>eyeL.y+.08||browR.y>eyeR.y+.08)add(66,'まゆ毛がヒゲの桃','本人はおしゃれのつもりです。');
  for(const e of [eyeL,eyeR]) if(D(mug,e)<.36)add(80,'ビールしか見えない桃','目の前がビールです。本望です。');
  if(D(mug,mouth)<.42)add(60,'もう飲んでる桃','写真を撮る前に飲みはじめました。');
  if(mug.y<-.6)add(82,'ビールをかぶった桃','祝勝会にはまだ早いです。');
  if(Math.hypot(mug.x,mug.y)>1.5)add(72,'禁酒中の桃','ビールが遠くへ行ってしまいました。');
  if(top.y>-.45&&Math.hypot(top.x,top.y)<1)add(84,{top0:'顔から芽が出た桃',top1:'顔からハクサイが生えた桃',top2:'顔にみかんをのせた桃'}[top.img],'春には収穫できそうです。');
  if(Math.abs(mouth.r)>.55)add(56,'口が曲がった桃','言いたいことがあるようです。');
  if(Math.abs(nose.x)>.42)add(54,'鼻がよそ見する桃','となりの晩ごはんを嗅いでいます。');
  if(nose.img==='nose1'&&score>55)add(40,'ナス鼻の桃','縁起のいい鼻をしています。');
  if(score>=88)add(99,'国宝級の美桃','見えていましたか？');
  else if(score>=74)add(70,'お見合い写真の桃','正月の親戚にも自慢できます。');
  add(30,score>=50?'わりとふつうの桃':'だれだか思い出せない桃',score>=50?'近所で見かけた気がします。':'免許証の更新で止められました。');
  L.sort((a,b)=>b.w-a.w); return{score,name:L[0].n,text:L[0].t+(L[1]&&L[1].w>50&&L[1].w<99&&L[0].w<99?`しかも、${L[1].n.replace(/の?桃$/,'')}。`:'')};
}

/* ---------- 進行 ---------- */
let W=720,H=1300,dpr=1,scale=1,TR=1000; // TR=盆の上端
let st='title',ts=0,now=0,mode='cloth',nP=1,cur=0,players=[],parts=[],queue=[],held=null,swing=0,peeks=1,peekT=-9,cloth=0,pull=0,feel='',feelT=-9,drop=null,dust=[],hinted=false;
const face={x:360,y:500,s:200,r:0,tx:360,ty:500,ts:200,tr:0};
const go=s=>{st=s;ts=now};
const T=()=>now-ts;
function fit(top,bottom,max=S0){ const t=top*W/app.clientWidth,b=bottom*W/app.clientWidth,s=Math.min(max,(b-t)/2.75); face.ts=s; face.tx=W/2; face.ty=t+(b-t-2.75*s)/2+1.62*s; face.tr=0 }
const rectOf=e=>{const r=e.getBoundingClientRect(),a=app.getBoundingClientRect();return{t:r.top-a.top,b:r.bottom-a.top}};
function layout(){
  dpr=Math.min(2.5,devicePixelRatio||1); const w=app.clientWidth,h=app.clientHeight; cv.width=w*dpr; cv.height=h*dpr; H=W*h/w; scale=cv.width/W; TR=H-272;
  place()}
function place(){
  if(st==='title')fit(rectOf($('ttl')).b-6,rectOf($('title')).t-8);
  else if(st==='result')fit(rectOf($('hud')).b,rectOf($('result')).t-8,250);
  else fit(rectOf($('hud')).b||60,TR*app.clientWidth/W)}
function deal(){ // この回のパーツを選ぶ
  const v={browL:pick(KINDS.browL.img),eyeL:pick(KINDS.eyeL.img),nose:pick(KINDS.nose.img),mouth:pick(KINDS.mouth.img),top:pick(KINDS.top.img),mug:'mugp'};
  v.browR=rnd()<.6?v.browL:pick(KINDS.browL.img); v.eyeR=rnd()<.5?v.eyeL:pick(KINDS.eyeL.img);
  return[...ORDER,'top','mug'].map(k=>({k,img:v[k],flip:k.endsWith('R'),x:KINDS[k].x,y:KINDS[k].y,r:0}))}
const messy=a=>a.map(p=>({...p,x:p.x+rnd(-.5,.5)*(p.k==='mug'?.6:1),y:clamp(p.y+rnd(-.5,.5)*(p.k==='top'?.3:1),-1.15,.85),r:rnd(-.8,.8)}));

let demo={a:[],b:[],t:0};
function newDemo(){demo.a=demo.b.length?demo.b.map((p,i)=>({...p})):deal();demo.b=messy(deal());demo.t=now}
function show(...ids){for(const i of ['ttl','title','hud','result','gal','pass'])$(i).hidden=!ids.includes(i)}
function toTitle(){show('ttl','title');go('title');cloth=0;pull=0;demo.b=[];newDemo();place()}
function begin(){
  audio();sfx.don();mode=document.querySelector('[name=m]:checked').value;nP=+document.querySelector('[name=n]:checked').value;players=[];cur=0;
  nP>1||mode==='eyes'?passScreen():turn()}
function passScreen(){
  go('pass');show('pass');$('ph').textContent=nP>1?`${cur+1}人め`:'目をつぶる福笑い';
  $('pp').textContent=mode==='eyes'?'顔を見て覚えたら、目をつぶって画面をさわります。まわりの人は「もっと右！」と声で教えてあげてください。':cur?`${cur+1}人めの人にスマホを渡してください。`:'1人めの人がスマホを持ってください。'}
function turn(){
  show('hud');$('who').textContent=nP>1?`${cur+1}人め`:'覚えて！';$('peek').hidden=true;
  parts=deal();queue=[];held=null;cloth=0;pull=0;peeks=1;drop=null;swing=0;go('look');place();sfx.pon();
  if(mode==='eyes')speak('顔をよく見て、おぼえてください')}
function startPlace(){
  const mid=ORDER.slice().sort(()=>rnd()-.5); const by={};parts.forEach(p=>by[p.k]=p);
  queue=[...mid,'top','mug'].map(k=>by[k]);parts=[];
  if(mode==='cloth'){ // 桃は布の下でこっそり動く
    let a,b;do{a=rnd(-1,1);b=rnd(-1,1)}while(Math.hypot(a,b)<.55); face.tx=W/2+a*88;face.ty+=b*Math.min(95,(TR-face.ts*2.75)*.35+30);face.tr=rnd(-.24,.24);$('peek').hidden=false;$('peek').disabled=false;$('peek').textContent='チラ見 あと1回'}
  go('place');announce()}
function announce(){ swing=rnd(6); if(nP===1)$('who').textContent=`あと${queue.length}つ`; const n=KINDS[queue[0].k].name; $('live').textContent=`次は${n}`; if(mode==='eyes')speak((parts.length?'つぎは、':'目をつぶって。はじめは、')+n)}
function reveal(){held=null;rub(0);$('peek').hidden=true;$('who').textContent=nP>1?`${cur+1}人め`:'いざ！';go('drum');if(mode==='eyes'){speak('できあがり！目をあけて！')}for(let i=0;i<13;i++)sfx.don(.25+i*.035,1.5*(1-(1-i/13)**1.6));}
function finish(){
  const j=judge(parts);players[cur]={parts,...j};show('hud','result');$('who').textContent=nP>1?`${cur+1}人め`:'完成';$('peek').hidden=true;
  $('rname').textContent=j.name;$('rtext').textContent=j.text;$('next').textContent=nP>1?(cur<nP-1?'次の人へ':'みんなの桃'):'もう一回';$('back').hidden=nP>1;
  go('result');place();sfx.boyon();setTimeout(()=>{if(st==='result'){sfx.burp()}},2300)}
function next(){ if(nP===1)return turnOrPass(); if(cur<nP-1){cur++;passScreen()}else gallery()}
function turnOrPass(){players=[];cur=0;mode==='eyes'||nP>1?passScreen():turn()}
function awards(){const hi=Math.max(...players.map(p=>p.score)),lo=Math.min(...players.map(p=>p.score));players.forEach(p=>p.award=hi===lo?'仲よし賞':p.score===hi?'美桃賞':p.score===lo?'大笑い賞':'味がある賞')}
function gallery(){awards();show('gal');go('gallery');sfx.jan()}

/* ---------- 指 ---------- */
const pt=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*W/r.width}};
const toFace=(x,y)=>{const a=x-face.x,b=y-face.y,c=Math.cos(-face.r),s=Math.sin(-face.r);return{x:(a*c-b*s)/face.s,y:(a*s+b*c)/face.s}};
const angle=()=>.95*Math.sin(swing*(1.9+.13*parts.length));
cv.addEventListener('pointerdown',e=>{
  if(st!=='place'||held||drop||T()<.35)return; const p=pt(e); if(mode==='cloth'&&p.y<TR-10)return;
  e.preventDefault();audio();cv.setPointerCapture(e.pointerId);held={id:e.pointerId,p:queue[0],r:angle(),x:p.x,y:p.y,sx:W/2,sy:TR+136,t:now,moved:p.y<TR};sfx.pick();buzz(12)});
cv.addEventListener('pointermove',e=>{
  if(!held||e.pointerId!==held.id)return; const p=pt(e),v=Math.hypot(p.x-held.x,p.y-held.y);held.x=clamp(p.x,20,W-20);held.y=clamp(p.y,70,H);
  if(held.y<TR-10)held.moved=true; sense(v)});
function sense(v){
  if(held.y>TR-10){feel='';rub(0);return}
  const f=toFace(held.x,held.y),on=Math.hypot(f.x/1.04,f.y/.97)<1&&f.y>-.86; let w='スカッ';
  if(on)w=f.y<-.62?'ゴツゴツ':'すべすべ';
  for(const p of parts)if(Math.hypot(p.x-f.x,p.y-f.y)<.21)w=KINDS[p.k].feel;
  if(w!==feel){feel=w;feelT=now;if(w!=='スカッ'){buzz(w==='すべすべ'?18:[14,30,14]);sfx.touch()}}
  rub(Math.min(.22,v*.012)*(on?1:.18),on);clearTimeout(sense.t);sense.t=setTimeout(()=>rub(0),90)}
function up(e){
  if(!held||e.pointerId!==held.id)return; const h=held;held=null;feel='';rub(0);
  if(e.type==='pointercancel'||h.y>TR-10||now-h.t<.12){swing=Math.asin(clamp(h.r/.95,-1,1))/(1.9+.13*parts.length);return}
  const f=toFace(h.x,h.y);parts.push({...h.p,x:f.x,y:f.y,r:h.r-face.r});queue.shift();drop={p:h.p,x:h.x,y:h.y,r:h.r,t:now};sfx.peta();buzz(30);hinted=true;
  setTimeout(()=>{drop=null;if(st!=='place')return;queue.length?announce():reveal()},queue.length?380:650)}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
app.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- 描画 ---------- */
function txt(g,s,x,y,size,col,font='"Yuji Boku"',al='center',w=400){g.font=`${w} ${size}px ${font},"Hiragino Mincho ProN","Noto Serif JP",serif`;g.textAlign=al;g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y)}
function sheet(g,x,y,w,h){g.save();g.shadowColor='#0007';g.shadowBlur=22*scale;g.shadowOffsetY=6*scale;const k=Math.max(w/IM.washi.width,h/IM.washi.height),sw=w/k,sh=h/k;g.drawImage(IM.washi,0,0,sw,sh,x,y,w,h);g.restore()}
function board(g){g.drawImage(IM.tatami,0,0,W,Math.max(H,W*IM.tatami.height/IM.tatami.width));const t=st==='title'?16:74;sheet(g,22,t,W-44,(st==='title'||st==='result'?H:TR-16)-t)}
function drawTray(g){
  const o=inout(st==='place'?T()/.35:st==='drum'?1-T()/.4:0); if(o<=0)return; const y=TR+(1-o)*300; g.save();g.shadowColor='#0008';g.shadowBlur=18*scale;g.shadowOffsetY=5*scale;g.drawImage(IM.tray,6,y+4,708,256);g.restore();
  const q=queue[0]; if(!q||drop)return; const m=META[q.img],s=Math.min(S0*.95,190/Math.max(m[1],m[0]*.75));
  txt(g,KINDS[q.k].name,64,y+66,42,'#ffe9c4','"Yuji Boku"','left');
  if(!held){g.save();g.translate(W/2+30,y+140);const r=angle();drawPart(g,{img:q.img,flip:q.flip,x:-m[2]*(q.flip?-1:1)*Math.cos(r)+m[3]*Math.sin(r),y:-m[2]*(q.flip?-1:1)*Math.sin(r)-m[3]*Math.cos(r),r},s,{lift:.05});g.restore();
    if(!hinted){const k=(now%1.6)/1.6,a=Math.sin(k*Math.PI);g.globalAlpha=a;txt(g,'↑',W-100,y+128-k*40,64,'#ffe9c4');g.globalAlpha=1;txt(g,'持って布の上へ',W-62,y+206,25,'#ffe9c4','"Zen Old Mincho"','right',700)}}
}
function drawCloth(g){
  if(cloth<=0||pull>=1)return; const h=Math.max(TR+34,W*IM.cloth.height/IM.cloth.width*.8),w=W+60; let y=lerp(-h-60,TR+20-h,back(cloth)),x=-30,r=0;
  const pk=now-peekT; if(pk<.95){const k=pk<.25?ease(pk/.25):pk<.62?1:1-inout((pk-.62)/.33);y-=k*(TR+30)}
  if(st==='drum'&&!calm){x+=Math.sin(now*70)*4*clamp(T()/1.5);y+=Math.cos(now*83)*3*clamp(T()/1.5)}
  if(pull>0){const k=pull*pull;y-=k*(h+260);x+=k*260;r=k*.5}
  g.save();g.translate(x+w/2,y+h/2);g.rotate(r);g.shadowColor='#0009';g.shadowBlur=26*scale;g.shadowOffsetY=9*scale;g.drawImage(IM.cloth,0,IM.cloth.height*(1-Math.min(1,h/(w*IM.cloth.height/IM.cloth.width))),IM.cloth.width,IM.cloth.height*Math.min(1,h/(w*IM.cloth.height/IM.cloth.width)),-w/2,-h/2,w,h);g.restore()}
function frame(ms){
  const t=ms/1000,dt=Math.min(.05,t-now||0);now=t;swing+=dt; const g=cx,k=1-Math.exp(-dt*7);
  const hold=st==='drum'||(st==='show'&&T()<.9); if(!hold)for(const q of 'xysr')face[q]+=(face['t'+q]-face[q])*k;
  if(st==='look'){ if(T()>3.4){ if(mode==='cloth'){cloth=Math.min(1,cloth+dt/.6);if(!turn.c){turn.c=1;sfx.cloth()} if(cloth>=1){turn.c=0;startPlace()}} else startPlace()}}
  if(st==='drum'&&T()>1.75){go('show');sfx.jan();sfx.cloth();buzz([40,40,120]);if(!calm)for(let i=0;i<46;i++)dust.push({x:W/2+rnd(-60,60),y:face.y+rnd(-60,60),a:rnd(-6,6),v:rnd(-9,9),vx:rnd(-420,420),vy:rnd(-760,-160),c:pick(['#b3201b','#fbf3e0','#d9a62e','#1c2f63']),t:now})}
  if(st==='show'){pull=mode==='cloth'?clamp(T()/.55):1;if(T()>1.7){cloth=0;finish()}}
  g.setTransform(scale,0,0,scale,0,0);
  if(st==='gallery'){drawGallery(g,W,rectOf($('gal')).t*W/app.clientWidth,now);requestAnimationFrame(frame);return}
  board(g);
  if(st==='title'){const e=now-demo.t;if(e>2.6)newDemo();const v=demo.b.map((p,i)=>{const a=demo.a[i],u=back((now-demo.t-i*.05)/.45);return{...p,x:lerp(a.x,p.x,u),y:lerp(a.y,p.y,u),r:lerp(a.r,p.r,u)}});drawFace(g,v,face.x,face.y,face.s,face.r,now,1)}
  else if(st==='look'){ // 覚えたあと、パーツがばらばら落ちる
    const u=T()-2.6,v=parts.map((p,i)=>{const q=Math.max(0,u-i*.03);return{...p,x:p.x+q*(i%2?1:-1)*.5,y:p.y-q*1.1+q*q*9,r:p.r+q*(i%2?5:-5)}});
    drawFace(g,u>0?[]:parts,face.x,face.y,face.s,face.r,now,u<0?1:0);if(u>0){g.save();g.translate(face.x,face.y);v.forEach(p=>drawPart(g,p,face.s));g.restore()}
    if(u<0)txt(g,'この顔を覚えて',W/2,TR+70,54,'#fff8e6'),bar(g,1-T()/2.6)}
  else if(st!=='pass')drawFace(g,parts,face.x,face.y,face.s,face.r,now-ts,st==='result'?clamp(T()):0);
  drawCloth(g);drawTray(g);
  if(drop){const u=(now-drop.t)/.35;if(u<1&&mode==='cloth'){g.save();g.translate(drop.x,drop.y);g.scale(1-.12*u,1-.12*u);drawPart(g,{...drop.p,x:0,y:0,r:drop.r},S0,{alpha:1-ease(u),lift:.06*(1-u)});g.restore()}}
  if(held){const u=ease((now-held.t)/.12),x=lerp(held.sx,held.x,u),y=lerp(held.sy,held.y,u);g.save();g.translate(x,y);drawPart(g,{...held.p,x:0,y:0,r:held.r},face.s,{lift:.09,alpha:.94});g.restore();
    if(feel&&mode==='cloth'){const a=1+.35*(1-ease((now-feelT)/.2));g.save();g.translate(clamp(held.x,110,W-110),held.y-Math.max(150,META[held.p.img][1]*.5*face.s+56));g.scale(a,a);g.lineJoin='round';g.lineWidth=12;g.strokeStyle='#fbf3e0';g.font='400 50px "Yuji Boku",serif';g.textAlign='center';g.textBaseline='middle';g.strokeText(feel,0,0);txt(g,feel,0,0,50,feel==='スカッ'?'#6b625c':'#b3201b');g.restore()}}
  if(st==='place'&&!parts.length&&T()<2.6&&mode==='cloth'&&!held){const a=Math.min(1,T()*4,(2.6-T())*3);g.globalAlpha=a;g.fillStyle='#1c2f63';g.fillRect(0,TR*.42-62,W,124);txt(g,'ヒック。桃が酔って動いた！',W/2,TR*.42,50,'#fff');g.globalAlpha=1}
  dust=dust.filter(d=>now-d.t<1.8);for(const d of dust){d.vy+=1100*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.a+=d.v*dt;g.save();g.translate(d.x,d.y);g.rotate(d.a);g.scale(1,Math.cos(d.a*1.7));g.fillStyle=d.c;g.fillRect(-9,-13,18,26);g.restore()}
  if(st==='result'){const v=Math.round(players[cur].score*ease(T()/1));if($('rnum').textContent!=v)$('rnum').textContent=v}
  requestAnimationFrame(frame)}
function bar(g,v){g.fillStyle='#0005';g.fillRect(160,TR+120,400,14);g.fillStyle='#b3201b';g.fillRect(160,TR+120,400*clamp(v),14)}

/* ---------- 見せ合い用の絵 ---------- */
function drawGallery(g,w,h,time){
  g.drawImage(IM.tatami,0,0,w,Math.max(h,w*1.86)); const n=players.length,cols=n===1?1:2,rows=Math.ceil(n/cols),m=w*.022,cw=(w-m*(cols+1))/cols,ch=(h-m*(rows+1))/rows;
  players.forEach((p,i)=>{const last=n===3&&i===2,x=last?(w-cw)/2:m+(i%cols)*(cw+m),y=m+(i/cols|0)*(ch+m);sheet(g,x,y,cw,ch);
    const f=Math.min(cw/14,ch/13),cap=f*3.9,s=Math.min(cw/3,(ch-cap)/2.85);drawFace(g,p.parts,x+cw/2,y+(ch-cap-2.8*s)/2+1.66*s,s,0,time+i*.7,1);
    if(n>1){g.fillStyle=p.award==='美桃賞'?'#b3201b':'#1c2f63';g.font=`400 ${f*1.25}px "Yuji Boku",serif`;const aw=g.measureText(p.award).width+f;g.fillRect(x,y,aw,f*2);txt(g,p.award,x+aw/2,y+f,f*1.25,'#fff')}
    let q=f*1.6;g.font=`400 ${q}px "Yuji Boku",serif`;q*=Math.min(1,(cw-f)/g.measureText(p.name).width);txt(g,p.name,x+cw/2,y+ch-cap+f*.9,q,'#1d1512');
    txt(g,(n>1?`${i+1}人め　`:'')+`美桃度 ${p.score}点`,x+cw/2,y+ch-f*1.25,f*1.05,'#b3201b','"Zen Old Mincho"','center',900)})}
function card(){ // 静止画として書き出す
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d'),o=scale;scale=1;drawGallery(g,1080,1240,.6);g.fillStyle='#b3201b';g.fillRect(0,1240,1080,110);txt(g,'ビール桃の福笑い',44,1296,58,'#fff','"Yuji Boku"','left');txt(g,'ナスハクサイの正月あそび',1036,1298,32,'#fff','"Zen Old Mincho"','right',700);scale=o;return c}
async function share(btn){
  const old=btn.textContent;btn.disabled=true;
  try{const b=await new Promise(r=>card().toBlob(r,'image/jpeg',.9)),f=new File([b],'fukuwarai.jpg',{type:'image/jpeg'});
    const url='https://ataro2764.github.io/nasuhakusai-molkky/fukuwarai/',d={files:[f],text:(players.length>1?'ビール桃の福笑い':`「${players[0].name}」ができました`)+'\n'+url};
    if(navigator.canShare&&navigator.canShare(d))await navigator.share(d);
    else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='fukuwarai.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);btn.textContent='保存しました';setTimeout(()=>btn.textContent=old,1800)}
  }catch(e){if(e.name!=='AbortError'){btn.textContent='送れませんでした';setTimeout(()=>btn.textContent=old,1800)}}
  btn.disabled=false}

/* ---------- ボタン ---------- */
const NOTE={cloth:'手ぬぐいで顔が隠れます。指先の手ざわりをたよりに置いてください。',eyes:'画面は隠れません。遊ぶ人が目をつぶり、まわりの人が声で案内します。'};
const note=()=>$('modeNote').textContent=NOTE[document.querySelector('[name=m]:checked').value];
$('fm').addEventListener('change',note);note();
$('start').onclick=begin;$('pgo').onclick=()=>{audio();turn()};$('next').onclick=next;$('again').onclick=()=>toTitle();
$('share').onclick=e=>{const all=players;players=[players[cur]];share(e.currentTarget).finally(()=>players=all)};$('gshare').onclick=e=>share(e.currentTarget);
$('peek').onclick=()=>{if(st!=='place'||!peeks||held)return;peeks=0;peekT=now;sfx.cloth();$('peek').disabled=true;$('peek').textContent='もう見られない'};
const ICON=m=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${m?'<path d="M17 9l5 6M22 9l-5 6"/>':'<path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/>'}</svg>`;
$('mute').innerHTML=ICON(0);$('mute').onclick=()=>{muted=!muted;if(out)out.gain.value=muted?0:.8;if(muted&&window.speechSynthesis)speechSynthesis.cancel();$('mute').innerHTML=ICON(muted);$('mute').setAttribute('aria-label',muted?'音を出す':'音を消す')};
addEventListener('resize',layout);
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
const fonts=document.fonts?Promise.race([Promise.all([document.fonts.load('400 40px "Yuji Boku"','福笑い桃'),document.fonts.load('700 20px "Zen Old Mincho"','福笑い'),document.fonts.load('900 20px "Zen Old Mincho"','福笑い')]),new Promise(r=>setTimeout(r,3500))]).catch(()=>{}):0;
Promise.all([...Object.keys(META).map(load),load('washi'),load('tatami'),load('cloth'),load('tray'),fonts]).then(()=>{
  Object.keys(META).forEach(shade);$('load').hidden=true;toTitle();layout();Object.assign(face,{x:face.tx,y:face.ty,s:face.ts});requestAnimationFrame(frame)
}).catch(()=>{$('load').textContent='読み込めませんでした'});
