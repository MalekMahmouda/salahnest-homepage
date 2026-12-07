// Hero sky: halftone clouds, prayer constellation, line-art sprig, side ruler, reveals.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const hero = document.getElementById("top");
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, running = true, mx = 0, my = 0, smx = 0, smy = 0;

  // ---------- halftone clouds ----------
  const blobs = [
    { x: .34, y: .84, r: .13, s: .00007, a: 0 }, { x: .25, y: .88, r: .11, s: .00009, a: 1.7 },
    { x: .44, y: .88, r: .12, s: .00008, a: 3.1 }, { x: .16, y: .92, r: .10, s: .00006, a: 4.4 },
    { x: .53, y: .95, r: .10, s: .00007, a: 5.2 }, { x: .30, y: .95, r: .13, s: .00005, a: 2.4 },
    { x: .50, y: .22, r: .06, s: .00008, a: 1.1 }, { x: .93, y: .16, r: .05, s: .00009, a: 2.9 },
    { x: .06, y: .60, r: .05, s: .00006, a: 4.0 }
  ];
  function resize() {
    const r = hero.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = canvas.width = Math.round(r.width * dpr); H = canvas.height = Math.round(r.height * dpr);
    canvas.style.width = r.width + "px"; canvas.style.height = r.height + "px";
    draw(performance.now());
  }
  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    const cell = Math.max(6, Math.round(W / 190));
    const aspect = W / H;
    const scrollShift = Math.min(1, scrollY / (H || 1)) * 0.06;
    for (let gy = cell / 2; gy < H; gy += cell) {
      for (let gx = cell / 2; gx < W; gx += cell) {
        const nx = gx / W, ny = gy / H;
        let d = 0;
        for (const b of blobs) {
          const bx = b.x + Math.sin(t * b.s + b.a) * .03 + smx * .012;
          const by = b.y + Math.cos(t * b.s * 1.3 + b.a) * .015 - scrollShift + (aspect < 1 ? .06 : 0);
          const dx = (nx - bx) * aspect, dy = (ny - by) * 1.0;
          d += Math.exp(-(dx * dx + dy * dy) / (b.r * b.r * .55));
        }
        d = Math.min(1.25, d);
        if (d < .22) continue;
        const k = Math.min(1, (d - .22) / .8);
        const rad = cell * .46 * Math.pow(k, .8);
        const lum = Math.round(170 + 60 * k);
        ctx.fillStyle = `rgb(255,${lum - 20 + (k > .9 ? 25 : 0)},${lum + 10})`;
        ctx.beginPath(); ctx.arc(gx, gy, rad, 0, 6.2832); ctx.fill();
      }
    }
  }
  let last = 0;
  function loop(t) {
    if (running && t - last > 45) { smx += (mx - smx) * .08; draw(t); last = t; }
    requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => { running = e.isIntersecting; }).observe(hero);
  addEventListener("resize", resize);
  resize();
  if (!reduce) requestAnimationFrame(loop);

  // ---------- constellation: five prayers ----------
  const stars = [
    { k: "st-fajr", x: 330, y: 310, t: "05:12" }, { k: "st-dhuhr", x: 440, y: 170, t: "12:03" },
    { k: "st-asr", x: 570, y: 245, t: "15:28" }, { k: "st-maghrib", x: 710, y: 100, t: "18:19" },
    { k: "st-isha", x: 850, y: 150, t: "19:49" }
  ];
  const lines = document.getElementById("starLines"), nodes = document.getElementById("starNodes");
  for (let i = 0; i < stars.length - 1; i++) {
    const l = document.createElementNS(NS, "line");
    l.setAttribute("x1", stars[i].x); l.setAttribute("y1", stars[i].y);
    l.setAttribute("x2", stars[i + 1].x); l.setAttribute("y2", stars[i + 1].y);
    l.setAttribute("stroke-dasharray", "1000"); l.setAttribute("stroke-dashoffset", reduce ? "0" : "1000");
    l.style.transition = `stroke-dashoffset 1.6s ${0.5 + i * .35}s ease`;
    lines.appendChild(l);
  }
  const labels = [];
  stars.forEach((s, i) => {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "star"); g.style.setProperty("--d", (0.4 + i * .3) + "s");
    g.innerHTML = `<circle class="halo" cx="${s.x}" cy="${s.y}" r="22"/><circle class="halo2" cx="${s.x}" cy="${s.y}" r="11"/><circle cx="${s.x}" cy="${s.y}" r="4.5" fill="#fff"/>
      <text x="${s.x + 16}" y="${s.y - 12}" class="st-name"></text><text x="${s.x + 16}" y="${s.y + 4}" class="st-time">${s.t}</text>`;
    nodes.appendChild(g);
    labels.push([g.querySelector(".st-name"), s.k]);
  });
  function setLabels() {
    const lang = document.documentElement.lang === "ar" ? "ar" : "en";
    labels.forEach(([el, k]) => { el.textContent = copy[lang][k]; });
  }
  setLabels();
  new MutationObserver(setLabels).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  setTimeout(() => {
    document.documentElement.classList.add("sky-ready");
    lines.querySelectorAll("line").forEach(l => l.setAttribute("stroke-dashoffset", "0"));
  }, 150);

  // ---------- line-art sprig (palm-like frond growing from the clouds) ----------
  const plant = document.getElementById("plant");
  let paths = `<path d="M150 416 C146 330 140 250 162 170 C176 120 170 70 154 26" pathLength="1"/>`;
  const pt = (t) => { // point + tangent on the stem (cubic pieces approximated)
    const y = 416 - t * 390; const x = 150 + Math.sin(t * 5.2) * 14 * (1 - t * .3) + t * 6;
    return [x, y];
  };
  for (let i = 1; i < 12; i++) {
    const t = i / 12.5, [x, y] = pt(t), side = i % 2 ? 1 : -1;
    const L = 62 * (1 - t * .75), up = 0.5 + t * .2;
    const ex = x + side * L, ey = y - L * up, c1x = x + side * L * .5, c1y = y - L * (up + .35), c2x = x + side * L * .55, c2y = y + L * .12;
    paths += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} Q${c1x.toFixed(1)} ${c1y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} Q${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Z" pathLength="1"/>`;
  }
  plant.innerHTML = `<g fill="rgba(255,255,255,.12)" stroke="#12335c" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`;
  if (!reduce) {
    plant.querySelectorAll("path").forEach((p, i) => { p.style.strokeDasharray = 1; p.style.strokeDashoffset = 1; p.style.animation = `draw 2.4s ${.3 + i * .025}s ease forwards`; });
  }

  const svgStars = document.getElementById("stars");
  const fitStars = () => svgStars.setAttribute("preserveAspectRatio", "xMidYMid slice");
  fitStars(); addEventListener("resize", fitStars);

  // ---------- pointer parallax ----------
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
    document.getElementById("stars").style.transform = `translate(${mx * -14}px,${my * -10}px)`;
  });

  // ---------- side ruler ----------
  const ticks = document.querySelector(".ruler-ticks");
  if (ticks) { let s = ""; for (let i = 0; i < 60; i++) s += `<i class="${i % 5 === 0 ? "major" : ""}"></i>`; ticks.innerHTML = s; }
  const marker = document.getElementById("rulerMarker"), rl = document.getElementById("rulerLabel");
  const secs = [...document.querySelectorAll("main > section")];
  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    marker.style.top = (8 + p * 84) + "%";
    let idx = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .5) idx = i; });
    rl.textContent = String(idx + 1).padStart(2, "0");
    document.querySelector(".site-header").classList.toggle("scrolled", scrollY > 40);
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---------- reveals ----------
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }), { threshold: .08 });
    document.querySelectorAll(".shot-card, .feature-card, .download-card, .trust-item, .faq-list details, .ow-card, .about-lede, .section-heading").forEach((el, i) => {
      el.classList.add("rvl"); el.style.transitionDelay = (i % 3) * 70 + "ms"; io.observe(el);
    });
  }
})();
