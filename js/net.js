"use strict";
// ---------- online play (server.js relays rooms over WebSocket; the room creator's device runs the game) ----------
const net={draft:0,round:0,address:'',mode:'local',seat:0,ws:null,host:null,conns:new Map(),lobby:[],room:'',name:'',started:false,rollSeq:0};
try{net.name=localStorage.getItem('carpet-name')||'';net.room=localStorage.getItem('carpet-room')||''}catch{}
const NET_ACTS=['confirmMap','startpick','submit','award','place','race','roll','reroll','accept','use','fly','again'];
const stateKey=x=>[x.phase,x.round,x.sub,x.id,x.turn,x.queue?.length,x.ix||0].join('|');
function netStatus(s,bad){const el=$('#netStatus');if(el){el.textContent=s;el.style.color=bad?'#ff9a8a':''}}
function serverUrl(){
 const base=String(window.CARPET_SERVER||net.address||'').trim();
 if(window.LOCAL_ONLY){
  try{
   const url=new URL(base);
   if(!['wss:','https:','http:','ws:'].includes(url.protocol)||!url.hostname||url.username||url.password||url.search||url.hash)return null;
   if(location.protocol==='https:'&&!['wss:','https:'].includes(url.protocol))return null;
   if(url.pathname==='/'||url.pathname==='')url.pathname='/ws';
   return url.href.replace(/^http/i,'ws')
  }catch{return null}
 }
 if(base)return base.replace(/^http/i,'ws').replace(/\/+$/,'')+'/ws';
 if(!/^https?:$/.test(location.protocol))return null;
 return (location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws'
}
function wsSend(m){if(net.ws?.readyState===1)net.ws.send(JSON.stringify(m))}
function netClose(){
 const ws=net.ws;Object.assign(net,{draft:0,mode:'local',ws:null,host:null,conns:new Map(),lobby:[],started:false});
 try{ws?.close()}catch{}
}
function onlineMenu(){
 popup('온라인 플레이','<p class="small">각자의 기기에서 같은 방 이름을 입력하면 함께 플레이할 수 있습니다. 빈자리에는 방장이 컴퓨터를 추가할 수 있습니다.</p>'+
 (window.LOCAL_ONLY&&!window.CARPET_SERVER?'<label class="field gap"><span>게임 서버 주소</span><input data-net="address" aria-label="게임 서버 주소" value="'+escapeHtml(net.address)+'" placeholder="'+(location.protocol==='https:'?'https://':'http://localhost:3000')+'" autocomplete="off"></label><p class="small">방장이 알려 준 게임 서버 주소를 입력하세요. '+(location.protocol==='https:'?'https나 wss로 시작하는 주소만 쓸 수 있습니다.':'서버 주소로 게임에 접속하면 입력하지 않아도 됩니다.')+'</p>':'')+
 '<label class="field gap"><span>내 이름</span><input data-net="name" maxlength="7" value="'+escapeHtml(net.name)+'" placeholder="장인"></label>'+
 '<label class="field"><span>방 이름</span><input data-net="room" maxlength="24" value="'+escapeHtml(net.room)+'" placeholder="우리 집 양탄자"></label>'+
 '<div class="row gap">'+btn('방 만들기','nethost','primary grow')+btn('참가하기','netjoin','grow')+'</div><p class="small gap" id="netStatus" role="status"></p>');
 box.dataset.view='online'
}
function readFields(){
 net.name=(net.name||'').trim().slice(0,7)||'장인';net.room=(net.room||'').trim();
 try{localStorage.setItem('carpet-name',net.name);localStorage.setItem('carpet-room',net.room)}catch{}
 if(!net.room){netStatus('방 이름을 입력하세요.',true);return false}
 if(!serverUrl()){netStatus('게임 서버 주소를 입력하세요.',true);return false}
 return true
}
const NET_ERRORS={'room-taken':'이미 있는 방 이름입니다. 다른 이름을 쓰거나, 그 방에 들어가려면 ‘참가하기’를 누르세요.','no-room':'그런 이름의 방이 없습니다. 방 이름을 확인하세요.','room-full':'방이 가득 찼습니다(최대 5명).','bad-room':'방 이름은 1~24자로 입력하세요.','server-full':'지금은 방을 더 만들 수 없습니다. 잠시 뒤 다시 시도하세요.'};
function openSocket(first,onMsg){
 let ws;try{ws=new WebSocket(serverUrl())}catch{netStatus('게임 서버 주소가 올바르지 않습니다.',true);return}
 net.ws=ws;
 const slow=setTimeout(()=>{if(net.ws===ws&&ws.readyState===0)netStatus('게임 서버에 연결하고 있습니다. 서버가 쉬고 있었다면 1분 정도 걸릴 수 있습니다.')},4000);
 const fail=setTimeout(()=>{if(net.ws===ws&&ws.readyState!==1){netStatus('게임 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도하세요.',true);netClose()}},75000);
 ws.onopen=()=>{clearTimeout(slow);clearTimeout(fail);ws.send(JSON.stringify(first));const beat=setInterval(()=>{if(ws.readyState===1)ws.send('ping');else clearInterval(beat)},30000)};
 ws.onmessage=e=>{if(net.ws!==ws)return;let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.t==='error'){const msg=NET_ERRORS[m.code]||'연결에 문제가 생겼습니다.';if(net.started)toast(msg);else{netStatus(msg,true);netClose()}return}
  onMsg(m)};
 ws.onclose=()=>{clearTimeout(slow);clearTimeout(fail);if(net.ws!==ws)return;socketLost()}
}
function socketLost(){
 const was=net.started,host=net.mode==='host',wasMode=net.mode;netClose();
 if(wasMode==='local'){netStatus('게임 서버에 연결하지 못했습니다.',true);return}
 toast(host?'게임 서버와 연결이 끊어졌습니다.':'방장과 연결이 끊어졌습니다.');
 if(was||box.dataset.view==='lobby'||box.classList.contains('onlinePick'))home()
}
// ----- host -----
function hostRoom(){
 if(!readFields())return;netClose();netStatus('방을 만드는 중…');
 openSocket({t:'create',room:net.room},m=>{
  if(m.t==='created'){net.mode='host';net.seat=0;net.lobby=[{name:net.name,bot:false,conn:null,trail:progress.trail}];lobby();return}
  if(m.t==='peer-join'){const id=m.id,conn={id,open:true,send(d){if(this.open)wsSend({t:'to',id,data:d})},close(){if(this.open){this.open=false;wsSend({t:'kick',id})}}};net.conns.set(id,conn);return}
  if(m.t==='peer-data'){const c=net.conns.get(m.id);if(c)hostData(c,m.data);return}
  if(m.t==='peer-leave'){const c=net.conns.get(m.id);if(c){c.open=false;net.conns.delete(m.id);hostLost(c)}}
 })
}
function uniqueName(n,skip){let used=new Set(net.lobby.filter(x=>x!==skip).map(x=>x.name));n=String(n||'장인').trim().slice(0,7)||'장인';while(used.has(n))n+='·';return n}
function hostData(conn,d){
 if(!d||typeof d!=='object')return;
 if(d.t==='hello'){if(net.lobby.some(x=>x.conn===conn))return;
  if(d.picker!==true||d.v!==27){conn.send({t:'deny',why:'방장과 게임 버전이 다릅니다. 페이지를 새로 고친 뒤 다시 참가해 주세요.'});setTimeout(()=>conn.close(),300);return}
  if(net.draft||net.started){conn.send({t:'deny',why:'이미 게임이 시작된 방입니다.'});setTimeout(()=>conn.close(),300);return}
  if(net.lobby.length>=5){conn.send({t:'deny',why:'방이 가득 찼습니다(최대 5명).'});setTimeout(()=>conn.close(),300);return}
  const e={name:'',bot:false,conn,trail:d.trail===true};e.name=uniqueName(d.name,e);net.lobby.push(e);toast(e.name+' 님이 들어왔습니다.');pushLobby();return
 }
 if(d.t==='rider'&&net.draft){receiveRider(net.lobby.findIndex(p=>p.conn===conn),d.id,d.round);return}
 if(d.t==='act'&&net.started&&g){const seat=net.lobby.findIndex(x=>x.conn===conn);if(seat>=0)applyAct(seat,d)}
}
function hostLost(conn){
 const seat=net.lobby.findIndex(x=>x.conn===conn);if(seat<0)return;
 const e=net.lobby[seat];e.conn=null;
 if(net.draft){e.bot=true;e.rider=null;toast(e.name+' 님이 나가서 컴퓨터가 대신합니다.');finishDraft();return}
 if(!net.started){net.lobby.splice(seat,1);toast(e.name+' 님이 나갔습니다.');pushLobby();return}
 e.bot=true;const p=g.ps[seat];if(!p||p.bot)return;
 p.bot=true;toast(p.name+' 님의 연결이 끊어져 컴퓨터가 대신 플레이합니다.');
 if(g.phase==='setup')nextSetup(g);
 else if(g.phase==='bid'){if(g.solo&&g.id===seat){g.sub--;beginBid(g)}else nextBid(g)}
 else if(g.phase==='place'&&g.id===seat)nextPlace(g);
 if(rolling||g.phase==='move'){pushState();return}
 render(false)
}
function lobbyPayload(){return net.lobby.map(x=>({name:x.name,bot:x.bot}))}
function pushLobby(){
 net.lobby.forEach((x,i)=>{if(x.conn?.open)x.conn.send({t:'lobby',list:lobbyPayload(),you:i,room:net.room})});
 if(box.open&&box.dataset.view==='lobby')lobby()
}
function pushState(){
 if(net.mode!=='host'||!net.started||!g)return;
 const snap=JSON.parse(JSON.stringify(g));if(g.phase==='bid')snap.bids=g.bids.map(({id})=>({id})); if(g.phase!=='setup')snap.bag=[];snap.deck=[];
 net.lobby.forEach((x,i)=>{if(x.conn?.open)try{x.conn.send({t:'state',g:snap,you:i})}catch{}})
}
// A seat stays with its connection. Only the artwork moves between seats.
// The host serializes confirmations so simultaneous requests can't duplicate a rider.
function hostStart(){
 if(net.mode!=='host'||net.draft||net.lobby.length<2)return;
 net.started=false;
 net.draft=(net.round=(net.round||0)+1);
 net.lobby.forEach(x=>x.rider=null);
 showDraft();sendDraft()
}
function sendDraft(){
 const list=net.lobby.map(({name,bot,rider})=>({name,bot,rider}));
 net.lobby.forEach((x,i)=>{if(x.conn?.open)x.conn.send({t:'riders',round:net.draft,list,you:i})})
}
function showDraft(){
 if(active){home(true);g=null}
 riderSelect.online(net.lobby,net.seat,net.draft)
}
function requestRider(id){
 if(!net.draft)return;
 if(net.mode==='host')receiveRider(0,id,net.draft);
 else net.host.send({t:'rider',id,round:net.draft})
}
function receiveRider(seat,id,round){
 if(!net.draft||round!==net.draft||net.started||net.mode!=='host')return;
 const p=net.lobby[seat];
 if(!p||p.bot||!(id===null||Number.isInteger(id)&&id>=0&&id<net.lobby.length))return;
 if(id!==null&&net.lobby.some(x=>x!==p&&x.rider===id)){
  sendDraft();showDraft();return
 }
 p.rider=id;
 finishDraft()
}
function finishDraft(){
 if(net.lobby.some(x=>!x.bot&&x.rider==null)){sendDraft();showDraft();return}
 const free=seq(net.lobby.length).filter(i=>!net.lobby.some(x=>x.rider===i));
 for(const p of net.lobby)if(p.bot)p.rider=free.shift();
 net.draft=0;net.started=true;
 g=newGame(net.lobby);
 g.ps.forEach((p,i)=>p.rider=net.lobby[i].rider);
 g.online=true;g.multi=false;g.rollSeq=0;net.rollSeq=0;
 box.close();fast=false;render()
}
function exitDraft(){
 if(net.mode==='host'){
  net.draft=0;net.lobby.forEach(x=>x.rider=null);
  lobby();pushLobby()
 }else{netClose();box.close()}
}

