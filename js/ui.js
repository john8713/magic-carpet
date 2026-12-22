"use strict";
const $=s=>document.querySelector(s),app=$('#app'),box=$('#overlay'),inks=['#e0404a','#3d7cf0','#f0c232','#efe8da','#99a2b4'];
const escapeHtml=v=>String(v).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const icons={
 sound:'<path d="M3 9v6h4l5 5V4L7 9H3ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9v6h4l5 5V4L7 9H3ZM16 9l6 6m-6 0 6-6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 small:'<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
 play:'<path d="M6 4Q6 2 8 3l13 8q1.5 1 0 2L8 21q-2 1-2-1Z" stroke="none" fill="currentColor"/>',
 book:'<path d="M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 6v15"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 home:'<path d="M2 11 12 3 22 11M5 9v12h5v-7h4v7h5V9"/>',
 restart:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
 dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1M16 16h.1m-4-4h.1M16 8h.1M8 16h.1" stroke-width="3"/>',
 globe:'<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5q4.5 4.6 0 19M12 2.5q-4.5 4.6 0 19"/>',
 crown:'<path d="M3 6l5 5 4-8 4 8 5-5-2 11H5ZM6 21h12"/>',
 speed:'<path d="m3 5 9 7-9 7Zm10 0 9 7-9 7Z"/>',
 coin:'<circle cx="12" cy="12" r="10" fill="#e99e32" stroke="#ffe59b"/><circle cx="12" cy="12" r="7" stroke="#ae5e17"/><path d="M12 6 16 12 12 18 8 12Z" fill="#fff1a7" stroke="none"/>',
 star:'<path d="M12 1 15 6 21 5 20 11 24 15 18 17 16 23 12 20 7 23 6 17 0 15 4 11 3 5 9 6Z" fill="currentColor" stroke="none"/>'
};
function icon(k){return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'}
function ornament(){
 return '<svg class="orn" viewBox="0 0 360 66" fill="none" stroke="currentColor" aria-hidden="true">'+[1,-1].map(i=>'<g transform="translate(180 0) scale('+i+' 1)"><path d="M23 40Q36 44 49 34T75 40H168M24 45Q44 58 65 45H136M78 41q14-19 29 0M94 41q-2-8 8-6M48 35q-4-9 5-10t8 6Q57 41 49 35"/><path fill="currentColor" d="M169 40l-6-2 6-2 6 2Z M121 44l6-2 6 2-6 2ZM32 34l4-5 4 5-4 4Z"/><path d="M0 2Q-2 9 11 16T22 37Q22 51 0 62"/></g>').join('')+'<path fill="currentColor" stroke="none" d="M188 17a18 18 0 1 0 9 22 15 15 0 1 1-9-22ZM188 21l2.5 6L197 29l-6.5 2-2.5 7-2-7-7-2 7-2Z"/></svg>'
}
function riderOf(id){return g?.ps[id]?.rider??id}
function badge(id){return rawBadge(riderOf(id))}
function rawBadge(id){if(portraits[id])return '<span class="badge av" style="--pc:'+inks[id]+'"><img src="'+portraits[id]+'" alt=""></span>';return '<span class="badge" style="--pc:'+inks[id]+'"><svg viewBox="0 0 32 32"><path fill="currentColor" stroke="#ffeca7" d="m16 1 5 5 7 1 1 7 2 3-4 5-1 5-6 1-4 3-5-3-6-1-1-6-3-5 4-6 1-5 6-1Z"/><circle cx="16" cy="16" r="10" fill="#132444"/><text x="16" y="21" text-anchor="middle" font-size="15" font-family="Georgia" font-weight="bold" fill="currentColor">'+(id+1)+'</text></svg></span>'}
const motif=[
 '<path d="M25 40h33a7 7 0 1 0-7-7M20 51h52a6 6 0 1 0-6-6M28 62h26a6 6 0 1 1-6 6" stroke-width="4.3"/>',
 '<path d="m60 19 4 14 14 4-14 5-4 14-5-14-14-5 14-4Zm-23 28 4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" fill="#fff4bd"/><circle cx="67" cy="65" r="3"/><circle cx="32" cy="34" r="2"/>',
 '<circle cx="50" cy="50" r="15" fill="#ffdd76"/>'+seq(12).map(j=>'<path transform="rotate('+j*30+' 50 50)" d="M50 19 53 30 47 30Z" fill="#ffdf80"/>').join(''),
 '<path d="M50 18 79 50 50 82 21 50ZM50 30 68 50 50 70 32 50Z" stroke-width="3"/><path d="m50 39 7 11-7 11-7-11Z" fill="#fff1c1"/>',
 '<path d="M57 24a27 27 0 1 0 18 39A24 24 0 0 1 57 24" fill="#fff4c7"/><path d="m65 29 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" fill="#ffe18e"/>',
 '<path d="M27 37 40 49 50 29 60 49 73 37 68 64H32Z" fill="#ffe193"/><path d="M32 70h36" stroke-width="4"/><path d="M50 44 55 53 50 60 45 53Z" fill="#a96314"/><circle cx="27" cy="34" r="3"/><circle cx="73" cy="34" r="3"/><circle cx="50" cy="25" r="3"/>'
];
const tiles=motif.map((s,t)=>'<svg viewBox="0 0 100 100" class="tile" role="img" aria-label="'+fabrics[t]+'의 천"><rect width="100" height="100" rx="4" fill="'+['#117453','#68389c','#cb8616','#b93340','#23559b','#814221'][t]+'"/><path d="M2 2h96v96H2Z M7 7h86v86H7Z" stroke="#ffda92" fill="none" stroke-width="1.3"/><path d="M50 5 95 50 50 95 5 50Z" stroke="#ffe7a1" stroke-opacity=".43" fill="#031738" fill-opacity=".14"/>'+seq(4).map(j=>'<g transform="rotate('+j*90+' 50 50)" fill="#ffe29a"><path d="M11 11h16l-8 3-5 5-3 8Zm11 6 4 5-4 4-5-4Z"/><path d="M50 6l4 5-4 4-4-4Z"/><path d="M25 17 42 8M17 25 8 42" stroke="#ffd287" fill="none"/></g>').join('')+'<g fill="none" stroke="#ffe5a2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+s+'</g></svg>');
function btn(txt,a,cls='',ico=''){return '<button type="button" class="btn '+cls+'" data-a="'+a+'">'+(ico?icon(ico):'')+txt+'</button>'}
const round=(a,k,name)=>'<button class="round" data-a="'+a+'" title="'+name+'" aria-label="'+name+'">'+icon(k)+'</button>';
function coins(n){return '<span class="coins">'+icon('coin')+n+'</span>'}
const key='carpet-v4-game';let g=null,saved=null,sound=true,fast=false,context=null,active=false,bet=0,pick=-1,slot=-1,chooser,clockTimer,toastTimer,rolling=false,serial=0,s5=-1,s8=-1,comboPref=null;
try{saved=JSON.parse(localStorage.getItem(key));sound=localStorage.getItem('carpet-fx')!=='off'}catch{}
function save(){
 if(g.online)return;
 saved=g.phase==='won'?null:g;
 try{if(saved)localStorage.setItem(key,JSON.stringify(g));else localStorage.removeItem(key)}catch{}
}
function chime(tones=[440,660],vol=.04,dur=.18){
 if(!sound)return;
 try{context??=new AudioContext();if(context.state==='suspended')context.resume();
 tones.forEach((freq,i)=>{let o=context.createOscillator(),v=context.createGain(),t=context.currentTime+i*dur*.49;o.type='sine';o.frequency.value=freq;o.connect(v);v.connect(context.destination);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+.015);v.gain.exponentialRampToValueAtTime(.0001,t+dur*1.45);o.start(t);o.stop(t+dur*1.5)})}catch{}
}
function toolsRow(play=false,race=false){return '<div class="tools">'+(race?round('speed','speed',fast?'보통 속도로 보기':'빠르게 보기'):'')+ (play?round('album','crown','마법 도감과 업적'):'')+round('sound',sound?'sound':'mute',sound?'소리 끄기':'소리 켜기')+(play?round('help','book','게임 방법')+round('leave','home','처음 화면'):document.fullscreenEnabled?round('fullscreen',document.fullscreenElement?'small':'full','전체 화면'):'')+'</div>'}
function header(text,race=false){
 return '<header class="bar"><button class="brand" data-a="leave" aria-label="처음 화면"><img src="assets/images/logo.svg" alt="마법의 양탄자"></button><div class="stageName">'+text+'</div>'+toolsRow(true,race)+'</header>'
}
function toast(s){clearTimeout(toastTimer);$('#toast').textContent=s;$('#toast').className='show';toastTimer=setTimeout(()=>$('#toast').className='',2050)}
function home(keepRoom=false){
 stopGuide(false);shop.close();
 ceremony.reset();metal.reset();
 if(!keepRoom&&net.mode!=='local')netClose();music('title');serial++;active=false;rolling=false;clearTimeout(clockTimer);cancelAnimationFrame(skyFrame);box.close();document.body.className='home';
 $('#ambient').innerHTML=seq(47).map(i=>'<i style="top:'+rand(100)+'%;left:'+rand(99)+'%;width:'+(1+rand(3))+'px;aspect-ratio:1;animation-delay:-'+rand(8)+'s;animation-duration:'+(4+rand(6))+'s"></i>').join('');
 const menu=(a,k,l,on)=>'<button data-a="'+a+'" class="bigBtn '+(on?'main':'')+'"><span>'+icon(k)+l+'</span></button>';
 app.innerHTML='<section class="titleStage">'+toolsRow()+'<div class="titleMenu"><h1><img src="assets/images/logo.svg" alt="마법의 양탄자"></h1><div class="english">MAGIC CARPET</div><div class="titleBtns">'+(saved?menu('resume','play','이어 하기',true):'')+menu('setup',saved?'restart':'play',saved?'새 게임':'게임 시작',!saved)+menu('online','globe','온라인 플레이')+menu('help','book','게임 방법')+'</div>'+progress.shortcuts()+'<nav class="library"><a target="_blank" href="docs/Magic-Carpet-KR.pdf?v=27">규칙서 PDF</a>'+('<button data-a="movie">해설 영상</button>')+'</nav></div></section>'
}
function popup(title,body,wide=false){
 stopGuide();
 box.className=wide?'wide':'';box.dataset.view='';box.innerHTML='<div class="dhead between"><h2>'+title+'</h2>'+round('close','close','닫기')+'</div><div class="db">'+body+'</div>';if(!box.open)box.showModal();box.scrollTop=0
}
function spellGuide(k){
 const [name,ids,shape,desc]=spells[k],t=cloth(k);
 return '<div class="guideItem"><div class="sample">'+seq(12).map(i=>ids.includes(i+1)?tiles[t]:'<i>'+(i+1)+'</i>').join('')+'</div><div><b style="color:'+colors[t]+'">'+name+'</b> <small>· '+fabrics[t]+'</small><div class="small">'+shape+'</div><div>'+desc+'</div></div></div>'
}
function help(tab=0){
 const pages=[
 '<h3>왕궁에 가장 먼저 도착하세요</h3><p>경매로 천을 모아 양탄자를 짜고, 완성한 문양의 마법으로 하늘길을 날아가는 게임입니다.</p><p>일반 게임에서는 참가 인원(2~5명)과 내 캐릭터를 고릅니다. 나머지 자리는 컴퓨터가 맡습니다. 온라인에서는 같은 방에 모인 뒤 방장이 게임을 시작합니다. 캐릭터를 고르고 ‘선택 확정’을 누르세요. 같은 캐릭터를 고르면 먼저 확정한 사람이 가져갑니다.</p><h3>01　양탄자 준비</h3><p>먼저 이번에 달릴 맵을 추첨합니다. 각자 금화 30개를 받고, 원하는 천 두 장을 골라 양탄자의 5번과 8번 칸에 놓습니다. 같은 종류로 두 장을 골라도 됩니다.</p><p>주머니에는 여섯 종류의 천이 같은 수만큼 들어 있습니다. 종류별로 2인 게임은 6장, 3인은 8장, 4인은 10장, 5인은 13장입니다.</p><h3>02　비밀 경매</h3><p>라운드마다 참가자 수보다 한 장 많은 천이 시장에 나옵니다. 원하는 천 한 장과 입찰액을 다른 사람 모르게 정하세요. 금화 0개로도 입찰할 수 있습니다.</p><p>천마다 가장 많은 금화를 건 사람이 낙찰받습니다. 최고액이 같으면 해당하는 사람끼리 D4를 굴려 가장 큰 눈이 나온 사람이 가져갑니다. 또 비기면 비긴 사람끼리 다시 굴립니다. 금화는 낙찰받은 사람만 냅니다.</p><h3>03　천 놓기</h3><p>낙찰받은 천은 빈칸에 놓습니다. 한 번 놓은 천은 옮길 수 없습니다.</p><p>천을 얻지 못한 사람끼리는 남은 천을 두고 다시 입찰합니다. 한 명만 남으면 남은 두 장 중 한 장을 무료로 가져가고, 마지막 한 장은 버립니다. 이렇게 10라운드를 마치면 양탄자가 완성됩니다.</p><h3>04　신비한 골동품 상점</h3><p>11라운드와 12라운드에는 상인 하킴의 상점에서 골동품을 경매합니다. 골동품은 라운드마다 참가자 수보다 하나 적게 나옵니다. 모두 여덟 가지이며, 한 게임에 같은 골동품이 두 번 나오지는 않습니다.</p><p>입찰 방법은 천 경매와 같습니다. 한 사람이 한 라운드에 하나만 얻을 수 있고, 얻지 못한 사람끼리 남은 골동품에 다시 입찰합니다. 골동품이 모두 팔리면 라운드가 끝나므로, 라운드마다 한 사람은 빈손으로 돌아갑니다. 다음 라운드에는 모두 다시 참여합니다.</p><p>2인 게임에서는 11라운드에만 경매합니다. 11라운드에 골동품을 얻지 못한 사람은 12라운드에 ‘하킴의 선물’을 받습니다.</p><p>남은 금화가 많을수록 경주에서 먼저 출발합니다. 금화를 아껴 두는 것도 전략입니다.</p>',
 '<p class="small">문양에 표시된 칸을 같은 종류의 천으로 채우면 마법이 완성됩니다. ㄱ자 문양은 돌리거나 뒤집어도 됩니다.</p><h3>마법이 여러 개일 때</h3><p>같은 천으로 마법을 여러 개 완성했다면, 칸이 하나도 겹치지 않는 마법은 모두 적용됩니다. 칸이 겹치면 단계가 더 높은 마법만 적용됩니다. 같은 마법을 여러 번 완성해도 효과는 한 번만 적용됩니다.</p><p>가장 유리한 조합은 자동으로 찾아 줍니다. 단계가 높은 마법부터 가능한 한 많이 적용합니다.</p><p>예를 들어 1~9번 칸을 모두 신기루로 채우면 운명의 교차(1·3·5·7·9번)와 환영(2·4·6·8번)이 함께 적용됩니다. 오른쪽 주사위는 5로 고정되고, 왼쪽 주사위는 두 번까지 다시 굴릴 수 있습니다.</p><h3>칸이 겹쳐도 적용되는 마법</h3><p>달의 저주와 황금의 증폭은 예외입니다. 달의 저주는 초승달이나 달의 인도와 칸이 겹쳐도 적용되고, 황금의 증폭은 행운의 축복이나 왕의 총애와 칸이 겹쳐도 적용됩니다.</p><h3>마법 카드</h3><p>문양을 완성하면 카드를 얻습니다. 카드는 양탄자 아래와 수집 마법 도감에서 3D로 볼 수 있습니다. ‘보관’이라고 표시된 카드는 더 높은 마법에 밀려 경주에서 효과를 내지 않습니다.</p><div class="guide gap">'+seq(6).flatMap(t=>[12+t,2*t,2*t+1]).map(spellGuide).join('')+'</div>',
 '<h3>출발 순서</h3><p>남은 금화가 많은 사람부터 출발합니다. 금화 수가 같으면 D4를 굴려 더 큰 눈이 나온 사람이 먼저 출발합니다. 이 순서는 경주가 끝날 때까지 바뀌지 않습니다.</p><p>모두 0번 칸에서 출발합니다. 다만 행운의 축복이 있으면 4번 칸, 왕의 총애가 있으면 10번 칸에서 출발합니다. 두 마법이 모두 적용되면 14번 칸에서 출발합니다.</p><h3>주사위와 재굴림</h3><p>기본 주사위는 D4 두 개입니다. 순풍이 있으면 왼쪽 주사위가 D6으로, 폭풍이 있으면 D8로 바뀝니다. 운명의 교차가 있으면 오른쪽 주사위를 굴리지 않고 5로 고정합니다. 고정된 주사위는 다시 굴릴 수 없습니다.</p><p>환영이 있으면 매 차례 두 번까지 주사위를 하나씩 골라 다시 굴릴 수 있습니다. 작은 환영이 있으면 매 차례 한 번, 1이 나온 주사위 하나를 다시 굴릴 수 있습니다.</p><h3>산들바람</h3><p>산들바람이 있으면 왼쪽 주사위에서 나온 1을 3으로 계산합니다. 다시 굴리기를 모두 마친 뒤에 바꾸고, 바꾼 눈으로 두 눈의 합과 더블(같은 눈) 여부를 따집니다. 순풍이나 폭풍과 함께 적용되면 D6이나 D8에서 나온 1도 3으로 계산합니다.</p><h3>추가 굴림</h3><p>별의 기적이나 쌍둥이 별이 발동하면 주사위를 한 번 더 굴려 처음 결과에 더합니다. 추가 굴림은 한 차례에 한 번뿐입니다. 추가로 굴린 주사위도 재굴림 횟수가 남아 있으면 다시 굴릴 수 있습니다.</p><h3>이동 거리 계산</h3><p>굴린 눈을 모두 더한 값이 초승달, 달의 인도, 달빛 협곡에서 정한 최솟값보다 작으면 최솟값으로 올립니다. 최솟값이 여러 개면 가장 큰 값을 씁니다. 그다음 마법으로 늘거나 줄어드는 칸 수를 더하고, 마지막으로 맵 효과를 더합니다. 이동 거리는 0칸보다 작아지지 않습니다.</p><p>태양의 가호와 찬란한 태양이 모두 적용되면 3칸을 더 갑니다. 황금의 증폭은 마법으로 늘거나 줄어드는 칸 수만 두 배로 늘립니다. 예를 들어 두 눈의 합이 5이고 태양의 가호와 황금의 증폭이 있으면 5 + 1 × 2, 모두 7칸을 이동합니다.</p><h3>승리</h3><p>한 칸에 여러 명이 있어도 됩니다. 결승점인 왕궁에 가장 먼저 도착한 사람이 곧바로 승리합니다. 정확한 수로 도착하지 않아도 됩니다.</p>'
 ];
 pages.push('<p class="small">골동품은 한 번 쓰면 사라집니다. 내 차례에 쓸 수 있는 골동품이 있으면 카드가 빛나고, 카드를 누르면 바로 쓸 수 있습니다. 쓰는 때가 서로 다른 골동품은 한 차례에 함께 써도 됩니다.</p><div class="timing"><p><b>굴림 전</b> 주사위를 굴리기 전에 씁니다. 쓴 뒤에 평소처럼 주사위를 굴립니다.</p><p><b>굴림 대신</b> 주사위를 굴리지 않고 씁니다. 효과를 적용하면 차례가 끝납니다.</p><p><b>굴림 후</b> 주사위를 굴린 뒤, 결과를 확정하기 전에 씁니다.</p><p><b>굴림 확정 후</b> 결과를 확정한 뒤, 이동하기 전에 씁니다.</p></div><p class="small">손거울, 나침반, 어젯밤 이야기로 이동할 때는 내 양탄자 마법과 맵 효과를 적용하지 않습니다. 어젯밤 이야기는 앞 차례 사람이 움직이지 않았거나 경주의 첫 차례이면 쓸 수 없습니다. 하킴의 선물은 2인 게임에서만 나옵니다.</p><div class="antiqueList">'+antiques.map((x,a)=>antiqueInfo(a)).join('')+'</div>');
 pages.push('<div class="guide">'+routes.map(m=>routeCard(m)).join('')+'</div>');
 popup('게임 방법','<div class="seg" style="margin-top:0">'+['준비·경매','마법 목록','경주','골동품','맵'].map((x,i)=>'<button data-a="help:'+i+'" class="'+(tab===i?'on':'')+'">'+x+'</button>').join('')+'</div><div class="copy">'+pages[tab]+'</div><p class="small gap">버전 2.7 · 일반 게임은 자동으로 저장됩니다. 온라인 게임은 저장되지 않습니다.</p>',true)
}
function rug(b,placeMode=false){
 return '<div class="rug"><div class="back"></div>'+b.map((t,i)=>{let empty=t==null,sel=empty&&slot===i&&placeMode,tag=empty&&placeMode?'button':'div';
 return '<'+tag+' class="space '+(!empty?'filled':placeMode?'active':'')+(sel?' sel':'')+'" '+(tag==='button'?'data-a="slot:'+i+'"':'')+' aria-label="'+(i+1)+'번 '+(empty?'빈칸':fabrics[t])+'">'+(empty&&!sel?i+1:(sel?tiles[g.queue[0].t]:tiles[t])+'<sup>'+(i+1)+'</sup>')+'</'+tag+'>'
 }).join('')+'</div>'
}
function chips(arr,empty='아직 완성된 마법이 없습니다',click=true){return '<div class="spells">'+(arr.length?arr.map(k=>'<'+(click?'button data-a="spell:'+k+'"':'span')+' class="chip" style="--fc:'+colors[cloth(k)]+'">'+spells[k][0]+'</'+(click?'button':'span')+'>').join(''):'<span class="small">'+empty+'</span>')+'</div>'}
function pname(id){return '<span class="truncate">'+escapeHtml(g.ps[id].name)+'</span>'}
function inspect(i){
 const p=g.ps[i];popup(escapeHtml(p.name)+' 님의 양탄자','<div class="between">'+coins(p.coins)+'<span class="small">'+(p.bot?'컴퓨터':!g.online||p.id===net.seat?'나':'사람')+' · '+p.b.filter(v=>v!==null).length+' / 12장</span></div><div style="padding:16px 0">'+rug(p.b)+'</div>'+metal.shelf(p)+btn('마법 목록','help:1','full gap','book'))
}
function roster(id){
 return '<div class="players">'+g.ps.map(p=>'<button data-a="inspect:'+p.id+'" class="person '+(p.id===id?'current':'')+'"><span class="row">'+badge(p.id)+pname(p.id)+'</span><span class="row">'+coins(p.coins)+'<small>· '+(p.bot?'컴퓨터':!g.online||p.id===net.seat?'나':'사람')+'</small></span></button>').join('')+'</div>'
}
function loom(p,placing){
 
 return '<section class="pane loom"><div class="between"><div class="row">'+badge(p.id)+'<h3>'+escapeHtml(p.name)+' 님의 양탄자</h3></div>'+btn('마법 목록','help:1','slim','book')+'</div>'+rug(p.b,placing)+metal.shelf(p)+'</section>'
}
function duelView(){
 return g.actions.map(a=>'<div class="duel center"><strong class="small">'+a.label+'</strong><div class="row">'+a.ids.map((id,j)=>'<div><canvas class="die" data-num="'+a.values[j]+'" data-sides="4"></canvas><div class="small">'+escapeHtml(g.ps[id].name)+' · '+a.values[j]+'</div></div>').join('')+'</div></div>').join('')
}
function art(m){
 return '<div class="landscape land'+m.id+'" role="img" aria-label="'+m.name+'"></div>'
}
function routeCard(m){
 return '<article class="routeCard">'+art(m)+'<h3>'+m.name+' <small>'+m.end+'칸</small></h3><p>'+m.note+'</p></article>'
}
function drawView(){
 const host=net.mode!=='client',m=route(g);
 return header('경주 맵 추첨')+'<div class="drawWrap"><div class="drawFrame"><div class="drawPhoto">'+art(m)+'</div><div class="drawText"><div class="eyebrow" id="drawStatus">오늘의 경주</div><h2 id="drawName">'+m.name+'</h2><p id="drawNote">'+m.note+'</p></div>'+(host?'<button class="btn primary full" data-a="confirmMap" disabled>첫 두 장 고르기</button>':'<p class="small center">방장이 버튼을 누르면 천을 고를 수 있습니다.</p>')+'</div></div>'
}
let revealTimer;
function drawEffect(){
 clearTimeout(revealTimer);
 const token=serial,m=route(g);
 let count=matchMedia('(prefers-reduced-motion: reduce)').matches?0:13;
 function tick(){
  if(token!==serial||g.phase!=='draw')return;
  const a=routes[(m.id+count)%6];
  $('.drawPhoto').innerHTML=art(a);
  $('#drawName').textContent=a.name;$('#drawStatus').textContent=count?'맵 추첨 중':a.end+'칸  /  '+a.label;
  $('#drawNote').textContent=count?'':a.note;
  if(count){chime([330+count*29],.018,.07);revealTimer=setTimeout(tick,65+Math.pow(13-count--,2)*1.6)}
  else{chime([392,523,659,784]);$('.drawFrame').classList.add('selected');let b=$('[data-a=confirmMap]');if(b)b.disabled=false}
 }tick()
}
function build(){
 const p=g.ps[myId()],phase=g.phase;
 const top=header('<button class="mapInfo" data-a="mapInfo">'+route(g).name+' · '+route(g).end+'칸</button><span class="eyebrow">'+(g.round>10?'골동품 상점 '+(g.round-10)+' / 2':g.round?g.round+' / 10':'게임 준비')+'</span>');
 if(phase==='draw')return drawView();
 if(phase==='pass')return top+'<div class="centerPanel"><div class="pane center">'+ornament()+'<h2>'+escapeHtml(p.name)+' 님의 차례</h2><p class="gap muted">이 사람에게 기기를 넘겨주세요. 다른 분들은 잠시 화면을 보지 말아 주세요.</p>'+btn(g.next==='setup'?'첫 두 장 고르기':g.solo?'남은 천 고르기':'입찰하기','unveil','primary full gap')+'</div></div>';
 let right='',player=phase==='reveal'?(g.ps.find(x=>!x.bot)||g.ps[0]):p;
 if(g.online)player=g.ps[net.seat];
 if(onlineWaiting()){right=waitView()}else if(phase==='setup'){right=setupView(p)}else if(phase==='bid'){
 right='<div class="between"><div><h2>'+(g.solo?'남은 천 고르기':g.sub>1?'재경매':'비밀 경매')+'</h2><div class="small">'+g.round+'라운드 · 남은 천 '+g.market.filter(t=>t!=null).length+'장</div></div><span class="small">보유 금화　'+coins(p.coins)+'</span></div><p class="muted">'+(g.solo?'남은 천 두 장 중 한 장을 무료로 가져가세요.':'원하는 천 한 장을 고르고 입찰액을 정하세요.')+'</p><div class="market">'+g.market.map((t,i)=>t===null?'<div class="offer"><div class="sold">낙찰</div></div>':'<button data-a="pick:'+i+'" class="offer '+(pick===i?'on':'')+'" aria-pressed="'+(pick===i)+'">'+tiles[t]+'<span class="num">'+(i+1)+'</span>'+fabrics[t]+'</button>').join('')+'</div><div class="bidrow" '+(g.solo?'hidden':'')+'><b>입찰액</b><button class="round" data-a="minus" aria-label="금화 1개 줄이기">−</button><input aria-label="입찰액" type="range" min="0" max="'+p.coins+'" value="'+bet+'" id="amount"><button class="round" data-a="plus" aria-label="금화 1개 늘리기">+</button><div id="total">'+coins(bet)+'</div></div><button id="bidBtn" class="btn primary full" data-a="submit" '+(pick<0?'disabled':'')+'>'+(pick<0?(g.solo?'가져갈 천을 고르세요':'입찰할 천을 고르세요'):fabrics[g.market[pick]]+(g.solo?'의 천 가져가기':'의 천에 입찰하기'))+'</button>'
 }else if(phase==='reveal'){
 right='<div class="between"><h2>경매 결과</h2><span class="small">'+g.round+'라운드</span></div><div class="results">'+g.wait.map(id=>{
 let b=g.bids.find(x=>x.id===id),w=g.wins.find(x=>x.id===id),free=g.free===id,t=g.market[b?.i??w.i];
 return '<div class="result">'+badge(id)+'<b class="name truncate">'+escapeHtml(g.ps[id].name)+'</b>'+tiles[t]+'<span class="grow">'+((b?.i??w.i)+1)+'번 '+fabrics[t]+'</span>'+coins(b?.bet||0)+'<span class="status '+(w&&!free?'gold':'muted')+'">'+(free?'무료':w?'낙찰':'재입찰')+'</span></div>'}).join('')+'</div>'+duelView()+(g.free!=null?'<p class="small">'+escapeHtml(g.ps[g.free].name)+' 님이 <strong>'+fabrics[g.market[g.wins.find(w=>w.id===g.free).i]]+'의 천</strong>을 무료로 가져갑니다.</p>':'')+btn(g.wins.some(w=>!g.ps[w.id].bot)?'천 놓기':g.wait.length>g.wins.length?'남은 천 재경매':g.round===10?'골동품 상점으로':'다음 라운드','award','primary full')
 }else{
 const t=g.queue[0].t;let b=p.b.slice();if(slot!==-1)b[slot]=t;
 const gained=magic(b).filter(k=>!magic(p.b).includes(k));
 right='<div class="center"><div class="small">'+g.round+'라운드</div><h2>'+escapeHtml(p.name)+' 님의 차례</h2></div><div class="center"><div class="focusTile">'+tiles[t]+'</div><h3 style="color:'+colors[t]+'">'+fabrics[t]+'의 천</h3></div><p class="center muted">'+(gained.length?'<strong>'+gained.map(k=>spells[k][0]).join(' · ')+' 완성!</strong>':slot<0?'천을 놓을 빈칸을 고르세요.':'한 번 놓은 천은 옮길 수 없습니다.')+'</p><button class="btn primary full" data-a="place" '+(slot===-1?'disabled':'')+'>'+(slot<0?'놓을 칸을 고르세요':(slot+1)+'번 칸에 놓기')+'</button>'
 }
 if(phase==='setup')player=startPreview(player);
 return top+'<div class="table">'+loom(player,phase==='place'&&player.id===g.id)+'<div class="rightSide">'+roster(player.id)+'<section class="pane">'+right+'</section></div>'+combo(player)+'</div>'
}
function spellProgress(b,k){
 const t=cloth(k);
 if(k===9){const n=b.filter(v=>v===4).length;return {n,need:5,mask:[],blocked:false}}
 let best=null;
 for(const m of masks[k]){let n=0,ok=true;for(const i of m){if(b[i]===t)n++;else if(b[i]!==null){ok=false;break}}if(ok&&(!best||n>best.n))best={n,mask:m}}
 if(best)return {n:best.n,need:best.mask.length,mask:best.mask,blocked:false};
 return {n:0,need:spells[k][1].length,mask:spells[k][1].map(i=>i-1),blocked:true}
}
function combo(p){
 let b=p.b.slice(),focus=null;
 if(g.phase==='setup'&&g.ps[p.id].b[4]===null)focus=s8>=0?s8:s5>=0?s5:null;
 if(g.phase==='place'&&p.id===g.id){focus=g.queue[0].t;if(slot>=0)b[slot]=focus}
 else if(g.phase==='bid'&&pick>=0&&g.market[pick]!=null)focus=g.market[pick];
 const layout=spellLayout(b),live=[...layout.keys()],before=magic(p.b);
 const rows=seq(6).flatMap(t=>[12+t,2*t,2*t+1]).sort((a,b)=>Number(cloth(b)===focus)-Number(cloth(a)===focus)).map(k=>{const s=spells[k];
  const t=cloth(k),pr=spellProgress(b,k);if(layout.has(k))pr.mask=layout.get(k);const done=live.includes(k)||(k!==9&&pr.n===pr.need&&!pr.blocked);
  const cells=seq(12).map(i=>{const inM=k===9?b[i]===4:pr.mask.includes(i);return '<i class="'+(inM?(b[i]===t?'have':'need'):b[i]!=null?'other':'')+'"></i>'}).join('');
  const cnt=done?(live.includes(k)?'적용':'보관'):pr.blocked?'막힘':pr.n+'/'+pr.need;
  return '<button data-a="spell:'+k+'" class="cb'+(focus===t?' hot':'')+(live.includes(k)?' done':'')+(pr.blocked&&!done?' blocked':'')+(live.includes(k)&&!before.includes(k)?' gain':'')+'" title="'+s[2]+', '+s[3]+'" style="--fc:'+colors[t]+'"><span class="mini">'+cells+'</span><span style="text-align:left"><b><span class="swatch"></span>'+s[0]+'</b><div class="fx">'+s[3]+'</div></span><span class="cnt">'+cnt+'</span></button>'
 }).join('');
 return '<details class="pane combo"'+(comboOpen()?' open':'')+'><summary><h3>마법 문양</h3><span class="small">완성한 마법 '+live.filter(k=>k!==9).length+'개</span></summary><div class="comboBody"><p class="note">'+(focus!=null?'<span class="swatch" style="--fc:'+colors[focus]+'"></span>'+fabrics[focus]+'의 천으로 만드는 마법을 강조했습니다.':'천을 누르면 그 천으로 만들 수 있는 마법이 강조됩니다.')+' 완성한 마법에는 적용된 칸이, 아직 완성하지 못한 마법에는 완성에 가장 가까운 자리가 표시됩니다.</p></div><div class="comboList'+(focus!=null?' focus':'')+'">'+rows+'</div></details>'
}
function startPreview(p){return p.b[4]!==null?p:{...p,b:p.b.map((v,i)=>i===4&&s5>=0?s5:i===7&&s8>=0?s8:v)}}
function setupView(p){
 const rows=[[5,s5,s8],[8,s8,s5]].map(([n,mine,other])=>'<div class="startRow"><b>'+n+'번 칸</b><div class="market">'+fabrics.map((f,t)=>{const avail=bagLeft(g,t)-(other===t?1:0);return '<button class="offer'+(mine===t?' on':'')+'" data-a="st'+n+':'+t+'" aria-pressed="'+(mine===t)+'" '+(avail<1?'disabled':'')+'>'+tiles[t]+'<span class="left">'+Math.max(0,avail)+'</span>'+f+'</button>'}).join('')+'</div></div>').join('');
 return '<div><h2>첫 두 장 고르기</h2><div class="small">'+escapeHtml(p.name)+' 님, 5번과 8번 칸에 놓을 천을 고르세요.</div></div>'+rows+'<p class="small">숫자는 주머니에 남은 천의 장수입니다.</p><button class="btn primary full" data-a="startpick" '+(s5<0||s8<0?'disabled':'')+'>'+(s5<0||s8<0?'천 두 장을 고르세요':'이대로 시작하기')+'</button>'
}
function comboOpen(){return comboPref??!matchMedia('(max-width:740px)').matches}
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('combo'))comboPref=e.target.open},true);
function ready(){
 return header('경주 준비')+'<div class="centerPanel"><div class="pane"><div class="center"><h2>양탄자가 완성되었습니다</h2><p class="small gap">남은 금화가 많은 사람부터 출발합니다. 이름을 누르면 그 사람의 양탄자와 카드를 볼 수 있습니다.</p></div><div class="gap">'+g.order.map((id,i)=>'<button class="readyItem" data-a="inspect:'+id+'"><strong>'+(i+1)+'</strong>'+badge(id)+'<span class="name truncate">'+escapeHtml(g.ps[id].name)+'</span>'+coins(g.ps[id].coins)+chips(g.ps[id].fx,'기본 굴림',false)+relics(g.ps[id])+'<span class="small">'+g.ps[id].pos+'번 칸</span></button>').join('')+'</div>'+duelView()+btn('경주 시작','race','full primary gap','play')+'</div></div>'
}
function mathLine(d){
 return (d.label?escapeHtml(d.label):'합 '+d.sum+(d.floor>d.sum?' → 최소 '+d.floor:'')+(d.mod?(d.mod>0?' + ':' − ')+Math.abs(d.mod)+(d.amp===2?' × 2':''):''))+(d.plus?' · 골동품 '+(d.plus>0?'+':'−')+Math.abs(d.plus):'')+(d.terrain?' · 맵 '+(d.terrain>0?'+2':'−2'):'')+(d.curse?' · 향로 −'+d.curse:'')+(d.oasis?' · 오아시스 +'+d.oasis:'')
}
function relics(p,live=false,act=live){
 const held=[...(p.items||[]).map(a=>[a,0]),...(p.spent||[]).map(a=>[a,1])];
 if(!held.length)return '';
 return '<span class="relics">'+held.map(([a,used])=>{
  const ok=act&&!used&&canUse(g,a),tag=live?'button':'span';
  return '<'+tag+' class="relic'+(used?' used':'')+(ok?' ready':'')+'"'+(live?' data-a="antique:'+a+'"':' data-relic="'+a+'"')+' title="'+antiques[a][0]+(used?' · 사용함':' · '+antiques[a][1])+'"><img src="'+shop.thumb(a)+'" alt="'+antiques[a][0]+'">'+(live&&!used?'<span>'+antiques[a][0]+'<small>'+antiques[a][1]+'</small></span>':'')+'</'+tag+'>'}).join('')+'</span>'
}
function antiqueInfo(a){
 return '<div class="antiqueInfo"><button class="relicPeek" data-a="antique:'+a+'" title="3D 카드 보기" aria-label="'+antiques[a][0]+' 3D 카드 보기"><img src="'+shop.thumb(a)+'" alt=""></button><div><h3>'+antiques[a][0]+'</h3><p class="gold small">'+antiques[a][1]+' · 일회용</p><p>'+antiques[a][2]+'</p></div></div>'
}
function useChoice(a){
 const me=g.ps[g.id],opts=itemTargets(g,a);
 const label=x=>a===4?(x?'오른쪽':'왼쪽')+' 주사위 · D'+g.dice[x]+' '+g.values[x]+' → '+g.dice[x]:escapeHtml(g.ps[x].name)+' · '+g.ps[x].pos+'번 칸'+(a===0?' ('+(g.ps[x].pos-me.pos)+'칸 앞)':'');
 popup(antiques[a][0],antiqueInfo(a)+'<div class="choiceList gap">'+opts.map(x=>btn(label(x),'use:'+a+'.'+x,'full')).join('')+'</div>'+btn('취소','close','full gap'))
}
function useAct(a,x){
 if(rolling||!useItem(g,a,x))return false;
 box.open&&box.close();
 if(a===2||a===4){g.rollSeq=(g.rollSeq||0)+1;g.rollIdx=a===2?-1:x;rolling=true;render(false);animateDice(g.rollIdx,()=>{rolling=false;render(false)});return true}
 render();return true
}
let itemSeen=0;
function openRelic(a){
 if(!Number.isInteger(a)||!antiques[a])return;
 const owner=g?.ps?.find(p=>p.items?.includes(a)||p.spent?.includes(a));
 const racing=g&&['roll','choose','bonus','final'].includes(g.phase);
 const mine=racing&&owner&&owner.id===g.id&&!owner.bot&&(!g.online||g.id===net.seat);
 relicView.open(a,{owner:owner?.name,used:!!owner?.spent?.includes(a),use:!!(mine&&!rolling&&owner.items.includes(a)&&canUse(g,a)),note:mine&&a===7&&owner.items.includes(a)&&g.phase==='roll'&&!g.first?(lastSteps(g)>0?'지금 쓰면 '+Math.max(0,lastSteps(g)-(owner.curse||0))+'칸 이동합니다. ('+escapeHtml(g.ps[g.last.id].name)+' 님이 나아간 칸: '+lastSteps(g)+')':'앞 차례에 나아간 사람이 없어 지금은 쓸 수 없습니다.'):''})
}
// Antiques shown inside another button (ready screen) open on their own.
document.addEventListener('click',e=>{const t=e.target.closest('[data-relic]');if(!t)return;e.stopPropagation();e.preventDefault();openRelic(+t.dataset.relic)},true);
function race(){
 const p=g.ps[g.id],phase=g.phase,choose=phase==='choose',moving=phase==='move',bonus=phase==='bonus',finish=phase==='won',isBot=p.bot||(g.online&&g.id!==net.seat),final=phase==='final';
 const m=route(g),end=m.end;const names=g.order.slice().sort((a,b)=>g.ps[b].pos-g.ps[a].pos);
 const leader='<div class="raceHud">'+names.map(id=>'<button class="row stand '+(id===p.id?'on':'')+'" data-a="inspect:'+id+'" style="--pc:'+inks[riderOf(id)]+'">'+badge(id)+pname(id)+(g.ps[id].items?.length?'<span class="pips" title="골동품 '+g.ps[id].items.length+'개">'+g.ps[id].items.map(()=>'◆').join('')+'</span>':'')+(g.ps[id].curse?'<span class="pips curse" title="향로 −4">♨</span>':'')+'<span class="grow"></span><b>'+g.ps[id].pos+'</b><span class="small">/'+end+'</span><i style="width:'+g.ps[id].pos/end*100+'%"></i></button>').join('')+'</div>';
 const last=g.last;
 const notice=last?'<div class="raceNotice">'+escapeHtml(g.ps[last.id].name)+' · '+mathLine(last)+'<br><strong>'+last.from+'번 칸에서 '+Math.min(end,last.from+last.steps)+'번 칸으로 이동</strong></div>':'';
 let message=final?mathLine(distance(g))+' · 이동하기 전에 골동품을 쓸 수 있습니다':bonus?'쌍성 마법 발동 · 한 번 더 굴리세요':choose?(canExtra(g)?'쌍성 마법 발동 · 한 번 더 굴릴 수 있습니다':mathLine(distance(g))):moving?last.steps+'칸 이동 중':isBot?(p.bot?'컴퓨터가 생각하고 있습니다':escapeHtml(p.name)+' 님이 굴릴 차례입니다'):'주사위를 굴리세요';
 if(!choose&&!moving&&!final&&inZone(g,p.pos)&&m.id!==2)message=m.label+' · '+['','이동 −2','','재굴림과 추가 굴림 불가','눈의 합 최소 5','이동 +2'][m.id];
 if(rolling)message='주사위를 굴리는 중…';
 const dice='<div class="diceSet">'+g.dice.map((n,i)=>'<div class="dieSlot"><canvas class="die" data-sides="'+n+'" data-num="'+(g.values[i]??(n||5))+'"></canvas><div class="face">'+(n?'D'+n+(g.values.length&&!rolling?' · '+g.values[i]+(fixedPair(g,g.values)[i]!==g.values[i]?' → 3':''):''):'5로 고정')+'</div>'+(!isBot&&(p.fx.includes(6)||p.fx.includes(15))&&!moving?'<div class="dieChoice">'+(choose&&!rolling&&rerollable(g,i)?btn('다시 굴리기','reroll:'+i,'slim'):'')+'</div>':'')+'</div>').join('')+'</div>';
 let action=isBot||moving||rolling?'':final?btn(distance(g).steps+'칸 이동','fly','primary','play'):choose?btn(canExtra(g)?'한 번 더 굴리기':distance(g).steps+'칸 이동','accept','primary',canExtra(g)?'dice':'play'):btn(bonus?'한 번 더 굴리기':'주사위 굴리기','roll','primary','dice');
 if(rolling&&!isBot)action='<button class="btn primary" disabled>굴리는 중…</button>';
 let bottom='<div class="raceBottom"><div class="grow"><h3>'+escapeHtml(p.name)+' 님의 차례</h3><div class="small">'+message+'</div>'+(g.first?'<div class="small gold">첫 굴림 '+fixedPair(g,g.first).join(' + ')+'</div>':'')+chips(p.fx,'기본 양탄자')+(p.curse&&!moving?'<div class="small curseNote">사막왕의 향로 · 이번 이동 −'+p.curse+'칸</div>':'')+relics(p,true,!isBot&&!rolling&&!moving)+((g.tries||g.minor)&&choose&&!rolling?'<div class="small gold">'+'다시 굴릴 기회: '+[g.tries?g.tries+'번':'',g.minor?'작은 환영 1번':''].filter(Boolean).join(' · ')+'</div>':'')+'</div>'+dice+action+'</div>';
 if(finish)bottom='<div class="ceremonyUI"><button class="skipCut" data-a="skipCeremony">건너뛰기 '+icon('speed')+'</button><div class="awardLine" role="status"><small>왕궁 시상식</small><b>'+escapeHtml(p.name)+' 님, 우승을 축하합니다!</b></div></div><div class="win"><section class="pane center">'+ornament()+'<h2>'+escapeHtml(p.name)+' 님의 승리!</h2><p class="muted">가장 먼저 왕궁에 도착했습니다.</p><div class="gap">'+names.map((i,j)=>'<button class="readyItem" data-a="inspect:'+i+'"><strong>'+(j+1)+'위</strong>'+badge(i)+pname(i)+'<span class="grow"></span><b>'+g.ps[i].pos+'칸</b></button>').join('')+'</div><div class="row gap">'+btn('처음 화면','home','grow')+btn('한 판 더','again','primary grow','restart')+'</div><button class="replayCut" data-a="replayCeremony">'+icon('play')+'시상식 다시 보기</button></section></div>';
 return header('<span class="eyebrow">'+(1+Math.floor(g.turn/g.ps.length))+'바퀴째</span><button data-a="mapInfo">'+m.name+' · '+end+'칸</button>',true)+leader+notice+bottom
}
function later(fn,delay){
 clearTimeout(clockTimer);let token=serial;
 function run(){if(token!==serial||!active)return;if(box.open||$('#metalViewer')?.open||document.hidden){clockTimer=setTimeout(run,160);return}fn()}
 clockTimer=setTimeout(run,fast?delay*.38:delay)
}
// The roll overlay animates from and back to the actual dice slots.
// Never remove or resize the race canvas when changing a die or turn label.
function animateDice(idx=-1,done){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const token=serial, dur=reduce?40:fast?580:1260;
 const fields=Array.from(document.querySelectorAll('.raceBottom .die'));
 const moving=fields.map((cv,i)=>({cv,i})).filter(({cv,i})=>+cv.dataset.sides&&(idx<0||idx===i));
 const layer=document.createElement('div');layer.className='castLayer';layer.setAttribute('aria-hidden','true');
 const fly=fields.length&&!reduce&&moving.length;
 if(fly){
  $('.race').appendChild(layer);
  for(const item of moving){
   const copy=item.clone=item.cv.cloneNode();
   item.cv.style.visibility='hidden';layer.appendChild(copy)
  }
 }
 const start=performance.now();rattle(Math.min(.84,dur*.00068));
 function remove(){
  layer.remove();
  moving.forEach(o=>o.cv.style.visibility='')
 }
 function frame(now){
  if(token!==serial){remove();return}
  const t=clamp((now-start)/dur,0,1);
  if(fly){
   const W=innerWidth,H=innerHeight,large=Math.min(292,H*.355,W*.45);
   const lift=jewels.ease(t/.23)*(1-jewels.ease((t-.78)/.22));
   layer.style.setProperty('--elevate',lift.toFixed(3));
   moving.forEach(({cv,clone,i},j)=>{
    const b=cv.getBoundingClientRect(),startX=b.x+b.width/2,startY=b.y+b.height/2;
    const offset=moving.length>1?(j-.5)*large*.985:0;
    const size=b.width+(large-b.width)*lift;
    const x=startX+(W*.5+offset-startX)*lift;
    const y=startY+(H*.428-startY)*lift;
    const spin=clamp((t-.028*j)/.665,0,1);
    clone.style.transform='translate3d('+(x-150)+'px,'+(y-150)+'px,0) scale('+size/300+')';
    if(spin<1||!clone.dataset.atRest){
     jewels.paint(clone,+cv.dataset.sides,+cv.dataset.num,spin,i);
     if(spin===1)clone.dataset.atRest='1'
    }
   })
  }else if(!fields.length)drawDice(t,idx);
  if(t<1)requestAnimationFrame(frame);
  else{remove();done?.()}
 }
 frame(start)
}
function mountRace(){
 let cv=$('#track');
 if(!cv){
  app.innerHTML='<section class="race"><canvas id="track"></canvas><div id="raceControls"></div></section>';
  cv=$('#track');cv.setAttribute('aria-label',route(g).name+' · '+route(g).end+'칸 하늘길')
 }
 const panel=$('#raceControls');
 const sameTurn=panel.dataset.turn===String(g.turn);
 if(sameTurn&&g.phase==='choose'&&panel.querySelector('.raceBottom')){
  const view=document.createElement('template');view.innerHTML=race();
  panel.querySelector('.raceBottom').replaceWith(view.content.querySelector('.raceBottom'))
 }else panel.innerHTML=race();
 panel.dataset.turn=g.turn
}
function render(reset=true){
 stopGuide(false);
 ceremony.sync(g);metal.sync(g);progress.sync(g);
 clearTimeout(clockTimer);serial++;active=true;
 if(reset){slot=-1;pick=-1;bet=0;s5=-1;s8=-1}
 save();pushState();const isRace=['roll','choose','bonus','final','move','won'].includes(g.phase);music(isRace?'race':g.shop||shop.busy?'shop':'title');
 const bodyClass=isRace?'racing map'+g.map+(g.phase==='won'?' victory'+(ceremony.playing?' presenting':''):''):'playing';
 if(document.body.className!==bodyClass)document.body.className=bodyClass;
 if($('#ambient').childElementCount)$('#ambient').replaceChildren();
 if(isRace)mountRace();
 else{app.innerHTML=g.shop?'':g.phase==='ready'?ready():build();skyLoop()}
 shop.sync(g);
 if(g.usedItem&&g.usedItem.ix!==itemSeen){if(itemSeen||isRace)toast(g.ps[g.usedItem.id].name+' · '+antiques[g.usedItem.a][0]+' 사용!');itemSeen=g.usedItem.ix}
 if(g.phase!=='draw'&&$('.bar')&&!$('.bar .phoneMap'))$('.bar').insertAdjacentHTML('beforeend','<button class="phoneMap" data-a="mapInfo">'+route(g).name+'</button>');
 if(reset)window.scrollTo(0,0);
 if(!isRace){if(g.phase==='draw'){drawEffect();return}
  if(reset&&g.actions?.length&&['reveal','ready'].includes(g.phase))animateDice();
  return
 }
 if(fast&&$('[data-a=speed]'))$('[data-a=speed]').style.background='#996018';
 if(g.phase==='move')flight={start:performance.now(),duration:(fast?310:760)+g.last.steps*(fast?24:57)};
 skyLoop();drawDice(1);
 if(rolling)return;
 if(g.phase==='won'){flight=null;return}
 if(g.phase==='move'){
  const {duration}=flight;
  chime([392,523,659],.045,.17);
  if(net.mode!=='client')later(()=>{flight=null;arrive(g);render()},fast?duration/.38+150:duration+330);return
 }
 if(g.ps[g.id].bot&&net.mode!=='client'){
  if(g.phase==='choose')later(()=>{const r=botReroll(g);if(r>=0){doRoll(r);return}const it=botItem(g);if(it)useAct(it[0],it[1]);else take()},850);
  else if(g.phase==='final')later(()=>{const it=botItem(g);if(it)useAct(it[0],it[1]);else{finalMove(g);render()}},700);
  else later(()=>{const it=g.phase==='roll'?botItem(g):null;if(it)useAct(it[0],it[1]);else doRoll()},840)
 }
}
function doRoll(i=-1){
 if(rolling)return;
 if(!throwDice(g,i))return;g.rollSeq=(g.rollSeq||0)+1;g.rollIdx=i;rolling=true;render(false);
 animateDice(i,()=>{rolling=false;render(false)})
}
function take(){if(rolling||g.phase!=='choose')return;accept(g);if(g.phase==='bonus'&&!g.ps[g.id].bot)doRoll();else render()}
function setAmount(v){bet=clamp(Math.round(v),0,g.ps[myId()].coins);$('#amount').value=bet;$('#total').innerHTML=coins(bet)}
function go(a){
 const [act,arg]=a.split(':'),i=Number(arg);
 if(act==='use')relicView.close();
 if(act==='use'&&!String(arg).includes('.')&&itemTargets(g,i)){if(canUse(g,i))useChoice(i);return}
 if(act==='antique'){openRelic(i);return}
 if(act!=='sound')chime([495],.02,.095);
 if(netGo(act,arg))return;
 switch(act){
  case 'confirmMap':confirmMap(g);render();break;
  case 'movie':openGuide();break;
  case 'mapInfo':popup('이번 맵',routeCard(route(g))+btn('모든 맵 보기','help:4','gap full'));break;
  case 'setup':riderSelect.open();break;
  case 'count':riderSelect.count(i);break;
  case 'rider':riderSelect.pick(i);break;
  case 'again':riderSelect.open(g.ps);break;
  case 'start':{
   const roster=riderSelect.roster();
   let used=new Set();
   const players=roster.map(({name,bot},i)=>{let n=name.trim()||'장인 '+(i+1);while(used.has(n))n+='·';used.add(n);return {name:n,bot,trail:!bot&&progress.trail}});
   box.close();g=newGame(players);fast=false;render();break
  }
  case 'unveil':g.phase=g.next||'bid';render();break;
  case 'st5':s5=i;render(false);break;
  case 'st8':s8=i;render(false);break;
  case 'startpick':if(chooseStart(g,g.id,s5,s8))render();break;
  case 'resume':g=resumeLocal(saved);sceneAt=g.ps[g.id]?.pos||0;render();break;
  case 'home':home();break;
  case 'leave':if(g.phase==='won'){home();break}popup('처음 화면으로 돌아갈까요?','<p>게임은 이 브라우저에 저장됩니다. 나중에 ‘이어 하기’로 계속할 수 있습니다.</p><div class="row gap">'+btn('계속하기','close','grow')+btn('처음 화면','home','primary grow')+'</div>');break;
  case 'sound':sound=!sound;try{localStorage.setItem('carpet-fx',sound?'on':'off')}catch{}$('[data-a=sound]').outerHTML=round('sound',sound?'sound':'mute',sound?'소리 끄기':'소리 켜기');chime();music();break;
  case 'fullscreen':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>toast('이 브라우저에서는 전체 화면을 쓸 수 없습니다.'));break;
  case 'speed':fast=!fast;$('[data-a=speed]').style.background=fast?'#996018':'';$('[data-a=speed]').title=fast?'보통 속도로 보기':'빠르게 보기';toast(fast?'빠르게 진행합니다':'보통 속도로 진행합니다');break;
  case 'help':help(arg?i:0);break;
  case 'close':stopGuide();box.close();break;
  case 'spell':popup('마법 설명',spellGuide(i)+btn('모든 마법 보기','help:1','full gap','book'));break;
  case 'inspect':inspect(i);break;
  case 'album':progress.open(arg?i:0);break;
  case 'recipe':popup('마법 완성 방법',spellGuide(i)+btn('수집 마법 도감으로','album:0','full gap','book'));break;
  case 'skipCeremony':ceremony.finish();break;
  case 'replayCeremony':ceremony.replay();break;
  case 'albumCard':progress.card(i);break;
  case 'showCard':metal.browse(i%18,Math.floor(i/18));break;
  case 'pick':pick=i;render(false);break;
  case 'plus':setAmount(bet+1);break;
  case 'minus':setAmount(bet-1);break;
  case 'submit':submit(g,pick,bet);render();break;
  case 'award':award(g);render();break;
  case 'slot':slot=i;render(false);break;
  case 'place':place(g,slot);render();break;
  case 'race':startTurn(g);sceneAt=g.ps[g.id].pos;render();break;
  case 'roll':doRoll();break;
  case 'reroll':doRoll(i);break;
  case 'accept':take();break
  case 'use':{const [ua,ux]=String(arg).split('.').map(Number);useAct(ua,ux);break}
  case 'fly':if(finalMove(g))render();break
 }
}
document.addEventListener('click',e=>{let el=e.target.closest('button[data-a]');if(el&&!el.disabled)go(el.dataset.a)});
document.addEventListener('input',e=>{if(e.target.id==='amount')setAmount(+e.target.value);});
document.addEventListener('fullscreenchange',()=>{let el=$('[data-a=fullscreen]');if(el)el.innerHTML=icon(document.fullscreenElement?'small':'full')});
window.addEventListener('resize',()=>{if(!rolling)drawDice(1)});


