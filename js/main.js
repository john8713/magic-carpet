"use strict";

// ---------- music ----------
const tracks={};let wantTrack=null;
const MUSIC={title:'assets/audio/Magical_Carpet_Flight.mp3',race:'assets/audio/Nimble_Carpet_Ride.mp3',shop:'assets/audio/Wandering_Modal_Phrases.mp3?v=270'};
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
const RIDERS=['Red','Blue','Yellow','White','Gray'];
const kit={ready:false,models:[]};
const backup={};for(const name of ['Finish','Princess']){let pic=new Image();pic.src='assets/images/'+name+'.png';backup[name]=pic}const portraits=[];
async function initModels(){
 if(!window.T3)return;
 if(localKit)await localKit;
 const {WebGLRenderer,Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,AmbientLight,Box3,Vector3,Group,GLTFLoader}=T3;
 let r;
 try{const cv=document.createElement('canvas');cv.width=cv.height=384;r=new WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});r.setClearColor(0,0)}catch{return}
 const scene=new Scene();scene.add(new HemisphereLight(0xd8e4ff,0x2a1a40,1.5));scene.add(new AmbientLight(0xffffff,.35));
 const key=new DirectionalLight(0xfff0d0,2.4);key.position.set(.6,1.2,-.4);scene.add(key);
 const rim=new DirectionalLight(0x9fc0ff,1.2);rim.position.set(-.8,.5,.9);scene.add(rim);
 const loader=new GLTFLoader();
 const models=await Promise.all(RIDERS.map(k=>new Promise(res=>{
  loader.load(asset3D('assets/models/'+k+'.glb'),gl=>{const m=gl.scene,box=new Box3().setFromObject(m),c=box.getCenter(new Vector3());m.position.set(-c.x,-box.min.y,-c.z);const holder=new Group();holder.add(m);holder.visible=false;scene.add(holder);res(holder)},undefined,()=>res(null))
 })));
 if(models.some(m=>!m))return;
 const cam=new PerspectiveCamera(30,1,.001,5);
 const bounds=new Box3().setFromObject(models[0]).getSize(new Vector3());
 kit.ratio=bounds.y/.025*.86;
 // Portraits and the picker can be ready before the palace is downloaded.
 cam.position.set(.026,.03,.062);cam.lookAt(0,.019,0);
 models.forEach((m,i)=>{models.forEach(o=>o.visible=o===m);m.rotation.set(0,.25,0);r.render(scene,cam);portraits[i]=r.domElement.toDataURL('image/png');m.rotation.set(0,0,0)});
 models.forEach(o=>o.visible=false);
 // race view: from behind, above
 cam.position.set(0,.052,-.088);cam.lookAt(0,.013,0);cam.updateMatrixWorld();
 const anchor=new Vector3(0,.002,0).project(cam);
 Object.assign(kit,{ready:true,r,scene,cam,models,ax:(anchor.x+1)/2,ay:(1-anchor.y)/2,width:.025/(2*Math.hypot(.052-.013,.088)*Math.tan(15*Math.PI/180))});

 riderSelect.ready();
 loadTrail(loader,scene,cam);
 // princess waiting at the finish in the original model pose
 const princess=await new Promise(res=>loader.load(asset3D('assets/models/Princess.glb'),gl=>{
  const m=gl.scene;
  const holder=new Group();holder.add(m);holder.visible=false;scene.add(holder);res(holder)},undefined,()=>res(null)));
 // One actor is animated separately. The supplied palace asset also contains a static princess.
 const palace=await new Promise(resolve=>loader.load(asset3D('assets/models/Finish.glb'),gl=>{
  let root=gl.scene;root.traverse(o=>{if(/princess/i.test(o.name))o.visible=false});
  const holder=new Group();holder.add(root);holder.visible=false;scene.add(holder);resolve(holder)
 },undefined,()=>resolve(null)));
 if(palace&&princess){
  try{
   const hall=new Scene(),camera=new PerspectiveCamera(90,1,.1,180);
   const renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
   renderer.setSize(1160,1160,false);renderer.setClearColor(0,0);
   const sun=new DirectionalLight(0xffe5ae,1.92),edge=new DirectionalLight(0xc2e4ff,1.33);
   sun.position.set(-.65,1.18,.74);edge.position.set(.8,.65,-.28);
   hall.add(new HemisphereLight(0xfff4de,0x65537a,1.65),new AmbientLight(0xffffff,.34),sun,edge);
   palace.scale.setScalar(63.5);palace.visible=true;princess.visible=true;hall.add(palace,princess);
   const riders=models.map(m=>{const copy=m.clone(true);copy.visible=false;hall.add(copy);return copy});
   const medal=await new Promise(res=>loader.load(asset3D('assets/models/Victory.glb'),gl=>res(gl.scene),undefined,()=>res(null)));
   if(medal){medal.visible=false;hall.add(medal)}
   kit.court={renderer,scene:hall,camera,princess,riders,medal,guests:[...riders,medal].filter(Boolean)}
  }catch{}
 }
 if(g&&active&&!['draw','won','roll','choose','bonus','final','move'].includes(g.phase)&&!rolling)render(false);
}
// 은빛 고리 (지배자 보상): an animated GLB rendered with a wider lens from the
// rider camera, then drawn centred on the rider so it can spread past the carpet.
async function loadTrail(loader,scene,cam){
 try{
  await loadLocalShop();
  const gl=await new Promise(res=>loader.load(asset3D('assets/models/Trail_MoonRipple.glb'),res,undefined,()=>res(null)));
  if(!gl||!T3.AnimationMixer)return;
  const fx=gl.scene;fx.visible=false;scene.add(fx);
  const mixer=new T3.AnimationMixer(fx),clip=gl.animations[0];
  if(clip)mixer.clipAction(clip).play();
  const wide=cam.clone();wide.fov=64;wide.updateProjectionMatrix();
  kit.trail={fx,mixer,dur:clip?.duration||2,wide,grow:Math.tan(32*Math.PI/180)/Math.tan(15*Math.PI/180)}
 }catch{}
}
function trailSprite(c,id,X,Y,K,sz,slope,time){
 const t=kit.trail;if(!kit.ready||!t)return false;
 const m=kit.models[id];kit.models.forEach(o=>o.visible=false);
 t.fx.visible=true;t.fx.rotation.set(0,-slope*.55,0);
 t.mixer.setTime(time%t.dur);
 kit.r.render(kit.scene,t.wide);t.fx.visible=false;
 const S=K*sz*.86/kit.width,cx=X-S*kit.ax+S/2,cy=Y-S*kit.ay+S/2,S2=S*t.grow;
 c.drawImage(kit.r.domElement,cx-S2/2,cy-S2/2,S2,S2);
 return true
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
// Use the game's projection for both the road and the palace, including the
// original pedestal location in Finish.glb. All distances are in track widths.
function courtView({c,w,h,proj,scale,eye,eyeHeight,mid,horizon,curve,end,depth,time,win,sz,map,focus}){
 const center=curve(end),S=63.5,offset=6.15;
 const z=offset/2.15,plinth=(offset-.058*S)/2.15,top=S*.0016;
 const [X,Y,K]=proj(center,top,end+plinth);
 const lift=0;
 const body=sz*clamp(kit.ratio||1.04,.95,1.3)*1.08;
 const r=kit.court;
 if(r){
  const {scene,renderer,camera,princess}=r;
  if(renderer.domElement.width!==1160||renderer.domElement.height!==1160)renderer.setSize(1160,1160,false);
  // A cropped off-axis frustum preserves the path's vanishing point.
  const dz=depth(end)+offset,eyeX=eye-center;
  camera.position.set(eyeX,eyeHeight,dz);
  const L=mid-scale*eyeX/dz,T=horizon+scale*(eyeHeight-2.74)/dz;
  const side=scale/dz*(12.4+Math.abs(eyeX)*.49);
  camera.setViewOffset(scale*2,scale*2,scale-mid+L-side*.5,scale-horizon+T-side*.5,side,side);
  if(princess){
   princess.position.set(0,top+lift,.058*S);
   princess.scale.setScalar(body/.03222);
   princess.rotation.set(0,Math.atan2(eyeX,dz-.058*S)*.62+sin(time)*.14,0)
  }
  renderer.render(scene,camera);
  c.drawImage(renderer.domElement,L-side*.5,T-side*.5,side,side)
 }else{
  const pic=backup.Finish,size=scale/(depth(end)+offset)*10.25;
  if(pic.width)c.drawImage(pic,X-size*.5,Y-size*.535,size,size*.586);
  if(backup.Princess.width)c.drawImage(backup.Princess,X-K*body*.435,Y-K*(body+lift),K*body*.87,K*body)
 }

}
initModels().catch(e=>console.warn(e)).finally(()=>{kit.loaded=true;if(!kit.ready)riderSelect.ready()});
home();