function applyAct(seat,d){
 const a=d.a;
 if(a==='again'){if(seat===0&&g.phase==='won')hostStart(true);return}
 if(d.key&&d.key!==stateKey(g))return;
 switch(a){
  case 'confirmMap':if(seat===0&&g.phase==='draw'){confirmMap(g);render()}break;
  case 'startpick':if(Array.isArray(d.s)&&chooseStart(g,seat,+d.s[0],+d.s[1]))render(g.phase!=='setup');break;
  case 'submit':submitAs(seat,+d.i,Math.round(+d.bet));render(g.phase!=='bid');break;
  case 'award':if(g.phase==='reveal'){award(g);render()}break;
  case 'place':{
   if(g.phase!=='place'||g.id!==seat||!Number.isInteger(d.slot))return;
   place(g,d.slot);render();break
  }
  case 'race':if(g.phase==='ready'){startTurn(g);sceneAt=g.ps[g.id].pos;render()}break;
  case 'roll':if(g.id===seat&&!g.ps[seat].bot&&['roll','bonus'].includes(g.phase))doRoll();break;
  case 'reroll':if(g.id===seat&&g.phase==='choose'&&(d.i===0||d.i===1)&&rerollable(g,d.i)&&!rolling)doRoll(d.i);break;
  case 'accept':if(g.id===seat&&g.phase==='choose'&&!rolling)take();break
  case 'use':if(g.id===seat&&!g.ps[seat].bot&&!rolling){const [ua,ux]=String(d.u).split('.').map(Number);useAct(ua,ux)}break
  case 'fly':if(g.id===seat&&!g.ps[seat].bot&&g.phase==='final'&&finalMove(g))render();break
 }
}
function submitAs(seat,i,bet){
 if(g.phase!=='bid')return;
 if(g.solo){if(seat!==g.id)return;submit(g,i,0);return}
 const p=g.ps[seat];
 if(!g.wait.includes(seat)||p.bot||g.bids.some(b=>b.id===seat))return;
 if(g.market[i]==null||!Number.isInteger(bet)||bet<0||bet>p.coins)return;
 g.bids.push({id:seat,i,bet});nextBid(g)
}
// ----- client -----
function joinRoom(){
 if(!readFields())return;netClose();netStatus('방을 찾는 중…');
 openSocket({t:'join',room:net.room},m=>{
  if(m.t==='joined'){net.mode='client';net.host={send:d=>wsSend({t:'to-host',data:d}),close(){}};net.host.send({t:'hello',picker:true,v:27,name:net.name,trail:progress.trail});netStatus('연결되었습니다.');return}
  if(m.t==='data'){clientData(m.data);return}
  if(m.t==='host-left'){const was=net.started;netClose();toast('방장이 나가서 방이 닫혔습니다.');if(was||box.dataset.view==='lobby'||box.classList.contains('onlinePick'))home()}
 })
}
function clientData(d){
 if(!d||typeof d!=='object')return;
 if(d.t==='deny'){netStatus(d.why,true);netClose();return}
 if(d.t==='riders'){
  net.draft=d.round;net.started=false;net.seat=d.you;net.lobby=d.list;showDraft();return
 }
 if(d.t==='lobby'){net.draft=0;net.lobby=d.list;net.seat=d.you;if(!net.started)lobby();return}
 if(d.t==='state'){
  net.draft=0;
  const prev=g,first=!net.started||!prev?.online;
  net.started=true;net.seat=d.you;g=d.g;
  if(first||g.phase==='draw'){rolling=false;box.close();net.rollSeq=g.rollSeq||0;render();return}
  if(prev&&['ready'].includes(prev.phase)&&g.phase!=='ready')sceneAt=g.ps[g.id].pos;
  if(g.phase!=='choose'){rolling=false;net.rollSeq=g.rollSeq||0}
  if((g.rollSeq||0)!==net.rollSeq){
   net.rollSeq=g.rollSeq||0;rolling=true;render(false);
   const seq0=net.rollSeq;animateDice(g.rollIdx??-1,()=>{if(net.rollSeq===seq0){rolling=false;render(false)}});return
  }
  if(rolling)return;
  render(!prev||stateKey(prev)!==stateKey(g))
 }
}
function netAct(a,arg){
 const d={a};
 if(a==='submit'){if(pick<0)return;d.i=pick;d.bet=bet}
 else if(a==='place'){if(slot<0)return;d.slot=slot}
 else if(a==='reroll')d.i=+arg;
 else if(a==='use'){d.u=String(arg);box.open&&box.close()}
 else if(a==='startpick'){if(s5<0||s8<0)return;d.s=[s5,s8]}
 else if(a==='award'||a==='race')d.key=stateKey(g);
 if(net.mode==='host'){applyAct(net.seat,d);return}
 if(a==='again'){toast('새 판은 방장만 시작할 수 있습니다.');return}
 try{net.host.send({t:'act',...d})}catch{toast('방장에게 전달하지 못했습니다. 다시 시도하세요.')}
 if(a==='submit'){toast('입찰을 마쳤습니다.');pick=-1}
}
// ----- lobby -----
function lobby(){
 const host=net.mode==='host';
 const rows=net.lobby.map((x,i)=>'<div class="seat"><span class="lobbyIndex">'+(i+1)+'</span>'+'<b class="grow truncate">'+escapeHtml(x.name)+(i===net.seat?' <span class="small">(나)</span>':'')+'</b><span class="small">'+(i===0?'방장':x.bot?'컴퓨터':'사람')+'</span>'+(host&&x.bot?'<button class="round slimX" data-a="netkick:'+i+'" aria-label="'+escapeHtml(x.name)+' 빼기">'+icon('close')+'</button>':'')+'</div>').join('');
 popup('대기실',
  '<div class="between"><span>방 이름 <strong>'+escapeHtml(net.room)+'</strong></span><span class="small">'+net.lobby.length+' / 5명</span></div><div class="seats gap">'+rows+'</div>'+
  (host?'<div class="row gap">'+btn('컴퓨터 추가','netbot','grow')+btn('게임 시작','netstart','primary grow','play')+'</div><p class="small gap">모두 모이면 게임을 시작하세요. 사람이 먼저 캐릭터를 고르고, 컴퓨터는 남은 캐릭터를 맡습니다.</p>'
   :'<p class="gap muted">방장이 게임을 시작하기를 기다리고 있습니다.</p>')+btn('나가기','netleave','full gap'));
 box.dataset.view='lobby';
 if(host){$('[data-a=netbot]').disabled=net.lobby.length>=5;$('[data-a=netstart]').disabled=net.lobby.length<2}
}
function netGo(act,arg){
 if(net.draft){
  if(act==='draftExit'||act==='close')exitDraft();
  else if(act==='lockRider')riderSelect.confirm();
  else if(act==='rider')riderSelect.pick(+arg);
  return true
 }
 switch(act){
  case 'online':onlineMenu();return true;
  case 'nethost':hostRoom();return true;
  case 'netjoin':joinRoom();return true;
  case 'netbot':{if(net.mode!=='host'||net.lobby.length>=5)return true;const names=['컴퓨터 1','컴퓨터 2','컴퓨터 3','컴퓨터 4'];const e={bot:true,conn:null,name:''};e.name=uniqueName(names.find(n=>!net.lobby.some(x=>x.name===n))||'장인',e);net.lobby.push(e);pushLobby();return true}
  case 'netkick':{const i=+arg;if(net.mode==='host'&&net.lobby[i]?.bot){net.lobby.splice(i,1);pushLobby()}return true}
  case 'netstart':if(net.mode==='host')hostStart();return true;
  case 'netleave':netClose();box.close();return true;
  case 'close':if(box.dataset.view==='lobby'||box.dataset.view==='online'&&net.mode!=='local'&&!net.started){netClose();box.close();return true}return false;
  case 'leave':if(g?.online&&g.phase!=='won'){popup('방에서 나갈까요?','<p>'+(net.mode==='host'?'방장이 나가면 모두의 게임이 끝납니다.':'방을 나가면 컴퓨터가 대신 플레이합니다. 다시 들어올 수는 없습니다.')+'</p><div class="row gap">'+btn('계속하기','close','grow')+btn('나가기','home','primary grow')+'</div>');return true}return false
 }
 if(net.mode!=='local'&&g?.online&&NET_ACTS.includes(act)){netAct(act,arg);return true}
 return false
}
document.addEventListener('input',e=>{const k=e.target.dataset?.net;if(k)net[k]=e.target.value});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.net)hostOrJoinHint()});
function hostOrJoinHint(){netStatus('‘방 만들기’ 또는 ‘참가하기’를 누르세요.')}
// helpers used by the views
function myId(){return g.online&&(g.phase==='bid'&&!g.solo||g.phase==='setup')?net.seat:g.id}
function onlineWaiting(){
 if(!g.online)return false;
 if(g.phase==='setup')return g.ps[net.seat].b[4]!==null;
 if(g.phase==='bid')return g.solo?g.id!==net.seat:(!g.wait.includes(net.seat)||g.bids.some(b=>b.id===net.seat));
 if(g.phase==='place')return g.id!==net.seat;
 return false
}
function waitView(){
 const phase=g.phase,who=escapeHtml(g.ps[g.id].name);
 let title,rows='';
 if(phase==='setup'){title='다른 플레이어가 첫 두 장을 고르고 있습니다';rows='<div class="results">'+g.ps.map(p=>'<div class="result">'+badge(p.id)+'<b class="name truncate">'+escapeHtml(p.name)+'</b><span class="grow"></span><span class="status '+(p.bot||p.b[4]!==null?'gold':'muted')+'">'+(p.bot?'컴퓨터':p.b[4]!==null?'완료':'고르는 중')+'</span></div>').join('')+'</div>';return '<div><h2>'+title+'</h2><div class="small">모두 고르면 1라운드를 시작합니다</div></div>'+rows}
 if(phase==='place')title=who+' 님이 천을 놓고 있습니다';
 else if(g.solo)title=who+' 님이 남은 천을 고르고 있습니다';
 else{
  title='다른 플레이어의 입찰을 기다리고 있습니다';
  rows='<div class="results">'+g.wait.map(id=>'<div class="result">'+badge(id)+'<b class="name truncate">'+escapeHtml(g.ps[id].name)+'</b><span class="grow"></span><span class="status '+(g.bids.some(b=>b.id===id)||g.ps[id].bot?'gold':'muted')+'">'+(g.ps[id].bot?'컴퓨터':g.bids.some(b=>b.id===id)?'입찰 완료':'고르는 중')+'</span></div>').join('')+'</div>'
 }
 const market='<div class="market">'+g.market.map((t,i)=>t===null?'<div class="offer"><div class="sold">낙찰</div></div>':'<div class="offer">'+tiles[t]+'<span class="num">'+(i+1)+'</span>'+fabrics[t]+'</div>').join('')+'</div>';
 return '<div><h2>'+title+'</h2><div class="small">'+g.round+'라운드</div></div>'+market+rows
}

box.addEventListener('cancel',e=>{if(net.draft){e.preventDefault();exitDraft();return}if(box.dataset.view==='lobby'){e.preventDefault();netClose();box.close()}});
