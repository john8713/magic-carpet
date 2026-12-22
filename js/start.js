"use strict";
// Local games always have one human rider. Never reorder the seats:
// the seat index identifies the same model on the loom, track and podium.
const riderSelect=(()=>{
 const names=['사파','자라','라힘','누르','아민'];
 let n=3,chosen=0,customName='',stage=null,raf=0;
 const showing=()=>box.open&&box.dataset.view==='setup';
 const quiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const roster=()=>names.slice(0,n).map((name,id)=>({
  name:id===chosen&&customName.trim()?customName.trim():name,bot:id!==chosen
 }));
 function createStage(){
  const scene=new T3.Scene(),camera=new T3.PerspectiveCamera(30,1,.001,1);
  const key=new T3.DirectionalLight(0xffead2,2.08),rim=new T3.DirectionalLight(0xbee6ff,1.56);
  key.position.set(-.57,.96,.95);rim.position.set(.83,.58,-.62);
  scene.add(new T3.HemisphereLight(0xfff5de,0x796493,1.57),new T3.AmbientLight(0xfffaff,.37),key,rim);
  camera.position.set(0,.027,.073);camera.lookAt(0,.013,0);
  const models=kit.models.map(obj=>{
   const m=obj.clone(true);m.rotation.set(0,0,0);m.visible=false;scene.add(m);return m
  });
  return {scene,camera,models}
 }
 function paint(id,t=0){
  const cv=box.querySelector('[data-rider="'+id+'"]');
  if(!cv)return;
  const {models,scene,camera}=stage,m=models[id];
  m.rotation.set(.022*Math.sin(t*1.75),0,.033*Math.sin(t*1.23));
  m.visible=true;
  kit.r.render(scene,camera);
  m.visible=false;
  const ctx=cv.getContext('2d');
  ctx.clearRect(0,0,cv.width,cv.height);
  ctx.drawImage(kit.r.domElement,0,0,cv.width,cv.height);
  cv.closest('button').classList.add('arrived')
 }
 function ready(){
  if(!showing())return;
  cancelAnimationFrame(raf);
  const line=$('.riderLine');
  if(!kit.ready){
   if(kit.loaded)line.setAttribute('aria-label','캐릭터 선택 · 이 기기에서는 3D로 볼 수 없습니다');
   return
  }
  stage??=createStage();
  for(let i=0;i<n;i++)paint(i);
  if(quiet())return;
  let last=0;
  function hover(ms){
   if(!showing())return;
   if(chosen>=0&&ms-last>45){paint(chosen,ms/1000);last=ms}
   raf=requestAnimationFrame(hover)
  }
  raf=requestAnimationFrame(hover)
 }
 function pick(id){
  if(!showing()||id<0||id>=n)return;
  const old=chosen;chosen=id;
  if(stage&&old>=0&&old!==id&&old<n)paint(old);
  if(net.draft){updateOnline();return}
  box.querySelectorAll('.rider').forEach((b,i)=>{
   b.setAttribute('aria-pressed',i===id?'true':'false');
   b.querySelector('.role').textContent=i===id?'나':'컴퓨터'
  });
  const field=$('#riderName');
  field.placeholder=names[id];
  if(!customName)field.value=names[id]
 }
 function count(size){
  if(!showing()||![2,3,4,5].includes(size))return;
  n=size;
  box.querySelectorAll('.riderCount button').forEach((b,i)=>{
   b.classList.toggle('on',n===i+2);
   b.setAttribute('aria-pressed',n===i+2?'true':'false')
  });
  const line=$('.riderLine');
  line.dataset.n=n;
  line.innerHTML=names.slice(0,n).map((name,i)=>
   '<button type="button" class="rider" data-a="rider:'+i+'" style="--delay:'+(-.62*i)+'s">'+
    '<span class="riderArt" aria-hidden="true"><span class="riderAura"></span>'+
    '<span class="riderLoading">'+rawBadge(i)+'</span><canvas data-rider="'+i+'" width="384" height="384"></canvas></span>'+
    '<span class="riderLabel"><b>'+name+'</b><span class="role"></span></span></button>'
  ).join('');
  if(!net.draft)pick(chosen<n?chosen:0);
  ready()
 }
 function open(previous){
  chosen=previous?Math.max(0,previous.findIndex(p=>!p.bot)):0;
  customName=previous&&previous[chosen].name!==names[chosen]?previous[chosen].name:'';
  const counts='<div class="riderCount"><b>참가 인원</b><div class="seg" role="group" aria-label="참가 인원">'+
   [2,3,4,5].map(i=>'<button data-a="count:'+i+'">'+i+'인</button>').join('')+'</div></div>';
  popup('캐릭터 선택',
   '<div class="riderSky"><p>내 캐릭터를 고르세요</p><div class="riderLine" role="group" aria-label="캐릭터 선택"></div></div>'+
   '<div class="riderFoot"><label for="riderName">내 이름</label><input id="riderName" maxlength="7" autocomplete="off" value="'+escapeHtml(customName)+'">'+
   btn('맵 추첨하기','start','primary','play')+'</div>'+
   (saved?'<p class="riderWarn">새 게임을 시작하면 저장된 판은 사라집니다. 도감과 업적은 그대로 남습니다.</p>':''),true);
  box.dataset.view='setup';
  box.querySelector('.dhead h2').insertAdjacentHTML('afterend',counts);
  $('#riderName').addEventListener('input',e=>{customName=e.target.value});
  $('#riderName').addEventListener('focus',e=>e.target.select());
  count(previous?.length||3)
 }
 // The selection preview is local. A character is reserved only after
 // the host confirms it. Bots receive the remaining characters at the end.
 let draftKey=0,players=[],seat=-1;
 function online(list,me,key){
  const rebuild=!showing()||!box.classList.contains('onlinePick')||draftKey!==key;
  const hadClaim=players[seat]?.rider!=null;
  draftKey=key;players=list;seat=me;
  if(rebuild){
   chosen=-1;
   popup('캐릭터 선택','<div class="riderSky"><p>내 캐릭터를 고르세요</p><div class="riderLine" role="group" aria-label="캐릭터 선택"></div></div>'+
    '<div class="riderFoot"><div class="roomReadout" aria-live="polite"></div>'+btn('선택 확정','lockRider','primary','play')+'</div>',true);
   box.dataset.view='setup';box.classList.add('onlinePick');
   box.querySelector('.dhead h2').insertAdjacentHTML('afterend','<span class="netRoom truncate">'+escapeHtml(net.room)+' · '+list.length+'인</span>');
   const close=box.querySelector('.dhead button');
   close.outerHTML=btn(net.mode==='host'?'대기실로':'나가기','draftExit','slim');
   count(list.length)
  }
  const lost=!rebuild&&chosen>=0&&list.some((p,i)=>i!==me&&p.rider===chosen);
  if(lost||hadClaim&&list[me].rider==null)chosen=-1;
  if(list[me].rider!=null)chosen=list[me].rider;
  updateOnline(lost)
 }
 function updateOnline(lost=false){
  const mine=players[seat],locked=mine.rider!=null,people=players.filter(p=>!p.bot);
  const waiting=people.filter(p=>p.rider==null);
  const button=box.querySelector('[data-a="lockRider"]');
  box.querySelectorAll('.rider').forEach((b,i)=>{
   const owner=players.find(p=>p.rider===i);
   const me=i===chosen;
   b.setAttribute('aria-pressed',String(me));
   b.classList.toggle('taken',!!owner&&!me);
   b.disabled=locked||!!owner;
   b.querySelector('.role').textContent=me?'나':owner?owner.name:'선택 가능'
  });
  button.disabled=chosen<0;
  button.textContent=locked?'다시 고르기':'선택 확정';
  $('.riderSky p').textContent=locked?'다른 참가자를 기다리고 있습니다':'내 캐릭터를 고르세요';
  const info=$('.roomReadout');
  info.textContent=lost?'다른 참가자가 먼저 골랐습니다. 다른 캐릭터를 골라 주세요.':
   locked?names[chosen]+' 확정  ·  '+waiting.map(p=>p.name).join(', ')+' 님이 고르는 중':
   mine.name+' 님  ·  '+(chosen<0?'원하는 캐릭터를 누르세요':names[chosen]+' 고름')+'  ('+(people.length-waiting.length)+'/'+people.length+'명 확정)'
 }
 function confirm(){
  if(net.draft&&chosen>=0)requestRider(players[seat].rider==null?chosen:null)
 }

 return {open,count,pick,roster,ready,online,confirm}
})();

// Upgrade old pass-and-play matches without changing a previous single player.
function resumeLocal(state){
 const game=restoreCarpet(state);
 if(game.online)return game;
 const human=game.ps.find(p=>!p.bot)||game.ps[0];
 game.ps.forEach(p=>p.bot=p!==human);
 game.multi=false;
 if(game.phase==='pass')game.phase=game.next||'bid';
 if(!game.ps[game.id].bot)return game;
 if(game.phase==='setup')nextSetup(game);
 else if(game.phase==='place')nextPlace(game);
 else if(game.phase==='bid'){
  if(game.solo){game.sub--;beginBid(game)}
  else{
   // An earlier human might already have bid before handing over the device.
   const pending=game.wait.filter(id=>!game.bids.some(b=>b.id===id));
   if(pending.includes(human.id))game.id=human.id;
   else{for(const id of pending)game.bids.push(botBid(game,id));resolve(game)}
  }
 }
 return game
}
