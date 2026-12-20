// 온라인 플레이용 게임 서버 주소.
// 비워 두면 이 페이지를 연 서버(예: Render에 배포한 server.js)에 접속합니다.
// GitHub Pages처럼 정적 호스팅에서 열 때는 Render 주소를 넣으세요. 예: 'https://magic-carpet.onrender.com'
window.CARPET_SERVER='';

if(location.protocol==='file:')window.LOCAL_ONLY=true;
