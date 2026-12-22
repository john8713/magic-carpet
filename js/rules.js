"use strict";
const fabrics=['질풍','쌍성','태양','신기루','달빛','황금'],colors=['#56dfac','#bf99ff','#ffd868','#ff897a','#84caff','#eeb580'];
// 여섯 종류의 천은 인원별로 같은 수입니다: 2인 6장, 3인 8장, 4인 10장, 5인 13장.
const counts=[[6,6,6,6,6,6],[8,8,8,8,8,8],[10,10,10,10,10,10],[13,13,13,13,13,13]];
const spells=[
 ['순풍',[1,2,3],'가로 한 줄 3장','왼쪽 주사위를 D6으로 바꿉니다.'],
 ['폭풍',[1,4,7,10],'세로 한 줄 4장','왼쪽 주사위를 D8로 바꿉니다.'],
 ['별의 기적',[2,7,9],'2·7·9번 칸 3장','두 눈의 합이 3 이하면 한 번 더 굴려 더합니다.'],
 ['쌍둥이 별',[1,3,10,12],'네 모서리 4장','두 눈이 같으면 한 번 더 굴려 더합니다.'],
 ['태양의 가호',[1,2,4,5],'2×2 정사각형 4장','매 차례 1칸 더 이동합니다.'],
 ['찬란한 태양',[1,2,3,4,5,6],'2×3 직사각형 6장','매 차례 2칸 더 이동합니다.'],
 ['환영',[2,4,6,8],'마름모 4장','매 차례 두 번까지 주사위를 하나씩 다시 굴릴 수 있습니다.'],
 ['운명의 교차',[1,3,5,7,9],'X자 5장','오른쪽 주사위를 굴리지 않고 5로 고정합니다.'],
 ['달의 인도',[1,4,7,8],'ㄴ자 4장','주사위 눈의 합이 6보다 작으면 6으로 올립니다.'],
 ['달의 저주',[1,3,4,8,11],'위치에 상관없이 5장 이상','매 차례 1칸 덜 이동합니다. 다른 달빛 마법과 함께 적용됩니다.'],
 ['왕의 총애',[2,4,5,6,8],'십자가 5장','10번 칸에서 출발합니다.'],
 ['황금의 증폭',[1,2,4,7,8],'ㄷ자 5장','마법으로 더하거나 빼는 칸 수를 두 배로 늘립니다.']
,
 ...[['산들바람','왼쪽 주사위에서 1이 나오면 3으로 계산합니다.'],['별빛','두 눈이 같으면 2칸 더 이동합니다.'],['여명의 빛','처음 확정한 두 눈의 합이 홀수면 1칸 더 이동합니다.'],['작은 환영','매 차례 한 번, 1이 나온 주사위 하나를 다시 굴릴 수 있습니다.'],['초승달','주사위 눈의 합이 5보다 작으면 5로 올립니다.'],['행운의 축복','4번 칸에서 출발합니다.']].map(([name,desc])=>[name,[1,2,5],'ㄱ자 3장 · 회전·반전 가능',desc])
];
const cloth=k=>k<12?k>>1:k-12;
const routes=[
 ['왕궁으로 가는 길',60,'기본 경주','특수 구간이 없는 기본 맵입니다.',[],'#ffc268'],
 ['모래폭풍의 사막',60,'모래폭풍','15~25번이나 35~45번 칸에서 차례를 시작하면 2칸 덜 이동합니다.',[[15,25],[35,45]],'#ff9152'],
 ['오아시스의 길',50,'오아시스','10·20·30·40번 칸에 정확히 멈추면 4칸 더 이동합니다.',[10,20,30,40].map(i=>[i,i]),'#4ee6bd'],
 ['잊힌 고대 유적',50,'마법 봉인','15~20번이나 30~35번 칸에서 차례를 시작하면 다시 굴리거나 한 번 더 굴릴 수 없습니다.',[[15,20],[30,35]],'#ce9aff'],
 ['달빛 협곡',70,'달빛','20~40번 칸에서 차례를 시작하면 주사위 눈의 합이 5보다 작아도 5로 올려 계산합니다.',[[20,40]],'#87b6ff'],
 ['천공의 왕국',80,'상승 기류','10~20번, 40~50번, 60~70번 칸에서 차례를 시작하면 2칸 더 이동합니다.',[[10,20],[40,50],[60,70]],'#85e5ff']
].map(([name,end,label,note,zones,color],id)=>({name,end,label,note,zones,color,id}));
const route=g=>routes[g.map??0],inZone=(g,n)=>route(g).zones.some(([lo,hi])=>n>=lo&&n<=hi);
const affected=(g,id)=>g.map===id&&inZone(g,g.ps[g.id].pos);
const seq=n=>Array.from({length:n},(_,i)=>i),rand=n=>Math.floor(Math.random()*n),roll=n=>1+rand(n);
function patterns(k){
 const base=spells[k][1].map(i=>i-1);
 if(k===2||k===3)return [base];
 if(k===9)return [];
 let out=new Map();
 for(let r=0;r<(k<2?1:8);r++){
  let points=base.map(i=>{let x=i%3,y=Math.floor(i/3);if(r>3)x=-x;for(let j=0;j<r%4;j++)[x,y]=[y,-x];return [x,y]});
  let xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  for(let y=-Math.min(...ys);y<4-Math.max(...ys);y++)for(let x=-Math.min(...xs);x<3-Math.max(...xs);x++){
    const a=points.map(([u,v])=>3*(y+v)+u+x).sort((a,b)=>a-b);out.set(a.join(),a)
  }
 }
 return [...out.values()]
}
const masks=spells.map((_,k)=>patterns(k));
// Every ranked effect needs a separate set of squares. Compare high ranks
// first, trying alternate placements of the same spell before giving up a
// lower one. This also gives the preview an exact placement to highlight.
const ranks=[[1,0,12],[3,2,13],[5,4,14],[7,6,15],[8,16],[10,17]];
const bitsOf=positions=>positions.reduce((bits,i)=>bits|(1<<i),0);
const placements=masks.map(list=>list.map(cells=>({cells,bits:bitsOf(cells)})));
const byFabric=ranks.map(()=>new Map());
function rankedMatches(t,bits){
 const cache=byFabric[t];
 if(cache.has(bits))return cache.get(bits);
 const row=ranks[t];
 function search(level,free){
  if(level===row.length)return {score:0,winners:[]};
  const k=row[level];
  let best=null;
  for(const option of placements[k]){
   if((option.bits&free)!==option.bits)continue;
   const next=search(level+1,free^option.bits);
   const score=(1<<(row.length-level-1))|next.score;
   if(!best||score>best.score)best={score,winners:[[k,option.cells],...next.winners]};
   if(score===(1<<(row.length-level))-1)break
  }
  return best||search(level+1,free)
 }
 const result=search(0,bits).winners;
 cache.set(bits,result);return result
}
function spellLayout(b){
 const sets=[0,0,0,0,0,0],chosen=new Map();
 let moon=0;
 for(let i=0;i<b.length;i++)if(b[i]!=null){sets[b[i]]|=1<<i;if(b[i]===4)moon++}
 sets.forEach((bits,t)=>{if(bits)for(const [k,cells] of rankedMatches(t,bits))chosen.set(k,cells)});
 if(moon>=5)chosen.set(9,[]);
 const gold=placements[11].find(m=>(sets[5]&m.bits)===m.bits);
 if(gold)chosen.set(11,gold.cells);
 return chosen
}
function completed(b){
 return masks.map((options,k)=>k===9?b.filter(x=>x===4).length>=5:
  options.some(mask=>mask.every(i=>b[i]===cloth(k))))
}
function magic(b){return [...spellLayout(b).keys()].sort((a,b)=>a-b)}
function allPatterns(b){
 const hits=completed(b);
 return hits.flatMap((yes,k)=>yes?[k]:[])
}
function startingSpace(fx){
 return (fx.includes(10)?10:0)+(fx.includes(17)?4:0)
}
function restoreCarpet(state){
 const racing=['ready','roll','choose','bonus','final','move','won'].includes(state.phase);
 for(const p of state.ps){
  p.cards=ownedCards(p);
  if(racing){
   p.fx=magic(p.b);
   if(state.phase==='ready')p.pos=startingSpace(p.fx)
  }
 }
 if(racing&&state.phase!=='ready'){
  const fx=state.ps[state.id].fx;
  if(!fx.includes(15))state.minor=0;
  if(!fx.includes(6))state.tries=0
 }
 return state
}
function quality(b){
 let score=0;
 const power=[1,2,0.94,1.25,1,2,1.44,2.5,1.25,-1,1,.7,.5,.5,.5,.53,.62,.4];
 const live=magic(b);
 for(let k=0;k<18;k++){
  if(live.includes(k)){score+=power[k]*4;continue}
  if(k===9)continue;
  let best=0;
  for(const m of masks[k]){
   let n=0;
   for(const i of m){if(b[i]===cloth(k))n++;else if(b[i]!==null){n=-1;break}}
   if(n>0&&n<m.length)best=Math.max(best,Math.pow(n/m.length,2.3))
  }
  score+=power[k]*best
 }
 return score
}
function bestSpace(b,t){
 let best=-Infinity,at;
 b.forEach((cell,i)=>{if(cell!==null)return;let a=b.slice();a[i]=t;let value=quality(a)+Math.random()*.04;if(value>best){best=value;at=i}});
 return {at,best}
}
function botBid(g,id){
 if(g.shop)return shopBid(g,id);
 const p=g.ps[id],base=quality(p.b);
 let pick=g.market.map((t,i)=>t==null?null:{i,value:bestSpace(p.b,t).best-base+Math.random()*.36}).filter(Boolean).sort((a,b)=>b.value-a.value)[0];
 let bet=pick.value<.03?rand(2):Math.max(0,Math.round(p.coins/(13-g.round)*.62+Math.min(3,pick.value*1.9)+Math.random()*1.6-.75));
 // Keep a few coins for the antique shop unless the cloth is worth it.
 if(pick.value<2.2)bet=Math.min(bet,Math.max(0,p.coins-8));
 return {id,i:pick.i,bet:Math.min(p.coins,bet)}
}
function newGame(players){
 const bag=counts[players.length-2].flatMap((n,i)=>Array(n).fill(i));
 for(let i=bag.length-1;i>0;i--){let j=rand(i+1);[bag[i],bag[j]]=[bag[j],bag[i]]}
 const ps=players.map(({name,bot,trail},id)=>{let b=Array(12).fill(null);return {name,bot,id,b,trail:trail===true&&!bot,coins:30,pos:0,fx:[],cards:[],items:[],spent:[],curse:0}});
 const deck=seq(8);for(let i=7;i>0;i--){let j=rand(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 const g={ps,bag,deck,shop:false,ix:0,round:0,multi:ps.filter(p=>!p.bot).length>1,phase:'draw',map:rand(6),id:0,gid:Date.now().toString(36)+rand(1e6).toString(36)};return g
}
function confirmMap(g){if(g.phase!=='draw')return;g.phase='setup';nextSetup(g)}
function bagLeft(g,t){return g.bag.filter(x=>x===t).length}
function takeStart(g,p,a,b){for(const t of [a,b])g.bag.splice(g.bag.lastIndexOf(t),1);p.b[4]=a;p.b[7]=b}
function canStart(g,a,b){return [a,b].every(t=>Number.isInteger(t)&&t>=0&&t<6)&&bagLeft(g,a)>=(a===b?2:1)&&bagLeft(g,b)>=1}
function chooseStart(g,id,a,b){const p=g.ps[id];if(g.phase!=='setup'||!p||p.b[4]!==null||!canStart(g,a,b))return false;takeStart(g,p,a,b);nextSetup(g);return true}
function botStart(g,id){const opts=[];for(let a=0;a<6;a++)for(let b=0;b<6;b++){if(!canStart(g,a,b))continue;const x=Array(12).fill(null);x[4]=a;x[7]=b;opts.push({pair:[a,b],v:quality(x)})}opts.sort((p,q)=>q.v-p.v);return opts[rand(Math.min(10,opts.length))].pair}
function nextSetup(g){
 const pend=g.ps.filter(p=>!p.bot&&p.b[4]===null);
 if(pend.length){if(g.online){g.phase='setup';return}g.id=pend[0].id;g.next='setup';g.phase=g.multi?'pass':'setup';return}
 for(const p of g.ps)if(p.b[4]===null){const pr=botStart(g,p.id);takeStart(g,p,pr[0],pr[1])}
 g.phase=null;openRound(g)
}
function openRound(g){
 g.round++;g.market=Array.from({length:g.ps.length+1},()=>g.bag.pop());g.wait=seq(g.ps.length);g.sub=0;beginBid(g)
}
function beginBid(g){
 g.sub++;g.bids=[];g.actions=[];g.wins=[];g.free=null;g.solo=false;
 if(g.wait.length===1&&!g.shop){const id=g.wait[0];g.solo=true;
  if(g.ps[id].bot){const b=botBid(g,id);b.bet=0;g.bids=[b];g.wins=[{id,i:b.i,bet:0}];g.free=id;g.phase='reveal';return}
  g.id=id;g.next='bid';g.phase=g.multi?'pass':'bid';return}
 nextBid(g)
}
function nextBid(g){
 if(g.online){if(g.wait.some(i=>!g.ps[i].bot&&!g.bids.some(b=>b.id===i))){g.phase='bid';return}for(let i of g.wait)if(g.ps[i].bot)g.bids.push(botBid(g,i));resolve(g);return}
 const id=g.wait.find(i=>!g.ps[i].bot&&!g.bids.some(b=>b.id===i));
 if(id!=null){g.id=id;g.next='bid';g.phase=g.multi?'pass':'bid';return}
 for(let i of g.wait)if(g.ps[i].bot)g.bids.push(botBid(g,i));
 resolve(g)
}
function submit(g,i,bet){
 if(g.solo)bet=0;
 if(g.phase!=='bid'||g.market[i]==null||!Number.isInteger(bet)||bet<0||bet>g.ps[g.id].coins)return;
 if(g.solo){g.bids=[{id:g.id,i,bet:0}];g.wins=[{id:g.id,i,bet:0}];g.free=g.id;g.phase='reveal';return}
 g.bids.push({id:g.id,i,bet});nextBid(g)
}
function duel(ids,log,label,all=false){
 if(ids.length===1)return ids;
 const values=ids.map(()=>roll(4));log.push({label,ids,values});
 let ranked=[];
 for(let n=4;n>0;n--){
  const a=ids.filter((_,i)=>values[i]===n);
  if(a.length)ranked.push(...duel(a,log,label,all));
  if(ranked.length&&!all)break
 }
 return ranked
}
function resolve(g){
 g.zero??=g.ps.map(()=>0);g.rebid??=g.ps.map(()=>0);
 for(const b of g.bids){if(b.bet===0)g.zero[b.id]++;if(g.sub>1)g.rebid[b.id]++}
 g.market.forEach((t,i)=>{
  const group=g.bids.filter(b=>b.i===i);if(!group.length)return;
  const bet=Math.max(...group.map(b=>b.bet)),ids=group.filter(b=>b.bet===bet).map(b=>b.id);
  const id=duel(ids,g.actions,(g.shop?antiques[t][0]:(i+1)+'번 '+fabrics[t])+' · 최고 입찰액이 같습니다')[0];
  g.wins.push({id,bet,i});
 });
 g.phase='reveal'
}
function award(g){
 if(g.rebid&&g.sub===1)for(const w of g.wins)g.rebid[w.id]=0;
 if(g.shop)return awardShop(g);
 g.queue=g.wins.map(w=>({...w,t:g.market[w.i]}));
 g.freeRun??=g.ps.map(()=>0);
 for(const w of g.wins){g.ps[w.id].coins-=w.bet;g.market[w.i]=null;g.wait=g.wait.filter(i=>i!==w.id);g.freeRun[w.id]=g.free===w.id?g.freeRun[w.id]+1:0}
 nextPlace(g)
}
// Keep the original unlock order, independently of which effects are still active.
function ownedCards(p){
 return [...new Set([...(p.cards||[]),...allPatterns(p.b)])]
}
function weaveTile(p,index,t){
 if(!Number.isInteger(index)||p.b[index]!==null)return;
 p.cards=ownedCards(p);
 p.b[index]=t;
 p.cards=ownedCards(p)
}
function nextPlace(g){
 while(g.queue.length){
  let {id,t}=g.queue[0],p=g.ps[id];g.id=id;
  if(!p.bot){g.phase='place';return}
  weaveTile(p,bestSpace(p.b,t).at,t);g.queue.shift()
 }
 if(g.wait.length)beginBid(g);else if(g.round<10)openRound(g);else openShop(g)
}
function place(g,i){
 if(g.phase!=='place'||!Number.isInteger(i)||g.ps[g.id].b[i]!==null)return;
 g.ps[g.id].b[i]=g.queue.shift().t;nextPlace(g)
}
function readyRace(g){
 g.shop=false;g.market=[];g.actions=[];g.order=[];
 for(const coins of [...new Set(g.ps.map(p=>p.coins))].sort((a,b)=>b-a)){
  const ids=g.ps.filter(p=>p.coins===coins).map(p=>p.id);
  g.order.push(...duel(ids,g.actions,'경주 순서 · 금화 '+coins+'개로 같습니다',true))
 }
 for(let p of g.ps){p.fx=magic(p.b);p.pos=startingSpace(p.fx)}
 g.phase='ready';g.turn=0;g.id=g.order[0];g.last=null
}
function startTurn(g){
 g.id=g.order[g.turn%g.ps.length];
 const fx=g.ps[g.id].fx;
 g.dice=[fx.includes(1)?8:fx.includes(0)?6:4,fx.includes(7)?0:4];
 g.values=[];g.first=null;g.plus=0;g.phase='roll';g.sealed=affected(g,3);
 g.tries=!g.sealed&&fx.includes(6)?2:0;
 g.minor=!g.sealed&&fx.includes(15)?1:0
}
function rerollable(g,i){
 return g.phase==='choose'&&!g.sealed&&!!g.dice[i]&&!!(g.tries||g.minor&&g.values[i]===1)
}
function throwDice(g,i=-1){
 if(i===-1&&['roll','bonus'].includes(g.phase))g.values=g.dice.map(d=>d?roll(d):5);
 else if(rerollable(g,i)){
  if(g.values[i]===1&&g.minor)g.minor--;else g.tries--;
  g.values[i]=roll(g.dice[i])
 }else return false;
 g.phase='choose';return true
}
function fixedPair(g,pair){
 const [a,b]=pair;
 return [g.ps[g.id].fx.includes(12)&&a===1?3:a,b]
}
function canExtra(g){
 const fx=g.ps[g.id].fx,[a,b]=fixedPair(g,g.values);
 return !g.sealed&&!g.first&&(fx.includes(2)&&a+b<=3||fx.includes(3)&&a===b)
}
function distance(g){
 const fx=g.ps[g.id].fx,has=k=>fx.includes(k);
 const pairs=[g.first,g.values].filter(Boolean).map(v=>fixedPair(g,v));
 const sum=pairs.flat().reduce((a,b)=>a+b,0);
 const floor=Math.max(sum,has(8)?6:has(16)||affected(g,4)?5:0);
 const star=has(13)&&pairs.some(([a,b])=>a===b)?2:0;
 const dawn=has(14)&&(pairs[0][0]+pairs[0][1])%2?1:0;
 const mod=star+dawn+(has(5)?2:0)+(has(4)?1:0)-(has(9)?1:0),amp=has(11)?2:1;
 const terrain=affected(g,1)?-2:affected(g,5)?2:0;
 const plus=g.plus||0,curse=g.ps[g.id].curse||0;
 const base=Math.max(0,Math.max(0,floor+mod*amp+terrain)+plus-curse);
 const oasis=g.map===2&&inZone(g,g.ps[g.id].pos+base)?4:0;
 return {sum,floor,star,dawn,mod,amp,terrain,plus,curse,oasis,steps:base+oasis}
}
function accept(g){
 if(g.phase!=='choose')return;
 if(canExtra(g)){g.first=g.values;g.values=[];g.phase='bonus';return}
 if(g.ps[g.id].items?.some(a=>a===3||a===8)){g.phase='final';return}
 launch(g,distance(g))
}
function arrive(g){
 if(g.ps[g.id].pos>=route(g).end)g.phase='won';else{g.turn++;startTurn(g)}
}
function botReroll(g){
 if(canExtra(g))return -1;
 const a=fixedPair(g,g.values);
 return [0,1].filter(i=>rerollable(g,i)&&a[i]<(g.dice[i]+1)/2).sort((i,j)=>a[i]-a[j]-(g.dice[i]-g.dice[j])/2)[0]??-1
}

// ---- 신비한 골동품 상점 (11~12라운드) ----
const antiques=[
 ['차원의 손거울','굴림 대신','나보다 8칸 이내로 앞선 상대 한 명과 자리를 바꿉니다.','instead'],
 ['봉인된 요술램프','굴림 대신','양탄자 마법 없이 10칸 이동합니다. 맵 효과는 그대로 받습니다.','instead'],
 ['회귀의 모래시계','굴림 후','고정된 주사위를 빼고 모두 다시 굴립니다. 새로 나온 눈을 사용합니다.','after'],
 ['로크의 깃털','굴림 확정 후','이번 차례에 3칸 더 이동합니다. 황금의 증폭으로 늘어나지 않습니다.','final'],
 ['운명의 주판','굴림 후','고정되지 않은 주사위 하나를 가장 큰 눈으로 바꿉니다. 마법은 바꾼 눈에 적용합니다.','after'],
 ['사막왕의 향로','굴림 전','상대 한 명의 다음 이동을 4칸 줄입니다(최소 0칸). 같은 상대에게 겹쳐 쓸 수 없습니다.','pre'],
 ['술탄의 나침반','굴림 대신','바로 앞에 있는 상대의 칸까지 이동합니다. 최대 12칸까지 갈 수 있습니다.','instead'],
 ['어젯밤 이야기','굴림 대신','바로 앞 차례 사람이 나아간 칸 수만큼 이동합니다.','instead'],
 // 2인 12라운드: 경매 대신 하킴이 주는 선물. 상점 더미 8장과 섞지 않습니다.
 ['하킴의 선물','굴림 확정 후','이번 차례에 1칸 더 이동합니다. 황금의 증폭으로 늘어나지 않습니다.','final']
];
const HAKIM_GIFT=8;
function openShop(g){
 g.round++;g.shop=true;g.deck??=seq(8);g.handout=null;
 g.wait=seq(g.ps.length);g.sub=0;g.queue=[];
 // 2인: 12라운드는 경매하지 않고, 11라운드에 골동품을 얻지 못한 사람에게 하킴이 선물을 줍니다.
 if(g.ps.length===2&&g.round===12){
  const had=g.ps.find(p=>g.got?.some(x=>x.round===11&&x.id===p.id)),other=g.ps.find(p=>p!==had);
  if(had&&other){g.market=[HAKIM_GIFT];g.handout=other.id;g.sub=1;g.bids=[];g.actions=[];g.free=null;g.solo=false;g.wins=[{id:other.id,i:0,bet:0}];g.phase='reveal';return}
 }
 g.market=g.deck.splice(0,g.ps.length-1);
 beginBid(g)
}
function antiqueValue(g,id,a){
 const p=g.ps[id],fx=p.fx?.length?p.fx:magic(p.b);
 const v=[1.05,1.15,.9,1,.95,.8,1.05,1][a];
 if(a===2&&fx.includes(7))return v*.8;
 if(a===4&&fx.includes(1))return v*1.15;
 return v
}
function shopBid(g,id){
 const p=g.ps[id];
 const pick=g.market.map((a,i)=>a==null?null:{i,v:antiqueValue(g,id,a)+Math.random()*.5}).filter(Boolean).sort((x,y)=>y.v-x.v)[0];
 const share=g.round===12?.5:.3,others=g.ps.filter(q=>q.id!==id).map(q=>q.coins);
 let bet=Math.round(p.coins*share*pick.v*(.6+Math.random()*.8));
 // Keep a lead in coins when it is close, since coins decide the race order.
 if(others.length&&p.coins-bet<Math.max(...others)&&p.coins>=Math.max(...others)&&Math.random()<.5)bet=Math.max(0,Math.min(bet,p.coins-Math.max(...others)));
 if(Math.random()<.08)bet=0;
 return {id,i:pick.i,bet:clamp(bet,0,p.coins)}
}
function awardShop(g){
 g.queue=[];g.got??=[];
 for(const w of g.wins){const p=g.ps[w.id];p.coins-=w.bet;p.items=p.items||[];p.items.push(g.market[w.i]);g.got.push({id:w.id,a:g.market[w.i],bet:w.bet,round:g.round});g.market[w.i]=null;g.wait=g.wait.filter(i=>i!==w.id)}
 if(g.market.some(a=>a!=null)&&g.wait.length>1)beginBid(g);
 else if(g.round<12)openShop(g);
 else readyRace(g)
}
function launch(g,d){
 const p=g.ps[g.id];g.last={id:g.id,from:p.pos,...d};p.pos=Math.min(route(g).end,p.pos+d.steps);
 if(d.curse!==undefined)p.curse=0;g.phase='move'
}
function ahead(g){
 const me=g.ps[g.id],xs=g.ps.filter(q=>q.id!==me.id&&q.pos>me.pos);
 if(!xs.length)return null;const m=Math.min(...xs.map(q=>q.pos));return xs.find(q=>q.pos===m)
}
function itemTargets(g,a){
 const me=g.ps[g.id];
 if(a===0)return g.ps.filter(q=>q.id!==me.id&&q.pos>me.pos&&q.pos-me.pos<=8).map(q=>q.id);
 if(a===5)return g.ps.filter(q=>q.id!==me.id&&!q.curse).map(q=>q.id);
 if(a===4)return [0,1].filter(i=>g.dice[i]&&g.values[i]<g.dice[i]);
 return null
}
// 어젯밤 이야기: 바로 앞 차례 사람이 나아간 칸 수. 상한은 없습니다.
function lastSteps(g){return g.last&&g.last.id!==g.id?g.last.steps:0}
function canUse(g,a){
 const p=g.ps[g.id];
 if(!p||!p.items?.includes(a))return false;
 const when=antiques[a][3],fresh=g.phase==='roll'&&!g.first&&!g.values.length;
 if(when==='pre'||when==='instead'){
  if(!fresh)return false;
  if(a===6)return !!ahead(g);
  if(a===7)return lastSteps(g)>0;
  if(a===0||a===5)return itemTargets(g,a).length>0;
  return true
 }
 if(when==='after'){
  if(g.phase!=='choose')return false;
  if(a===4)return itemTargets(g,4).length>0;
  return g.dice.some(d=>d)
 }
 return g.phase==='final'
}
function useItem(g,a,x){
 if(!canUse(g,a))return false;
 const p=g.ps[g.id],end=route(g).end,opts=itemTargets(g,a);
 if(opts&&!opts.includes(x))return false;
 p.items.splice(p.items.indexOf(a),1);p.spent=[...(p.spent||[]),a];g.ix=(g.ix||0)+1;
 g.usedItem={id:p.id,a,x,ix:g.ix};
 const label=antiques[a][0];
 if(a===0){const q=g.ps[x],from=p.pos;g.last={id:p.id,from,steps:q.pos-from,item:a,label:label+' · '+q.name+' 님과 자리 바꿈',swap:q.id};p.pos=q.pos;q.pos=from;g.phase='move';return true}
 if(a===1){const curse=p.curse||0,terrain=affected(g,1)?-2:affected(g,5)?2:0;const base=Math.max(0,10+terrain-curse);const oasis=g.map===2&&inZone(g,p.pos+base)?4:0;launch(g,{item:a,label:label+' · 10칸',terrain,curse,oasis,steps:base+oasis});return true}
 if(a===6){const q=ahead(g),curse=p.curse||0;launch(g,{item:a,label:label+' · '+q.name+' 님 쪽으로',curse,steps:Math.max(0,Math.min(12,q.pos-p.pos)-curse)});return true}
 if(a===5){g.ps[x].curse=4;return true}
 if(a===2){g.values=g.dice.map((d,i)=>d?roll(d):g.values[i]);return true}
 if(a===4){g.values[x]=g.dice[x];return true}
 if(a===3){g.plus=(g.plus||0)+3;return true}
 if(a===7){const n=lastSteps(g),curse=p.curse||0;launch(g,{item:a,label:label+' · '+g.ps[g.last.id].name+' 님처럼 '+n+'칸',curse,steps:Math.max(0,n-curse)});return true}
 if(a===8){g.plus=(g.plus||0)+1;return true}
 return false
}
function finalMove(g){if(g.phase!=='final')return false;launch(g,distance(g));return true}
// Bots: returns [antique, target] or null.
function botItem(g){
 const p=g.ps[g.id],end=route(g).end,has=a=>canUse(g,a),left=end-p.pos;
 if(!p.items?.length)return null;
 if(g.phase==='roll'){
  if(has(5)){const t=g.ps.filter(q=>q.id!==p.id&&!q.curse).sort((a,b)=>b.pos-a.pos)[0];if(t&&t.pos>=Math.max(8,p.pos-4))return [5,t.id]}
  if(has(0)){const t=itemTargets(g,0).map(i=>g.ps[i]).sort((a,b)=>b.pos-a.pos)[0];if(t&&t.pos-p.pos>=5)return [0,t.id]}
  const exp=(g.dice[0]+1)/2+(g.dice[1]?(g.dice[1]+1)/2:5)+(p.fx.includes(5)?2:0)+(p.fx.includes(4)?1:0);
  if(has(6)){const q=ahead(g);if(q&&q.pos-p.pos>=Math.max(9,exp+2))return [6]}
  if(has(7)){const n=lastSteps(g)-(p.curse||0);if(n>=Math.max(9,exp+2)||n>=left&&exp<left)return [7]}
  if(has(1)&&(exp<8&&Math.random()<.4||left<=10&&exp<left))return [1]
  return null
 }
 if(g.phase==='choose'){
  if(canExtra(g))return null;
  const free=[0,1].filter(i=>g.dice[i]);
  if(has(4)){const i=free.sort((i,j)=>(g.dice[j]-g.values[j])-(g.dice[i]-g.values[i]))[0];if(i!=null&&g.dice[i]-g.values[i]>=3)return [4,i]}
  if(has(2)){const got=free.reduce((s,i)=>s+g.values[i],0),avg=free.reduce((s,i)=>s+(g.dice[i]+1)/2,0);if(got<=avg-2)return [2]}
  return null
 }
 if(g.phase==='final'){
  const d=distance(g);
  if(has(3)&&(d.steps+3>=left||d.steps<6))return [3];
  if(has(8)&&(d.steps<left&&d.steps+1>=left||g.map===2&&!d.oasis&&inZone(g,p.pos+d.steps+1)||d.steps<4||left<=16))return [8];
 }
 return null
}
