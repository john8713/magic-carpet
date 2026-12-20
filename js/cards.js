"use strict";
// The model numbers group each fabric's three spells, unlike the legacy rules indices.
const metal=(()=>{
 const order=seq(6).flatMap(t=>[12+t,2*t,2*t+1]);
 function file(k,ext){
  const path='assets/cards/'+String(order.indexOf(k)+1).padStart(2,'0')+'.'+ext;
  return typeof mcData!=='undefined'?mcData[path]:path
 }
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const modal=document.createElement('dialog'),mini=document.createElement('aside');
 modal.id='metalViewer';modal.setAttribute('aria-label','메탈 카드 확대 보기');
 mini.id='metalNews';mini.setAttribute('aria-live','polite');
 document.body.append(modal,mini);
 let stage,activeCard,previous=null,awards=[],news=[],miniStop,miniTimer,viewStop;
 const cache=new Map();
 function studio(){
  if(stage!==undefined)return stage;
  try{
   const {Scene,WebGLRenderer,PerspectiveCamera,DirectionalLight,HemisphereLight,AmbientLight,GLTFLoader}=T3;
   const renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
   renderer.setClearColor(0,0);renderer.setSize(760,950,false);
   const scene=new Scene(),camera=new PerspectiveCamera(33, .8,.01,2);
   camera.position.z=.177;
   const key=new DirectionalLight(0xfff2df,1.48),rim=new DirectionalLight(0xc1e0ff,1.7);
   key.position.set(-1,1.4,1.65);rim.position.set(1,-.12,-.38);
   scene.add(new HemisphereLight(0xf2f6ff,0xa098a4,1.16),new AmbientLight(0xffffff,.39),key,rim);
   stage={renderer,scene,camera,loader:new GLTFLoader(),key}
  }catch{stage=null}
  return stage
 }
 // Typeset the live rules on the foil separately from the supplied model files.
 const copy=[
  ['왼쪽 주사위에서 1이 나오면','3으로 처리한다.'],
  ['왼쪽 주사위를','D6으로 바꾼다.'],
  ['왼쪽 주사위를','D8로 바꾼다.'],
  ['두 눈이 같으면','2칸 더 이동한다.'],
  ['두 눈의 합이 3 이하면','한 번 더 굴려 합산한다.'],
  ['두 눈이 같으면','한 번 더 굴려 합산한다.'],
  ['처음 확정한 합이 홀수면','1칸 더 이동한다.'],
  ['매 차례','1칸 더 이동한다.'],
  ['매 차례','2칸 더 이동한다.'],
  ['1이 나온 주사위 하나를','매 차례 한 번 다시 굴릴 수 있다.'],
  ['매 차례 최대 두 번까지','주사위 하나씩 다시 굴릴 수 있다.'],
  ['오른쪽 주사위의 눈을','5로 고정한다.'],
  ['주사위 눈의 합이 5 미만이면','5로 올린다.'],
  ['주사위 눈의 합이 6 미만이면','6으로 올린다.'],
  ['달빛의 천이 5장 이상이면','1칸 덜 이동한다.'],
  ['경주를 시작할 때','4번 칸에서 출발한다.'],
  ['경주를 시작할 때','10번 칸에서 출발한다.'],
  ['마법으로 더하거나 빼는','칸 수만 두 배로 늘린다.']
 ];
 function typeset(mat,k){
  const src=mat.map.image;
  if(src.width!==800||src.height!==1120)return;
  const paper=document.createElement('canvas');paper.width=800;paper.height=1120;
  const ctx=paper.getContext('2d');
  ctx.drawImage(src,0,0);
  ctx.drawImage(src,248,904,4,132,248,904,492,132);
  ctx.textAlign='center';ctx.textBaseline='middle';
  const rows=copy[order.indexOf(k)];
  let size=33;
  do{ctx.font='800 '+size+'px "Apple SD Gothic Neo","Malgun Gothic",sans-serif';size--}
  while(size>22&&rows.some(row=>ctx.measureText(row).width>460));
  rows.forEach((row,i)=>{ctx.fillStyle=i?'#fff0bd':'#fff9ee';ctx.fillText(row,490,944+54*i,460)});
  mat.map.image=paper;mat.map.needsUpdate=true;
  if(mat.emissiveMap){mat.emissiveMap.image=paper;mat.emissiveMap.needsUpdate=true}
 }
 // Reflect long, warm studio lights in the actual curved faces of the border
 // and a softer diagonal strip in the enamel. Preserve all original textures.
 function prepare(model,k){
  const light={value:0};
  model.traverse(o=>{
   if(!o.isMesh)return;
   for(const material of [].concat(o.material)){
    const foil=!!material.map;
    if(foil)typeset(material,k);
    material.onBeforeCompile=shader=>{
     shader.uniforms.uLamp=light;
     const glsl=[
      'vec3 reflected=reflect(-normalize(vViewPosition), normal);',
      'float u=reflected.x+.38*reflected.y-uLamp;',
      'float hot=exp(-u*u*118.0);',
      'float soft=exp(-u*u*14.0);',
      'float second=exp(-pow(abs(u+.38),2.0)*490.0);',
      'vec3 glint=vec3(1.0,.92,.70)*(hot*.72+soft*.30)+vec3(.67,.85,1.)*.27*second;',
      foil?'outgoingLight+=glint*(vec3(.22)+.30*diffuseColor.rgb);':
       'outgoingLight+=glint*.94+diffuseColor.rgb*(.27+.48*abs(reflected.y)+.32*max(0.,reflected.z));',
      '#include <opaque_fragment>'
     ].join('\n');
     shader.fragmentShader='uniform float uLamp;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',glsl)
    };
    material.customProgramCacheKey=()=>foil?'illuminated-foil':'polished-relief'
   }
  });
  return {model,light}
 }
 function modelFor(k){
  if(cache.has(k))return cache.get(k);
  const rig=studio();
  if(!rig)return Promise.resolve(null);
  const promise=new Promise(done=>rig.loader.load(file(k,'glb'),v=>done(prepare(v.scene,k)),undefined,()=>done(null)));
  cache.set(k,promise);
  return promise
 }
 function renderCard(target,k,mode){
  const small=mode==='small',win=mode==='award';
  const canvas=target.querySelector('canvas'),poster=target.querySelector('.foilPoster');
  const ctx=canvas.getContext('2d');
  canvas.width=small?240:760;canvas.height=canvas.width*1.25;
  let frame,dead=false,art=null,started=0,last=0,x=0,y=0,hold=null,extra=0,requestSpin=0,hoverX=0,hoverY=0;
  const dur=small?1150:win?1690:700;
  function loop(now){
   if(dead||!target.isConnected)return;
   if(!started)started=now;
   let t=clamp((now-started)/dur,0,1),r=reduced(),e=r?1:1-(1-t)**2.3;
   if(now-last<(small?31:15)){frame=requestAnimationFrame(loop);return}
   last=now;
   const time=(now-started)*.001;
   const remain=requestSpin?Math.pow(1-clamp((now-requestSpin)/1150,0,1),2):0;
   const a=y+(win||small?-TAU-.28:-.48)*(1-e)+extra-remain*TAU+(r||hold?0:.085*sin(time*1.85))+hoverX;
   const b=x+(r||hold?0:.047*cos(time*1.48))-.20*(1-e)+hoverY;
   const size=(1-(win?.40:.10)*(1-e))*(1-.075*Math.abs(sin(b)));
   if(art){
    const {renderer,scene,camera,key}=studio();
    art.model.rotation.set(b,a,(1-e)*-.16,'YXZ');art.model.scale.setScalar(size);
    art.light.value=r?.7:t<1?-1.2+1.88*t:.68*cos((time-dur*.001)*2.18);
    key.position.x=-.95+.47*art.light.value;
    scene.add(art.model);renderer.render(scene,camera);scene.remove(art.model);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(renderer.domElement,0,0,canvas.width,canvas.height);
    poster.hidden=true;canvas.hidden=false
   }else{
    poster.style.transform='perspective(820px) rotateX('+b+'rad) rotateY('+a+'rad) scale('+size+')';
    poster.style.setProperty('--gleam',(r?-100:120*sin(time*3))+'%')
   }
   if(!r||hold||requestSpin&&remain>0)frame=requestAnimationFrame(loop)
  }
  const begin=()=>{if(!dead&&!started){cancelAnimationFrame(frame);frame=requestAnimationFrame(loop)}};
  const maxWait=setTimeout(begin,800);
  modelFor(k).then(v=>{if(dead)return;art=v;clearTimeout(maxWait);begin();if(reduced()){cancelAnimationFrame(frame);frame=requestAnimationFrame(loop)}});
  function dragDown(ev){
   if(small)return;
   hold={x:ev.clientX,y:ev.clientY,tilt:x,angle:y};
   target.setPointerCapture(ev.pointerId);hoverX=hoverY=0
  }
  function dragMove(ev){
   if(hold){
    y=hold.angle+(ev.clientX-hold.x)*.018;
    x=clamp(hold.tilt+(hold.y-ev.clientY)*.009,-.68,.68);
    if(reduced()){cancelAnimationFrame(frame);frame=requestAnimationFrame(loop)}
   }else if(ev.pointerType==='mouse'&&!reduced()){
    const rect=target.getBoundingClientRect();
    hoverX=((ev.clientX-rect.left)/rect.width-.5)*.42;
    hoverY=(.5-(ev.clientY-rect.top)/rect.height)*.32
   }
  }
  if(!small){
   target.onpointerdown=dragDown;target.onpointermove=dragMove;
   target.onlostpointercapture=()=>{hold=null};
   target.onpointerleave=()=>{hoverX=hoverY=0}
  }
  return {stop(){dead=true;cancelAnimationFrame(frame);clearTimeout(maxWait)},spin(){
   x=y=0;extra=TAU;requestSpin=performance.now();
   cancelAnimationFrame(frame);frame=requestAnimationFrame(loop)
  }}
 }
 function label(k){
  const words=copy[order.indexOf(k)];
  return '<span class="cardPrint"><span>'+words[0]+'</span><span>'+words[1]+'</span></span>'
 }
 function windowArt(k){
  return '<div class="foilArt" style="--beam:'+colors[cloth(k)]+'"><div class="foilPoster"><img draggable="false" src="'+file(k,'jpg')+'" alt="">'+label(k)+'</div><canvas hidden role="img" aria-label="'+spells[k][0]+' 메탈 카드"></canvas></div>'
 }
 function shelf(p){
  const cards=ownedCards(p),live=magic(p.b);
  if(!cards.length)return '<div class="noFoil small">문양을 완성하면 카드를 얻습니다</div>';
  return '<div class="foilShelf" aria-label="획득한 조합 카드">'+cards.map(k=>{
   const name=spells[k][0],on=live.includes(k);
   return '<button class="foilThumb'+(on?'':' stored')+'" data-a="showCard:'+(p.id*18+k)+'" aria-label="'+name+(on?'':' 보관')+' 카드 크게 보기" style="--gem:'+colors[cloth(k)]+'"><span class="foilCover"><img src="'+file(k,'jpg')+'" alt="">'+label(k)+'</span><span>'+name+'</span>'+(on?'':'<small>보관</small>')+'</button>'
  }).join('')+'</div>'
 }
 function display(ids,n,owner,mode){
  const k=ids[n],p=owner==null?null:g?.ps[owner],stored=p&&!magic(p.b).includes(k);
  const award=mode==='award',arrows=ids.length>1&&!award;
  activeCard={ids,n,owner,mode};
  if(viewStop)viewStop.stop();
  const heading=award?escapeHtml(p.name)+' 님이 카드를 얻었습니다':p?escapeHtml(p.name)+' 님의 조합 카드':'마법 도감';
  modal.innerHTML='<section class="foilWindow" style="--beam:'+colors[cloth(k)]+'"><div class="foilHeading"><b>'+heading+'</b><button class="round" data-metal="close" aria-label="카드 닫기">'+icon('close')+'</button></div>'+
   '<div class="foilFocus">'+windowArt(k)+(arrows?'<button class="round arrowPrev" data-metal="prev" aria-label="이전 카드">‹</button><button class="round arrowNext" data-metal="next" aria-label="다음 카드">›</button>':'')+'</div>'+
   '<div class="foilText"><h2>'+spells[k][0]+'</h2><p>'+(stored?'보관 중 · 상위 마법만 적용됩니다':spells[k][3])+'</p></div>'+
   '<div class="foilTools"><button class="btn slim" data-metal="spin">'+icon('restart')+'한 바퀴 돌리기</button>'+(award?'<button data-metal="close" class="btn primary">'+(awards.length?'다음 카드':'계속하기')+'</button>':arrows?'<span>'+(n+1)+' / '+ids.length+'</span>':'')+'</div>'+
   '<small class="foilHint">카드를 드래그해서 앞뒤를 살펴보세요</small></section>';
  if(!modal.open)modal.showModal();
  viewStop=renderCard(modal.querySelector('.foilArt'),k,mode);
  modal.querySelector(award?'.primary':'[data-metal="close"]').focus({preventScroll:true});
  if(award)chime([523,659,784,1047],.045,.31)
 }
 function browse(k,owner){
  const ids=ownedCards(g.ps[owner]);if(ids.includes(k))display(ids,ids.indexOf(k),owner,'view')
 }
 function preview(k){if(order.includes(k))display(order,order.indexOf(k),null,'view')}
 function step(d){
  const v=activeCard;if(!v||v.ids.length===1)return;
  display(v.ids,(v.n+d+v.ids.length)%v.ids.length,v.owner,v.mode)
 }
 function dismiss(){
  viewStop?.stop();viewStop=null;activeCard=null;
  if(awards.length)present();else{modal.close();modal.innerHTML='';notifyNext()}
 }
 modal.addEventListener('cancel',ev=>{ev.preventDefault();dismiss()});
 modal.addEventListener('click',ev=>{
  const a=ev.target.closest('[data-metal]')?.dataset.metal;
  if(ev.target===modal||a==='close')dismiss();
  else if(a==='spin')viewStop?.spin();
  else if(a==='prev'||a==='next')step(a==='prev'?-1:1)
 });
 modal.addEventListener('keydown',ev=>{
  if(['ArrowLeft','ArrowRight'].includes(ev.key)){ev.preventDefault();step(ev.key==='ArrowLeft'?-1:1)}
 });
 function present(){
  if(!awards.length||activeCard)return;
  const {k,id}=awards.shift();display([k],0,id,'award')
 }
 function stopNews(){
  clearTimeout(miniTimer);miniStop?.stop();miniStop=null;mini.innerHTML=''
 }
 function notifyNext(){
  if(!news.length||miniStop||modal.open||box.open)return;
  const {k,id}=news.shift(),p=g.ps[id];
  mini.innerHTML='<button data-a="showCard:'+(id*18+k)+'">'+windowArt(k)+'<span>'+escapeHtml(p.name)+' · 새 카드<b>'+spells[k][0]+'</b></span></button>';
  miniStop=renderCard(mini.querySelector('.foilArt'),k,'small');
  miniTimer=setTimeout(()=>{stopNews();notifyNext()},2100)
 }
 box.addEventListener('close',notifyNext);
 function reset(){
  previous=null;awards=[];news=[];activeCard=null;viewStop?.stop();viewStop=null;
  if(modal.open)modal.close();stopNews()
 }
 function sync(state){
  if(state.phase==='draw')reset();
  const latest=state.ps.map(p=>ownedCards(p));
  if(previous)state.ps.forEach((p,id)=>{
   for(const k of latest[id]){
    if(previous[id]?.includes(k))continue;
    const mine=state.online?id===net.seat:!p.bot;
    (mine?awards:news).push({id,k})
   }
  });
  previous=latest;present();notifyNext()
 }
 return {shelf,preview,browse,sync,reset}
})();
