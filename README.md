# 마법의 양탄자 (Magic Carpet)

2~5명이 금화로 마법의 천을 경매해 양탄자를 짜고, 60칸 하늘길을 날아 왕궁에 먼저 닿는 사람이 이기는 웹 보드게임입니다. 설치 없이 브라우저에서 돌아갑니다.

## 플레이 방법

- **한 기기에서 함께**: 첫 화면 → 게임 시작. 사람과 컴퓨터를 섞어 2~5명으로 플레이합니다.
- **온라인(여러 기기)**: 첫 화면 → 온라인 플레이.
  1. 한 사람이 이름과 서버명을 입력하고 **방 만들기**를 누릅니다.
  2. 다른 사람은 같은 서버명을 입력하고 **참가하기**를 누릅니다.
  3. 방장은 대기실에서 **컴퓨터 추가**로 AI 플레이어를 넣고 **게임 시작**을 누릅니다.

자세한 규칙은 게임 안의 "게임 방법"과 [docs/Magic-Carpet-KR.pdf](docs/Magic-Carpet-KR.pdf)에 있습니다.

## 실행

3D 모델은 `fetch`로 불러오기 때문에 `index.html`을 더블클릭해서 열면(file://) 말이 2D 그림으로 대신 나옵니다. 아래처럼 웹 서버로 여세요.

```bash
# 저장소 폴더에서
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 열기
```

### GitHub Pages로 공개하기

1. 이 폴더 전체를 저장소에 올립니다.
2. 저장소 **Settings → Pages**에서 Source를 `Deploy from a branch`, 브랜치를 `main` / `/(root)`로 정합니다.
3. 잠시 뒤 `https://<사용자명>.github.io/<저장소명>/` 주소로 접속합니다.

## 폴더 구조

```
index.html              진입 페이지
css/style.css           전체 스타일
js/rules.js             규칙: 천 구성, 마법 판정, 경매, 경주 계산, 컴퓨터 판단
js/scene.js             경주 화면(하늘길) 캔버스 그리기와 주사위
js/ui.js                화면 구성과 입력 처리
js/net.js               온라인 멀티플레이(방장 기기가 게임을 진행)
js/main.js              배경음악, 주사위 소리, 3D 말·공주 렌더링, 시작
vendor/three-gltf.min.js three.js r170 + GLTFLoader 번들
vendor/peerjs.min.js    PeerJS 1.5.4
assets/models/          말 5종(Red·Blue·Yellow·White·Gray)과 결승선 공주
assets/audio/           배경음악(경매·메뉴, 경주)
assets/images/          타이틀·하늘 배경, 로고
docs/                   규칙서 PDF
```

## 온라인 플레이 참고

- 별도 게임 서버 없이 PeerJS 공개 중계 서버로 연결을 맺은 뒤 기기끼리 직접(WebRTC) 통신합니다. 서버명은 방 이름으로 쓰입니다.
- 방장 기기가 게임 상태를 계산해 모두에게 보내므로, 방장이 나가면 게임이 끝납니다. 다른 사람이 나가면 그 자리는 컴퓨터가 이어 갑니다.
- 일부 회사망이나 모바일 데이터 환경처럼 직접 연결을 막는 네트워크에서는 접속이 안 될 수 있습니다.

## 라이선스

포함된 라이브러리: [three.js](https://github.com/mrdoob/three.js) (MIT), [PeerJS](https://github.com/peers/peerjs) (MIT).
게임 그림·모델·음악·규칙서의 이용 조건은 저작자가 정해 주세요.
