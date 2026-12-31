// だるま落としの物理。描画なしで動くので、Nodeからも自動プレイで調整できる
(function(G){
const HM=10;
const U=84, R=U*.96, GR=2700, DT=1/240;
// T=厚み(px) m=重さ mu=ねばり res=重くて動きにくい度合い
const KIND={
 h:{T:.52*U*.97,m:1,mu:.62,res:1},
 t:{T:.32*U*.97,m:.65,mu:.62,res:.9},
 k:{T:.52*U*.97,m:1.1,mu:.95,res:1},
 s:{T:.60*U*.97,m:3,mu:.70,res:1.3},
 p:{T:150,m:2.4,mu:.75,res:1.3}};
// 段は下から順。sway=酔いのゆれ sip=ひと口の間隔(秒) ml=ひと口の量
const LEVELS=[
 {name:'初段',s:'hhhh',sway:0,sip:7,ml:18},
 {name:'二段',s:'hhthth',sway:.010,sip:6.5,ml:20},
 {name:'三段',s:'hkhhhh',sway:.016,sip:6,ml:22,tip:'キムチはねばる。すばやく払え'},
 {name:'四段',s:'thttkth',sway:.022,sip:5.6,ml:24,tip:'薄切りはまん中をねらえ'},
 {name:'五段',s:'hshkhs',sway:.026,sip:5.2,ml:26,tip:'漬物石は重い。思いきり払え'},
 {name:'六段',s:'hsthktht',sway:.031,sip:4.8,ml:27},
 {name:'七段',s:'hkstkhstk',sway:.036,sip:4.5,ml:28},
 {name:'八段',s:'tkshtksthk',sway:.041,sip:4.2,ml:30,tip:'最後の一本。桃は泥酔'}];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
class Sim{
 constructor(li,oni,rnd){
  const L=LEVELS[li]; this.L=L; this.oni=oni; this.rnd=rnd||Math.random; this.t=0; this.acc=0; this.ev=[]; this.beer=500; this.state='play';
  this.sway=L.sway*(oni?1.6:1)+(oni?.012:0); this.w=1.9+(oni?.5:0); this.ph=this.rnd()*6.28;
  this.lean=0; this.lv=0; this.sipT=L.sip*(oni?.75:1); this.sipN=this.sipT+1; this.drink=0; this.tip=null; this.margin=99; this.hits=0; this.streak=0;
  let y=0; this.b=[...L.s,'p'].map((k,i)=>{const d=KIND[k],o={k,...d,i,x:0,v:0,y,vy:0,out:0,seed:i}; y+=d.T; return o});
  this.start=false;
 }
 get peach(){return this.b[this.b.length-1]}
 emit(type,d){this.ev.push({type,...d})}
 spill(n,why){ if(this.state!=='play'||n<1)return; n=Math.round(n); this.beer=Math.max(0,this.beer-n); this.emit('spill',{n,why}); if(this.beer<=0){this.state='empty';this.emit('empty',{why})} }
 shear(y){return this.leanNow*y}
 get leanNow(){return this.lean+this.sway*Math.sin(this.w*this.t+this.ph)*(this.start?1:.5)}
 // y=床からの高さ dir=進む向き sp=指の速さ(px/s)
 at(y){return this.b.findIndex(o=>y>=o.y&&y<o.y+o.T)}
 hit(y,dir,sp){
  if(this.state!=='play')return null;
  const i=this.at(y); if(i<0)return null; const o=this.b[i]; if(o.out)return null; this.start=true;
  if(o.k==='p'){ const V=clamp(sp,300,1500)*.32; o.v+=dir*V; this.lv+=dir*.25; this.streak=0; this.emit('ouch',{i}); this.spill(45+V*.12,'hit'); return {i,peach:1} }
  let e=(y-o.y)/o.T*2-1; e*=this.oni?1.05:.74; const a=Math.abs(e);
  const V=clamp(sp*.95+(this.oni?150:380),150,2500), w=clamp((a-.52)/.48,0,1)*.5, n=this.b[i+(e>0?1:-1)];
  o.v+=dir*V*(1-w)/o.res; o.hot=.5;
  if(n&&w>.02){ if(n.k==='p'){n.v+=dir*V*w*.45;this.emit('ouch',{i:i+1});this.spill(20+50*w,'hit')} else {n.v+=dir*V*w/n.res;n.hot=.5} }
  const best=a<.42&&V/o.res>1350; this.hits++; this.last={best,i,a,V};
  this.lv+=dir*(best?.03:.05+.10*w+.05*(1-V/2500));
  this.emit('hit',{i,k:o.k,dir,V,a,w,best}); return {i,e,V,w,best};
 }
 step(){
  const b=this.b,dt=DT; this.t+=dt; const n=b.length;
  if(this.state==='topple'||this.state==='clear')return;
  // 摩擦
  let above=0; const N=[]; for(let i=n-1;i>=0;i--){above+=b[i].m;N[i]=above}
  const pv=b[n-1].v;
  for(let r=0;r<2;r++)for(let i=0;i<n;i++){
   const a=b[i],c=i?b[i-1]:null; if(!a.touch)continue;
   const rv=a.v-(c?c.v:0), ma=1/(a.m*(a.hot>0?HM:1)), mc=c?1/(c.m*(c.hot>0?HM:1)):0;
   const mu=Math.max(a.mu,c?c.mu:.9), J=clamp(-rv/(ma+mc),-mu*GR*N[i]*dt/2,mu*GR*N[i]*dt/2);
   a.v+=J*ma; if(c)c.v-=J*mc;
  }
  let y=0;
  for(let i=0;i<n;i++){const o=b[i]; o.x+=o.v*dt; if(o.hot>0)o.hot-=dt;
   if(o.y>y+.01){o.vy-=GR*dt;o.y+=o.vy*dt;o.touch=false}
   if(o.y<=y+.01){ if(o.vy<-60&&!b.slice(0,i).some(q=>q.landed)){o.landed=1; this.emit('land',{i,v:-o.vy,x:o.x}); if(o.vy<-200){this.lv+=(this.rnd()-.5)*.05} } o.y=y;o.vy=0;o.touch=true }
   y=o.y+o.T; }
  for(const o of b)o.landed=0;
  // 横のゆれはビールをこぼす
  const dv=Math.abs(b[n-1].v-pv); this.slosh=(this.slosh||0)*.985+dv; if(this.slosh>45&&!this.sl){this.sl=1;this.slN=this.slosh} if(this.sl){this.slN=Math.max(this.slN,this.slosh); if(this.slosh<this.slN*.6){this.spill((this.slN-35)*.11,'slosh');this.sl=0;this.slosh=0}}
  // 抜けた輪切り
  for(let i=0;i<b.length-1;i++){const o=b[i],lo=i?b[i-1].x:0,up=b[i+1].x,d=o.x-(i?(lo+up)/2:up); if(Math.abs(d)>R*1.02&&Math.abs(o.v)>40){ b.splice(i,1); for(let j=i;j<b.length;j++){b[j].touch=false;b[j].y+=.02} this.streak=this.last&&this.last.best?this.streak+1:0; this.emit('out',{o,best:this.last&&this.last.best,streak:this.streak}); i-- }}
  // しなり
  const H=this.peach.y+60, k=95*Math.min(1.6,260/H); this.lv+=(-k*this.lean-2.6*this.lv)*dt; this.lean+=this.lv*dt; if(this.lean>.2)this.lean=.2; if(this.lean<-.2)this.lean=-.2;
  // 重心が支えの外に出たら転ぶ
  const L=this.leanNow; let M=0,X=0,mg=999,bad=null;
  for(let i=b.length-1;i>=0;i--){const o=b[i],hc=o.y+(o.k==='p'?66:o.T/2); M+=o.m; X+=o.m*(o.x+L*hc); if(!o.touch)continue;
   const c=X/M-L*o.y, bw=o.k==='p'?R*.72:R; let lo=o.x-bw,hi=o.x+bw; if(i){lo=Math.max(lo,b[i-1].x-R);hi=Math.min(hi,b[i-1].x+R)}else{lo=Math.max(lo,-128);hi=Math.min(hi,128)}
   if(o.hot>0&&Math.abs(o.v)>200||i&&b[i-1].hot>0&&Math.abs(b[i-1].v)>200)continue;
   const g=Math.min(c-lo,hi-c); if(g<mg){mg=g; if(g<0)bad={i,dir:c<lo?-1:1,px:c<lo?lo:hi}} }
  this.margin=mg;
  if(bad){this.badT=(this.badT||0)+dt; if(this.badT>.10){this.state='topple';this.tip=bad;this.emit('topple',bad);return}} else this.badT=0;
  if(this.state!=='play')return;
  // 桃が勝手に飲む
  if(this.start||this.t>4){this.sipN-=dt} if(this.drink>0)this.drink-=dt;
  if(this.sipN<=0){this.sipN=this.sipT*(.8+.4*this.rnd()); this.drink=.9; const m=Math.round(this.L.ml*(this.oni?1.3:1)); this.beer=Math.max(0,this.beer-m); this.emit('sip',{n:m}); if(this.beer<=0){this.state='empty';this.emit('empty',{why:'sip'})}}
  if(b.length===1&&b[0].touch&&Math.abs(b[0].v)<8){this.rest=(this.rest||0)+dt;if(this.rest>.25){this.state='clear';this.emit('clear',{beer:this.beer})}}
 }
 adv(s){this.acc+=Math.min(s,.06);while(this.acc>=DT){this.acc-=DT;this.step()}}
}
Object.assign(G,{Sim,LEVELS,KIND,U,R});
if(typeof module!=='undefined')module.exports={Sim,LEVELS,KIND,U,R};
})(globalThis);
