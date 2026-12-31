(() => {
"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const C = window.YOMIK, calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const COLORS = ["#FFCF03","#F27521","#C9273C","#FF8FC7","#ED417D","#CF44E7","#3CB46D","#62D5DC","#FDECE5"];
const STAR = "50,3 61,36 97,34 69,57 82,95 51,73 20,97 31,60 3,38 38,37";
const buzz = p => navigator.vibrate && navigator.vibrate(p);

/* ---------- الوجوه ---------- */
function face(kind) {
  const [bg, ln] = { happy:["#FFCF03","#C9273C"], tired:["#62D5DC","#1565A8"], sad:["#FF8FC7","#B70C5A"], bored:["#F27521","#3B150B"] }[kind];
  const eyes = {
    happy:`<ellipse cx="38" cy="38" rx="5" ry="9" fill="${ln}"/><ellipse cx="62" cy="37" rx="5" ry="9" fill="${ln}"/>`,
    tired:`<path d="M27 42q9 8 18 0M55 42q9 8 18 0"/>`,
    sad:`<ellipse cx="37" cy="42" rx="5" ry="8" fill="${ln}"/><ellipse cx="63" cy="42" rx="5" ry="8" fill="${ln}"/><path d="M27 29l14-5M73 29l-14-5"/>`,
    bored:`<path d="M27 37h18M55 37h18"/><circle cx="39" cy="42" r="4" fill="${ln}"/><circle cx="67" cy="42" r="4" fill="${ln}"/>` }[kind];
  const mouth = { happy:"M24 57Q50 92 76 56", tired:"M40 68Q50 74 60 68", sad:"M33 73Q50 56 67 73", bored:"M35 68L66 65" }[kind];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="${bg}"/><g fill="none" stroke="${ln}" stroke-width="5" stroke-linecap="round">${eyes.replace(/<ellipse/g,'<ellipse stroke="none"').replace(/<circle/g,'<circle stroke="none"')}<path d="${mouth}"/></g></svg>`;
}
$$(".face").forEach(f => f.innerHTML = face(f.dataset.face));

/* ---------- الصوت ---------- */
const music = $("#music"); let wantMusic = true, ctx;
const prepare = () => { if (!music.src) music.src = buildMusic(); };
setTimeout(prepare, 300);
const playMusic = () => { if (wantMusic) { prepare(); music.play().catch(() => {}); } };
$("#sound").onclick = e => {
  wantMusic = !wantMusic; e.currentTarget.setAttribute("aria-pressed", wantMusic);
  wantMusic ? playMusic() : music.pause();
};
let started = false;
document.addEventListener("visibilitychange", () => document.hidden ? music.pause() : started && playMusic());
function audio() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state !== "running") ctx.resume();
  return ctx;
}
function tone(from, to, dur, vol = .18, type = "sine", delay = 0) {
  const a = audio(), t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
const pop = () => { tone(520, 90, .13, .3, "triangle"); buzz(18); };
const ding = (i = 0) => tone([698,784,880,1047,1175,1397,1568][i % 7], [698,784,880,1047,1175,1397,1568][i % 7], .7, .14);
const tada = () => [0,2,3,5].forEach((n, i) => { const f = [698,784,880,1047,1175,1397][n]; tone(f, f, .8, .13, "sine", i * .11); });

/* ---------- قصاصات ---------- */
const cv = $("#confetti"), cx = cv.getContext("2d"); let bits = [], raf = 0, last = 0;
function burst(x = innerWidth / 2, y = innerHeight * .4, n = 90, power = 1) {
  if (calm) n = Math.min(n, 14);
  const d = Math.min(devicePixelRatio || 1, 2);
  if (!bits.length) { cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = (120 + Math.random() * 520) * power;
    bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 260 * power, r: Math.random() * 6, vr: Math.random() * 10 - 5,
      z: 6 + Math.random() * 9, c: COLORS[Math.random() * COLORS.length | 0], k: Math.random() * 3 | 0, t: 0, end: performance.now() + 2200 + Math.random() * 1200 });
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
}
const starPts = STAR.split(" ").map(p => p.split(",").map(v => (v - 50) / 50));
function step(now) {
  const dt = Math.min(.04, (now - last) / 1000); last = now;
  cx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(b => b.y < innerHeight + 30 && now < b.end);
  for (const b of bits) {
    b.t += dt; b.vx *= 1 - 1.4 * dt; b.vy = Math.min(b.vy * (1 - .7 * dt) + 640 * dt, 330);
    b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
    cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); const q = Math.min(1, (b.end - now) / 350); cx.scale(q, q); cx.fillStyle = b.c; cx.beginPath();
    if (b.k === 0) cx.rect(-b.z / 2, -b.z, b.z, b.z * 1.8 * Math.abs(Math.cos(b.t * 5)) + 1);
    else if (b.k === 1) cx.arc(0, 0, b.z * .55, 0, 7);
    else starPts.forEach(([px, py]) => cx.lineTo(px * b.z, py * b.z));
    cx.fill(); cx.restore();
  }
  raf = bits.length ? requestAnimationFrame(step) : 0;
}
const party = () => { tada(); burst(innerWidth * .2, innerHeight * .45, 60); burst(innerWidth * .8, innerHeight * .45, 60); };

/* ---------- النجوم ---------- */
const KEYS = ["cake", "balloons", "flower", "coupons", "mood"], STORE = "yomik-stars";
let got = []; try { got = (JSON.parse(localStorage.getItem(STORE)) || []).filter(k => KEYS.includes(k)); } catch {}
$("#stars").innerHTML = KEYS.map(() => `<svg viewBox="0 0 100 100"><polygon points="${STAR}"/></svg>`).join("");
let toastT;
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2600); }
const count = n => ["ولا نجمة للحين", "نجمة وحدة", "نجمتين", "3 نجوم", "4 نجوم", "كل النجوم"][n];
function paintStars() {
  $$("#stars svg").forEach((s, i) => s.classList.toggle("on", i < got.length));
  const all = got.length === KEYS.length;
  $("#progress").textContent = all ? "جمعتي كل النجوم، ورسالتك انفتحت" : got.length ? `معك ${count(got.length)} من 5` : "جمعي 5 نجوم وتنفتح لك رسالة";
  $("#letterTile").classList.toggle("open", all);
  $("#letterState").textContent = all ? "افتحيها" : `باقي ${["", "نجمة", "نجمتين", "3 نجوم", "4 نجوم", "5 نجوم"][5 - got.length]}`;
}
function earn(k) {
  if (got.includes(k)) return;
  got.push(k); try { localStorage.setItem(STORE, JSON.stringify(got)); } catch {}
  paintStars();
  setTimeout(() => toast(got.length === KEYS.length ? "انفتحت لك الرسالة الأخيرة" : `نجمة جديدة، معك ${count(got.length)}`), 700);
}
paintStars();

/* ---------- التنقل ---------- */
let cur = "gate", leave = null, playMode = null;
const enter = {};
function show(id) {
  if (leave) { leave(); leave = null; }
  if (cur !== "gate") bits = [];
  if (id === "play" && !playMode) id = "mood";
  if (id === "letter" && got.length < KEYS.length) id = "home";
  $("#" + cur).hidden = true; $("#" + id).hidden = false; cur = id;
  document.body.dataset.screen = id;
  if (id === "play") document.body.dataset.play = playMode; else delete document.body.dataset.play;
  $("#bar").hidden = id === "gate"; $("#back").classList.toggle("off", id === "home");
  $("#" + id).scrollTop = 0;
  $('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue(
    { gate:"--pink", cake:"--teal", home:"--yellow", balloons:"--sky", flower:"--green", coupons:"--magenta", mood:"--pink", letter:"--cream" }[id] || "--yellow").trim();
  if (enter[id]) enter[id]();
}
function go(id) { if (id === cur && id !== "play") return; history.pushState({ id }, ""); show(id); }
addEventListener("popstate", e => show(e.state && e.state.id || (started ? "home" : "gate")));
history.replaceState(null, "");
$("#back").onclick = () => go(cur === "play" ? "mood" : "home");
$("#home").addEventListener("click", e => {
  const t = e.target.closest("[data-go]"); if (!t) return;
  if (t.dataset.go === "letter" && got.length < KEYS.length) { toast($("#letterState").textContent + " وتنفتح"); tone(200, 160, .2); return; }
  ding(2); go(t.dataset.go);
});

/* ---------- الهدية ---------- */
if (C.gate) $("#gateTitle").textContent = C.gate;
let taps = 0;
$("#gift").onclick = () => {
  if (taps > 2) return;
  started = true; taps++; playMusic(); audio();
  const g = $("#gift"); g.dataset.n = taps; g.classList.remove("shake"); void g.offsetWidth;
  if (taps < 3) { g.classList.add("shake"); tone(180 + taps * 90, 260 + taps * 120, .16, .25, "triangle"); buzz(25); $("#gateHint").textContent = taps === 1 ? "كمان مرة" : "الأخيرة"; }
  else {
    $("#gateHint").textContent = "يومك بدأ"; g.style.animation = "none"; tada(); buzz([30, 40, 60]);
    burst(innerWidth / 2, innerHeight * .5, 130, 1.3);
    setTimeout(() => go("cake"), calm ? 500 : 1300);
  }
};

/* ---------- الكيكة ---------- */
$("#who").textContent = (C.name ? "يا " + C.name : "يا أحلى أخت") + "، " + C.greeting;
const cc = ["#ED417D", "#1565A8", "#3CB46D", "#F27521", "#CF44E7"];
$("#candles").innerHTML = cc.map((c, i) => { const x = 90 + i * 40; return `<g class="candle" role="button" tabindex="0" aria-label="شمعة ${i + 1}">
  <rect x="${x - 20}" y="8" width="40" height="112" fill="transparent"/>
  <path fill="${c}" d="M${x - 7} 60l14-1 0 60-14 1z"/><path d="M${x - 7} 82l14-8M${x - 7} 104l14-8" stroke="#FDECE5" stroke-width="4"/>
  <path d="M${x} 60v-8" stroke="#3B150B" stroke-width="3"/>
  <g class="flame"><path fill="#F27521" d="M${x} 14c14 18 13 38 0 40-13-2-14-22 0-40z"/><path fill="#FFCF03" d="M${x} 30c7 10 6 21 0 22-6-1-7-12 0-22z"/></g>
  <path class="smoke" d="M${x} 48q-8-9 0-18t0-18" fill="none" stroke="#FDECE5" stroke-width="4" stroke-linecap="round"/></g>`; }).join("");
const lit = () => $$(".candle:not(.out)");
function snuff(c) {
  if (!c || c.classList.contains("out")) return;
  c.classList.add("out"); tone(340, 120, .2, .12); buzz(15);
  if (!lit().length) {
    stopMic(); $("#cakeHint").textContent = "أمنيتك طارت للسما، وبإذن الله تتحقق";
    $("#cakeActions").hidden = true; $("#cakeDone").hidden = false;
    setTimeout(party, 250); earn("cake");
  }
}
$("#candles").addEventListener("click", e => snuff(e.target.closest(".candle")));
$("#candles").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); snuff(e.target.closest(".candle")); } });
function relight() {
  $$(".candle").forEach(c => c.classList.remove("out"));
  $("#cakeHint").textContent = "تمني أمنية، وبعدها طفي الشمع"; $("#cakeActions").hidden = false; $("#cakeDone").hidden = true;
}
$("#relight").onclick = () => { relight(); ding(3); };
$("#toHome").onclick = () => go("home");

let mic = null, asking = false;
function stopMic() {
  if (!mic) return;
  clearInterval(mic.timer); mic.stream.getTracks().forEach(t => t.stop()); mic.src.disconnect(); mic = null;
  $("#blow").textContent = "انفخي على الجوال"; $("#blow").disabled = false; playMusic();
}
$("#blow").onclick = async () => {
  if (mic || asking) return;
  const fail = () => { $("#cakeHint").textContent = "المايك مو متاح، اضغطي على الشمع بإصبعك"; };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return fail();
  asking = true; const a = audio(); let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
  catch { asking = false; return fail(); }
  asking = false;
  if (cur !== "cake" || !lit().length) return stream.getTracks().forEach(t => t.stop());
  music.pause(); // عشان المايك يسمع النفخة مو الموسيقى
  const src = a.createMediaStreamSource(stream), an = a.createAnalyser(); an.fftSize = 1024; src.connect(an);
  const buf = new Uint8Array(1024); let loud = 0, ticks = 0;
  $("#blow").textContent = "انفخي الحين…"; $("#blow").disabled = true; $("#cakeHint").textContent = "قربي الجوال وانفخي";
  mic = { stream, src, timer: setInterval(() => {
    an.getByteTimeDomainData(buf);
    let s = 0; for (const v of buf) s += ((v - 128) / 128) ** 2;
    loud = Math.sqrt(s / buf.length) > .11 ? loud + 1 : 0;
    if (loud >= 3) { loud = 0; snuff(lit()[0]); }
    else if (++ticks > 240) { stopMic(); $("#cakeHint").textContent = "ما سمعت النفخة، جربي مرة ثانية أو اضغطي على الشمع"; }
  }, 50) };
};
enter.cake = () => { if (!lit().length) relight(); leave = stopMic; };

/* ---------- البالونات ---------- */
function balloons() {
  $("#balAgain").hidden = true; $("#balSay").textContent = "فرقعيها كلها وتطلع لك الجملة";
  const cols = ["#ED417D","#FFCF03","#C9273C","#3CB46D","#F27521","#CF44E7","#FF8FC7"], f = $("#balField"); f.innerHTML = "";
  C.balloonWords.forEach((w, i) => {
    const b = document.createElement("button"); b.className = "balloon"; b.setAttribute("aria-label", "بالون " + (i + 1));
    b.innerHTML = `<svg viewBox="0 0 100 138" aria-hidden="true"><path d="M50 108q8 14-2 30" fill="none" stroke="#3B150B" stroke-width="2.5"/><path fill="${cols[i % 7]}" d="M50 2C79 2 96 26 94 52 92 82 68 104 57 106L62 116 39 116 44 106C30 103 6 80 6 50 6 24 22 2 50 2Z"/><path fill="#FDECE5" d="M24 28q6-12 17-14 3 5-2 8-6 3-8 11-6 3-7-5z"/></svg><span></span>`;
    b.lastChild.textContent = w;
    b.onclick = () => {
      if (b.classList.contains("pop")) return;
      b.classList.add("pop"); b.setAttribute("aria-label", w); pop(); ding($$(".balloon.pop").length - 1);
      const r = b.getBoundingClientRect(); burst(r.x + r.width / 2, r.y + r.height / 2, 16, .5);
      if ($$(".balloon.pop").length === C.balloonWords.length) {
        $("#balSay").textContent = "اقريها من اليمين. مكتوبة لك إنتِ"; $("#balAgain").hidden = false; setTimeout(party, 400); earn("balloons");
      }
    };
    f.append(b);
  });
}
enter.balloons = balloons; $("#balAgain").onclick = balloons;

/* ---------- الوردة ---------- */
function flower() {
  $("#floAgain").hidden = true; $("#floSay").textContent = "اسحبي بتلة وشوفي ليش";
  const p = $("#petals"); p.innerHTML = ""; let n = 0;
  C.petals.forEach((_, i) => {
    const b = document.createElement("button"); b.className = "petal"; b.setAttribute("aria-label", "بتلة " + (i + 1));
    b.style.setProperty("--a", i * 360 / C.petals.length + "deg");
    const pluck = () => {
      if (b.classList.contains("gone")) return;
      b.classList.add("gone"); b.tabIndex = -1; $("#floSay").textContent = C.petals[n]; ding(n++); buzz(12);
      if (n === C.petals.length) { $("#floAgain").hidden = false; setTimeout(party, 500); earn("flower"); }
    };
    b.onclick = pluck; // الضغط والسحب كلهم يشيلون البتلة
    let sx, sy; b.style.touchAction = "none";
    b.onpointerdown = e => { sx = e.clientX; sy = e.clientY; b.setPointerCapture(e.pointerId); };
    b.onpointermove = e => { if (b.hasPointerCapture(e.pointerId) && Math.hypot(e.clientX - sx, e.clientY - sy) > 26) pluck(); };
    p.append(b);
  });
}
enter.flower = flower; $("#floAgain").onclick = flower;

/* ---------- الكوبونات ---------- */
let opened = 0;
function openCoupon(el) {
  if (el.classList.contains("done")) return;
  el.classList.add("done"); opened++; ding(opened + 1); buzz(20);
  const r = el.getBoundingClientRect(); burst(r.x + r.width / 2, r.y + r.height / 2, 26, .7);
  if (opened === C.coupons.length) { $("#couSay").textContent = "كلها لك، واستخدميها متى ما بغيتي"; $("#couAll").hidden = true; setTimeout(party, 400); earn("coupons"); }
}
enter.coupons = () => {
  opened = 0; $("#couAll").hidden = false; $("#couSay").textContent = "اكشطي بإصبعك، وصوري الشاشة تذكار";
  const f = $("#couField"); f.innerHTML = "";
  C.coupons.forEach((t, i) => {
    const el = document.createElement("div"); el.className = "coupon"; el.textContent = t;
    const c = document.createElement("canvas"); el.append(c); f.append(el);
    const w = c.width = el.clientWidth, h = c.height = el.clientHeight, g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = ["#FFCF03", "#62D5DC", "#FF8FC7"][i % 3]; g.fillRect(0, 0, w, h);
    g.fillStyle = ["#F27521", "#1565A8", "#CF44E7"][i % 3];
    for (let k = 0; k < 9; k++) { const x = w * (k + .5) / 9, y = h * (k % 2 ? .28 : .72); g.beginPath(); starPts.forEach(([a, b]) => g.lineTo(x + a * 15, y + b * 15)); g.fill(); }
    g.globalCompositeOperation = "destination-out"; g.lineWidth = 42; g.lineCap = g.lineJoin = "round";
    let down = false, px, py, moves = 0;
    const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.x) * w / r.width, (e.clientY - r.y) * h / r.height]; };
    const check = () => { const d = g.getImageData(0, 0, w, h).data; let clear = 0, all = 0; for (let k = 3; k < d.length; k += 160) { all++; if (!d[k]) clear++; } if (clear / all > .5) openCoupon(el); };
    c.onpointerdown = e => { down = true; c.setPointerCapture(e.pointerId); [px, py] = pos(e); };
    c.onpointermove = e => { if (!down) return; const [x, y] = pos(e); g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); [px, py] = [x, y]; if (++moves % 10 === 0) check(); };
    c.onpointerup = c.onpointercancel = () => { down = false; check(); };
  });
};
$("#couAll").onclick = () => $$(".coupon").forEach((c, i) => setTimeout(() => openCoupon(c), i * 260));

/* ---------- كيف جوك ---------- */
const say = t => $("#playSay").textContent = t, pf = $("#playField");
const modes = {
  party() {
    $("#playTitle").textContent = "يلا نرقص"; say("اضغطي على أي واحد فيهم");
    pf.innerHTML = `<div class="dance">${["happy","sad","tired","bored","happy","tired","sad","happy","bored"].map((k, i) => `<button aria-label="راقص ${i + 1}"><span class="face">${face(k)}</span></button>`).join("")}</div>`;
    let n = 0;
    $$(".dance button").forEach((b, i) => b.onclick = () => {
      b.firstChild.innerHTML = face("happy"); ding(i); const r = b.getBoundingClientRect(); burst(r.x + r.width / 2, r.y + r.height / 2, 24, .7);
      if (++n === 6) { say("فرحتك عدت الكل"); party(); earn("mood"); }
    });
  },
  breathe() {
    $("#playTitle").textContent = "ارتاحي شوي"; say("ثلاث أنفاس، مع الوردة");
    pf.innerHTML = `<div class="breath">${[0,60,120].map(a => `<i style="--a:${a}deg"></i>`).join("")}</div>`;
    const f = pf.firstChild; let t, n = 0;
    const cycle = () => {
      if (n === 3) { say("شطورة. اليوم ما عليك شي، بس ارتاحي"); $("#playAgain").hidden = false; tada(); earn("mood"); return; }
      n++; f.className = "breath in"; say("خذي نفس…"); tone(262, 392, 3.6, .05);
      t = setTimeout(() => { f.className = "breath out"; say("وطلعيه بهدوء…"); tone(392, 262, 5.4, .05); t = setTimeout(cycle, 6200); }, 4300);
    };
    t = setTimeout(cycle, 1600); leave = () => clearTimeout(t);
  },
  hug() {
    $("#playTitle").textContent = "تعالي أحضنك"; say("حطي إصبعك على القلب ولا تشيلينه");
    pf.innerHTML = `<button id="heart" aria-label="حضن، اضغطي مطولًا"><svg viewBox="0 0 200 180" aria-hidden="true"><path fill="#C9273C" d="M100 172C28 122 4 82 16 42 28 8 78 6 100 48 120 4 172 6 184 40 196 82 170 124 100 172Z"/><path fill="none" stroke="#FF8FC7" stroke-width="7" stroke-linecap="round" d="M66 74q8-10 16 0M118 74q8-10 16 0M74 98q26 26 52 0"/></svg></button>`;
    const h = $("#heart"); let on = false, v = 0, id, prev = 0, beat = 0, done = false;
    const loop = now => {
      const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now;
      if (!done) v = Math.max(0, Math.min(1, v + (on ? dt / 4 : -dt / 2)));
      if (on && !done && (beat += dt) > .7) { beat = 0; tone(95, 60, .16, .35); buzz([30, 90, 30]); }
      h.style.setProperty("--s", .55 + v * .5 + (on && !calm ? Math.sin(now / 110) * .015 : 0));
      if (v === 1 && !done) { done = true; say("هذا حضن مني. الزعل يمر، وأنا معك"); $("#playAgain").hidden = false; party(); earn("mood"); }
      id = requestAnimationFrame(loop);
    };
    const start = () => { on = true; if (!done) say("خليك كذا…"); }, stop = () => { if (on && !done) say("لسا ما خلص الحضن، ارجعي"); on = false; };
    h.onpointerdown = e => { h.setPointerCapture(e.pointerId); audio(); start(); }; h.onpointerup = h.onpointercancel = stop;
    h.onkeydown = e => { if ((e.key === " " || e.key === "Enter") && !on) start(); }; h.onkeyup = stop; h.oncontextmenu = e => e.preventDefault();
    id = requestAnimationFrame(loop); leave = () => cancelAnimationFrame(id);
  },
  chase() {
    $("#playTitle").textContent = "امسكيني لو تقدرين"; say("اصطادي الوجه 10 مرات");
    pf.innerHTML = `<button id="runner" aria-label="امسكيني"><span class="face">${face("bored")}</span></button>`;
    const r = $("#runner"); let n = 0, t0 = 0, t;
    const move = () => { r.style.left = Math.random() * (pf.clientWidth - 92) + "px"; r.style.top = Math.random() * (pf.clientHeight - 92) + "px"; clearTimeout(t); if (n) t = setTimeout(move, Math.max(800, 1500 - n * 70)); };
    r.onpointerdown = r.onkeydown = e => {
      if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
      if (n === 10) return;
      t0 = t0 || performance.now(); n++; pop(); ding(n); burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 14, .5);
      if (n === 10) {
        clearTimeout(t); r.firstChild.innerHTML = face("happy"); r.style.left = pf.clientWidth / 2 - 46 + "px"; r.style.top = pf.clientHeight / 2 - 46 + "px";
        say(`مسكتيني في ${Math.round((performance.now() - t0) / 1000)} ثانية. راح الطفش؟`); $("#playAgain").hidden = false; party(); earn("mood");
      } else { say(`${n} من 10`); move(); }
    };
    move(); leave = () => clearTimeout(t);
  }
};
enter.play = () => { $("#playAgain").hidden = true; modes[playMode](); };
$$("[data-mood]").forEach(b => b.onclick = () => { playMode = b.dataset.mood; ding(1); go("play"); });
$("#playAgain").onclick = () => show("play");

/* ---------- الرسالة ---------- */
enter.letter = () => {
  const p = $("#paper"); p.innerHTML = "";
  [...C.letter, C.signature].forEach((line, i, all) => {
    const el = document.createElement("p"); el.style.animationDelay = calm ? "0s" : i * 1.1 + "s";
    if (i === all.length - 2) { const m = document.createElement("mark"); m.textContent = line; el.append(m); } else el.textContent = line;
    p.append(el);
  });
};
$("#letterParty").onclick = () => { party(); setTimeout(party, 700); };

/* ---------- التثبيت ---------- */
let prompt = null;
const standalone = matchMedia("(display-mode:standalone)").matches || navigator.standalone;
$("#install").hidden = !!standalone;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt = e; });
addEventListener("appinstalled", () => { $("#install").hidden = true; });
$("#install").onclick = async () => {
  if (prompt) { const p = prompt; prompt = null; p.prompt(); return; }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  $("#howSteps").innerHTML = (ios ? ["افتحي الرابط في Safari", "اضغطي زر المشاركة", "اختاري «إضافة إلى الشاشة الرئيسية»", "اضغطي «إضافة»"]
    : ["افتحي الرابط في Chrome", "اضغطي النقاط الثلاث فوق", "اختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»"]).map(s => `<li>${s}</li>`).join("");
  $("#how").showModal();
};
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
