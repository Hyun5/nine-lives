/* Nine Lives · Christmas Lounge (18): window-masked snow, flickering hearth + embers, fairy lights,
   and 18 characters drawn natively into the room, cross-faded hourly. window.NineLounge.start()/stop(). */
(function () {
  'use strict';
  if (window.NineLounge) return;
  var BASE = (function () { var s = document.currentScript; return s && s.src ? s.src.replace(/[^\/]*$/, '') : 'assets/christmas_lounge/'; })();
  var S = 1920 / 1024;                                             // reference-art coords (1024 wide) -> stage px

  var CAST = [
    ['mia','Mia','the lights look so warm','불빛이 참 따뜻하다'], ['julian','Julian','carols on low','캐럴 작게 틀어놨어'],
    ['sora','Sora','just one more page','한 페이지만 더'],       ['callum','Callum',"tea's still hot",'차가 아직 따뜻하네'],
    ['hana','Hana','the tree smells like pine','트리에서 소나무 냄새 나'], ['emre','Emre',"snow's picking up",'눈이 더 오네'],
    ['lani','Lani','hot cocoa after this','이거 끝나고 코코아'], ['jiho','Jiho','one more sketch','스케치 하나만 더'],
    ['aya','Aya',"the fire's crackling",'장작 타는 소리 좋다'],  ['kai','Kai',"quiet's better like this",'이렇게 조용한 게 좋아'],
    ['nao','Nao','so cozy tonight','오늘 밤 너무 아늑해'],      ['tane','Tane','the embers are glowing','불씨가 반짝거려'],
    ['lin','Lin','a quiet Christmas night','고요한 크리스마스 밤'], ['arjun','Arjun','nice and toasty','따끈따끈하다'],
    ['mio','Mio','wrapping gifts later','선물 포장은 이따가'],   ['mateo','Mateo','the window lights twinkle','창가 불빛이 반짝여'],
    ['coco','Coco','warm hands, warm tea','따뜻한 손, 따뜻한 차'], ['tobi','Tobi','this is my hour','지금이 내 시간이야']
  ];
  var KO_NAME = { Lani: '라니' };
  // spots: Desk = Study, Sofa / Window Bench / Rug = Rest (alternating girl, boy across the roster)
  var SPOT_NAMES = [['desk','Desk','책상'], ['sofa','Sofa','소파'], ['bench','Window','창가'], ['rug','Rug','러그']];
  var HEAD = {mia:[170,225],julian:[850,205],sora:[205,150],callum:[385,275],hana:[255,205],emre:[875,205],lani:[200,150],jiho:[490,230],aya:[305,195],
              kai:[845,205],nao:[190,150],tane:[385,225],lin:[390,150],arjun:[865,205],mio:[180,152],mateo:[475,220],coco:[380,165],tobi:[885,205]};
  var FILE = {}; CAST.forEach(function (c, i) { FILE[c[0]] = ('0' + (i + 1)).slice(-2) + '_' + c[0]; });
  var TXT = {
    en: { real: 'Real-time (1h)', demo: 'Demo (12s/hr)', fast: 'Fast (4s/hr)', hour: 'Hour', next: 'next', tip: 'Preview speed' },
    ko: { real: '실시간 (1시간)', demo: '데모 (1시간=12초)', fast: '빠르게 (1시간=4초)', hour: '시간째', next: '다음', tip: '미리보기 속도' }
  };

  var built = false, running = false, raf = 0;
  var root, stage, cv, cx, nat, lab, bubEl, nameEl, hudEl, cap, capName, capText, panelEl, tog, lblEl, barEl, btns = {};
  var elRoom, elCore, elFloor, elLamp;
  var Q, PER = 1, demoSec = 0, t0 = 0, frozen = false, curK = null, preK = null, lastLbl = '';
  var REAL_VIS = 120, REAL_FADE = 8;

  function isKo() {
    try { if ((new URLSearchParams(location.search).get('lang') || '').slice(0, 2) === 'ko') return true; } catch (e) {}
    return (document.documentElement.lang || '').slice(0, 2) === 'ko';
  }
  function T() { return isKo() ? TXT.ko : TXT.en; }
  function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  function parseQuery() {
    Q = new URLSearchParams(location.search);
    PER = Math.max(1, parseInt(Q.get('per') || '1', 10) || 1);
    if (Q.has('demo')) { var d = Q.get('demo'); demoSec = d === 'fast' ? 4 : (parseFloat(d) > 1 ? parseFloat(d) : 12); } else demoSec = 0;
    frozen = Q.has('k');
  }
  function hourLen() { return demoSec ? demoSec : 3600; }
  function visDur() { return frozen ? 10 : demoSec ? (hourLen() / PER) * 0.55 : REAL_VIS; }
  function fadeDur() { return frozen ? 2 : demoSec ? Math.min(1.8, visDur() * 0.22) : REAL_FADE; }
  function nowSec() { return demoSec ? (performance.now() - t0) / 1000 : Date.now() / 1000; }
  function cycleState() {
    if (frozen) { var k = parseInt(Q.get('k'), 10) || 0, at = parseFloat(Q.get('at') || '0.5'); return { k: k, t: at * 10, vis: 10, fade: 2, hour: Math.floor(k / PER), prog: at }; }
    var H = hourLen(), n = nowSec(), hourIdx = Math.floor(n / H), inHour = n - hourIdx * H, slotLen = H / PER;
    var j = Math.min(PER - 1, Math.floor(inHour / slotLen)), tIn = inHour - j * slotLen;
    return { k: hourIdx * PER + j, t: tIn, vis: visDur(), fade: fadeDur(), hour: hourIdx, prog: inHour / H };
  }
  function setMode(sec) {
    demoSec = sec; t0 = performance.now(); frozen = false; curK = null;
    try { var u = new URL(location.href); if (sec) u.searchParams.set('demo', sec === 4 ? 'fast' : sec); else u.searchParams.delete('demo'); u.searchParams.delete('k'); u.searchParams.delete('at'); history.replaceState({}, '', u.pathname + u.search + u.hash); Q = new URLSearchParams(u.search); } catch (e) {}
    markBtns();
  }
  function markBtns() { btns.real.classList.toggle('on', demoSec === 0); btns.demo.classList.toggle('on', demoSec === 12 || (demoSec > 1 && demoSec !== 4)); btns.fast.classList.toggle('on', demoSec === 4); }

  /* ---------- DOM ---------- */
  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function addLight(parent, x, y, cls, delay, dur) {
    var d = el('div', 'tw ' + (cls || ''), parent); d.style.left = (x * S) + 'px'; d.style.top = (y * S) + 'px';
    var i = el('i', '', d); i.style.animationDelay = (-delay).toFixed(2) + 's'; if (dur) i.style.animationDuration = dur + 's';
  }
  function inPoly(x, y, P) { var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
    if (((P[i][1] > y) !== (P[j][1] > y)) && (x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0])) c = !c; } return c; }

  var TREE = [[412,118],[378,178],[352,238],[333,300],[338,338],[498,338],[498,300],[472,240],[446,178]];
  var flakes = [], embers = [];

  function build() {
    if (built) return; built = true;
    root = el('div', '', document.body); root.id = 'lounge'; root.hidden = true; root.setAttribute('aria-label', 'Christmas Lounge'); root.setAttribute('role', 'img');
    var main = document.querySelector('main'); if (main && main.parentNode) main.parentNode.insertBefore(root, main);
    el('div', 'lg-blur', root);
    stage = el('div', 'lg-stage', root);
    el('div', 'lg-bg', stage);
    cv = el('canvas', 'lg-fx', stage); cv.width = 1280; cv.height = 720; cx = cv.getContext('2d'); cx.scale(1280 / 1920, 1280 / 1920);
    nat = el('img', 'lg-nat', stage); nat.alt = ''; nat.decoding = 'async';
    elRoom = el('div', 'lg-glow lg-room', stage); elCore = el('div', 'lg-glow lg-core', stage); elFloor = el('div', 'lg-glow lg-floor', stage); elLamp = el('div', 'lg-glow lg-lamp', stage);
    var lights = el('div', '', stage);
    el('div', 'lg-shade', stage);
    var cast = el('div', '', stage);
    lab = el('div', 'lg-lab', cast); lab.style.width = '0'; lab.style.height = '0';
    bubEl = el('div', 'lg-bubble', lab); nameEl = el('div', 'lg-name', lab);

    // fairy lights along the beams, tree lights, candles
    [[352,2],[392,10],[432,18],[476,29],[520,41],[560,52],[600,60],[640,64],[672,57],[706,46],[742,36],[782,28],[822,19],[862,11],[905,6],[945,9],[985,8],[1015,16]]
      .forEach(function (p) { addLight(lights, p[0], p[1], 'str', rnd() * 3, 2.2 + rnd() * 2.2); });
    for (var n = 0, g = 0; n < 46 && g < 4000; g++) { var x = 335 + rnd() * 165, y = 120 + rnd() * 215;
      if (!inPoly(x, y, TREE)) continue; n++;
      addLight(lights, x, y, n % 9 === 0 ? 'red s' : n % 11 === 0 ? 'grn s' : 's', rnd() * 3, 1.8 + rnd() * 2.6); }
    [[313,298],[632,372],[826,186],[845,180],[998,288],[655,326],[545,293],[898,152],[44,305]].forEach(function (p) { addLight(lights, p[0], p[1], 'candle', rnd() * 2, 1.4 + rnd() * 0.9); });

    for (var q = 0; q < 150; q++) { var z = Math.pow(rnd(), 1.6);
      flakes.push({ x: rnd() * 1000 * S, y: rnd() * 320 * S, z: z, r: 1.2 + z * 3.2, v: 28 + z * 70, ph: rnd() * 6.28, sw: 8 + rnd() * 22 }); }

    // portrait phones: the whole 16:9 room is shown uncropped, so name + speech go in a caption below it (readable size)
    cap = el('div', 'lg-cap', root); capName = el('div', 'lg-cname', cap); capText = el('div', 'lg-ctext', cap);

    // preview control
    hudEl = el('div', 'lg-hud', root);
    panelEl = el('div', 'lg-panel', hudEl);
    lblEl = el('div', 'lg-lbl', panelEl); var bar = el('div', 'lg-bar', panelEl); barEl = el('b', '', bar);
    var row = el('div', 'lg-btns', panelEl);
    btns.real = el('button', '', row); btns.demo = el('button', '', row); btns.fast = el('button', '', row);
    btns.real.type = btns.demo.type = btns.fast.type = 'button';
    btns.real.onclick = function () { setMode(0); }; btns.demo.onclick = function () { setMode(12); }; btns.fast.onclick = function () { setMode(4); };
    tog = el('button', 'lg-tog', hudEl); tog.type = 'button'; tog.textContent = '\u23F1'; tog.setAttribute('aria-expanded', 'false');
    tog.onclick = function (e) { e.stopPropagation(); var o = hudEl.classList.toggle('open'); tog.setAttribute('aria-expanded', o ? 'true' : 'false'); };
    addEventListener('resize', fit);
  }

  function applyLang() {
    var t = T(); btns.real.textContent = t.real; btns.demo.textContent = t.demo; btns.fast.textContent = t.fast; tog.title = tog.ariaLabel = t.tip;
    curK = null; lastLbl = '';
  }
  // landscape/desktop: the whole room fits full-bleed. portrait phones: whole room at full width (no crop/zoom), caption + controls below it.
  var vw = 0, vh = 0, zs = 1, ty = 0, portrait = false;
  function fit() {
    if (!stage) return;
    var hd = document.querySelector('header.chrome'), top = hd ? Math.max(0, Math.round(hd.getBoundingClientRect().bottom)) : 0;
    root.style.top = top + 'px';
    vw = root.clientWidth || innerWidth; vh = root.clientHeight || (innerHeight - top);
    portrait = vw / vh < 1.1;
    root.classList.toggle('lg-port', portrait);
    zs = portrait ? vw / 1920 : Math.min(vw / 1920, vh / 1080);
    ty = (vh - 1080 * zs) / 2;
    if (portrait) {
      // whole room, full width, no crop/zoom; sits a little above centre so the caption and the controls fit below it
      ty = Math.max(8, (vh - 1080 * zs) * 0.34);
      cap.style.top = Math.round(ty + 1080 * zs + 16) + 'px';
    }
    place();
  }
  function place() {
    var tx = portrait ? 0 : (vw - 1920 * zs) / 2;
    stage.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + zs.toFixed(4) + ')';
  }

  /* ---------- cast ---------- */
  function srcFor(k) { var c = CAST[((k % 18) + 18) % 18]; return BASE + FILE[c[0]] + '.webp'; }
  function setCard(k) {
    var c = CAST[((k % 18) + 18) % 18], h = HEAD[c[0]], ko = isKo();
    nat.src = srcFor(k); nameEl.textContent = ko && KO_NAME[c[1]] ? KO_NAME[c[1]] : c[1]; bubEl.textContent = ko ? c[3] : c[2];
    var spn = SPOT_NAMES[((k % 4) + 4) % 4]; capName.textContent = nameEl.textContent + ' \u00B7 ' + (ko ? spn[2] : spn[1]); capText.textContent = bubEl.textContent;
    lab._x = Math.max(150, Math.min(1700, h[0] * S)); lab._y = h[1] * S; curK = k;
    if (preK !== k + 1) { var im = new Image(); im.src = srcFor(k + 1); preK = k + 1; }
  }
  function updateCard(st, ms) {
    if (st.k !== curK) setCard(st.k);
    var t = st.t, v = st.vis, f = st.fade;
    var env = (t < 0 || t > v) ? 0 : smooth(t / f) * (1 - smooth((t - (v - f)) / f));
    nat.style.opacity = env.toFixed(3);
    var lo = Math.max(0, Math.min(1, (env - 0.25) / 0.75)), br = Math.sin(ms / 1000 * 1.3) * 2.5;
    lab.style.opacity = lo.toFixed(3); cap.style.opacity = lo.toFixed(3); cap.style.transform = 'translateY(' + ((1 - lo) * 6).toFixed(1) + 'px)';
    lab.style.transform = 'translate(' + lab._x + 'px,' + (lab._y + br + (1 - lo) * 8) + 'px)';
    return env;
  }
  function updateHud(st, env) {
    var shown = env > 0.02 || st.t <= st.vis ? st.k : st.k + 1;
    var c = CAST[((shown % 18) + 18) % 18], t = T(), ko = isKo(), nm = ko && KO_NAME[c[1]] ? KO_NAME[c[1]] : c[1], sp = SPOT_NAMES[((shown % 4) + 4) % 4];
    var spot = ko ? sp[2] : sp[1], hr = st.hour + 1;
    var txt = (ko ? hr + t.hour : t.hour + ' ' + hr) + ' · ' + (env > 0.02 ? nm + ' (' + spot + ')' : t.next + ': ' + nm);
    if (txt !== lastLbl) { lblEl.textContent = txt; lastLbl = txt; }
    barEl.style.width = (Math.max(0, Math.min(1, st.prog)) * 100).toFixed(1) + '%';
  }

  /* ---------- canvas fx ---------- */
  function P(arr) { return arr.map(function (p) { return [p[0] * S, p[1] * S]; }); }
  var WIN = P([[66,0],[522,0],[522,292],[18,308],[18,76],[66,42]]), TREEP = P(TREE);
  var MULL = [[148,0,20,308],[291,0,18,300],[399,0,20,300]].map(function (r) { return [r[0]*S, r[1]*S, r[2]*S, r[3]*S]; });
  var lastT = 0, emAcc = 0;
  function spawnEmber() { embers.push({ x: (738 + rnd() * 52) * S, y: 342 * S, vx: (rnd() - .5) * 10, vy: -(14 + rnd() * 26), life: 0, max: 1.6 + rnd() * 2.0, r: 1 + rnd() * 2.2, ph: rnd() * 6.28 }); }
  function path(poly) { cx.beginPath(); poly.forEach(function (p, i) { i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]); }); cx.closePath(); }

  function frame(ts) {
    if (!running) return;
    var dt = Math.min(0.05, (ts - lastT) / 1000); lastT = ts; var tt = ts / 1000;
    cx.clearRect(0, 0, 1920, 1080);
    cx.save(); path(WIN); cx.clip();
    for (var i = 0; i < flakes.length; i++) { var f = flakes[i];
      f.y += f.v * dt; f.x += (Math.sin(tt * 0.35 + f.ph) * f.sw + 10 * f.z) * dt * 0.6;
      if (f.y > 330 * S) { f.y = -8; f.x = rnd() * 1000 * S; }
      if (f.x > 1000 * S) f.x = -4; if (f.x < -6) f.x = 1000 * S;
      cx.globalAlpha = 0.35 + f.z * 0.55; cx.fillStyle = '#eef3ff';
      if (f.z > 0.75) { cx.shadowColor = 'rgba(210,225,255,.9)'; cx.shadowBlur = 8; } else cx.shadowBlur = 0;
      cx.beginPath(); cx.arc(f.x + Math.sin(tt * 1.1 + f.ph) * 3 * f.z, f.y, f.r, 0, 6.283); cx.fill(); }
    cx.restore();
    cx.save(); cx.globalCompositeOperation = 'destination-out'; path(TREEP); cx.fill();
    MULL.forEach(function (r) { cx.fillRect(r[0], r[1], r[2], r[3]); }); cx.restore();

    emAcc += dt * 9; while (emAcc > 1) { emAcc -= 1; spawnEmber(); }
    cx.save(); cx.beginPath(); cx.rect(692 * S, 238 * S, 150 * S, 112 * S); cx.clip(); cx.globalCompositeOperation = 'lighter';
    for (var j = embers.length - 1; j >= 0; j--) { var e = embers[j]; e.life += dt; if (e.life > e.max) { embers.splice(j, 1); continue; }
      e.x += (e.vx + Math.sin(tt * 3 + e.ph) * 9) * dt; e.y += e.vy * dt;
      var k = e.life / e.max, al = Math.sin(Math.PI * Math.min(1, k * 1.15)) * (0.75 + 0.25 * Math.sin(tt * 18 + e.ph));
      var g2 = cx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4);
      g2.addColorStop(0, 'rgba(255,230,150,' + (al * 0.95).toFixed(3) + ')'); g2.addColorStop(0.3, 'rgba(255,150,50,' + (al * 0.55).toFixed(3) + ')'); g2.addColorStop(1, 'rgba(255,90,20,0)');
      cx.fillStyle = g2; cx.beginPath(); cx.arc(e.x, e.y, e.r * 4, 0, 6.283); cx.fill(); }
    cx.restore();

    var fa = 0.86 + 0.10 * Math.sin(tt * 7.3) + 0.06 * Math.sin(tt * 12.9 + 1) + 0.05 * Math.sin(tt * 3.1) + (Math.random() - .5) * 0.05;
    var fb = 0.90 + 0.07 * Math.sin(tt * 5.1 + 2) + 0.04 * Math.sin(tt * 9.7) + (Math.random() - .5) * 0.03;
    elCore.style.opacity = Math.max(0.5, fa).toFixed(3); elCore.style.transform = 'scale(' + (1 + (fa - 0.86) * 0.12).toFixed(3) + ')';
    elRoom.style.opacity = fb.toFixed(3); elFloor.style.opacity = (fa * 0.95).toFixed(3); elLamp.style.opacity = (0.9 + 0.06 * Math.sin(tt * 2.3)).toFixed(3);

    var st = cycleState(), env = updateCard(st, ts); updateHud(st, env);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    build(); parseQuery(); t0 = performance.now(); curK = null; preK = null;
    root.hidden = false; running = true; fit(); applyLang(); markBtns();
    if (Q.get('hud') === '0') hudEl.hidden = true; else hudEl.hidden = false;
    if (Q.has('demo') && Q.get('hud') !== '0') { hudEl.classList.add('open'); tog.setAttribute('aria-expanded', 'true'); }
    lastT = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); if (root) root.hidden = true; }
  window.NineLounge = { start: start, stop: stop, relang: function () { if (built) applyLang(); }, CAST: CAST, cycleState: function () { return cycleState(); } };
})();
