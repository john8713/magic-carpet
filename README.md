# 마법의 양탄자 (Magic Carpet)

2~5명이 금화로 마법의 천을 경매해 양탄자를 짜고, 60칸 하늘길을 날아 왕궁에 먼저 닿는 사람이 이기는 웹 보드게임입니다. 브라우저에서 바로 돌아가고, 함께 들어 있는 `server.js`로 여러 기기에서 온라인 플레이를 할 수 있습니다.

## 플레이 방법

- **한 기기에서 함께**: 첫 화면 → 게임 시작. 사람과 컴퓨터를 섞어 2~5명으로 플레이합니다.
- **온라인(여러 기기)**: 첫 화면 → 온라인 플레이.
  1. 한 사람이 이름과 서버명(방 이름)을 입력하고 **방 만들기**를 누릅니다.
  2. 다른 사람은 같은 서버명을 입력하고 **참가하기**를 누릅니다.
  3. 방장은 대기실에서 **컴퓨터 추가**로 AI 플레이어를 넣고 **게임 시작**을 누릅니다. 사람과 컴퓨터를 합쳐 최대 5명입니다.

게임은 각자 5번·8번 칸에 놓을 시작 천 두 장을 고르는 것으로 시작하고, 그다음 10라운드 경매가 이어집니다. 휴대폰 세로 화면에서도 플레이할 수 있습니다.

자세한 규칙은 게임 안의 "게임 방법"과 [docs/Magic-Carpet-KR.pdf](docs/Magic-Carpet-KR.pdf)에 있습니다.

## 내 컴퓨터에서 실행

Node.js 18 이상이 필요합니다.

```bash
npm install
npm start
# 브라우저에서 http://localhost:3000 열기
```

같은 와이파이의 휴대폰에서는 `http://<컴퓨터 IP>:3000`으로 접속해 온라인 플레이를 시험할 수 있습니다.

## Render에 배포하기

### 방법 1: Blueprint (render.yaml 사용)

1. 이 저장소를 GitHub에 올립니다.
2. [Render 대시보드](https://dashboard.render.com)에서 **New → Blueprint**를 누르고 저장소를 고릅니다.
3. `render.yaml` 설정대로 Web Service가 만들어집니다. **Apply**를 누르면 배포가 시작됩니다.

### 방법 2: 직접 Web Service 만들기

1. **New → Web Service**에서 저장소를 연결합니다.
2. 아래처럼 입력합니다.

| 항목 | 값 |
| --- | --- |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/healthz` |

배포가 끝나면 `https://<서비스명>.onrender.com`에서 게임과 온라인 플레이를 함께 쓸 수 있습니다. 포트는 Render가 넣어 주는 `PORT` 환경 변수를 자동으로 씁니다.

무료 플랜은 한동안 접속이 없으면 서버가 잠듭니다. 잠든 뒤 첫 접속은 서버가 깨어나는 동안 1분 가까이 걸릴 수 있고, 그동안 화면에 "게임 서버를 깨우는 중"이라고 나옵니다.

### GitHub Pages와 함께 쓰기 (선택)

게임 화면은 GitHub Pages에 두고 온라인 서버만 Render에 둘 수도 있습니다. `js/config.js`의 주소를 Render 주소로 바꾸세요.

```js
window.CARPET_SERVER='https://<서비스명>.onrender.com';
```

비워 두면 게임 페이지를 연 서버에 접속합니다. Render 하나로 배포할 때는 비워 두면 됩니다.

## 온라인 플레이 동작 방식

- `server.js`는 게임 파일을 내보내고, `/ws` 웹소켓으로 방을 관리합니다. 화면에서 입력하는 "서버명"이 방 이름입니다.
- 방장 기기가 게임 규칙을 계산해 모든 참가자에게 상태를 보내고, 서버는 방장과 참가자 사이의 메시지를 전달합니다.
- 참가자가 나가면 그 자리는 컴퓨터가 이어서 진행합니다. 방장이 나가면 방이 닫히고 게임이 끝납니다.
- 게임이 이미 시작된 방에는 새로 들어갈 수 없습니다.

## 폴더 구조

```
server.js               게임 서버(정적 파일 + 온라인 방 웹소켓)
package.json            실행 설정과 의존성(ws)
render.yaml             Render Blueprint 설정
index.html              진입 페이지
css/style.css           전체 스타일
js/rules.js             규칙: 천 구성, 마법 판정, 경매, 경주 계산, 컴퓨터 판단
js/scene.js             경주 화면(하늘길) 캔버스 그리기와 주사위
js/ui.js                화면 구성과 입력 처리
js/config.js            온라인 서버 주소 설정
js/net.js               온라인 멀티플레이 클라이언트
js/main.js              배경음악, 주사위 소리, 3D 말·공주 렌더링, 시작
vendor/three-gltf.min.js three.js r170 + GLTFLoader 번들
assets/models/          말 5종(Red·Blue·Yellow·White·Gray)과 결승선 공주
assets/audio/           배경음악(경매·메뉴, 경주)
assets/images/          타이틀·하늘 배경, 로고
docs/                   규칙서 PDF
```

## 라이선스

포함된 라이브러리: [three.js](https://github.com/mrdoob/three.js) (MIT), [ws](https://github.com/websockets/ws) (MIT).
게임 그림·모델·음악·규칙서의 이용 조건은 저작자가 정해 주세요.
