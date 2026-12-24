// 온라인 플레이용 게임 서버 주소.
// Cloudflare 사이트에서 열면 그 사이트의 서버에 바로 접속합니다.
// GitHub Pages나 내려받은 파일로 열었을 때는 아래 주소의 서버에 접속합니다.
const CLOUDFLARE_SERVER='https://magic-carpet.john8713.workers.dev';
window.CARPET_SERVER=location.protocol==='file:'||location.hostname.endsWith('.github.io')?CLOUDFLARE_SERVER:'';

if(location.protocol==='file:')window.LOCAL_ONLY=true;

// A file opened straight from an extracted ZIP cannot always fetch local GLBs.
// In that case, load the bundled copies. Web and single-file builds skip this.
const localKit = location.protocol==='file:' && typeof mcData==='undefined' ?
 new Promise(resolve=>{
  const script=document.createElement('script');
  script.src='js/local-3d.js';
  script.onload=script.onerror=()=>resolve();
  document.head.append(script)
 }) : null;
const ASSET_VERSION='270';
function asset3D(path){
 return typeof mcData!=='undefined'&&mcData[path]||path+'?v='+ASSET_VERSION
}
// The shop models are loaded only when the shop opens.
let localShop=null;
function loadLocalShop(){
 if(location.protocol!=='file:'||typeof mcData==='undefined'||mcData['assets/antiques/Shop.glb'])return Promise.resolve();
 return localShop??=new Promise(resolve=>{
  const script=document.createElement('script');
  script.src='js/local-shop.js';
  script.onload=script.onerror=()=>resolve();
  document.head.append(script)
 })
}
