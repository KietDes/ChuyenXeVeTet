(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const WISHES = window.WISHES, GROUPS = window.ROLE_GROUPS, Cards = window.Cards;

  /* Nhạc xuân, xếp theo lượt xem trên YouTube (tra ngày 27/12/2026). Đổi thứ tự ở đây nếu muốn bài khác phát trước. */
  const TRACKS = [
    { id: "kDmOOj5Y0DI", title: "Chuyện Cũ Bỏ Qua · Bích Phương" },
    { id: "vTJdVE_gjI0", title: "Đi Về Nhà · Đen x JustaTee" },
    { id: "gOtfJ151ue4", title: "Tết Đong Đầy · KHOA x Kay Trần x Duck V" }
  ];

  const XH = ["Thầy", "Cô", "Anh", "Chị", "Bạn", "Em", "Chú", "Bác"];
  const XH_DETECT = ["thầy", "cô", "anh", "chị", "bạn", "em", "chú", "bác", "dì", "ông", "bà", "cậu", "mợ", "sếp"];
  const SAMPLE = { xh: "cô", name: "Lan", role: "Lao công", cat: "laocong" };

  const state = { xh: "bạn", xhManual: false, roleKey: null, layout: 1, palette: 0, wishPos: 0, created: false };
  const el = {
    form: $("form"), name: $("name"), role: $("role"), nameError: $("nameError"),
    xhChips: $("xhChips"), roleChips: $("roleChips"),
    img: $("cardImg"), canvas: $("canvas"), badge: $("sampleBadge"),
    wishText: $("wishText"), counter: $("counter"), toast: $("toast"),
    layouts: $("layouts"), palettes: $("palettes"), result: $("result")
  };
  let logo = null, blob = null, seq = 0;

  /* ---------- xử lý chữ ---------- */
  const strip = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  const clean = (s) => s.replace(/\s+/g, " ").trim();
  const cap = (w) => w.charAt(0).toLocaleUpperCase("vi") + w.slice(1).toLocaleLowerCase("vi");
  const titleCase = (s) => clean(s).split(" ").map(cap).join(" ");
  function hash(s) { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; }

  /* "Cô Lan" -> xưng hô "cô", tên "Lan" */
  function parseName(raw) {
    const words = clean(raw).split(" ").filter(Boolean);
    if (words.length > 1 && XH_DETECT.includes(words[0].toLocaleLowerCase("vi"))) {
      return { xh: words[0].toLocaleLowerCase("vi"), name: titleCase(words.slice(1).join(" ")) };
    }
    return { xh: null, name: titleCase(words.join(" ")) };
  }

  const RULES = [
    ["cuusv", ["cuu sinh vien", "cuu sv", "cuu hoc vien", "alumni"]],
    ["lanhdao", ["hieu truong", "hieu pho", "truong khoa", "pho khoa", "pho truong khoa", "truong phong", "pho phong", "pho truong phong", "giam doc", "chu tich", "lanh dao", "truong nganh", "truong bo mon", "truong ban", "ban giam hieu", "hoi dong truong", "vien truong"]],
    ["baove", ["bao ve"]],
    ["laocong", ["lao cong", "tap vu", "ve sinh", "cay xanh", "lam vuon"]],
    ["hocvien", ["hoc vien", "cao hoc", "nghien cuu sinh"]],
    ["sinhvien", ["sinh vien", "tan sinh vien", "lop truong", "lop pho", "bi thu chi doan"]],
    ["giangvien", ["giang vien", "giao vien", "tro giang", "giang day", "co giao", "thay giao"]],
    ["chuyenvien", ["chuyen vien", "nhan vien", "thu ky", "ke toan", "thu thu", "thu vien", "ky thuat vien", "can bo", "tro ly", "van thu", "tu van", "truyen thong", "tai xe", "lai xe"]]
  ];
  function classify(text) {
    const t = " " + strip(text) + " ";
    for (const [key, words] of RULES) if (words.some((w) => t.includes(w))) return key;
    if (/\b(sv)\b/.test(t)) return "sinhvien";
    if (/\b(gv)\b/.test(t)) return "giangvien";
    return "chung";
  }

  /* Danh sách lời chúc đánh số 1..100 */
  const FLAT = [];
  Object.keys(WISHES).forEach((k) => WISHES[k].forEach((t) => FLAT.push({ cat: k, text: t })));
  function pool(cat) {
    const own = FLAT.filter((w) => w.cat === cat), common = FLAT.filter((w) => w.cat === "chung");
    return cat === "chung" ? common : own.concat(common);
  }
  function fill(text, xh) { return text.replace(/\{x\}/g, xh).replace(/\{X\}/g, cap(xh)); }

  function current() {
    const parsed = parseName(el.name.value);
    if (!parsed.name) {
      const list = pool(SAMPLE.cat), w = list[state.wishPos % list.length];
      return { sample: true, xh: SAMPLE.xh, name: SAMPLE.name, role: SAMPLE.role, wish: fill(w.text, SAMPLE.xh), no: FLAT.indexOf(w) + 1 };
    }
    const xh = !state.xhManual && parsed.xh ? parsed.xh : state.xh;
    const role = clean(el.role.value);
    const cat = state.roleKey || (role ? classify(role) : "chung");
    const list = pool(cat), own = cat === "chung" ? list.length : WISHES[cat].length;
    const w = list[(hash(parsed.name) % own + state.wishPos) % list.length];
    return { sample: false, xh, name: parsed.name, role: role ? cap(role.charAt(0)) + role.slice(1) : "", wish: fill(w.text, xh), no: FLAT.indexOf(w) + 1 };
  }

  /* ---------- vẽ thiệp ---------- */
  function fontsReady(text) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const all = Promise.all(Cards.FONTS.map((f) => document.fonts.load(f, text).catch(() => null)));
    return Promise.race([all, new Promise((r) => setTimeout(r, 3500))]);
  }
  const STATIC_TEXT = "ĐẠI HỌC LẠC HỒNG CHUYẾN XE VỀ TẾT LHU 2027 Chúc Mừng Năm Mới LHU đưa đón, Tết trọn vẹn sum vầy XUÂN ĐINH MÙI VÉ GHẾ GA ĐẾN NHÀ KHỞI HÀNH LỘC Gửi";

  async function draw() {
    const token = ++seq, d = current();
    el.badge.hidden = !d.sample;
    el.wishText.textContent = `Gửi ${d.xh} ${d.name}. ${d.wish}`;
    el.counter.textContent = `Mẫu thiệp ${state.layout * 10 + state.palette + 1}/100 · Lời chúc ${d.no}/100`;
    el.img.alt = `Thiệp chúc Tết gửi ${d.xh} ${d.name}`;
    markPickers();
    await fontsReady(STATIC_TEXT + d.name + d.role + d.wish + d.xh);
    if (token !== seq) return;
    Cards.render(el.canvas, state.layout, state.palette, d, 1, logo);
    el.canvas.toBlob((b) => {
      if (token !== seq || !b) return;
      blob = b;
      const old = el.img.src, url = URL.createObjectURL(b);
      el.img.src = url;
      if (old && old.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(old), 1500);
    }, "image/png");
    drawThumbs(d);
  }
  let drawTimer;
  function drawSoon() { clearTimeout(drawTimer); drawTimer = setTimeout(draw, 220); }

  let thumbTimer;
  function drawThumbs(d) {
    clearTimeout(thumbTimer);
    thumbTimer = setTimeout(() => {
      const scale = 0.16 * Math.min(2, window.devicePixelRatio || 1);
      el.layouts.querySelectorAll("canvas").forEach((c, i) => Cards.render(c, i, state.palette, d, scale, logo));
    }, 60);
  }

  /* ---------- nút chọn ---------- */
  function chip(label, onClick) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = label; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => onClick(b));
    return b;
  }
  function press(container, match) {
    container.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", match(b) ? "true" : "false"));
  }
  function markPickers() {
    press(el.layouts, (b) => +b.dataset.i === state.layout);
    press(el.palettes, (b) => +b.dataset.i === state.palette);
  }
  function syncXh() {
    const parsed = parseName(el.name.value);
    const xh = !state.xhManual && parsed.xh ? parsed.xh : state.xh;
    press(el.xhChips, (b) => b.dataset.v === xh);
  }

  XH.forEach((label) => {
    const b = chip(label, () => { state.xh = b.dataset.v; state.xhManual = true; syncXh(); draw(); });
    b.dataset.v = label.toLocaleLowerCase("vi");
    el.xhChips.appendChild(b);
  });
  GROUPS.forEach((g) => {
    const b = chip(g.label, () => {
      const on = state.roleKey === g.key;
      state.roleKey = on ? null : g.key;
      el.role.value = on ? "" : g.label;
      if (!on && !state.xhManual && ["sinhvien", "hocvien", "cuusv"].includes(g.key)) state.xh = "bạn";
      state.wishPos = 0;
      press(el.roleChips, (x) => x.dataset.k === state.roleKey); syncXh(); draw();
    });
    b.dataset.k = g.key;
    el.roleChips.appendChild(b);
  });
  Cards.LAYOUTS.forEach((L, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "thumb"; b.dataset.i = i; b.setAttribute("aria-pressed", "false");
    const c = document.createElement("canvas"); c.setAttribute("aria-hidden", "true");
    const s = document.createElement("span"); s.textContent = L.name;
    b.append(c, s);
    b.addEventListener("click", () => { state.layout = i; draw(); });
    el.layouts.appendChild(b);
  });
  Cards.PALETTES.forEach((p, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "swatch"; b.dataset.i = i; b.setAttribute("aria-pressed", "false");
    const dot = document.createElement("i");
    dot.style.background = `linear-gradient(135deg, ${p.bg} 0 50%, ${p.accent} 50% 100%)`;
    const s = document.createElement("span"); s.textContent = p.name;
    b.append(dot, s);
    b.addEventListener("click", () => { state.palette = i; draw(); });
    el.palettes.appendChild(b);
  });

  /* ---------- sự kiện ---------- */
  function toast(msg) {
    el.toast.textContent = msg; el.toast.classList.add("is-on");
    clearTimeout(toast.t); toast.t = setTimeout(() => el.toast.classList.remove("is-on"), 2600);
  }
  function validate() {
    const ok = !!parseName(el.name.value).name;
    el.nameError.hidden = ok; el.name.classList.toggle("is-invalid", !ok);
    if (!ok) { el.name.focus(); el.form.scrollIntoView({ behavior: "smooth", block: "start" }); }
    return ok;
  }
  el.name.addEventListener("input", () => {
    if (parseName(el.name.value).name) { el.nameError.hidden = true; el.name.classList.remove("is-invalid"); }
    state.wishPos = 0; syncXh(); drawSoon();
  });
  el.role.addEventListener("input", () => {
    state.roleKey = null; state.wishPos = 0;
    press(el.roleChips, () => false); drawSoon();
  });
  el.form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate()) return;
    state.created = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    draw().then(() => {
      el.result.scrollIntoView({ behavior: "smooth", block: "start" });
      toast("Thiệp của bạn đã sẵn sàng");
    });
  });
  $("btnDesign").addEventListener("click", () => {
    let l, p;
    do { l = Math.floor(Math.random() * 10); p = Math.floor(Math.random() * 10); } while (l === state.layout && p === state.palette);
    state.layout = l; state.palette = p; draw();
  });
  $("btnWish").addEventListener("click", () => { state.wishPos++; draw(); });

  function fileName() {
    const d = current();
    const slug = strip(d.name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "lhu";
    return `thiep-tet-lhu-2027-${slug}.png`;
  }
  function caption() {
    const d = current();
    return `Gửi ${d.xh} ${d.name},\n${d.wish}\n\nLHU đưa đón, Tết trọn vẹn sum vầy.\n#ChuyenXeVeTetLHU2027`;
  }
  $("btnDownload").addEventListener("click", () => {
    if (!validate() || !blob) return;
    const a = document.createElement("a"), url = URL.createObjectURL(blob);
    a.href = url; a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("Đã tải thiệp về máy");
  });
  const btnShare = $("btnShare");
  try {
    const probe = new File([new Blob(["x"], { type: "image/png" })], "x.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [probe] })) btnShare.hidden = false;
  } catch (e) { /* trình duyệt không hỗ trợ chia sẻ tệp */ }
  btnShare.addEventListener("click", async () => {
    if (!validate() || !blob) return;
    try {
      await navigator.share({ files: [new File([blob], fileName(), { type: "image/png" })], text: caption() });
    } catch (e) { /* người dùng đóng bảng chia sẻ */ }
  });
  $("btnCopy").addEventListener("click", async () => {
    const text = caption();
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const t = document.createElement("textarea");
      t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch (err) { /* bỏ qua */ }
      t.remove();
    }
    toast("Đã sao chép lời chúc");
  });

  /* ---------- logo (tùy chọn): đặt tệp assets/logo-lhu.png là tự hiện ---------- */
  const logoProbe = new Image();
  logoProbe.onload = () => {
    logo = logoProbe;
    $("logoImg").src = logoProbe.src; $("logoImg").hidden = false; $("wordmark").hidden = true;
    draw();
  };
  logoProbe.src = "assets/logo-lhu.png";

  /* ---------- cánh hoa rơi ---------- */
  (function () {
    const box = $("petals"), n = window.innerWidth < 600 ? 10 : 18;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.style.left = Math.random() * 100 + "%";
      s.style.animationDuration = 9 + Math.random() * 10 + "s";
      s.style.animationDelay = -Math.random() * 18 + "s";
      s.style.setProperty("--drift", (Math.random() * 160 - 60).toFixed(0) + "px");
      box.appendChild(s);
    }
  })();

  /* ---------- nhạc xuân (YouTube IFrame API) ---------- */
  const music = { box: $("music"), player: null, ready: false, want: false, cur: 0, errors: 0 };
  function musicUI(playing) {
    music.box.classList.toggle("is-playing", playing);
    $("musicToggle").setAttribute("aria-pressed", playing ? "true" : "false");
    $("musicTitle").textContent = TRACKS[music.cur].title;
  }
  function openPanel(open) {
    music.box.classList.toggle("is-open", open);
    $("musicMore").setAttribute("aria-expanded", open ? "true" : "false");
  }
  function playMusic() {
    music.want = true;
    if (!music.ready) return;
    try { music.player.setVolume(60); music.player.playVideo(); } catch (e) { return; }
    /* Một số điện thoại chặn phát tự động: mở khung video để người dùng chạm phát */
    setTimeout(() => {
      let st = -1; try { st = music.player.getPlayerState(); } catch (e) { /* bỏ qua */ }
      if (music.want && st !== 1 && st !== 3) { openPanel(true); $("musicHint").hidden = false; }
    }, 2800);
  }
  function nextTrack() {
    music.cur = (music.cur + 1) % TRACKS.length;
    musicUI(false);
    if (music.ready) music.player.loadVideoById(TRACKS[music.cur].id);
  }
  window.onYouTubeIframeAPIReady = function () {
    music.player = new YT.Player("ytplayer", {
      width: 240, height: 135, videoId: TRACKS[0].id,
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
      events: {
        onReady() { music.ready = true; music.box.hidden = false; musicUI(false); if (music.want) playMusic(); },
        onStateChange(e) {
          if (e.data === 1) { music.errors = 0; $("musicHint").hidden = true; musicUI(true); }
          else if (e.data === 2) musicUI(false);
          else if (e.data === 0) nextTrack();
        },
        onError() { if (++music.errors < TRACKS.length) nextTrack(); else musicUI(false); }
      }
    });
  };
  (function () {
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api"; s.async = true;
    document.head.appendChild(s);
  })();
  $("musicToggle").addEventListener("click", () => {
    if (!music.ready) return;
    const st = music.player.getPlayerState();
    if (st === 1 || st === 3) { music.want = false; music.player.pauseVideo(); }
    else playMusic();
  });
  $("musicMore").addEventListener("click", () => openPanel(!music.box.classList.contains("is-open")));
  $("musicNext").addEventListener("click", () => { music.want = true; nextTrack(); });

  /* ---------- màn chào ---------- */
  const gate = $("gate");
  document.body.style.overflow = "hidden";
  function closeGate(withMusic) {
    gate.classList.add("is-closed");
    document.body.style.overflow = "";
    if (withMusic) playMusic();
  }
  $("gateOpen").addEventListener("click", () => closeGate(true));
  $("gateSkip").addEventListener("click", () => closeGate(false));
  $("gateOpen").focus();

  syncXh();
  draw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();
