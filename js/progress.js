"use strict";
// ---------- 마법 도감 & 업적 (saved per device) ----------
const progress = (() => {
  const KEY = "carpet-progress-v1";
  const ORDER = seq(6).flatMap((t) => [12 + t, 2 * t, 2 * t + 1]);
  const SEAL = {
    star: '<path d="M12 2.5 14.6 8.6 21 9.2 16.1 13.5 17.6 19.8 12 16.4 6.4 19.8 7.9 13.5 3 9.2 9.4 8.6Z" fill="currentColor" stroke="none"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    book: '<path d="M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 6v15"/>',
    q: '<path d="M9 9a3 3 0 1 1 4 2.8c-.8.3-1 .9-1 1.7V15M12 18.5v.1" stroke-width="2.2"/>',
  };
  const svg = (k) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SEAL[k] + "</svg>";

  // id, name, how to earn, hidden until earned
  const ACH = [
    ["rich", "두둑한 주머니", "금화를 15개 이상 남기고 우승하기"],
    ["bigbid", "통 큰 입찰", "금화를 15개 이상 걸어 천을 낙찰받기"],
    ["freebie", "공짜 손님", "재경매에서 마지막까지 남아 천을 무료로 5회 연속 받기"],
    ["eight", "한 가지 천의 고집", "양탄자 한 장에 같은 종류의 천 8장 이상 쓰기"],
    ["four", "네 겹의 마법", "양탄자 한 장에 마법 4개를 동시에 완성하기"],
    ["rainbow", "여섯 빛깔 장인", "여섯 종류의 천을 모두 쓰고 마법 2개 이상 완성하기"],
    ["cursed", "저주를 넘어서", "달의 저주를 안고도 우승하기"],
    ["leap", "하늘을 가르다", "한 번에 15칸 이상 이동하기"],
    ["photo", "간발의 차", "2위와 한 칸 차이로 우승하기", true],
    ["plain", "맨 양탄자의 기적", "아무 마법 없이 우승하기", true],
  ].map(([id, name, desc, secret]) => ({ id, name, desc, secret: !!secret }));

  let data = { cards: {}, ach: {}, plays: 0, wins: 0, seen: [] };
  try {
    Object.assign(data, JSON.parse(localStorage.getItem(KEY)) || {});
  } catch {}
  const store = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {}
  };
  const fresh = new Set();

  // ---- unlock banner (waits until card viewers and dialogs are closed) ----
  const banner = document.createElement("div");
  banner.id = "unlock";
  banner.setAttribute("role", "status");
  document.body.append(banner);
  const queue = [];
  let showing = false;
  function pump() {
    if (showing || !queue.length) return;
    if ($("#metalViewer")?.open || box.open || ceremony.playing) {
      setTimeout(pump, 500);
      return;
    }
    showing = true;
    const { label, name, icon: ic } = queue.shift();
    banner.innerHTML = '<span class="seal">' + svg(ic) + "</span><span><small>" + label + "</small><b>" + name + "</b></span>";
    requestAnimationFrame(() => banner.classList.add("show"));
    if (sound) chime(ic === "star" ? [587, 784, 988, 1319] : [523, 659, 784], 0.04, 0.22);
    setTimeout(() => {
      banner.classList.remove("show");
      setTimeout(() => {
        showing = false;
        pump();
      }, 420);
    }, 2600);
  }
  const announce = (label, name, ic) => {
    queue.push({ label, name, icon: ic });
    pump();
  };

  // ---- recording ----
  function mine(state) {
    if (state.online) return typeof net !== "undefined" && state.ps[net.seat] ? [net.seat] : [];
    return state.ps.filter((p) => !p.bot).map((p) => p.id);
  }
  function unlock(id) {
    if (data.ach[id]) return;
    data.ach[id] = Date.now();
    fresh.add("a:" + id);
    store();
    announce("업적 달성", ACH.find((a) => a.id === id).name, "star");
  }
  const effects = (b) => magic(b).filter((k) => k !== 9);
  function sync(state) {
    if (!state?.ps) return;
    const ids = mine(state);
    if (!ids.length) return;
    let changed = false;
    for (const id of ids) {
      const p = state.ps[id];
      // 도감: any pattern completed even once
      for (const k of ownedCards(p))
        if (!data.cards[k]) {
          data.cards[k] = Date.now();
          fresh.add("c:" + k);
          changed = true;
          announce("마법 도감에 새로 기록", spells[k][0], "book");
        }
      // the carpet itself
      const filled = p.b.filter((t) => t != null);
      const count = seq(6).map((t) => filled.filter((x) => x === t).length);
      if (Math.max(...count) >= 8) unlock("eight");
      if (effects(p.b).length >= 4) unlock("four");
      if (filled.length === 12 && count.every((n) => n > 0) && effects(p.b).length >= 2) unlock("rainbow");
      // auction
      if (state.phase === "reveal" && state.wins?.some((w) => w.id === id && w.bet >= 15)) unlock("bigbid");
      if ((state.freeRun?.[id] || 0) >= 5) unlock("freebie");
    }
    // race
    const last = state.last;
    if (last && ids.includes(last.id) && last.steps >= 15) unlock("leap");
    if (state.phase === "won") {
      const winner = state.ps[state.id],
        end = route(state).end;
      const tag = state.gid || "";
      if (tag && !data.seen.includes(tag)) {
        data.seen = [...data.seen.slice(-40), tag];
        data.plays++;
        if (ids.includes(winner.id)) data.wins++;
        changed = true;
      }
      if (ids.includes(winner.id)) {
        const fx = magic(winner.b);
        if (winner.coins >= 15) unlock("rich");
        if (fx.includes(9)) unlock("cursed");
        if (!fx.length) unlock("plain");
        const second = Math.max(...state.ps.filter((q) => q.id !== winner.id).map((q) => Math.min(q.pos, end)));
        if (Math.min(winner.pos, end) - second === 1) unlock("photo");
      }
    }
    if (changed) store();
  }

  // ---- views ----
  const day = (t) => {
    const d = new Date(t);
    return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
  };
  function albumView() {
    const got = ORDER.filter((k) => data.cards[k]);
    const cols = seq(6)
      .map((t) => {
        const ks = [12 + t, 2 * t, 2 * t + 1];
        const n = ks.filter((k) => data.cards[k]).length;
        return (
          '<div class="albumCol" style="--fc:' +
          colors[t] +
          '"><h4>' +
          fabrics[t] +
          "<small>" +
          n +
          "/3</small></h4>" +
          ks
            .map((k) =>
              data.cards[k]
                ? '<button class="slot' +
                  (fresh.has("c:" + k) ? " fresh" : "") +
                  '" data-a="albumCard:' +
                  k +
                  '"><span class="cover"><img src="' +
                  metal.cover(k) +
                  '" alt="" loading="lazy"></span><span>' +
                  spells[k][0] +
                  '</span><span class="when">' +
                  day(data.cards[k]) +
                  "</span></button>"
                : '<button class="slot locked" data-a="recipe:' +
                  k +
                  '" aria-label="' +
                  spells[k][0] +
                  ' 미획득, 완성 방법 보기"><span class="cover">' +
                  svg("q") +
                  "</span><span>" +
                  spells[k][0] +
                  '</span><span class="when">미획득</span></button>',
            )
            .join("") +
          "</div>"
        );
      })
      .join("");
    return (
      '<div class="albumHead"><div><div class="tally">' +
      got.length +
      "<small> / 18</small></div><p class=\"small\">문양을 한 번이라도 완성하면 그 마법의 카드가 도감에 채워집니다. 채운 카드를 누르면 3D로 볼 수 있습니다.</p></div>" +
      '<p class="small" style="text-align:right">완주한 판 ' +
      data.plays +
      "<br>우승한 판 " +
      data.wins +
      "</p></div>" +
      '<div class="album">' +
      cols +
      "</div>"
    );
  }
  function achView() {
    const done = ACH.filter((a) => data.ach[a.id]).length;
    return (
      '<div class="albumHead"><div><div class="tally">' +
      done +
      "<small> / " +
      ACH.length +
      '</small></div><p class="small">물음표 업적은 달성하면 내용이 공개됩니다.</p></div></div><div class="achList">' +
      ACH.map((a) => {
        const t = data.ach[a.id],
          hide = a.secret && !t;
        return (
          '<div class="ach' +
          (t ? " done" : "") +
          (a.secret ? " secret" : "") +
          '"><span class="seal">' +
          svg(t ? "star" : hide ? "q" : "lock") +
          "</span><div><b>" +
          (hide ? "?????" : a.name) +
          "</b><p>" +
          (hide ? "달성하면 공개됩니다" : a.desc) +
          '</p></div><span class="when">' +
          (t ? day(t) : "") +
          "</span></div>"
        );
      }).join("") +
      "</div>"
    );
  }
  let tab = 0;
  function open(which = tab) {
    tab = which;
    popup(
      "수집 기록",
      '<div class="seg" style="margin-top:0">' +
        ["마법 도감", "업적"].map((x, i) => '<button data-a="album:' + i + '" class="' + (tab === i ? "on" : "") + '">' + x + "</button>").join("") +
        "</div><div class=\"gap\">" +
        (tab ? achView() : albumView()) +
        "</div>",
      true,
    );
    box.dataset.view = "album";
  }
  function card(k) {
    const ids = ORDER.filter((j) => data.cards[j]);
    if (ids.includes(k)) metal.album(k, ids);
  }
  box.addEventListener("close", () => {
    if (box.dataset.view === "album") fresh.clear();
  });
  function shortcuts(){
    const cards=ORDER.filter(k=>data.cards[k]), medals=ACH.filter(item=>data.ach[item.id]);
    const entry=(tab,label,mark,n,total)=>'<button data-a="album:'+tab+'"><span class="mark">'+icon(mark)+'</span><span class="ledgerName">'+label+'</span><span class="ledgerCount">'+n+' <small>/ '+total+'</small></span><span class="threadMeter" aria-hidden="true"><i style="width:'+(n/total*100)+'%"></i></span></button>';
    return '<nav class="ledgers" aria-label="수집 기록">'+entry(0,'수집 마법 도감','book',cards.length,ORDER.length)+entry(1,'업적','crown',medals.length,ACH.length)+'</nav>';
  }
  return { sync, open, card, data, shortcuts };
})();
