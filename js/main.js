"use strict";

// ---------- music ----------
const tracks={};let wantTrack=null;
const MUSIC={title:'assets/audio/Magical_Carpet_Flight.mp3',race:'assets/audio/Nimble_Carpet_Ride.mp3'};
for(const [k,url] of Object.entries(MUSIC)){const a=new Audio(url);a.loop=true;a.preload='auto';a.volume=0;a.dataset.k=k;tracks[k]=a}
const MUSIC_VOL=.42;
function fade(a,to,ms=900){
 clearInterval(a._fade);const from=a.volume,start=performance.now();
 a._fade=setInterval(()=>{const t=Math.min(1,(performance.now()-start)/ms);a.volume=from+(to-from)*t;if(t>=1){clearInterval(a._fade);if(to===0)a.pause()}},40)
}
function music(k){
 if(k!==undefined)wantTrack=k;
 for(const [name,a] of Object.entries(tracks)){
  if(sound&&name===wantTrack){
   if(a.paused){if(a.ended||a.currentTime>a.duration-1)a.currentTime=0;a.play().then(()=>fade(a,MUSIC_VOL)).catch(()=>{})}
   else fade(a,MUSIC_VOL)
  }else if(!a.paused)fade(a,0,sound?700:200)
 }
}
document.addEventListener('pointerdown',()=>{const a=tracks[wantTrack];if(sound&&a&&a.paused)music()},true);
document.addEventListener('keydown',()=>{const a=tracks[wantTrack];if(sound&&a&&a.paused)music()},true);
// ---------- dice rattle ----------
let noiseBuf=null;
function rattle(sec){
 if(!sound)return;
 try{
  context??=new AudioContext();if(context.state==='suspended')context.resume();
  const ac=context;
  if(!noiseBuf){noiseBuf=ac.createBuffer(1,Math.floor(ac.sampleRate*.08),ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
  const out=ac.createGain();out.gain.value=.9;out.connect(ac.destination);
  const hit=(at,vol,wood)=>{
   const s=ac.createBufferSource();s.buffer=noiseBuf;s.playbackRate.value=.8+Math.random()*.6;
   const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=wood?900+Math.random()*700:2200+Math.random()*2600;f.Q.value=wood?2.2:4.5;
   const g=ac.createGain();g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.003);g.gain.exponentialRampToValueAtTime(.0001,at+(wood?.09:.045));
   s.connect(f);f.connect(g);g.connect(out);s.start(at);s.stop(at+.1);
   if(wood){const o=ac.createOscillator(),og=ac.createGain();o.type='sine';o.frequency.setValueAtTime(170+Math.random()*60,at);o.frequency.exponentialRampToValueAtTime(70,at+.08);og.gain.setValueAtTime(.0001,at);og.gain.exponentialRampToValueAtTime(vol*.7,at+.004);og.gain.exponentialRampToValueAtTime(.0001,at+.09);o.connect(og);og.connect(out);o.start(at);o.stop(at+.1)}
  };
  const t0=ac.currentTime+.01;
  // shaking in the hand
  for(let t=0;t<Math.min(.22,sec*.3);t+=.028+Math.random()*.018)hit(t0+t,.10+Math.random()*.05,false);
  // landing and tumbling: clacks get sparser and quieter
  let t=Math.min(.24,sec*.32),gap=.035,vol=.42;
  while(t<sec+.05){hit(t0+t,vol,true);if(Math.random()<.6)hit(t0+t+.012+Math.random()*.02,vol*.5,false);gap*=1.32;vol*=.8;t+=gap+Math.random()*.03}
 }catch{}
}
// ---------- 3D carpets (one per colour) ----------
const RIDERS=['Red','Blue','Yellow','White','Gray'];const wave={value:0};
const kit={ready:false,models:[]};
const backup={};for(const name of ['Finish','Princess']){let pic=new Image();pic.src='assets/images/'+name+'.png';backup[name]=pic}const portraits=[];
async function initModels(){
 if(!window.T3)return;
 const {WebGLRenderer,Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,AmbientLight,Box3,Vector3,Group,GLTFLoader}=T3;
 let r;
 try{const cv=document.createElement('canvas');cv.width=cv.height=384;r=new WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});r.setClearColor(0,0)}catch{return}
 const scene=new Scene();scene.add(new HemisphereLight(0xd8e4ff,0x2a1a40,1.5));scene.add(new AmbientLight(0xffffff,.35));
 const key=new DirectionalLight(0xfff0d0,2.4);key.position.set(.6,1.2,-.4);scene.add(key);
 const rim=new DirectionalLight(0x9fc0ff,1.2);rim.position.set(-.8,.5,.9);scene.add(rim);
 const loader=new GLTFLoader();
 const models=await Promise.all(RIDERS.map(k=>new Promise(res=>{
  loader.load('assets/models/'+k+'.glb',gl=>{const m=gl.scene,box=new Box3().setFromObject(m),c=box.getCenter(new Vector3());m.position.set(-c.x,-box.min.y,-c.z);const holder=new Group();holder.add(m);holder.visible=false;scene.add(holder);res(holder)},undefined,()=>res(null))
 })));
 if(models.some(m=>!m))return;
 // princess waiting at the finish, waving her raised hand
 const princess=await new Promise(res=>loader.load('assets/models/Princess.glb',gl=>{
  const m=gl.scene;m.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(mat=>{mat.onBeforeCompile=sh=>{sh.uniforms.uWave=wave;sh.vertexShader='uniform float uWave;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float wv=smoothstep(.0058,.0074,transformed.x)*smoothstep(.0148,.0158,transformed.y);vec2 pv=vec2(.0062,.0145);vec2 q=transformed.xy-pv;float an=uWave*wv;transformed.xy=pv+vec2(cos(an)*q.x-sin(an)*q.y,sin(an)*q.x+cos(an)*q.y);}')}})});
  const holder=new Group();holder.add(m);holder.visible=false;scene.add(holder);res(holder)},undefined,()=>res(null)));
 const cam=new PerspectiveCamera(30,1,.001,5);
 // One actor is animated separately. The supplied palace asset also contains a static princess.
 const palace=await new Promise(resolve=>loader.load('assets/models/Finish.glb',gl=>{
  let root=gl.scene;root.traverse(o=>{if(/princess/i.test(o.name))o.visible=false});
  const holder=new Group();holder.add(root);holder.visible=false;scene.add(holder);resolve(holder)
 },undefined,()=>resolve(null)));
 if(palace){
  const camera=new PerspectiveCamera(27,1,.001,4);camera.position.set(0,.068,.346);camera.lookAt(0,.033,0);
  palace.visible=true;r.setSize(1024,1024,false);r.render(scene,camera);
  let cv=document.createElement('canvas');cv.width=1024;cv.height=715;cv.getContext('2d').drawImage(r.domElement,0,112,1024,715,0,0,1024,715);
  kit.castle=cv;palace.visible=false;r.setSize(384,384,false)
 }
 const bounds=new Box3().setFromObject(models[0]).getSize(new Vector3());
 kit.ratio=bounds.y/.025*.86;
 // portraits: front three-quarter
 cam.position.set(.026,.03,.062);cam.lookAt(0,.019,0);
 models.forEach((m,i)=>{models.forEach(o=>o.visible=o===m);m.rotation.set(0,.25,0);r.render(scene,cam);portraits[i]=r.domElement.toDataURL('image/png');m.rotation.set(0,0,0)});
 models.forEach(o=>o.visible=false);
 // race view: from behind, above
 cam.position.set(0,.052,-.088);cam.lookAt(0,.013,0);cam.updateMatrixWorld();
 const anchor=new Vector3(0,.002,0).project(cam);
 let pk={};
 if(princess){const pc=new PerspectiveCamera(30,1,.001,5);pc.position.set(0,.021,.11);pc.lookAt(0,.016,0);pc.updateMatrixWorld();const a=new Vector3(0,0,0).project(pc);pk={princess,pcam:pc,pax:(a.x+1)/2,pay:(1-a.y)/2,pfrac:.0322/(2*Math.hypot(.005,.11)*Math.tan(15*Math.PI/180))}}
 Object.assign(kit,pk,{ready:true,r,scene,cam,models,ax:(anchor.x+1)/2,ay:(1-anchor.y)/2,width:.025/(2*Math.hypot(.052-.013,.088)*Math.tan(15*Math.PI/180))});
 if(box.open&&box.dataset.view==='setup')setup(false);
 if(g&&active&&!['draw','won','roll','choose','bonus','move'].includes(g.phase)&&!rolling)render(false);
}
function sprite(c,id,X,Y,K,sz,slope,time){
 if(!kit.ready)return false;
 const m=kit.models[id];kit.models.forEach(o=>o.visible=o===m);
 m.rotation.set(sin(time*1.7+id)*.05,-slope*.55+sin(time*.9+id*2)*.06,sin(time*1.3+id)*.08-slope*.25);
 kit.r.render(kit.scene,kit.cam);
 const S=K*sz*.86/kit.width;
 c.drawImage(kit.r.domElement,X-S*kit.ax,Y-S*kit.ay,S,S);
 return true
}
function palaceView(c,proj,curve,finish){
 const [x,y,k]=proj(curve(finish),0,finish+4.2);
 const tex=kit.castle||backup.Finish;
 if(!tex.width)return;
 const ratio=tex.height/tex.width;
 const size=Math.max(0,Math.min(k*12.8,(y-58)/(ratio-.11),c.canvas.clientWidth*.84));
 c.drawImage(tex,x-size*.5,y-size*(ratio-.11),size,size*ratio);
}
function drawPrincess(c,proj,curve,time,end,sz,win){
 const [X,Y,K]=proj(curve(end)+.86,0,end+.44);
 const lift=win?(.76*Math.abs(Math.sin(time*6.85))+.10*Math.abs(Math.sin(time*13.7))):.01*Math.sin(time*3);
 const body=K*sz*clamp(kit.ratio||1.1,.9,1.36),foot=Y-K*(.22+lift);
 if(kit.princess){
  const pr=kit.princess;kit.models.forEach(o=>o.visible=false);pr.visible=true;
  wave.value=Math.sin(time*(win?18:6))*(win?.78:.32);
  pr.rotation.y=Math.sin(time*(win?5:1))*.18;pr.rotation.z=win?Math.sin(time*7)*.11:0;
  kit.r.render(kit.scene,kit.pcam);pr.visible=false;
  const S=body/kit.pfrac;c.drawImage(kit.r.domElement,X-S*kit.pax,foot-S*kit.pay,S,S)
 }else if(backup.Princess.width)c.drawImage(backup.Princess,X-body*.435,foot-body,body*.87,body);
 if(win)for(let j=0;j<23;j++){
  let t=(time*.64+j*.347)%1;
  c.globalAlpha=1-t;sparkle(c,X+sin(j*37)*K*(.27+t*1.78),foot-K*(.3+t*2.57),K*(.03+.045*t),['#fff5c1','#fca773','#ff819b'][j%3]);c.globalAlpha=1
 }
}
initModels().catch(e=>console.warn(e));
home();
