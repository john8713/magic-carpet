"use strict";
const TAU=Math.PI*2, sin=Math.sin,cos=Math.cos, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function surface(cv){
 let {width:w,height:h}=cv.getBoundingClientRect(),r=Math.min(devicePixelRatio||1,1.75);
 if(!w||!h)return;
 if(cv.width!==Math.round(w*r)||cv.height!==Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}
 let c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);return {c,w,h}
}
function path(c,a,k,e,s=1){
 c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 if(k){c.fillStyle=k;c.fill()}if(e){c.strokeStyle=e;c.lineWidth=s;c.stroke()}
}
function circle(c,x,y,r,col){
 c.beginPath();c.arc(x,y,Math.abs(r),0,TAU);c.fillStyle=col;c.fill()
}
function sparkle(c,x,y,s,col){
 path(c,seq(8).map(i=>[x+sin(i*TAU/8)*s*(i%2?.24:1),y+cos(i*TAU/8)*s*(i%2?.24:1)]),col)
}
function turnPt([x,y,z],a,b,d){
 let X=x*cos(a)-z*sin(a),Z=x*sin(a)+z*cos(a),Y=y*cos(b)-Z*sin(b);
 return [X*cos(d)-Y*sin(d),X*sin(d)+Y*cos(d),y*sin(b)+Z*cos(b)]
}
function die(cv,n,result,t){
 const surf=surface(cv);if(!surf)return;let {c,w,h}=surf;let pts,faces;
 if(n===4){
  pts=[[0,-.99,.35],[.857,.495,.35],[-.857,.495,.35],[0,0,-1.05]];
  faces=[[0,1,2],[0,1,3],[0,2,3],[1,2,3]]
 }else if(n===8){
  pts=[[0,-1,0],[.866,.5,0],[-.866,.5,0],[0,1,0],[-.866,-.5,0],[.866,-.5,0]].map(([x,y],i)=>[x*.88,y*.88,i<3?.62:-.62]);
  faces=[[0,1,2],[0,1,5],[1,2,3],[2,0,4],[0,4,5],[1,5,3],[2,3,4],[3,4,5]]
 }else{
  pts=seq(8).map(i=>[(i&1)?.62:-.62,(i&2)?.62:-.62,i<4?.62:-.62]);
  faces=[[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[0,1,5,4],[2,3,7,6]]
 }
 const ease=(1-t)**2,side=n===4?.65:n===8?.28:.40;
 const verts=pts.map(p=>turnPt(p,side+TAU*ease*(1.7+result*.12),(n===4?-.39:-.28)+TAU*1.52*ease,.055-TAU*.78*ease));
 let s=Math.min(w,h)*.402,up=Math.abs(sin(t*Math.PI*3))*(1-t)*s*.34;
 c.translate(w/2,h*.5-up+(n===4?s*.09:0));c.lineJoin='round';
 c.save();c.scale(1,.15);circle(c,0,(s*.91+up)/.15,s*.8,'#0007');c.restore();
 let project=([x,y,z])=>[x*s*5/(5-z),y*s*5/(5-z)];
 const polys=faces.map((a,i)=>{let v=a.map(j=>verts[j]),m=seq(3).map(d=>v.reduce((r,p)=>r+p[d],0)/v.length);return {v,i,m}}).sort((a,b)=>a.m[2]-b.m[2]);
 for(let {v,i,m} of polys){
  let q=v.map(project),shine=clamp(.4+m[2]*.65-m[0]*.38-m[1]*.55,.08,1);
  let grad=c.createLinearGradient(0,-s,0,s);
  grad.addColorStop(0,n===0?'#ffce5f':'hsl('+(n===8?266:n===6?202:177)+' 62% '+(shine*38+12)+'%)');
  grad.addColorStop(1,n===0?'#975117':'hsl('+(n===8?252:n===6?227:205)+' 75% '+(shine*16+5)+'%)');
  path(c,q,grad,'#ffd88b',s*.053);path(c,v.map(p=>project(p.map((x,j)=>x*.83+m[j]*.17))),null,'#ffdf8b99',s*.016);
  if(m[2]>.055){
   c.save();const [u,y]=project(m);c.translate(u,y);c.rotate((1-t)**2*TAU+(i?Math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0]):.04));
   c.scale(i?Math.max(.2,m[2]*1.45):1,1);c.fillStyle='#fff2cb';c.textAlign='center';c.textBaseline='middle';c.font='bold '+(s*(i?.48:n===4?.75:n===8?.61:.83))+'px Georgia';c.fillText(i?(result+i-1)%(n||6)+1:result,0,s*.04);c.restore()
  }
 }
}
function drawDice(t,idx=-1){
 document.querySelectorAll('.duel canvas.die,.raceBottom canvas.die').forEach((cv,j)=>jewels.paint(cv,+cv.dataset.sides,+cv.dataset.num,(!+cv.dataset.sides||idx>=0&&idx!==j)?1:t,j))
}
let skyFrame,sceneAt=0,sceneTime=0,flight=null,camState=null;
let raceCanvas=null;
function skyLoop(){
 const cv=document.querySelector('#track');
 if(cv===raceCanvas)return;
 cancelAnimationFrame(skyFrame);
 raceCanvas=cv;camState=null;
 if(!cv)return;
 function run(ms){
  if(!cv.isConnected||cv!==raceCanvas)return;
  if(ms-sceneTime>=(ceremony.playing?15:30)||!camState){sceneTime=ms;const s=surface(cv);if(s)skyDraw(s,ms)}
  skyFrame=requestAnimationFrame(run)
 }
 run(performance.now())
}
function skyDraw({c,w,h},ms){
 const time=ms*.001,me=g.ps[g.id],f=flight&&g.phase==='move'?clamp((ms-flight.start)/flight.duration,0,1):1;
 const map=route(g),end=map.end,win=g.phase==='won',dt=Math.min(.08,(ms-(camState?.stamp??ms-30))/1000);
 const smooth=t=>t*t*(3-2*t);
 let from=g.phase==='move'?g.last.from:me.pos;
 let current=from+(me.pos-from)*smooth(f);
 if(g.phase==='move'&&g.last.oasis){const o=g.last.oasis;current=f<.67?from+(me.pos-from-o)*smooth(f/.67):me.pos-o+o*smooth((f-.67)/.33)}
 const shot=win?ceremony.frame(ms):null,zoom=shot?.zoom||0,settle=shot?.settle||0;
 const scale=Math.min(w*1.15,h*1.06),small=w<h;
 const spacing=Math.min(1.72,6.8/g.ps.length,w/scale*6.7/g.ps.length);
 const lane=id=>(id-(g.ps.length-1)/2)*spacing;
 const turns=n=>Math.sin(n*.19)*3.4+Math.sin(n*.36)*.6;
 const curve=n=>turns(n)+(turns(end)-turns(n))*smooth(clamp((n-end+8)/6,0,1));
 if(!camState||camState.game!==g.map||g.turn===0&&camState.turn>0)camState={game:g.map,turn:g.turn,z:current,x:curve(current),rise:0,win:0};
 const cam=camState;cam.stamp=ms;
 if(cam.turn!==g.turn){cam.turn=g.turn;cam.z0=cam.z;cam.x0=cam.x;cam.t0=ms;cam.span=(fast?420:920)+Math.min(360,Math.abs(cam.z-current)*14)}
 const tail=cam.span?clamp((ms-cam.t0)/cam.span,0,1):1;
 const blend=smooth(tail),sway=sin(tail*Math.PI)**2;
 cam.win=shot?.pan||0;
 cam.z=tail<1?cam.z0+(current-cam.z0)*blend:current;
 const targetX=curve(cam.z)+lane(me.id)*.55*(1-cam.win);
 cam.x=tail<1?cam.x0+(targetX-cam.x0)*blend:targetX;
 const focus=sceneAt=cam.z,wide=w>850||w/h>1.36,mid=w*(.5+(wide?.176:0)*settle);
 const approach=smooth(clamp((focus-end+10)/10,0,1));
 const narrow=w<=850&&small;
 const stageHeight=narrow?.63-1.57*scale/(4.84*h):wide?.39:.31;
 const horizon=h*((small?.26:.24)+approach*(small?.015:.057))*(1-zoom)+zoom*(h*stageHeight-(narrow?Math.min(.16*h,107):wide?0:h*.115)*settle);
 const eyeHeight=3.25+.65*sway-1.68*zoom;
 const distant=document.getElementById('ambient');
 if(distant&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  distant.style.setProperty('--driftX',(-cam.x*.31+cam.win*1.35).toFixed(3)+'%');
  distant.style.setProperty('--driftY',(sway*.65+approach*.86+cam.win*.38).toFixed(3)+'%');
 }
 const eye=cam.x+sin(time*.42)*.065+(shot?.38*sin(Math.PI*shot.zoom):0);
 const eyeZ=((small?6.8:8.25)+sway*1.75)*(1-zoom)+(narrow?4.84:4.85)*zoom+settle*(narrow?0:wide?.78:1.35);
 const depth=z=>eyeZ+(z-focus)*2.15;
 const proj=(x,y,z)=>{let k=scale/Math.max(.1,depth(z));return [mid+(x-eye)*k,horizon+(eyeHeight-y)*k,k]};
 function quad(coords,fill,edge,size){path(c,coords.map(a=>proj(...a)),fill,edge,size)}
 const pos=g.ps.map(p=>p.id===g.id?current:p.pos);
 // Faceted towers along both sides of the route.
 function tower(x,z,y){
  let [a,b,k]=proj(x,y,z);if(a<-k*2||a>w+k*2)return;
  for(let j=0;j<8;j++){
   let xx=cos(j*Math.PI/8),xx2=cos((j+1)*Math.PI/8),off=sin(j*Math.PI/8)*.18;
   quad([[x+xx*.5,y,z-off],[x+xx2*.5,y,z-off],[x+xx2*.7,-22,z-off],[x+xx*.7,-22,z-off]],['#5f4563','#855363','#af6e63','#be8064','#986164','#77516a','#503c61','#372f57'][j])
  }
  for(let section=0;section<3;section++){
   let yy=b+k*(.2+section*.97);
   c.fillStyle='#412851';c.fillRect(a-.67*k,yy,k*1.34,k*.13);c.fillStyle='#ebaa5f';c.fillRect(a-.69*k,yy,k*1.38,k*.04);
   for(let i=-1;i<=1;i++){c.fillStyle='#ffd276';c.fillRect(a+(i*.32-.05)*k,yy+k*.24,k*.1,k*.36)}
  }
  let grd=c.createLinearGradient(a-k*.6,b,a+k*.6,b);grd.addColorStop(0,'#533864');grd.addColorStop(.45,'#b55737');grd.addColorStop(.7,'#ffb042');grd.addColorStop(1,'#ffde86');
  c.beginPath();c.moveTo(a-.56*k,b+.18*k);c.bezierCurveTo(a-.9*k,b-.62*k,a-.15*k,b-.48*k,a,b-1.3*k);c.bezierCurveTo(a+.15*k,b-.48*k,a+.9*k,b-.62*k,a+.56*k,b+.18*k);c.fillStyle=grd;c.fill();sparkle(c,a,b-1.34*k,.16*k,'#ffe893')
 }
 const far=Math.min(end,Math.floor(focus+42)),near=Math.max(0,Math.floor(focus-3));
 // A gently flared, tiled landing leads from the last numbered medallion
 // to the model's marble staircase. The runner and raised kerb meet the lane.
 function terrace(){
  const center=curve(end);
  const P=(x,z,y=0)=>proj(center+x,y,end+z);
  const stone=['#d4a26b','#c57c4e','#72a9a3','#9985ab','#7f92bc','#b0a2bf'][map.id];
  const border=['#833c35','#723339','#075360','#4f3259','#29396b','#335679'][map.id];
  const face=(list,color)=>path(c,list.map(v=>P(...v)),color);
  const width=z=>3.75+clamp((z+.5)/2.35,0,1)*.97;
  const band=(a,b,d,e,col)=>face([[a,d],[b,d],[b,e],[a,e]],col);
  const side=(v,x,z)=>v*(width(z)-x);
  function rail(v,a,b,d,e,col){
   face([[side(v,a,d),d],[side(v,b,d),d],[side(v,b,e),e],[side(v,a,e),e]],col)
  }
  const far=3.35,front=-.51;
  face([[-width(front),front],[width(front),front],[width(far),far],[-width(far),far]],stone);
  for(let row=0;row<7;row++){
   const z=front+row*.55,z1=z+.555;
   for(let i=0;i<10;i++){
    const u=i*.2-1;
    face([[width(z)*u,z],[width(z)*(u+.2),z],[width(z1)*(u+.2),z1],[width(z1)*u,z1]],(row+i)%2?'#ffe5b555':'#f7dfab22')
   }
  }
  for(const v of [-1,1]){
   for(const [a,b,col] of [[0,.42,border],[0,.055,'#efb855'],[.095,.13,'#ffedac'],[.35,.45,'#fdcf72'],[.52,.55,border]])rail(v,a,b,front,far,col);
   for(let i=0;i<13;i++){
    const z=front+.12+i*.29,x=side(v,.25,z);
    face([[x-.077,z],[x,z+.073],[x+.077,z],[x,z-.073]],i%2?map.color:'#fce5a4')
   }
  }
  for(const [span,col] of [[1.33,border],[1.27,'#ffda83'],[1.19,'#90223b'],[1.08,'#eab96a'],[1.04,'#ad2940']])band(-span,span,front,2.72,col);
  for(let i=0;i<14;i++)for(const v of [-1,1]){
   let x=v*.94,z=front+.13+i*.207;
   face([[x-.058,z],[x,z+.058],[x+.058,z],[x,z-.058]],'#ffda8e')
  }
  for(let side of [-1,1]){
   for(let j=0;j<2;j++){
    let x=side*2.18,z=.08+j*.86;
    for(const [rad,col] of [[.54,border],[.42,'#f6ce86'],[.33,stone]]){
     let pts=seq(16).map(i=>[x+sin(i*TAU/16)*rad*(i%2?.62:1),z+cos(i*TAU/16)*rad*(i%2?.62:1)/2.15]);
     face(pts,col)
    }
   }
  }
  for(let i=-18;i<19;i++){
   const x=i*.19;band(x-.09,x+.09,front,front+.042,'#f7d892');
   face([[x-.067,front+.042],[x+.067,front+.042],[x,front+.107]],border)
  }
  // Ground the royal staircase and the separate circular dais with shadows.
  for(const [z,rx,ry] of [[2.26,4.49,.61],[1.32,1.02,.45]]){
   const [x,y,k]=P(0,z);
   c.save();c.translate(x,y);c.scale(rx*k,ry*k*.45);
   const shadow=c.createRadialGradient(0,0,.12,0,0,1);
   shadow.addColorStop(0,'#361729ac');shadow.addColorStop(1,'#35111f00');circle(c,0,0,1,shadow);c.restore()
  }
  if(!win)courtView({c,w,h,proj,scale,eye,eyeHeight,mid,horizon,curve,end,depth,time,win,sz:Math.min(1.36,spacing*(small?1.02:.84)),map,focus});
  // Twin lanterns flank the threshold, leaving the centre line clear.
  for(const v of [-1,1])for(let j=0;j<3;j++){
   let z=1.49-j*.81,x=side(v,.24,z);
   const [ax,ay,k]=P(x,z);
   const stem=(a,b,y,t,color)=>face([[x-a,z,y],[x+a,z,y],[x+b,z,t],[x-b,z,t]],color);
   stem(.18,.16,0,.14,'#8d5b33');stem(.16,.15,.14,.19,'#ffd678');
   stem(.103,.073,.19,.72,border);stem(.11,.16,.71,.79,'#e9af4e');
   stem(.14,.12,.79,1.04,'#fff1b4');stem(.16,.025,1.04,1.25,'#bd7837');
   const [u,y]=P(x,z,.93);
   const glow=c.createRadialGradient(u,y,0,u,y,k*.53);
   glow.addColorStop(0,'#fff6bede');glow.addColorStop(.34,'#ffd46266');glow.addColorStop(1,'#ffba4400');circle(c,u,y,k*.53,glow);
   sparkle(c,ax,ay-1.27*k,k*(.075+.024*sin(time*4+j)),'#fff2b3')
  }
 }
 if(end-focus<37){
  c.save();c.globalAlpha=smooth(clamp((37-end+focus)/5,0,1));terrace();c.restore()
 }
 for(let i=far;i>=near;i--){
  if(depth(i)<1.8)continue;
  if(i%4===2&&i<end-5)tower(curve(i)+(i%8===2?-1:1)*(5.7+sin(i)),i,1.8+sin(i*.83)*1.2);
  let x=curve(i),a=curve(i-.5),b=curve(i+.5),u=3.75;
  const strip=(lo,hi,k)=>quad([[a+lo,0,i-.501],[b+lo,0,i+.5],[b+hi,0,i+.5],[a+hi,0,i-.501]],k);
  const zone=inZone(g,i);if(i!==end){strip(-u,u,zone?map.color+'85':i%2?'#0c274988':'#17365599');
  if(i>end-5){
   const t=(i-end+5)/5;
   strip(-3.74,3.74,'rgba(24,26,57,'+(.34*t)+')');
   const width=.80+.53*t;
   strip(-width,width,'rgba(161,34,59,'+(.99*t)+')');
   strip(-width+.10,width-.10,'rgba(132,19,39,'+(.45*t)+')');
   for(const v of [-1,1]){
    strip(v*(width-.05),v*width,'rgba(255,215,124,'+t+')');
    strip(v*(width-.17),v*(width-.145),'rgba(255,226,155,'+t+')')
   }
  }
  for(let v of [-1,1]){
   strip(v*(u-.035),v*(u+.035),'#ffce6d');strip(v*(u-.16),v*(u-.13),'#ffdf8e');
   let [xx,yy,k]=proj(x+v*(u-.07),.02,i);sparkle(c,xx,yy,k*.11,'#ffdc85');
  }
  if(zone){
   for(let j=0;j<8;j++){
    const [xx,yy,k]=proj(x+(j%2?-1:1)*(2.9+.56*sin(j*21+i)),.12+((time*.57+j*.618)%1)*1.52,i);
    sparkle(c,xx,yy,k*.069,map.color)
   }
  }
  if(i%5===0&&i<end-5&&i>focus-1){
   let [xx,yy,k]=proj(x,0,i);
   c.save();c.globalAlpha=smooth(clamp((i-focus+1)/1.6,0,1));c.strokeStyle=i===end?'#ffed9b':'#ffd875b0';c.lineWidth=k*.065;c.beginPath();c.arc(xx,yy,u*k,Math.PI,TAU);c.stroke();
   for(let m=0;m<13;m++){const angle=m*Math.PI/12;sparkle(c,xx+u*k*cos(angle),yy-u*k*sin(angle),k*(m===6?.24:.11),'#ffe58c')}
   c.restore()
  }
  }
  let [X,Y,K]=proj(x,.05,i);c.save();c.globalAlpha=1-zoom;c.translate(X,Y);c.scale(1,clamp(3.25/depth(i)*1.45,.23,.86));
  if(i===end){
   for(const [r,col] of [[.67,'#6b2434'],[.63,'#ffe9a2'],[.565,'#731e37'],[.53,'#d89745']])circle(c,0,0,K*r,col);
   for(let j=0;j<16;j++)sparkle(c,K*.6*sin(j*TAU/16),K*.6*cos(j*TAU/16),.038*K,'#fffcdb')
  }
  c.beginPath();c.arc(0,0,K*.43,0,TAU);c.fillStyle=i===end?'#ad4a28':zone?'#0e4851':i%5===0?'#137779':'#14284a';c.fill();c.strokeStyle='#ffd685';c.lineWidth=K*.023;c.stroke();
  c.font='bold '+K*.48+'px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff1b3';c.fillText(i,0,K*.02);c.restore();
 }
 if(win&&zoom>0){
  // Extend the textile over the near clipping plane during the camera dolly.
  const x=curve(end),farEdge=end-.501,nearEdge=end-(eyeZ-.14)/2.15;
  c.save();c.globalAlpha=smooth(Math.min(1,zoom*1.65));
  for(const [width,color] of [[3.75,'#25314e'],[3.72,'#daba81'],[3.67,'#232944'],[1.33,'#672137'],[1.27,'#ffda83'],[1.19,'#84243c'],[1.08,'#eab96a'],[1.04,'#a82840']]){
   quad([[x-width,0,farEdge],[x+width,0,farEdge],[x+width,0,nearEdge],[x-width,0,nearEdge]],color)
  }
  for(let j=0;j<9;j++)for(const side of [-1,1]){
   const z=farEdge-.135-j*.207,X=x+.94*side;
   if(z<nearEdge+.1)continue;
   quad([[X-.058,0,z],[X,0,z+.058],[X+.058,0,z],[X,0,z-.058]],'#ffda8e')
  }
  c.restore()
 }
 if(win&&ceremony.stage({c,w,h,scale,mid,horizon,depth,eyeX:eye-curve(end),eyeHeight,time,shot,sz:Math.min(1.36,spacing*(small?1.02:.84)),lane:lane(me.id),proj,center:curve(end),end,map}))return;
 function carpet(p,z){
  let x=curve(z)+lane(p.id)*(1-cam.win)-cam.win*1.1,y=(.62+.08*sin(2.4*time+p.id))*(1-cam.win)+.068*cam.win,[X,Y,K]=proj(x,y,z);
  if(X<-K||X>w+K||Y>h+K)return;
  const tint=inks[riderOf(p.id)],sz=Math.min(1.36,spacing*(w<h?1.02:.84)),width=sz*.49;
  const vertex=(dx,dz,dy=0)=>[x+dx*width+dz*(curve(z+.1)-curve(z-.1))*2.1,y+sin(dz*6+time*4+p.id)*.072+.17*dz*dz+dx*sin(time+p.id)*.044+dy,z+dz];
  const ripple=p.trail&&g.phase==='move'&&p.id===g.id&&f<1&&trailSprite(c,riderOf(p.id),X,Y,K,sz,(curve(z+.3)-curve(z-.3))/.6,time);
  for(let m=0;m<(ripple?0:25);m++){
   let d=(time*(f<1?2.3:.73)+m*.039)%1,[ax,ay,r]=proj(x+sin(m*18)*width*(1+d*.66),y+.04+sin(m*4)*.21*d,z-.51-d*.94);
   c.globalAlpha=(1-d)*.85;sparkle(c,ax,ay,r*(.009+.022*(1-d)),m%2?'#ffe093':tint);c.globalAlpha=1
  }
  c.save();c.translate(X,Y);c.scale(1,.28);
  let aura=c.createRadialGradient(0,0,0,0,0,K*sz*1.1);aura.addColorStop(0,tint+'80');aura.addColorStop(1,tint+'00');circle(c,0,0,K*sz*1.1,aura);c.restore();
  if(!sprite(c,riderOf(p.id),X,Y,K,sz,(curve(z+.3)-curve(z-.3))/.6,time)){
  for(let row=0;row<12;row++){
   let q=.61-row*.1,t=q-.104;
   const line=(u,v,k)=>quad([vertex(u,q),vertex(v,q),vertex(v,t),vertex(u,t)],k);
   line(-1,1,tint);
   for(let a of [-1,1]){line(a*.94,a*.88,'#ffda7b');line(a*.8,a*.77,'#ffdb8d')}
   if(row===0||row===11){line(-1,1,'#ffcd68');continue}
   let idx=Math.floor((row-1)*.4);
   for(let j=0;j<3;j++)line(-.71+j*.48,-.255+j*.48,colors[p.b[3*idx+j]]+'aa')
   if(row%2===1)for(let j of [-.48,0,.48])quad([vertex(j,q),vertex(j+.115,q-.05),vertex(j,t),vertex(j-.115,q-.05)],'#ffe7a0')
  }
  for(let j=-6;j<=6;j++)quad([vertex(j/6,-.59),vertex(j/6+.05,-.59),vertex(j/6+.02,-.74,-.04)],'#f7bb55');
  // Cloak, head wrap and silk scarf.
  let [sx,sy,k]=proj(x,y,z);
  let shade=c.createLinearGradient(sx-.32*k,sy,sx+.33*k,sy);
  shade.addColorStop(0,'#1d1a36');shade.addColorStop(.36,tint);shade.addColorStop(.75,'#35213e');shade.addColorStop(1,tint);
  const cloth=(dx,dy,dz=0)=>proj(x+dx,y+dy,z+dz);
  c.save();c.translate(sx,sy);c.scale(k,k);
  c.fillStyle='#100d2d80';c.beginPath();c.ellipse(0,.04,.37,.10,0,0,TAU);c.fill();c.restore();
  path(c,[cloth(-.13,.52),cloth(-.21,.43),cloth(-.24,.22),cloth(-.33,.045,-.18),cloth(-.12,.01,-.19),cloth(.08,.016,-.21),cloth(.32,.05,-.17),cloth(.22,.23),cloth(.19,.44),cloth(.11,.5)],shade,'#251e3a',.012*k);
  for(let j=-2;j<=2;j++){
   let xx=j*.062;path(c,[cloth(xx,.38),cloth(xx*1.7-.035,.07,-.14),cloth(xx*1.7+.034,.07,-.14)],'#0a143a44')
  }
  path(c,[cloth(-.305,.095,-.17),cloth(.02,.055,-.18),cloth(.302,.10,-.17),cloth(.318,.066,-.17),cloth(.01,.022,-.18),cloth(-.323,.065,-.17)],'#ffd078');
  sparkle(c,sx,sy-.24*k,k*.087,'#ffe199');
  circle(c,sx,sy-k*.585,k*.204,'#20152c');
  const hood=c.createRadialGradient(-.08*k,-.12*k,.025*k,0,0,.285*k);
  hood.addColorStop(0,'#ffebaf');hood.addColorStop(.38,tint);hood.addColorStop(.88,'#261f40');hood.addColorStop(1,'#15152e');
  c.save();c.translate(sx,sy-.695*k);c.scale(1,.82);circle(c,0,0,k*.244,hood);c.restore();
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(sx-k*.233,sy-(.70+j*.041)*k);c.quadraticCurveTo(sx-.08*k,sy-(.56+j*.03)*k,sx+.223*k,sy-(.645+j*.044)*k);c.strokeStyle=j===0?'#ffdc86':'#43194e58';c.lineWidth=k*(j===0?.036:.012);c.stroke()
  }
  for(let j=0;j<13;j++){
   const scarf=(n,o)=>[x+.046*n,y+.475+.059*sin(time*5+n*.61)+o-.009*n,z-n*.049];
   quad([scarf(j,0),scarf(j,.072),scarf(j+1,.072),scarf(j+1,0)],tint);
   quad([scarf(j,0),scarf(j,.011),scarf(j+1,.011),scarf(j+1,0)],'#ffdd8d');
  }
  }
  if(!win&&K>22 && (p.id===g.id||K>38)){
   const title=(K*spacing<83?p.name.slice(0,2):p.name)+'  '+Math.round(z);
   c.font='bold '+clamp(K*.185,12,16)+'px sans-serif';let w=c.measureText(title).width;
   let by=Y-K*sz*1.05-30-(p.id%2)*25;c.fillStyle='#0f1940f0';c.fillRect(X-w/2-9,by,w+18,24);c.fillStyle=tint;c.fillRect(X-w/2-9,by+21,w+18,3);c.fillStyle='#efe3c8';c.textAlign='center';c.textBaseline='middle';c.fillText(title,X,by+11)
  }
 }
 g.ps.slice().sort((a,b)=>pos[b.id]-pos[a.id]).forEach(p=>{if((!win||p.id===g.id)&&depth(pos[p.id])>3&&pos[p.id]<focus+36)carpet(p,pos[p.id])})
}
