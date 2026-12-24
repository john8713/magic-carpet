"use strict";
// Presentation is local to each viewer. The result and achievements are already final.
const ceremony=(()=>{
 let tag=null,start=0,playing=false,awarded=false,sinceClose=0,rate=1;
 const short=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const s=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 function reset(){
  tag=null;playing=false;awarded=false;
  if(typeof kit!=='undefined'&&kit.court)for(const obj of kit.court.guests)obj.visible=false
 }
 function begin(replay=false){
  start=performance.now();rate=fast&&!replay?1.58:1;
  playing=true;awarded=false;
  if(replay){document.body.classList.add('presenting');$('.ceremonyUI')?.classList.remove('awarded')}
  if(short()&&!replay){finish();return}
  chime([392,523,659,784],.045,.29)
 }
 function finish(){
  if(!playing)return;
  playing=false;sinceClose=performance.now();document.body.classList.remove('presenting');
  if(!awarded)chime([523,659,784,1047],.05,.27);
  awarded=true
 }
 function sync(state){
  if(state.phase!=='won'){if(tag!==null)reset();return}
  const key=(state.gid||'race')+'/'+state.id;
  if(tag!==key){tag=key;begin()}
 }
 function frame(ms){
  let t=playing?Math.max(0,(ms-start)*rate*.001):5.25;
  if(t>=2.65&&!awarded){
   chime([523,659,784,1047,1319,1568],.05,.34);awarded=true;
   $('.ceremonyUI')?.classList.add('awarded')
  }
  if(t>=5.25&&playing)finish();
  const settle=playing?0:short()?1:s((ms-sinceClose)/590);
  return {t,settle,pan:s(t/1.24),zoom:s((t-.18)/2.53),walk:s((t-1.05)/1.52),face:s((t-2.68)/1.12),gift:s((t-2.39)/.86)}
 }
 // Positions in the same 3D coordinate system as the animated race camera.
 function stage({c,w,h,scale,mid,horizon,depth,eyeX,eyeHeight,time,shot,sz,lane,proj,center,end,map}){
  const {t,pan,zoom,walk,face,gift,settle}=shot,rig=kit.court;
  const dz=depth(end)+6.15,step=s(t/1.32);
  const land=s((t-.19)/1.15),stepPhase=clamp((t-1.09)/1.5,0,1);
  const actorSize=sz+(1.34-sz)*pan;
  const heroHeight=actorSize*(kit.ratio||1.02);
  const ladyHeight=actorSize*clamp(kit.ratio||1.04,.95,1.3)*1.08;
  const px=.76*walk+.047*sin(stepPhase*TAU*2)*sin(stepPhase*Math.PI),pz=.058*63.5+2.09*walk;
  const bounce=sin(Math.PI*clamp((t-2.48)/.56,0,1))*.35+sin(Math.PI*clamp((t-3.05)/.43,0,1))*.17;
  const py=.1016-.057*walk+.069*Math.abs(sin(stepPhase*TAU*2))+bounce;
  const hx=lane+(-.73-lane)*step,hz=6.15-.20*step;
  const hy=.068+(.55+.08*sin(time*2.4+g.id))*(1-land)+.11*sin(land*Math.PI)+.054*sin(clamp((t-1.34)/.34,0,1)*Math.PI);
  const project=(x,y,z)=>proj(center+x,y,end+(6.15-z)/2.15);
  function shadow(x,z,size,dark){
   const [X,Y,K]=project(x,.028,z);
   c.save();c.translate(X,Y);c.scale(K*size,K*size*.29);
   const fog=c.createRadialGradient(0,0,.08,0,0,1);
   fog.addColorStop(0,'rgba(27,11,39,'+dark+')');fog.addColorStop(1,'rgba(45,18,39,0)');
   circle(c,0,0,1,fog);c.restore()
  }
  shadow(hx,hz,actorSize*.79,.24+.38*land);
  shadow(px,pz,.62,.52-bounce*.6);
  const [A,B,Q]=project(hx,.055,hz);
  if(t>1.23&&t<2.1){
   const k=(t-1.23)/.87;c.save();c.globalAlpha=sin(k*Math.PI)*.79;c.translate(A,B);c.scale(Q,Q*.35);
   c.strokeStyle='#fff2a6';c.lineWidth=.022;c.beginPath();c.arc(0,0,.35+1.39*k,0,TAU);c.stroke();
   for(let i=0;i<18;i++)sparkle(c,(.53+1.27*k)*cos(i*TAU/18),(.53+1.27*k)*sin(i*TAU/18),.058,'#ffe9a9');
   c.restore()
  }
  const medalX=px-.4+(-.69-px+.4)*gift;
  const medalY=py+ladyHeight*.58+(heroHeight+.66-py-ladyHeight*.58)*gift+.51*sin(gift*Math.PI)+.036*sin(time*3);
  const [mx,my,mk]=project(medalX,medalY,6.14);
  if(rig?.riders){
   const {princess,riders,medal,renderer,camera,scene}=rig;
   const winner=riderOf(g.id),rider=riders[winner];
   riders.forEach((m,i)=>m.visible=i===winner);
   const heading=Math.PI-1.97*s((t-.37)/1.53)-.96*face;
   rider.position.set(hx,hy,hz);rider.scale.setScalar(actorSize*.86/.025);
   rider.rotation.set(-.12*sin(land*Math.PI)+.102*sin(Math.PI*s((t-2.22)/.5)),heading,.075*sin(t*5)*(1-land),'YXZ');
   princess.scale.setScalar(ladyHeight/.03222);
   princess.position.set(px,py,pz);
   princess.rotation.set(.16*sin(Math.PI*s((t-2.13)/.39)),-.84*s((t-.56)/1.53)+.62*face,.066*sin(t*10)*sin(Math.PI*stepPhase)+.17*bounce,'YXZ');
   if(medal){
    medal.visible=gift>0;medal.position.set(medalX,medalY,6.14);
    medal.rotation.set(-.1,(1-gift)*TAU+.18*sin(time*2.54),.06*sin(time*3));
    medal.scale.setScalar(.295*s((t-2.39)/.42)*(1+.13*sin(gift*Math.PI)))
   }
   camera.position.set(eyeX,eyeHeight,dz);
   // Match the visible frame pixel-for-pixel instead of stretching a
   // fixed square texture across the viewport. Cap fill rate on 4K displays.
   const rw=c.canvas.width,rh=c.canvas.height;
   const quality=Math.min(1,Math.sqrt(4000000/(rw*rh)),3000/Math.max(rw,rh));
   const width=Math.round(rw*quality),height=Math.round(rh*quality);
   if(renderer.domElement.width!==width||renderer.domElement.height!==height)renderer.setSize(width,height,false);
   camera.setViewOffset(2*scale,2*scale,scale-mid,scale-horizon,w,h);
   renderer.render(scene,camera);
   c.drawImage(renderer.domElement,0,0,w,h)
  }else{
   const [X,Y,K]=project(0,0,0),diam=10.25*K;
   if(backup.Finish.width)c.drawImage(backup.Finish,X-diam*.5,Y-diam*.54,diam,diam*.586);
   const [a,b,j]=project(px,py,pz);
   if(backup.Princess.width)c.drawImage(backup.Princess,a-j*ladyHeight*.435,b-j*ladyHeight,j*ladyHeight*.87,j*ladyHeight)
  }
  if(gift>0){
   if(!rig?.medal)sparkle(c,mx,my,mk*.33*gift,'#ffd458');
   for(let i=0;i<9;i++){
    const a=i*TAU/9+time*.5,r=(.33+.14*sin(i*37+time))*mk;
    sparkle(c,mx+cos(a)*r,my+sin(a)*r,mk*(.023+.017*sin(i*5+time*4))*gift,'#fff6ca')
   }
  }
  // Ballistic confetti with a short, staggered launch. Keep the faces unobstructed.
  if(t>2.42&&t<5.25)for(let i=0;i<92;i++){
   const age=t-2.42-(i%11)*.053;
   if(age<=0)continue;
   const dir=i%2?-1:1;
   const x=dir*(1.45+cos(i*75)*.35+age*(.24+sin(i*15)*1.12)),y=.02+(4.82+1.72*sin(i*19.4))*age-3.16*age*age;
   if(y<=0)continue;
   const [X,Y,K]=project(x,y,5+.9*cos(i*33)+age*.52);
   c.save();c.translate(X,Y);c.rotate(age*4+i);c.globalAlpha=clamp((5.18-t)*2,0,1)*clamp(y*3,0,1);
   c.fillStyle=['#ffcc62','#fff1b5',map.color,'#ee7775','#68e9d3'][i%5];
   c.fillRect(-.016*K,-.042*K,K*.036*cos(i+age*6),K*.084);c.restore()
  }
  return !!rig?.riders
 }
 return {get playing(){return playing},reset,sync,frame,stage,finish,replay(){if(g?.phase==='won')begin(true)}}
})();
