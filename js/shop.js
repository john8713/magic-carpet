"use strict";
// 신비한 골동품 상점 — rounds 11 and 12.
// A persistent overlay that follows the game state: it never decides anything itself,
// it only shows g.market / g.bids / g.wins and calls go() like every other screen.
const shop = (() => {
  const LINES = {
    enter: "호오, 멋진 양탄자를 완성했구먼. 하지만 그것만으로 충분하겠는가?",
    welcome: "어서 오시게. 마침 귀한 물건들이 들어왔다네.",
    first: "자네의 안목을 한번 볼까?",
    high: "허허, 물건의 가치를 알아보는군!",
    zero: "이런, 오늘 장사는 완전히 망쳤구먼.",
    miss: "망설이는 사이 기회는 지나가는 법이지.",
    last: "이번이 마지막이라네. 잘 생각하게.",
    bye: "그럼 행운을 빌겠네. 공주님께 내 안부도 전해 주게나.",
    gift: "빈손으로 보낼 수야 있나. 이건 내 선물일세. 먼 길에 요긴할 걸세.",
  };
  const thumb = (a) => "assets/antiques/cards/0" + (a + 1) + ".webp?v=270";
  const CARD = 7,
    SPACING = 0.82,
    HOME_Y = 1.28,
    HOME_Z = 0.06;
  let lastT = 0;
  let root, stage, cv, bar, strip, bubble, labels, fade, door, tools;
  let R, scene, cam, base, hakim, built, broken = false;
  const cards = new Map();
  let on = false,
    leaving = false,
    raf = 0,
    drag = null,
    seenKey = "",
    seen = { round: 0, shop: false },
    prevMarket = [],
    lastG = null,
    lineQueue = [],
    lineTimer = 0,
    pendingFly = new Set(),
    flipsDone = 0,
    sayFirst = false;

  function el(tag, cls, html = "") {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.innerHTML = html;
    return e;
  }
  function mount() {
    if (root) return;
    root = el("section", "shop");
    root.hidden = true;
    root.setAttribute("aria-label", "신비한 골동품 상점");
    stage = el("div", "shopStage");
    cv = el("canvas", "shopCanvas");
    cv.setAttribute("aria-hidden", "true");
    labels = el("div", "shopLabels");
    bubble = el("p", "hakim");
    bubble.setAttribute("role", "status");
    strip = el("div", "shopStrip");
    fade = el("div", "shopFade", "<span>상점 문을 여는 중…</span>");
    door = el("div", "shopDoor", '<i class="rays"></i>');
    door.setAttribute("aria-hidden", "true");
    bar = el("div", "shopBar");
    tools = el("nav", "tools shopTools");
    tools.setAttribute("aria-label", "게임 메뉴");
    stage.append(cv, labels, bubble, strip, tools);
    root.append(stage, bar, fade);
    document.body.append(root, door);
    cv.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    addEventListener("resize", () => on && size());
  }

  // ---------- 3D ----------
  function load() {
    if (built) return built;
    built = (async () => {
      const T = window.T3;
      if (!T?.GLTFLoader) throw new Error("no three");
      if (localKit) await localKit;
      await loadLocalShop();
      const loader = new T.GLTFLoader();
      const get = (p) => new Promise((ok) => loader.load(asset3D(p), ok, undefined, () => ok(null)));
      R = new T.WebGLRenderer({ canvas: cv, antialias: true });
      R.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
      R.outputColorSpace = T.SRGBColorSpace;
      R.toneMapping = T.ACESFilmicToneMapping;
      scene = new T.Scene();
      scene.background = new T.Color("#170d24");
      try {
        const pm = new T.PMREMGenerator(R);
        scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.6;
      } catch {}
      scene.add(new T.HemisphereLight(0xffe3b5, 0x1b1430, 1.1));
      const key = new T.DirectionalLight(0xffd59a, 2.2);
      key.position.set(1.5, 4, 4);
      scene.add(key);
      const lamp = new T.PointLight(0xffb45c, 3, 6, 1.6);
      lamp.position.set(0, 2.3, 2.1);
      scene.add(lamp);
      const [room, ...decks] = await Promise.all(["Shop", ...seq(9).map((i) => "0" + (i + 1))].map((n) => get("assets/antiques/" + n + ".glb")));
      if (!room) throw new Error("shop model");
      scene.add(room.scene);
      cam = room.cameras?.[0] || new T.PerspectiveCamera(34.8, 1, 0.03, 40);
      if (!room.cameras?.[0]) cam.position.set(0, 1.91, 5.16);
      base = { pos: cam.position.clone(), quat: cam.quaternion.clone(), fov: cam.fov };
      hakim = room.scene.getObjectByName("Hakim");
      if (hakim) hakim.userData.y = hakim.position.y;
      decks.forEach((gl, a) => {
        if (!gl) return;
        const pivot = new T.Group(),
          model = gl.scene;
        const mats = [];
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.material = o.material.clone();
          mats.push({ m: o.material, c: o.material.color.clone() });
        });
        pivot.add(model);
        // A gold rim on both faces: each plane only renders from its own side.
        const ring = new T.Group();
        for (const side of [0, 1]) {
          const rim = new T.Mesh(new T.PlaneGeometry(0.0735, 0.1055), new T.MeshBasicMaterial({ color: 0xffcf55 }));
          rim.position.z = side ? 0.0032 : -0.0032;
          if (side) rim.rotation.y = Math.PI;
          ring.add(rim);
        }
        const halo = new T.Mesh(
          new T.PlaneGeometry(0.11, 0.145),
          new T.MeshBasicMaterial({ map: glow(T), transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
        );
        halo.position.z = -0.006;
        ring.add(halo);
        ring.visible = false;
        pivot.add(ring);
        pivot.visible = false;
        pivot.scale.setScalar(CARD);
        scene.add(pivot);
        cards.set(a, { a, pivot, ring, mats, flip: 1, flipAt: 0, dim: 1, yaw: 0, pitch: 0, out: 0, idx: -1 });
      });
      size();
      return true;
    })().catch((e) => {
      console.warn("shop 3D", e);
      broken = true;
      root.classList.add("flat");
      return false;
    });
    return built;
  }
  function glow(T) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d"),
      gr = x.createRadialGradient(64, 64, 10, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,200,90,.9)");
    gr.addColorStop(0.55, "rgba(255,170,60,.35)");
    gr.addColorStop(1, "rgba(255,150,40,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function size() {
    if (!R || !cam) return;
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h, false);
    const aspect = w / h;
    cam.aspect = aspect;
    // Keep the whole showcase in view on tall screens.
    cam.position.copy(base.pos);
    cam.quaternion.copy(base.quat);
    cam.fov = base.fov;
    if (aspect < 1.3) {
      // Tall screens: frame the counter and Hakim, let the outer shelves crop.
      const halfW = aspect < 1 ? 1.5 : 2.1,
        fov = 46,
        dist = halfW / (Math.tan(((fov / 2) * Math.PI) / 180) * aspect);
      cam.fov = fov;
      cam.position.set(0, 1.85 + dist * 0.07, Math.max(2.6, dist));
      cam.lookAt(0, 1.85, 0);
    }
    cam.updateProjectionMatrix();
  }
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  function frontSpot() {
    const v = new T3.Vector3(0, 0, -1.78).applyQuaternion(cam.quaternion).add(cam.position);
    return v;
  }
  function homeOf(i, n) {
    return [(i - (n - 1) / 2) * SPACING, HOME_Y, HOME_Z];
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!R || document.hidden) return;
    const t = now / 1000,
      state = lastG,
      dt = Math.min(0.1, Math.max(0.001, (now - (lastT || now - 16)) / 1000));
    lastT = now;
    const k = 1 - Math.exp(-dt * 7),
      damp = Math.pow(0.9, dt * 60),
      slow = Math.pow(0.985, dt * 60);
    if (hakim) {
      hakim.rotation.y = Math.sin(t * 0.55) * 0.035;
      hakim.position.y = hakim.userData.y + Math.sin(t * 1.4) * 0.006;
    }
    const n = state?.market?.length || 0,
      sel = currentPick();
    let front = null;
    for (const e of cards.values()) {
      const live = e.idx >= 0;
      if (!live && e.out <= 0) {
        e.pivot.visible = false;
        continue;
      }
      e.pivot.visible = true;
      const [hx, hy, hz] = homeOf(Math.max(0, e.idx), n || 1);
      const chosen = live && e.idx === sel;
      let tx = hx,
        ty = hy + Math.sin(t * 1.25 + e.a) * 0.028,
        tz = hz,
        ts = CARD;
      if (chosen) {
        front ??= frontSpot();
        tx = front.x;
        ty = front.y;
        tz = front.z;
        ts = CARD * (stage.clientWidth / stage.clientHeight < 1 ? 1.45 : 1);
      }
      if (!live) ts = CARD * Math.max(0, e.out);
      const p = e.pivot.position;
      p.x += (tx - p.x) * k;
      p.y += (ty - p.y) * k;
      p.z += (tz - p.z) * k;
      const s = e.pivot.scale.x + (ts - e.pivot.scale.x) * k;
      e.pivot.scale.setScalar(Math.max(0.0001, s));
      if (!live) e.out -= dt * 3;
      const f = e.flipAt ? ease((now - e.flipAt) / 680) : 1;
      e.flip = f;
      if (!chosen && !drag) {
        e.yaw *= damp;
        e.pitch *= damp;
      } else if (chosen && !drag) {
        e.yaw *= slow;
        e.pitch *= slow;
      }
      const sway = chosen ? 0 : Math.sin(t * 0.8 + e.a * 1.7) * 0.09;
      e.pivot.rotation.set(e.pitch + (chosen ? 0 : -0.06), Math.PI * (1 - f) + sway + e.yaw, chosen ? 0 : Math.sin(t * 0.6 + e.a) * 0.03);
      const dimTo = sel >= 0 && !chosen ? 0.42 : 1;
      e.dim += (dimTo - e.dim) * k;
      for (const { m, c } of e.mats) m.color.copy(c).multiplyScalar(e.dim);
      e.ring.visible = chosen || (state?.phase === "reveal" && state.wins?.some((w) => w.i === e.idx) && live);
      e.ring.children[2].material.opacity = 0.65 + Math.sin(t * 3) * 0.25;
    }
    R.render(scene, cam);
    placeLabels();
  }
  function project(x, y, z) {
    const v = new T3.Vector3(x, y, z).project(cam);
    return [((v.x + 1) / 2) * stage.clientWidth, ((1 - v.y) / 2) * stage.clientHeight];
  }
  function placeLabels() {
    if (!cam) return;
    for (const tag of labels.children) {
      const e = cards.get(+tag.dataset.a);
      if (!e) continue;
      const p = e.pivot.position,
        [x, y] = project(p.x, p.y + 0.36, p.z);
      tag.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-100%)";
      tag.style.opacity = e.idx === currentPick() || e.idx < 0 ? 0 : 1;
    }
    if (hakim && !bubble.hidden) {
      const [x, y] = project(0.15, 2.55, -0.6),
        w = stage.clientWidth;
      const left = w < 640 ? w / 2 : Math.min(w - 170, x + 120);
      bubble.style.left = left + "px";
      bubble.style.top = Math.max(w < 640 ? 112 : 96, y) + "px";
    }
  }

  // ---------- input ----------
  const ray = () => (window.T3 ? new T3.Raycaster() : null);
  function hit(ev) {
    if (!cam) return null;
    const r = cv.getBoundingClientRect(),
      v = new T3.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    const rc = ray();
    rc.setFromCamera(v, cam);
    const live = [...cards.values()].filter((e) => e.idx >= 0);
    const hits = rc.intersectObjects(
      live.map((e) => e.pivot),
      true,
    );
    if (!hits.length) return null;
    let o = hits[0].object;
    return live.find((e) => {
      let x = o;
      while (x) {
        if (x === e.pivot) return true;
        x = x.parent;
      }
      return false;
    });
  }
  function canPick() {
    return lastG && lastG.phase === "bid" && !leaving && !onlineWaiting() && flipsDone < performance.now();
  }
  function down(ev) {
    const e = hit(ev);
    drag = { x: ev.clientX, y: ev.clientY, moved: 0, e, rotating: e && e.idx === currentPick() };
    if (drag.rotating) cv.setPointerCapture?.(ev.pointerId);
  }
  function move(ev) {
    if (!drag) return;
    const dx = ev.clientX - drag.x,
      dy = ev.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = ev.clientX;
    drag.y = ev.clientY;
    if (drag.rotating) {
      drag.e.yaw += dx * 0.012;
      drag.e.pitch = clamp(drag.e.pitch + dy * 0.008, -0.7, 0.7);
    }
  }
  function up() {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.moved > 8 || !canPick()) return;
    if (d.e && d.e.idx !== currentPick()) go("pick:" + d.e.idx);
    else if (!d.e && currentPick() >= 0) go("pick:-1");
  }
  function currentPick() {
    return typeof pick === "number" && lastG?.phase === "bid" && !onlineWaiting() ? pick : -1;
  }

  // ---------- Hakim ----------
  function say(text, hold = 3200) {
    lineQueue.push({ text, hold });
    if (!lineTimer) nextLine();
  }
  function nextLine() {
    const l = lineQueue.shift();
    if (!l) {
      lineTimer = 0;
      bubble.classList.remove("on");
      return;
    }
    bubble.hidden = false;
    bubble.innerHTML = "<b>하킴</b>" + escapeHtml(l.text);
    bubble.classList.remove("on");
    void bubble.offsetWidth;
    bubble.classList.add("on");
    lineTimer = setTimeout(nextLine, fast ? l.hold * 0.55 : l.hold);
  }
  function hush() {
    clearTimeout(lineTimer);
    lineTimer = 0;
    lineQueue = [];
  }

  // ---------- DOM ----------
  function owner(state, a) {
    return state.ps.find((p) => p.items?.includes(a) || p.spent?.includes(a));
  }
  function stripHtml(state) {
    return state.ps
      .map((p) => {
        const held = [...(p.items || []), ...(p.spent || [])];
        const slots = [0, 1]
          .map((k) => {
            const a = held[k];
            return a == null
              ? '<span class="slot" data-slot="' + p.id + '"></span>'
              : '<button class="slot full' +
                  (pendingFly.has(a) ? " waiting" : "") +
                  '" data-a="antique:' +
                  a +
                  '" data-item="' +
                  a +
                  '" title="' +
                  antiques[a][0] +
                  '"><img src="' +
                  thumb(a) +
                  '" alt="' +
                  antiques[a][0] +
                  '"></button>';
          })
          .join("");
        const turn = ["pass", "bid"].includes(state.phase) && !state.online && state.id === p.id && !p.bot;
        return (
          '<div class="buyer' +
          (turn ? " on" : "") +
          (state.wait?.includes(p.id) ? "" : " done") +
          '" data-buyer="' +
          p.id +
          '">' +
          badge(p.id) +
          '<span class="who"><b class="truncate">' +
          escapeHtml(p.name) +
          "</b>" +
          coins(p.coins) +
          '</span><span class="slots">' +
          slots +
          "</span></div>"
        );
      })
      .join("");
  }
  function toolsHtml() {
    return (
      round("album", "crown", "수집 기록") +
      round("sound", sound ? "sound" : "mute", sound ? "소리 끄기" : "소리 켜기") +
      round("help", "book", "게임 방법") +
      round("leave", "home", "처음 화면")
    );
  }
  function labelsHtml(state) {
    if (state.phase !== "reveal") return "";
    if (state.handout != null)
      return '<div class="bidTag" data-a="' + state.market[0] + '"><span class="gift">하킴의 선물<b>' + escapeHtml(state.ps[state.handout].name) + "</b></span></div>";
    return state.market
      .map((a, i) => {
        if (a == null) return "";
        const group = state.bids.filter((b) => b.i === i);
        if (!group.length) return '<div class="bidTag quiet" data-a="' + a + '">입찰 없음</div>';
        const win = state.wins.find((w) => w.i === i);
        return (
          '<div class="bidTag" data-a="' +
          a +
          '">' +
          group
            .sort((x, y) => y.bet - x.bet)
            .map(
              (b) =>
                '<span class="' +
                (win?.id === b.id ? "won" : "") +
                '">' +
                escapeHtml(state.ps[b.id].name) +
                "<b>" +
                b.bet +
                "</b></span>",
            )
            .join("") +
          "</div>"
        );
      })
      .join("");
  }
  function barHtml(state) {
    const roundName = state.round === 11 ? "첫 번째 경매" : "마지막 경매";
    const head =
      '<div class="shopHead"><span class="eyebrow">' +
      state.round +
      "라운드 · " +
      roundName +
      (state.sub > 1 ? " · 재경매" : "") +
      "</span></div>";
    if (leaving) return head + '<p class="muted">상점 문이 열립니다…</p>';
    if (state.phase === "pass") {
      const p = state.ps[state.id];
      return (
        head +
        '<div class="shopRow"><div class="grow"><h3>' +
        escapeHtml(p.name) +
        ' 님의 차례</h3><p class="small">기기를 넘겨받았으면 버튼을 누르세요. 다른 분들은 잠시 화면을 보지 말아 주세요.</p></div>' +
        btn("입찰하기", "unveil", "primary") +
        "</div>"
      );
    }
    if (state.phase === "bid") {
      if (onlineWaiting()) {
        const left = state.wait.filter((id) => !state.bids.some((b) => b.id === id)).map((id) => escapeHtml(state.ps[id].name));
        const mine = state.wait.includes(net.seat);
        return (
          head +
          "<h3>" +
          (mine ? "입찰을 마쳤습니다" : "이번 라운드에는 이미 골동품을 얻었습니다") +
          '</h3><p class="small">' +
          (left.length ? left.join(", ") + " 님이 고르고 있습니다." : "곧 결과가 나옵니다.") +
          "</p>"
        );
      }
      const me = state.ps[myId()],
        i = pick,
        a = i >= 0 ? state.market[i] : null;
      if (a == null)
        return (
          head +
          '<div class="shopRow"><div class="grow"><h3>' +
          escapeHtml(me.name) +
          ' 님, 골동품을 고르세요</h3><p class="small">진열대의 카드를 누르면 자세히 볼 수 있습니다. 한 라운드에 하나만 얻을 수 있습니다.</p></div><span class="small">보유 금화 ' +
          coins(me.coins) +
          '</span></div><div class="shopPicks">' +
          state.market
            .map((x, j) =>
              x == null ? "" : '<button class="chip" data-a="pick:' + j + '"><img src="' + thumb(x) + '" alt="">' + antiques[x][0] + "</button>",
            )
            .join("") +
          "</div>"
        );
      return (
        head +
        '<div class="shopRow top"><img class="barCard" src="' +
        thumb(a) +
        '" alt=""><div class="grow"><h3>' +
        antiques[a][0] +
        '</h3><p class="small"><b class="gold">' +
        antiques[a][1] +
        " · 일회용</b>　" +
        antiques[a][2] +
        '</p></div><button class="round" data-a="pick:-1" aria-label="진열대로 돌려놓기" title="진열대로 돌려놓기">✕</button></div><div class="bidrow"><b>입찰액</b><button class="round" data-a="minus" aria-label="금화 1개 줄이기">−</button><input aria-label="입찰액" type="range" min="0" max="' +
        me.coins +
        '" value="' +
        Math.min(bet, me.coins) +
        '" id="amount"><button class="round" data-a="plus" aria-label="금화 1개 늘리기">+</button><div id="total">' +
        coins(Math.min(bet, me.coins)) +
        "</div></div>" +
        btn(antiques[a][0] + "에 입찰하기", "submit", "primary full")
      );
    }
    if (state.phase === "reveal" && state.handout != null) {
      const a = state.market[0],
        p = state.ps[state.handout];
      return (
        '<div class="shopHead"><span class="eyebrow">12라운드 · 하킴의 선물</span></div><div class="results"><div class="result">' +
        badge(p.id) +
        '<b class="name truncate">' +
        escapeHtml(p.name) +
        '</b><img class="mini" src="' +
        thumb(a) +
        '" alt=""><span class="grow">' +
        antiques[a][0] +
        '</span><span class="status gold">선물</span></div></div><p class="small">2인 게임에서는 12라운드에 경매하지 않습니다. 대신 11라운드에 골동품을 얻지 못한 ' +
        escapeHtml(p.name) +
        " 님이 하킴의 선물을 받습니다. 경주에서 한 번, 1칸 더 이동할 수 있습니다.</p>" +
        btn("선물 받고 상점 나가기", "award", "primary full")
      );
    }
    if (state.phase === "reveal") {
      const rest = state.market.filter((x) => x != null).length - state.wins.length;
      const label = rest > 0 ? "남은 골동품 재경매" : state.round === 11 ? "다음 라운드" : "상점 나가기";
      const rows = state.wins
        .map(
          (w) =>
            '<div class="result">' +
            badge(w.id) +
            '<b class="name truncate">' +
            escapeHtml(state.ps[w.id].name) +
            '</b><img class="mini" src="' +
            thumb(state.market[w.i]) +
            '" alt=""><span class="grow">' +
            antiques[state.market[w.i]][0] +
            "</span>" +
            coins(w.bet) +
            '<span class="status gold">낙찰</span></div>',
        )
        .join("");
      const lost = state.wait.filter((id) => !state.wins.some((w) => w.id === id));
      return (
        head +
        '<div class="results">' +
        rows +
        "</div>" +
        (lost.length
          ? '<p class="small">' +
            lost.map((id) => escapeHtml(state.ps[id].name)).join(", ") +
            (rest > 0 ? " 님은 남은 골동품에 다시 입찰합니다." : " 님은 이번 라운드에 골동품을 얻지 못했습니다.") +
            "</p>"
          : "") +
        duelView() +
        btn(label, "award", "primary full")
      );
    }
    return head;
  }
  function flatHtml(state) {
    return (
      '<div class="flatShelf">' +
      state.market
        .map((a, i) =>
          a == null
            ? ""
            : '<button class="flatCard' + (pick === i && state.phase === "bid" ? " on" : "") + '" data-a="pick:' + i + '"><img src="' + thumb(a) + '" alt="' + antiques[a][0] + '"></button>',
        )
        .join("") +
      "</div>"
    );
  }

  // ---------- flights ----------
  function fly(a, pid) {
    const e = cards.get(a),
      target = strip.querySelector('[data-buyer="' + pid + '"] [data-item="' + a + '"]');
    if (!target) {
      pendingFly.delete(a);
      return;
    }
    const sr = stage.getBoundingClientRect();
    let from;
    if (e && cam) {
      const p = e.pivot.position,
        [x, y] = project(p.x, p.y, p.z),
        [, y2] = project(p.x, p.y + 0.29, p.z);
      const h = Math.max(40, (y - y2) * 2);
      from = { x: sr.left + x - h / 3, y: sr.top + y - h / 2, w: (h * 2) / 3, h };
    } else from = { x: sr.left + sr.width / 2 - 40, y: sr.top + sr.height / 2 - 60, w: 80, h: 120 };
    const img = el("img", "flyCard");
    img.src = thumb(a);
    img.alt = "";
    Object.assign(img.style, { left: from.x + "px", top: from.y + "px", width: from.w + "px", height: from.h + "px" });
    document.body.appendChild(img);
    const to = target.getBoundingClientRect();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        img.style.transform =
          "translate(" +
          (to.left - from.x) +
          "px," +
          (to.top - from.y) +
          "px) scale(" +
          to.width / from.w +
          "," +
          to.height / from.h +
          ") rotate(8deg)";
        img.style.opacity = "0.95";
      }),
    );
    setTimeout(
      () => {
        img.remove();
        pendingFly.delete(a);
        const t = strip.querySelector('[data-item="' + a + '"]');
        if (t) {
          t.classList.remove("waiting");
          t.classList.add("landed");
        }
      },
      fast ? 420 : 860,
    );
  }

  // ---------- state ----------
  function react(state, prevKey) {
    const key = state.round + "|" + state.sub + "|" + state.phase;
    if (key === prevKey) return;
    if (state.phase === "reveal" && state.handout == null) {
      const human = (id) => (state.online ? id === net.seat : !state.ps[id].bot);
      const lost = state.wait.filter((id) => !state.wins.some((w) => w.id === id));
      if (state.wins.some((w) => w.bet === 0)) say(LINES.zero);
      else if (state.wins.some((w) => w.bet >= 10)) say(LINES.high);
      else if (lost.some(human) || lost.length) say(LINES.miss);
    }
  }
  function assign(state) {
    for (const e of cards.values()) {
      const i = state.market.indexOf(e.a);
      if (e.idx >= 0 && i < 0) e.out = 1;
      e.idx = i;
    }
  }
  function revealRound(state, delay) {
    assign(state);
    const now = performance.now() + delay;
    state.market.forEach((a, i) => {
      const e = cards.get(a);
      if (!e) return;
      e.flipAt = now + i * 420;
      e.yaw = e.pitch = 0;
      const [x, y, z] = homeOf(i, state.market.length);
      e.pivot.position.set(x, y + 0.5, z - 0.2);
      e.pivot.scale.setScalar(CARD);
    });
    flipsDone = now + state.market.length * 420 + 500;
  }
  function sync(state) {
    mount();
    const inShop = !!state?.shop && ["pass", "bid", "reveal"].includes(state.phase);
    if (!inShop) {
      if (on && !leaving && state && seen.shop && state.phase === "ready") leave(state);
      else if (on && !leaving) close();
      return;
    }
    const first = !on;
    on = true;
    leaving = false;
    root.hidden = false;
    document.body.classList.add("inShop");
    const prevKey = seenKey,
      prevRound = seen.round;
    // Cards that disappeared from the showcase go to their new owner.
    const now = state.market.filter((a) => a != null);
    const gone = first ? [] : prevMarket.filter((a) => a != null && !now.includes(a));
    lastG = state;
    seenKey = state.round + "|" + state.sub + "|" + state.phase;
    assign(state);
    gone.forEach((a) => pendingFly.add(a));
    strip.innerHTML = stripHtml(state);
    tools.innerHTML = toolsHtml();
    bar.innerHTML = barHtml(state);
    labels.innerHTML = labelsHtml(state);
    stage.querySelector(".flatShelf")?.remove();
    if (broken) stage.insertAdjacentHTML("beforeend", flatHtml(state));
    gone.forEach((a) => {
      const o = owner(state, a);
      if (o) fly(a, o.id);
      else pendingFly.delete(a);
    });
    if (first) {
      hush();
      fade.classList.add("on");
      fade.classList.remove("open");
      load().then((ok) => {
        size();
        if (!raf) raf = requestAnimationFrame(frame);
        if (ok) revealRound(lastG || state, 1300);
        setTimeout(() => fade.classList.add("open"), 60);
        if (state.round === 11 && state.sub === 1) {
          say(LINES.enter, 3600);
          say(LINES.welcome, 3000);
          if (state.phase !== "reveal") say(LINES.first, 2800);
        } else if (state.round === 12) say(state.handout != null ? LINES.gift : LINES.last);
        else say(LINES.welcome);
      });
    } else {
      if (prevRound !== state.round) {
        revealRound(state, 900);
        hush();
        say(state.handout != null ? LINES.gift : LINES.last, state.handout != null ? 4200 : 3200);
      }
      react(state, prevKey);
    }
    prevMarket = state.market.slice();
    seen = { round: state.round, shop: true };
    if (R) size();
  }
  function leave(state) {
    leaving = true;
    const snap = lastG;
    // Final cards fly before the merchant speaks.
    const gone = prevMarket.filter((a) => a != null);
    for (const e of cards.values()) if (e.idx >= 0) {
      e.idx = -1;
      e.out = 1;
    }
    gone.forEach((a) => pendingFly.add(a));
    lastG = { ...state, phase: "leave", market: [] };
    strip.innerHTML = stripHtml(state);
    bar.innerHTML = barHtml(snap || state);
    labels.innerHTML = "";
    gone.forEach((a) => {
      const o = owner(state, a);
      if (o) fly(a, o.id);
    });
    prevMarket = [];
    hush();
    const k = fast ? 0.5 : 1;
    music("shop");
    setTimeout(() => say(LINES.bye, 3000), 700 * k);
    // The shop door opens: warm light swells from behind the counter, washes over
    // the room, then thins out over the race screen.
    setTimeout(() => {
      root.classList.add("glow");
      door.classList.remove("fadeOut");
      door.classList.add("on");
    }, 3000 * k);
    setTimeout(() => {
      close();
      music(["roll", "choose", "bonus", "final", "move", "won"].includes(g?.phase) ? "race" : "title");
      door.classList.add("fadeOut");
      setTimeout(() => door.classList.remove("on", "fadeOut"), 2300);
    }, 5300 * k);
  }
  function close() {
    if (!root) return;
    on = false;
    leaving = false;
    hush();
    bubble.classList.remove("on");
    root.hidden = true;
    root.classList.remove("glow");
    document.body.classList.remove("inShop");
    cancelAnimationFrame(raf);
    raf = 0;
    lastG = null;
    seen = { round: 0, shop: false };
    prevMarket = [];
    for (const e of cards.values()) {
      e.idx = -1;
      e.out = 0;
    }
  }
  return {
    sync,
    close,
    get open() {
      return on;
    },
    get busy() {
      return leaving;
    },
    thumb,
  };
})();