// A video can keep playing after removal from the DOM. Release the media
// synchronously on every exit path, including dialog replacement and bfcache.
let guideVideo=null;
function stopGuide(restoreMusic=true){
 const v=guideVideo;
 if(!v)return;
 guideVideo=null;
 v.muted=true;v.pause();v.removeAttribute('src');v.load();v.remove();
 if(restoreMusic&&!active)music('title')
}
function openGuide(){
 if(active||!document.body.classList.contains('home'))return;
 popup('해설 영상','<video src="docs/Guide.mp4?v=25" style="display:block;width:100%;aspect-ratio:16/9;background:#060d20" controls playsinline preload="metadata" disablepictureinpicture disableremoteplayback></video><div class="chapters" role="group" aria-label="해설 목차"></div>',true);
 music(null);box.dataset.view='movie';
 const v=guideVideo=box.querySelector('video');
 const chapterList=[[0,'게임 목표'],[11.333,'준비'],[61.417,'비밀 경매'],[140.792,'마법 조합'],[199.5,'주사위와 이동'],[286.583,'결승']];
 const nav=box.querySelector('.chapters');
 chapterList.forEach(([time,label],index)=>{
  const jump=document.createElement('button');jump.type='button';
  jump.textContent=Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0')+' '+label;
  jump.onclick=()=>{if(v!==guideVideo||active)return;v.currentTime=time;v.play().catch(()=>{})};
  nav.append(jump)
 });
 const marker=()=>{const index=chapterList.findLastIndex(([time])=>time<=v.currentTime);
  Array.from(nav.children).forEach((button,i)=>button.classList.toggle('playingChapter',i===index))};
 marker();v.addEventListener('timeupdate',marker);
 const guard=()=>{
  if(v!==guideVideo||active||!box.open||box.dataset.view!=='movie'||!v.isConnected||document.hidden)v.pause()
 };
 v.addEventListener('play',guard);
 v.addEventListener('playing',guard)
}
box.addEventListener('close',()=>{if(!box.open)stopGuide()});
box.addEventListener('cancel',()=>stopGuide());
document.addEventListener('visibilitychange',()=>{if(document.hidden)guideVideo?.pause()});
window.addEventListener('pagehide',()=>{
 if(guideVideo){stopGuide(false);box.close()}
});
window.addEventListener('pageshow',e=>{if(e.persisted&&!active&&!guideVideo)music('title')});
