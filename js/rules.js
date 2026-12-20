"use strict";
const fabrics=['질풍','쌍성','태양','신기루','달빛','황금'],colors=['#27cfbd','#7790ff','#ff7949','#c68cfe','#78ceff','#ffc652'];
const counts=[[5,4,7,5,7,6],[7,6,10,7,10,8],[9,8,13,9,13,10],[11,10,16,11,16,12]];
const spells=[
 ['순풍',[1,2,3],'가로 한 줄 3장','D4 한 개를 D6으로 교체'],
 ['폭풍',[1,4,7,10],'세로 한 줄 4장','D4 한 개를 D8로 교체'],
 ['별의 기적',[2,7,9],'2·7·9번 고정','두 눈의 합이 4 이하일 때 추가 굴림'],
 ['쌍둥이 별',[1,3,10,12],'네 모서리 고정','두 눈이 같으면 추가 굴림'],
 ['태양의 가호',[1,2,4,5],'2×2 정사각형','이동 거리 +1'],
 ['찬란한 태양',[1,2,3,4,5,6],'2×3 직사각형','이동 거리 +2'],
 ['환영',[2,4,6,8],'마름모 4장','차례마다 주사위 하나씩 최대 2회 재굴림'],
 ['운명의 교차',[1,3,5,7,9],'X자 5장','D4 하나를 5로 고정'],
 ['달의 인도',[1,4,7,8],'ㄴ자 4장','굴림 총합이 6 미만이면 6으로 보정'],
 ['달의 저주',[1,3,4,8,9,11],'어디든 6장 이상','이동 거리 −1 · 인도와 동시 적용'],
 ['왕의 총애',[2,4,5,6,8],'십자가 5장','8번 칸에서 출발'],
 ['황금의 증폭',[1,2,4,7,8],'ㄷ자 5장','마지막 이동 증감치만 2배']
];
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
function magic(b){
 const active=masks.map((ms,k)=>k===9?b.filter(t=>t===4).length>=6:ms.some(m=>m.every(i=>b[i]===(k>>1))));
 for(let i=0;i<8;i+=2)if(active[i+1])active[i]=false;
 return active.flatMap((yes,i)=>yes?[i]:[])
}
function quality(b){
 let score=0;
 const power=[1,2,1.875,1.25,1,2,1.44,2.5,1.25,-1,.9,.7];
 const live=magic(b);
 for(let k=0;k<12;k++){
  if(live.includes(k)){score+=power[k]*4;continue}
  if(k===9||k<8&&k%2===0&&live.includes(k+1))continue;
  let best=0;
  for(const m of masks[k]){
   let n=0;
   for(const i of m){if(b[i]===(k>>1))n++;else if(b[i]!==null){n=-1;break}}
   if(n>0)best=Math.max(best,Math.pow(n/m.length,2.3))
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
 const p=g.ps[id],base=quality(p.b);
 let pick=g.market.map((t,i)=>t==null?null:{i,value:bestSpace(p.b,t).best-base+Math.random()*.36}).filter(Boolean).sort((a,b)=>b.value-a.value)[0];
 let bet=pick.value<.03?rand(2):Math.max(0,Math.round(p.coins/(11-g.round)*.62+Math.min(3,pick.value*1.9)+Math.random()*1.6-.75));
 return {id,i:pick.i,bet:Math.min(p.coins,bet)}
}
function newGame(players){
 const bag=counts[players.length-2].flatMap((n,i)=>Array(n).fill(i));
 for(let i=bag.length-1;i>0;i--){let j=rand(i+1);[bag[i],bag[j]]=[bag[j],bag[i]]}
 const ps=players.map(({name,bot},id)=>{let b=Array(12).fill(null);return {name,bot,id,b,coins:20,pos:0,fx:[]}});
 const g={ps,bag,round:0,multi:ps.filter(p=>!p.bot).length>1,phase:'setup'};nextSetup(g);return g
}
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
 if(g.wait.length===1){const id=g.wait[0];g.solo=true;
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
 g.market.forEach((t,i)=>{
  const group=g.bids.filter(b=>b.i===i);if(!group.length)return;
  const bet=Math.max(...group.map(b=>b.bet)),ids=group.filter(b=>b.bet===bet).map(b=>b.id);
  const id=duel(ids,g.actions,(i+1)+'번 '+fabrics[t]+' · 최고액 동점')[0];
  g.wins.push({id,bet,i});
 });
 g.phase='reveal'
}
function award(g){
 g.queue=g.wins.map(w=>({...w,t:g.market[w.i]}));
 for(const w of g.wins){g.ps[w.id].coins-=w.bet;g.market[w.i]=null;g.wait=g.wait.filter(i=>i!==w.id)}
 nextPlace(g)
}
function nextPlace(g){
 while(g.queue.length){
  let {id,t}=g.queue[0],p=g.ps[id];g.id=id;
  if(!p.bot){g.phase='place';return}
  p.b[bestSpace(p.b,t).at]=t;g.queue.shift()
 }
 if(g.wait.length)beginBid(g);else if(g.round<10)openRound(g);else readyRace(g)
}
function place(g,i){
 if(g.phase!=='place'||g.ps[g.id].b[i]!==null)return;
 g.ps[g.id].b[i]=g.queue.shift().t;nextPlace(g)
}
function readyRace(g){
 g.actions=[];g.order=[];
 for(const coins of [...new Set(g.ps.map(p=>p.coins))].sort((a,b)=>b-a)){
  const ids=g.ps.filter(p=>p.coins===coins).map(p=>p.id);
  g.order.push(...duel(ids,g.actions,'경주 순서 · '+coins+'금화 동점',true))
 }
 for(let p of g.ps){p.fx=magic(p.b);p.pos=p.fx.includes(10)?8:0}
 g.phase='ready';g.turn=0;g.id=g.order[0];g.last=null
}
function startTurn(g){
 g.id=g.order[g.turn%g.ps.length];
 const fx=g.ps[g.id].fx;
 g.dice=[fx.includes(1)?8:fx.includes(0)?6:4,fx.includes(7)?0:4];
 g.values=[];g.tries=fx.includes(6)?2:0;g.first=null;g.phase='roll'
}
function throwDice(g,i=-1){
 if(i<0){g.values=g.dice.map(d=>d?roll(d):5)}
 else if(g.tries>0&&g.dice[i]){g.values[i]=roll(g.dice[i]);g.tries--}
 g.phase='choose'
}
function canExtra(g){
 const fx=g.ps[g.id].fx,[a,b]=g.values;
 return !g.first&&(fx.includes(2)&&a+b<=4||fx.includes(3)&&a===b)
}
function distance(g){
 let fx=g.ps[g.id].fx,sum=[...(g.first||[]),...g.values].reduce((a,b)=>a+b,0);
 let floor=fx.includes(8)?Math.max(6,sum):sum,mod=(fx.includes(5)?2:fx.includes(4)?1:0)-(fx.includes(9)?1:0),amp=fx.includes(11)?2:1;
 return {sum,floor,mod,amp,steps:floor+mod*amp}
}
function accept(g){
 if(canExtra(g)){g.first=g.values;g.values=[];g.phase='bonus';return}
 let p=g.ps[g.id],d=distance(g);g.last={id:g.id,from:p.pos,...d};p.pos=Math.min(60,p.pos+d.steps);g.phase='move'
}
function arrive(g){
 if(g.ps[g.id].pos===60)g.phase='won';else{g.turn++;startTurn(g)}
}
function botReroll(g){
 if(!g.tries||canExtra(g))return -1;
 let i=g.values[0]-g.dice[0]/2<=g.values[1]-g.dice[1]/2?0:1;
 return g.values[i]<(g.dice[i]+1)/2?i:-1
}
