"use strict";
// 3D close-up of an antique card: the same dialog look as the spell cards.
const relicView = (() => {
  let modal, R, scene, cam, holder, raf = 0, cur = -1, token = 0, drag = null;
  const cache = new Map();
  const view = { yaw: Math.PI, pitch: 0, target: 0, pop: 0 };
  function ensure() {
    if (modal) return;
    modal = document.createElement("dialog");
    modal.id = "relicViewer";
    modal.setAttribute("aria-label", "골동품 카드 크게 보기");
    document.body.appendChild(modal);
    modal.addEventListener("close", stop);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) return modal.close();
      const b = e.target.closest("[data-relicv]");
      if (!b) return;
      if (b.dataset.relicv === "close") modal.close();
      else if (b.dataset.relicv === "spin") view.target = Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2 + Math.PI * 2;
    });
  }
  function model(a) {
    if (cache.has(a)) return cache.get(a);
    const job = (async () => {
      if (localKit) await localKit;
      await loadLocalShop();
      return new Promise((ok) => new T3.GLTFLoader().load(asset3D("assets/antiques/0" + (a + 1) + ".glb"), (gl) => ok(gl.scene), undefined, () => ok(null)));
    })();
    cache.set(a, job);
    return job;
  }
  function setup() {
    if (R) return true;
    const T = window.T3;
    if (!T?.GLTFLoader) return false;
    try {
      R = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return false;
    }
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    R.outputColorSpace = T.SRGBColorSpace;
    R.toneMapping = T.ACESFilmicToneMapping;
    scene = new T.Scene();
    try {
      scene.environment = new T.PMREMGenerator(R).fromScene(new T.RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.7;
    } catch {}
    scene.add(new T.HemisphereLight(0xfff0d0, 0x1a1830, 1.1));
    const key = new T.DirectionalLight(0xffe2b0, 2.4);
    key.position.set(0.4, 0.6, 1);
    scene.add(key);
    const rim = new T.DirectionalLight(0x9fb8ff, 1.2);
    rim.position.set(-0.6, -0.2, -1);
    scene.add(rim);
    cam = new T.PerspectiveCamera(30, 0.8, 0.01, 5);
    cam.position.set(0, 0, 0.215);
    holder = new T.Group();
    scene.add(holder);
    return true;
  }
  function size() {
    const box = modal.querySelector(".foilArt");
    if (!box || !R) return;
    const w = box.clientWidth,
      h = box.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h, false);
    cam.aspect = w / h;
    cam.position.z = cam.aspect < 0.66 ? 0.215 * (0.66 / cam.aspect) : 0.215;
    cam.updateProjectionMatrix();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!modal.open || !holder) return;
    const t = now / 1000;
    if (!drag) {
      view.yaw += (view.target - view.yaw) * 0.075;
      view.pitch *= 0.92;
    }
    view.pop += (1 - view.pop) * 0.09;
    holder.rotation.set(view.pitch + Math.sin(t * 0.9) * 0.03, view.yaw + (drag ? 0 : Math.sin(t * 0.6) * 0.06), Math.sin(t * 0.7) * 0.015);
    holder.position.y = Math.sin(t * 1.2) * 0.0015;
    holder.scale.setScalar(0.86 + 0.14 * view.pop);
    R.render(scene, cam);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    token++;
  }
  function bindDrag(box) {
    box.addEventListener("pointerdown", (e) => {
      drag = { x: e.clientX, y: e.clientY };
      box.setPointerCapture?.(e.pointerId);
    });
    box.addEventListener("pointermove", (e) => {
      if (!drag) return;
      view.yaw += (e.clientX - drag.x) * 0.011;
      view.pitch = clamp(view.pitch + (e.clientY - drag.y) * 0.008, -0.8, 0.8);
      drag.x = e.clientX;
      drag.y = e.clientY;
    });
    const end = () => {
      if (!drag) return;
      drag = null;
      // Rest on whichever side faces the viewer.
      view.target = Math.round(view.yaw / Math.PI) * Math.PI;
    };
    box.addEventListener("pointerup", end);
    box.addEventListener("pointercancel", end);
  }
  async function open(a, opt = {}) {
    ensure();
    stop();
    const my = token;
    cur = a;
    const [name, when, text] = antiques[a];
    const heading = opt.owner ? escapeHtml(opt.owner) + " 님의 골동품" : "신비한 골동품";
    modal.innerHTML =
      '<section class="foilWindow" style="--beam:#f0b545"><div class="foilHeading"><b>' +
      heading +
      '</b><button class="round" data-relicv="close" aria-label="카드 닫기">' +
      icon("close") +
      '</button></div><div class="foilFocus"><div class="foilArt relicArt"><div class="foilPoster"><img src="' +
      shop.thumb(a) +
      '" alt="' +
      name +
      '"></div></div></div><div class="foilText"><h2>' +
      name +
      '</h2><p class="relicWhen">' +
      when +
      " · 일회용" +
      (opt.used ? " · 사용함" : "") +
      "</p><p>" +
      text +
      (opt.note ? '</p><p class="gold">' + opt.note : "") +
      '</p></div><div class="foilTools"><button class="btn slim" data-relicv="spin">' +
      icon("restart") +
      "한 바퀴 돌리기</button>" +
      (opt.use ? '<button class="btn primary" data-a="use:' + a + '">' + icon("play") + "지금 쓰기</button>" : "") +
      '</div><small class="foilHint">카드를 끌면 앞뒤로 돌려 볼 수 있습니다</small></section>';
    if (!modal.open) modal.showModal();
    modal.querySelector(opt.use ? ".primary" : '[data-relicv="close"]').focus({ preventScroll: true });
    view.yaw = Math.PI * 0.92;
    view.pitch = 0.18;
    view.target = 0;
    view.pop = 0;
    if (!setup()) return;
    const box = modal.querySelector(".foilArt");
    const card = await model(a);
    if (my !== token || !modal.open || !card) return;
    holder.clear();
    holder.add(card);
    box.prepend(R.domElement);
    box.querySelector(".foilPoster").hidden = true;
    bindDrag(box);
    size();
    raf = requestAnimationFrame(frame);
  }
  addEventListener("resize", () => modal?.open && size());
  function close() {
    if (modal?.open) modal.close();
  }
  return { open, close, get current() { return cur; } };
})();
