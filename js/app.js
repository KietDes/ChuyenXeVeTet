(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const WISHES = window.WISHES, GROUPS = window.ROLE_GROUPS, Cards = window.Cards;

  /* Nhạc xuân: chọn các bài không gắn nhãn hàng, xếp theo lượt xem YouTube (tra ngày 27/12/2026).
     Đổi thứ tự ở đây nếu muốn bài khác phát trước. */
  const TRACKS = [
    { id: "pLLv5sylFCw", title: "Nhạc Tết Chill 2027 · Tết Ơi Tết À · CaoTri" },
    { id: "gOtfJ151ue4", title: "Tết Đong Đầy · KHOA x Kay Trần x Duck V" },
    { id: "YGhE2HZ8g8M", title: "Tết Này Con Sẽ Về · Bùi Công Nam" },
    { id: "dAdf1yofqmg", title: "Ngày Tết Quê Em · V.Music, Ái Phương, Bảo Anh" }
  ];

  /* Caption để người nhận đăng kèm thiệp trên trang cá nhân (viết ở ngôi của người đăng) */
  const TAGS = "#ChuyenXeVeTetLHU2027 #TetTronVenSumVay #DaiHocLacHong #LHU #XuanDinhMui2027";
  const CAPTIONS = [
    "Tết này mình nhận được một lời chúc mang tên mình từ Lạc Hồng 🌼\nNhỏ thôi mà ấm lòng ghê. Cảm ơn LHU, chúc cả nhà mình một cái Tết trọn vẹn sum vầy!",
    "Một tấm thiệp, một lời chúc, có tên mình trên đó 🌼\nCảm ơn Lạc Hồng vì đã nhớ đến từng người. Chúc mọi người năm Đinh Mùi thật nhiều sức khỏe và niềm vui!",
    "LHU đưa đón, Tết trọn vẹn sum vầy 🌼\nMình vừa nhận thiệp chúc Tết từ trường, gửi lại lời chúc này đến tất cả mọi người: năm mới bình an, nhà nhà đủ đầy!",
    "Năm nay Lạc Hồng chúc Tết mình bằng một tấm thiệp riêng 🌼\nĐọc xong thấy vui cả ngày. Chúc đại gia đình LHU xuân Đinh Mùi an khang, vạn sự như ý!",
    "Thêm một mùa xuân là người Lạc Hồng 🌼\nCảm ơn trường vì lời chúc thật ấm. Mình cũng chúc thầy cô, anh chị và các bạn một cái Tết sum vầy bên gia đình!",
    "Quà Tết sớm từ Lạc Hồng: một lời chúc mang tên mình 🌼\nXin nhận hết phần may mắn này và chia lại cho mọi người. Chúc mừng năm mới!",
    "Tết chưa tới mà lòng đã thấy xuân 🌼\nCảm ơn Lạc Hồng về tấm thiệp dễ thương. Chúc cả nhà mình năm mới khỏe mạnh, bình an và luôn có nhau!",
    "Chuyến xe về Tết LHU 2027 đã ghé qua mình rồi 🌼\nNhận thiệp, nhận lời chúc, nhận luôn không khí Tết. Chúc mọi người về nhà trọn vẹn, đón xuân thật vui!"
  ];

  const XH = ["Thầy", "Cô", "Anh", "Chị", "Bạn", "Em", "Chú", "Bác"];
  const XH_DETECT = ["thầy", "cô", "anh", "chị", "bạn", "em", "chú", "bác", "dì", "ông", "bà", "cậu", "mợ", "sếp"];
  const SAMPLE = { xh: "bạn", name: "Tên của bạn", role: "", cat: "chung" };

  const state = { xh: "bạn", xhManual: false, roleKey: null, layout: 1, palette: 0, wishPos: 0, capPos: 0, created: false };
  const el = {
    form: $("form"), name: $("name"), role: $("role"), nameError: $("nameError"),
    xhChips: $("xhChips"), roleChips: $("roleChips"),
    img: $("cardImg"), canvas: $("canvas"), badge: $("sampleBadge"),
    capText: $("capText"), counter: $("counter"), toast: $("toast"),
    layouts: $("layouts"), palettes: $("palettes"), result: $("result")
  };
  let logo = null, dataUrl = "", seq = 0, dirty = true, pending = Promise.resolve();
  const viewer = $("viewer");
  const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Zalo|Line\/|MicroMessenger|TikTok|musical_ly/i.test(navigator.userAgent);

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

  /* Vẽ thiệp. Ảnh xem trước dùng data URL để nhấn giữ lưu được trong mọi trình duyệt. */
  function draw() {
    const token = ++seq, d = current();
    clearTimeout(drawTimer); dirty = true;
    el.badge.hidden = !d.sample;
    el.capText.textContent = caption();
    el.counter.textContent = `Mẫu thiệp ${state.layout * 10 + state.palette + 1}/100 · Lời chúc ${d.no}/100`;
    el.img.alt = `Thiệp chúc Tết gửi ${d.xh} ${d.name}`;
    markPickers();
    pending = fontsReady(STATIC_TEXT + d.name + d.role + d.wish + d.xh).then(() => {
      if (token !== seq) return pending;
      let url = "";
      try {
        Cards.render(el.canvas, state.layout, state.palette, d, 1, logo);
        url = el.canvas.toDataURL("image/png");
      } catch (e) { console.error(e); }
      if (url && url.length > 1000) {
        dataUrl = url; dirty = false;
        el.img.src = url;
        el.img.classList.remove("pop"); void el.img.offsetWidth; el.img.classList.add("pop");
      }
      drawThumbs(d);
    });
    return pending;
  }
  let drawTimer;
  function drawSoon() { dirty = true; clearTimeout(drawTimer); drawTimer = setTimeout(draw, 220); }
  function toBlob(url) {
    const bin = atob(url.split(",")[1]), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: "image/png" });
  }
  /* Bảo đảm ảnh tải về luôn khớp với tên, lời chúc và mẫu đang chọn */
  async function freshImage() {
    if (dirty) await draw();
    if (dirty) await pending;
    return dataUrl;
  }

  let thumbTimer;
  function drawThumbs(d) {
    const key = state.palette + "|" + d.xh + "|" + d.name + "|" + d.role + "|" + d.wish + "|" + !!logo;
    if (key === drawThumbs.key) return;
    drawThumbs.key = key;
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
    const name = parseName(el.name.value).name;
    const body = CAPTIONS[(hash(name || "lhu") + state.capPos) % CAPTIONS.length];
    /* link tự lấy theo địa chỉ trang đang mở, đổi tên miền không cần sửa code */
    const link = location.origin + location.pathname.replace(/index\.html$/i, "");
    return `${body}\n\nNgười LHU vào nhận thiệp của mình tại: ${link}\n\n${TAGS}`;
  }
  $("btnCaption").addEventListener("click", () => { state.capPos++; el.capText.textContent = caption(); });
  let canShareFiles = false;
  try {
    const probe = new File([new Blob(["x"], { type: "image/png" })], "x.png", { type: "image/png" });
    canShareFiles = !!(navigator.canShare && navigator.canShare({ files: [probe] }));
  } catch (e) { /* trình duyệt không hỗ trợ chia sẻ tệp */ }
  const MOBILE = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

  function showViewer(url) {
    $("viewerImg").src = url; viewer.hidden = false;
    $("viewerSave").hidden = !canShareFiles;
    $("viewerClose").focus();
  }
  $("viewerClose").addEventListener("click", () => { viewer.hidden = true; });
  viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") viewer.hidden = true; });

  /* Mở bảng chia sẻ của máy; trên iPhone chọn "Lưu hình ảnh" là ảnh vào thư viện. Trả về false nếu không mở được. */
  async function shareImage(url, withText) {
    if (!canShareFiles) return false;
    const data = { files: [new File([toBlob(url)], fileName(), { type: "image/png" })] };
    if (withText) data.text = caption();
    try { await navigator.share(data); return true; }
    catch (e) { return !!(e && e.name === "AbortError"); }
  }
  function downloadFile(url) {
    const href = URL.createObjectURL(toBlob(url));
    const a = document.createElement("a");
    a.href = href; a.download = fileName(); a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 10000);
  }

  $("btnDownload").addEventListener("click", async () => {
    if (!validate()) return;
    const url = await freshImage();
    if (!url) { toast("Chưa tạo được ảnh, bạn thử lại nhé"); return; }
    if (MOBILE || IN_APP) {
      if (await shareImage(url, false)) return;
      showViewer(url); return;
    }
    try { downloadFile(url); toast("Đã tải thiệp về máy"); }
    catch (e) { showViewer(url); }
  });
  $("viewerSave").addEventListener("click", async () => {
    if (!(await shareImage(dataUrl, false))) toast("Máy không mở được bảng lưu, bạn nhấn giữ vào ảnh nhé");
  });
  const btnShare = $("btnShare");
  if (canShareFiles) { btnShare.hidden = false; btnShare.parentElement.classList.add("has-share"); }
  btnShare.addEventListener("click", async () => {
    if (!validate()) return;
    const url = await freshImage();
    if (url && !(await shareImage(url, true))) showViewer(url);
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
    toast("Đã sao chép caption, dán vào bài đăng là xong");
  });

  /* ---------- logo (tùy chọn): đặt tệp assets/logo-lhu.png là tự hiện ---------- */
  const logoProbe = new Image();
  logoProbe.onload = () => {
    logo = logoProbe;
    draw();
  };
  logoProbe.src = "assets/logo-lhu.png";

  /* ---------- hoa mai, hoa đào rơi ---------- */
  (function () {
    const box = $("petals");
    const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 2;
    const n = calm ? 8 : window.innerWidth < 600 ? (weak ? 12 : 16) : 30;
    const kinds = ["flower flower--mai", "petal", "flower flower--dao", "petal petal--dao", "petal petal--soft", "flower flower--mai", "petal"];
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span"), f = document.createElement("i");
      const kind = kinds[i % kinds.length], flower = kind.startsWith("flower");
      f.className = kind;
      const dur = (calm ? 18 : 9) + Math.random() * 11;
      s.style.left = (Math.random() * 104 - 2).toFixed(1) + "%";
      s.style.setProperty("--d", dur.toFixed(1) + "s");
      s.style.animationDelay = (-Math.random() * dur).toFixed(1) + "s";
      s.style.setProperty("--drift", (Math.random() * 220 - 90).toFixed(0) + "px");
      f.style.setProperty("--s", (flower ? 18 + Math.random() * 14 : 11 + Math.random() * 9).toFixed(0) + "px");
      f.style.setProperty("--w", (2.2 + Math.random() * 2.6).toFixed(1) + "s");
      f.style.setProperty("--o", (0.7 + Math.random() * 0.3).toFixed(2));
      f.style.animationDelay = (-Math.random() * 4).toFixed(1) + "s";
      s.appendChild(f); box.appendChild(s);
    }
  })();

  /* ---------- nhạc xuân ----------
     Ưu tiên tệp nhạc nằm ngay trong web: assets/nhac-tet.mp3 (phát bằng thẻ audio, không hiện khung video).
     Chưa có tệp đó thì mới dùng trình phát YouTube với danh sách TRACKS. */
  const LOCAL_SRC = "assets/nhac-tet.mp3";
  const music = { box: $("music"), mode: null, player: null, ready: false, want: true, cur: 0, errors: 0, started: false };
  const audio = new Audio();
  audio.loop = true; audio.preload = "auto"; audio.volume = 0.7; audio.src = LOCAL_SRC;
  try { audio.load(); } catch (e) { /* bỏ qua */ }
  /* iPhone không tải trước thẻ audio, nên tải sẵn cả tệp vào bộ nhớ: bấm một cái là có tiếng ngay */
  function preloadAudio() {
    fetch(LOCAL_SRC).then((r) => (r.ok ? r.blob() : null)).then((b) => {
      if (!b || b.size < 10000 || music.mode === "yt" || music.started || !audio.paused) return;
      audio.src = URL.createObjectURL(new Blob([b], { type: "audio/mpeg" }));
      audio.load();
      if (music.want && music.tapped) playMusic(true);
    }).catch(() => {});
  }
  audio.addEventListener("playing", () => { if (music.mode !== "yt") { music.started = true; musicUI(true); } });
  audio.addEventListener("pause", () => { if (music.mode !== "yt") musicUI(false); });

  function musicUI(playing) {
    music.box.classList.toggle("is-playing", playing);
    $("musicToggle").setAttribute("aria-pressed", playing ? "true" : "false");
    if (music.mode === "yt") $("musicTitle").textContent = TRACKS[music.cur].title;
  }
  function openPanel(open) {
    music.box.classList.toggle("is-open", open);
    $("musicMore").setAttribute("aria-expanded", open ? "true" : "false");
  }
  function isPlaying() {
    if (music.mode === "yt") {
      if (!music.ready) return false;
      const st = music.player.getPlayerState(); return st === 1 || st === 3;
    }
    return !audio.paused;
  }
  /* auto = lần thử tự phát lúc vừa mở trang (trình duyệt có thể chặn, khi đó chờ lần chạm đầu tiên) */
  function playMusic(auto) {
    music.want = true;
    if (music.mode !== "yt") {
      /* gọi ngay trong lần chạm để iPhone cho phép phát */
      const p = audio.play(); if (p && p.catch) p.catch(() => {});
      return;
    }
    if (!music.ready) return;
    try { music.player.setVolume(60); music.player.playVideo(); } catch (e) { return; }
    if (auto) return;
    clearTimeout(music.check);
    music.check = setTimeout(() => {
      if (music.want && !isPlaying()) { openPanel(true); $("musicHint").hidden = false; }
    }, 3000);
  }
  function pauseMusic() {
    music.want = false;
    if (music.mode === "yt") { if (music.ready) music.player.pauseVideo(); } else audio.pause();
  }
  /* Lần chạm, bấm phím đầu tiên ở bất kỳ đâu trên trang sẽ bật nhạc nếu tự phát bị chặn */
  function kick(e) {
    if (e && e.target && e.target.closest && e.target.closest("#music, #gateOpen")) return;
    if (music.want && !music.started) playMusic();
  }
  ["pointerdown", "keydown", "touchend"].forEach((ev) => document.addEventListener(ev, kick, { passive: true }));

  function nextTrack() {
    music.cur = (music.cur + 1) % TRACKS.length;
    musicUI(false);
    if (music.ready) music.player.loadVideoById(TRACKS[music.cur].id);
  }
  function useYouTube() {
    music.mode = "yt"; audio.pause(); audio.removeAttribute("src");
    window.onYouTubeIframeAPIReady = function () {
      music.player = new YT.Player("ytplayer", {
        width: 240, height: 135, videoId: TRACKS[0].id,
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, autoplay: 1 },
        events: {
          onReady() { music.ready = true; music.box.hidden = false; musicUI(false); if (music.want) playMusic(true); },
          onStateChange(e) {
            if (e.data === 1) { music.errors = 0; music.started = true; $("musicHint").hidden = true; musicUI(true); }
            else if (e.data === 2) musicUI(false);
            else if (e.data === 0) nextTrack();
          },
          onError() { if (++music.errors < TRACKS.length) nextTrack(); else musicUI(false); }
        }
      });
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api"; s.async = true;
    document.head.appendChild(s);
  }
  function useLocal() {
    music.mode = "local";
    music.box.classList.add("is-local"); music.box.hidden = false;
    musicUI(!audio.paused);
    if (music.want && audio.paused) playMusic(true);
    preloadAudio();
  }
  fetch(LOCAL_SRC, { method: "HEAD" })
    .then((r) => (r.ok && /audio|octet-stream/i.test(r.headers.get("content-type") || "") ? useLocal() : useYouTube()))
    .catch(useYouTube);

  $("musicToggle").addEventListener("click", () => { if (isPlaying()) pauseMusic(); else playMusic(); });
  $("musicMore").addEventListener("click", () => {
    if (music.mode === "local") { if (isPlaying()) pauseMusic(); else playMusic(); }
    else openPanel(!music.box.classList.contains("is-open"));
  });
  $("musicNext").addEventListener("click", () => { music.want = true; nextTrack(); });

  /* ---------- màn chào ---------- */
  const gate = $("gate");
  document.body.style.overflow = "hidden";
  function closeGate() {
    gate.classList.add("is-closed");
    document.body.style.overflow = "";
    music.tapped = true;
    if (!music.started) playMusic();
  }
  $("gateOpen").addEventListener("click", closeGate);
  $("gateOpen").focus();

  syncXh();
  draw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();
