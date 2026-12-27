/* 100 mẫu thiệp = 10 kiểu bố cục × 10 tông màu, vẽ bằng canvas 1080×1350 (4:5). */
(function () {
  const W = 1080, H = 1350;

  const PALETTES = [
    { name: "Đỏ son", bg: "#A01D1D", bg2: "#7C1313", ink: "#FFF3DC", accent: "#F7C96B", deco: "#B83232", panel: "#FFF6E6", panelInk: "#6E1010", panelAccent: "#B4521A", flower: "#F7C96B", core: "#C0392B" },
    { name: "Kem mai", bg: "#FFF4DF", bg2: "#FBE3B5", ink: "#7A1414", accent: "#B4521A", deco: "#F3D08A", panel: "#9E1B1B", panelInk: "#FFF3DC", panelAccent: "#F7C96B", flower: "#F2B632", core: "#B4521A" },
    { name: "Vàng mai", bg: "#F6C24A", bg2: "#EFA92C", ink: "#6B1010", accent: "#8E1B1B", deco: "#F9D67E", panel: "#FFF8E8", panelInk: "#6B1010", panelAccent: "#B4521A", flower: "#FFF3C9", core: "#B4521A" },
    { name: "Hồng đào", bg: "#FCE1E4", bg2: "#F7BFC9", ink: "#8A1538", accent: "#B5294E", deco: "#F5A9B8", panel: "#FFF9F5", panelInk: "#8A1538", panelAccent: "#B5294E", flower: "#F2788F", core: "#FFD56B" },
    { name: "Xanh LHU", bg: "#143C7D", bg2: "#0C2752", ink: "#FFF3DC", accent: "#F7C96B", deco: "#1E4E9C", panel: "#FFF6E6", panelInk: "#0F2E63", panelAccent: "#B4521A", flower: "#F7C96B", core: "#E26D5C" },
    { name: "Ngọc bích", bg: "#0F5E5A", bg2: "#083F3D", ink: "#FDF3DC", accent: "#F4C66A", deco: "#17736E", panel: "#FDF6E6", panelInk: "#0B4744", panelAccent: "#A8501C", flower: "#F9B8C4", core: "#F4C66A" },
    { name: "Đỏ tươi", bg: "#D62828", bg2: "#A80F1C", ink: "#FFF7E0", accent: "#FFD95A", deco: "#E24A3F", panel: "#FFF6E0", panelInk: "#8E0F16", panelAccent: "#C2410C", flower: "#FFD95A", core: "#D62828" },
    { name: "Giấy dó", bg: "#EAD9B8", bg2: "#D9C198", ink: "#5A1E12", accent: "#9E2A1B", deco: "#D4BA8A", panel: "#FBF3E0", panelInk: "#5A1E12", panelAccent: "#9E2A1B", flower: "#C8412B", core: "#F2B632" },
    { name: "Tím hoàng hôn", bg: "#4A1E4F", bg2: "#2C1035", ink: "#FFEEDD", accent: "#FFB88A", deco: "#63306A", panel: "#FFF4EA", panelInk: "#3B1640", panelAccent: "#B4521A", flower: "#FFB7C5", core: "#FFD56B" },
    { name: "Bánh chưng", bg: "#1F5A32", bg2: "#123D20", ink: "#FDF5DC", accent: "#F5CB5C", deco: "#2B7243", panel: "#FDF6E3", panelInk: "#17442A", panelAccent: "#A8501C", flower: "#F5CB5C", core: "#C0392B" }
  ];

  const SANS = '"Lexend", "Segoe UI", system-ui, sans-serif';
  const SERIF = '"Playfair Display", "Times New Roman", serif';
  const SCRIPT = '"Dancing Script", "Playfair Display", cursive';
  const f = {
    sans: (s, w) => `${w || 400} ${s}px ${SANS}`,
    serif: (s, w, i) => `${i ? "italic " : ""}${w || 800} ${s}px ${SERIF}`,
    script: (s) => `700 ${s}px ${SCRIPT}`
  };

  /* ---------- tiện ích ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = []; let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (!cur || ctx.measureText(t).width <= maxW) cur = t;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    /* tránh dòng cuối chỉ còn một chữ lẻ loi */
    const n = lines.length;
    if (n > 1 && !lines[n - 1].includes(" ")) {
      const prev = lines[n - 2].split(" ");
      if (prev.length >= 3) {
        const moved = prev.pop() + " " + lines[n - 1];
        if (ctx.measureText(moved).width <= maxW) { lines[n - 2] = prev.join(" "); lines[n - 1] = moved; }
      }
    }
    return lines;
  }
  function spacedWidth(ctx, text, sp) {
    const chars = Array.from(text.normalize("NFC"));
    let w = 0; for (const c of chars) w += ctx.measureText(c).width;
    return w + sp * Math.max(0, chars.length - 1);
  }
  /* chữ giãn khoảng cách (không phụ thuộc ctx.letterSpacing) */
  function spaced(ctx, text, x, y, sp, align) {
    const chars = Array.from(text.normalize("NFC"));
    const total = spacedWidth(ctx, text, sp);
    let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
    const old = ctx.textAlign; ctx.textAlign = "left";
    for (const c of chars) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + sp; }
    ctx.textAlign = old;
    return total;
  }
  function fitFont(ctx, text, maxW, size, min, fontFn) {
    for (let s = size; s >= min; s -= 2) { ctx.font = fontFn(s); if (ctx.measureText(text).width <= maxW) return s; }
    ctx.font = fontFn(min); return min;
  }

  /* ---------- họa tiết ---------- */
  function background(ctx, p) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, p.bg); g.addColorStop(1, p.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = ctx.createRadialGradient(W / 2, 380, 40, W / 2, 380, 760);
    r.addColorStop(0, "rgba(255,255,255,0.10)"); r.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
  }
  function blossom(ctx, x, y, r, rot, petal, core, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = petal;
    for (let i = 0; i < 5; i++) {
      ctx.save(); ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath(); ctx.ellipse(0, -r * 0.56, r * 0.42, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 + 0.3;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.05, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function bud(ctx, x, y, r, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function quad(p0, p1, p2, t) {
    const u = 1 - t;
    return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
  }
  function branch(ctx, p, rand, p0, p1, p2, width, count, size, stem) {
    ctx.save(); ctx.strokeStyle = stem; ctx.lineCap = "round";
    const steps = 24;
    for (let i = 0; i < steps; i++) {
      const a = quad(p0, p1, p2, i / steps), b = quad(p0, p1, p2, (i + 1) / steps);
      ctx.lineWidth = width * (1 - (i / steps) * 0.8);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < count; i++) {
      const t = 0.18 + (0.82 * (i + rand() * 0.6)) / count;
      const c = quad(p0, p1, p2, Math.min(t, 1));
      const ox = (rand() - 0.5) * size * 2.2, oy = (rand() - 0.5) * size * 2.2;
      if (rand() < 0.25) bud(ctx, c[0] + ox, c[1] + oy, size * 0.3, p.flower);
      else blossom(ctx, c[0] + ox, c[1] + oy, size * (0.7 + rand() * 0.6), rand() * 6, p.flower, p.core);
    }
  }
  function petals(ctx, p, rand, n, area) {
    for (let i = 0; i < n; i++) {
      const x = area.x + rand() * area.w, y = area.y + rand() * area.h;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rand() * 6); ctx.globalAlpha = 0.5 + rand() * 0.4;
      ctx.fillStyle = p.flower; ctx.beginPath(); ctx.ellipse(0, 0, 9 + rand() * 6, 5 + rand() * 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  function lantern(ctx, p, x, len, s) {
    const body = p.accent, rib = p.bg2;
    ctx.strokeStyle = p.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, len); ctx.stroke();
    const w = 92 * s, h = 108 * s, cy = len + 14 * s + h / 2;
    ctx.fillStyle = rib; rr(ctx, x - 24 * s, len, 48 * s, 16 * s, 4); ctx.fill();
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(x, cy, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rib; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.55;
    for (const k of [0.34, 0.7]) { ctx.beginPath(); ctx.ellipse(x, cy, (w / 2) * k, h / 2, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x, cy - h / 2); ctx.lineTo(x, cy + h / 2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = rib; rr(ctx, x - 24 * s, cy + h / 2 - 2, 48 * s, 16 * s, 4); ctx.fill();
    ctx.strokeStyle = p.accent; ctx.lineWidth = 3;
    for (const dx of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(x + dx * s, cy + h / 2 + 14 * s); ctx.lineTo(x + dx * s, cy + h / 2 + 62 * s); ctx.stroke(); }
  }
  function firework(ctx, x, y, r, color, alpha, rays) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = "round";
    for (let i = 0; i < rays; i++) {
      const a = (i * Math.PI * 2) / rays;
      const r1 = r * 0.22, r2 = r * (i % 2 ? 0.78 : 1);
      ctx.lineWidth = Math.max(2, r * 0.022);
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
      ctx.beginPath(); ctx.arc(Math.cos(a) * (r2 + r * 0.09), Math.sin(a) * (r2 + r * 0.09), Math.max(2.5, r * 0.03), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function cloud(ctx, x, y, s, color, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 34 * s, 0, Math.PI * 2); ctx.arc(x + 44 * s, y - 16 * s, 44 * s, 0, Math.PI * 2);
    ctx.arc(x + 96 * s, y, 36 * s, 0, Math.PI * 2);
    ctx.fill(); rr(ctx, x - 34 * s, y, 166 * s, 36 * s, 18 * s); ctx.fill();
    ctx.restore();
  }
  function bus(ctx, p, x, y, s) {
    const body = p.panel, win = p.bg2, line = p.panelAccent;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(160, 124, 170, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body; rr(ctx, 0, 0, 320, 112, 26); ctx.fill();
    ctx.fillStyle = line; ctx.fillRect(0, 70, 320, 12);
    ctx.fillStyle = win;
    for (let i = 0; i < 4; i++) { rr(ctx, 22 + i * 58, 18, 46, 40, 8); ctx.fill(); }
    rr(ctx, 258, 18, 44, 40, 10); ctx.fill();
    ctx.fillStyle = p.panelInk; ctx.font = f.sans(20, 700); ctx.textAlign = "center"; ctx.fillText("LHU", 161, 105);
    ctx.fillStyle = p.accent; rr(ctx, 306, 84, 14, 12, 4); ctx.fill();
    for (const wx of [72, 250]) {
      ctx.fillStyle = "#2B1B17"; ctx.beginPath(); ctx.arc(wx, 114, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.panel; ctx.beginPath(); ctx.arc(wx, 114, 10, 0, Math.PI * 2); ctx.fill();
    }
    /* cành mai trên nóc xe */
    ctx.strokeStyle = "#5B3A1E"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(150, 0); ctx.quadraticCurveTo(160, -40, 205, -58); ctx.stroke();
    ctx.restore();
    blossom(ctx, x + 205 * s, y - 60 * s, 16 * s, 0.4, p.flower, p.core);
    blossom(ctx, x + 172 * s, y - 40 * s, 13 * s, 1.2, p.flower, p.core);
    blossom(ctx, x + 228 * s, y - 34 * s, 11 * s, 2, p.flower, p.core);
  }
  function vertical(ctx, text, x, y, size, gap, color) {
    ctx.fillStyle = color; ctx.font = f.serif(size, 800); ctx.textAlign = "center";
    let cy = y;
    for (const ch of Array.from(text.normalize("NFC"))) {
      if (ch === " ") { cy += gap * 0.55; continue; }
      ctx.fillText(ch, x, cy); cy += gap;
    }
  }

  /* ---------- 10 kiểu bố cục ---------- */
  const LAYOUTS = [
    {
      name: "Khung cổ điển",
      draw(ctx, p, rand) {
        background(ctx, p);
        ctx.strokeStyle = p.accent; ctx.lineWidth = 4; rr(ctx, 38, 38, W - 76, H - 76, 28); ctx.stroke();
        ctx.lineWidth = 1.5; rr(ctx, 56, 56, W - 112, H - 112, 18); ctx.stroke();
        for (const [cx, cy] of [[78, 78], [W - 78, 78], [78, H - 78], [W - 78, H - 78]]) {
          ctx.fillStyle = p.bg; ctx.beginPath(); ctx.arc(cx, cy, 66, 0, Math.PI * 2); ctx.fill();
          blossom(ctx, cx, cy, 44, rand() * 6, p.flower, p.core);
          blossom(ctx, cx + (cx < 540 ? 58 : -58), cy + (cy < 675 ? 8 : -8), 24, rand() * 6, p.flower, p.core);
          blossom(ctx, cx + (cx < 540 ? 10 : -10), cy + (cy < 675 ? 56 : -56), 20, rand() * 6, p.flower, p.core);
        }
        return { brandY: 130, titleY: 285, box: { x: 140, y: 340, w: 800, h: 770 }, footY: 1195 };
      }
    },
    {
      name: "Cành mai",
      draw(ctx, p, rand) {
        background(ctx, p);
        const stem = "#5B3A1E";
        branch(ctx, p, rand, [W + 30, -30], [960, 170], [905, 430], 16, 9, 30, stem);
        branch(ctx, p, rand, [W + 20, 70], [900, 110], [800, 60], 9, 4, 24, stem);
        branch(ctx, p, rand, [-30, H + 30], [110, 1180], [170, 930], 16, 9, 30, stem);
        branch(ctx, p, rand, [-20, 1270], [150, 1270], [270, 1310], 9, 4, 22, stem);
        petals(ctx, p, rand, 14, { x: 60, y: 200, w: 960, h: 900 });
        return { box: { x: 150, y: 330, w: 780, h: 770 } };
      }
    },
    {
      name: "Đèn lồng",
      draw(ctx, p, rand) {
        background(ctx, p);
        lantern(ctx, p, 96, 150, 1); lantern(ctx, p, 214, 46, 0.78);
        lantern(ctx, p, W - 96, 150, 1); lantern(ctx, p, W - 214, 46, 0.78);
        blossom(ctx, 86, 1262, 40, 0.3, p.flower, p.core); blossom(ctx, 150, 1296, 24, 1, p.flower, p.core);
        blossom(ctx, W - 86, 1262, 40, 1.3, p.flower, p.core); blossom(ctx, W - 150, 1296, 24, 2, p.flower, p.core);
        petals(ctx, p, rand, 10, { x: 60, y: 380, w: 960, h: 760 });
        return { titleY: 300, box: { x: 140, y: 360, w: 800, h: 760 } };
      }
    },
    {
      name: "Pháo hoa",
      draw(ctx, p, rand) {
        background(ctx, p);
        firework(ctx, 120, 150, 140, p.accent, 0.8, 16);
        firework(ctx, 965, 125, 150, p.flower, 0.75, 18);
        firework(ctx, 330, 40, 90, p.deco, 0.9, 14);
        firework(ctx, 110, 1090, 130, p.deco, 0.9, 14);
        firework(ctx, 985, 1040, 150, p.accent, 0.55, 16);
        for (let i = 0; i < 46; i++) {
          ctx.globalAlpha = 0.25 + rand() * 0.5; ctx.fillStyle = p.accent;
          ctx.beginPath(); ctx.arc(rand() * W, rand() * H, 1.5 + rand() * 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        return { brandY: 100, titleY: 310, box: { x: 150, y: 370, w: 780, h: 740 } };
      }
    },
    {
      name: "Chuyến xe",
      draw(ctx, p, rand) {
        background(ctx, p);
        cloud(ctx, 90, 250, 1, p.deco, 0.9); cloud(ctx, 860, 330, 0.8, p.deco, 0.9);
        ctx.fillStyle = p.deco;
        ctx.beginPath(); ctx.moveTo(0, 1140); ctx.quadraticCurveTo(200, 960, 430, 1100); ctx.quadraticCurveTo(640, 990, 840, 1080);
        ctx.quadraticCurveTo(980, 1010, W, 1090); ctx.lineTo(W, 1140); ctx.closePath(); ctx.fill();
        ctx.fillStyle = p.bg2; ctx.fillRect(0, 1136, W, 56);
        ctx.strokeStyle = p.accent; ctx.lineWidth = 5; ctx.setLineDash([42, 30]);
        ctx.beginPath(); ctx.moveTo(0, 1164); ctx.lineTo(W, 1164); ctx.stroke(); ctx.setLineDash([]);
        bus(ctx, p, 400, 1024, 0.92);
        blossom(ctx, 120, 1080, 30, 0.3, p.flower, p.core); blossom(ctx, 180, 1108, 18, 1, p.flower, p.core);
        blossom(ctx, 960, 1070, 28, 2, p.flower, p.core);
        petals(ctx, p, rand, 9, { x: 60, y: 300, w: 960, h: 640 });
        return { box: { x: 140, y: 320, w: 800, h: 640 }, footY: 1252 };
      }
    },
    {
      name: "Vé về Tết",
      draw(ctx, p, rand) {
        background(ctx, p);
        const X = 70, Y = 190, PW = 940, PH = 1010, NY = 420;
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
        ctx.fillStyle = p.panel; rr(ctx, X, Y, PW, PH, 36); ctx.fill(); ctx.restore();
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, p.bg); g.addColorStop(1, p.bg2);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(X, NY, 30, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(X + PW, NY, 30, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = p.panelAccent; ctx.lineWidth = 3; ctx.setLineDash([14, 12]); ctx.globalAlpha = 0.6;
        ctx.beginPath(); ctx.moveTo(X + 46, NY); ctx.lineTo(X + PW - 46, NY); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        ctx.fillStyle = p.panelAccent; ctx.font = f.sans(21, 600);
        spaced(ctx, "VÉ VỀ TẾT", X + 56, Y + 62, 4, "left");
        spaced(ctx, "GHẾ: SUM VẦY", X + PW - 56, Y + 62, 4, "right");
        /* thông tin chuyến + mã vạch */
        const cols = [["GA ĐI", "LHU"], ["GA ĐẾN", "NHÀ"], ["KHỞI HÀNH", "TẾT ĐINH MÙI"]];
        cols.forEach((c, i) => {
          const cx = X + 56 + i * 270;
          ctx.fillStyle = p.panelAccent; ctx.font = f.sans(17, 600); spaced(ctx, c[0], cx, 1066, 3, "left");
          ctx.fillStyle = p.panelInk; ctx.font = f.sans(28, 700); ctx.textAlign = "left"; ctx.fillText(c[1], cx, 1104);
        });
        ctx.fillStyle = p.panelInk; ctx.globalAlpha = 0.85;
        let bx = X + 56;
        while (bx < X + PW - 60) { const bw = 3 + Math.floor(rand() * 4) * 2; ctx.fillRect(bx, 1130, bw, 40); bx += bw + 4 + Math.floor(rand() * 3) * 2; }
        ctx.globalAlpha = 1;
        blossom(ctx, X + PW - 80, 1070, 34, 0.5, p.flower === p.panel ? p.panelAccent : p.flower, p.core);
        return {
          brandY: 88, titleY: 356, titleInk: p.panelAccent, box: { x: 150, y: 452, w: 780, h: 560 },
          msg: { ink: p.panelInk, sub: p.panelAccent }, footY: 1262
        };
      }
    },
    {
      name: "Câu đối",
      draw(ctx, p, rand) {
        background(ctx, p);
        for (const [x, text] of [[50, "TẾT TRỌN VẸN"], [W - 160, "XUÂN SUM VẦY"]]) {
          ctx.fillStyle = p.panel; rr(ctx, x, 200, 110, 950, 16); ctx.fill();
          ctx.strokeStyle = p.panelAccent; ctx.lineWidth = 3; rr(ctx, x + 10, 210, 90, 930, 10); ctx.stroke();
          vertical(ctx, text, x + 55, 318, 56, 78, p.panelInk);
          blossom(ctx, x + 55, 200, 30, rand() * 6, p.flower === p.panel ? p.panelAccent : p.flower, p.core);
          blossom(ctx, x + 55, 1150, 30, rand() * 6, p.flower === p.panel ? p.panelAccent : p.flower, p.core);
        }
        petals(ctx, p, rand, 8, { x: 220, y: 320, w: 640, h: 760 });
        return { titleY: 280, titleW: 620, box: { x: 215, y: 330, w: 650, h: 800 }, footY: 1232 };
      }
    },
    {
      name: "Bao lì xì",
      draw(ctx, p, rand) {
        background(ctx, p);
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.28)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
        ctx.fillStyle = p.deco;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 150);
        ctx.quadraticCurveTo(W - 60, 250, 540, 348); ctx.quadraticCurveTo(60, 250, 0, 150); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = p.accent; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.moveTo(W, 132); ctx.quadraticCurveTo(W - 70, 232, 540, 326); ctx.quadraticCurveTo(70, 232, 0, 132); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(540, 338, 62, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = p.bg2; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(540, 338, 50, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = p.bg2; ctx.font = f.serif(36, 800); ctx.textAlign = "center"; ctx.fillText("LỘC", 540, 351);
        blossom(ctx, 90, 1260, 42, 0.2, p.flower, p.core); blossom(ctx, 160, 1300, 24, 1, p.flower, p.core);
        blossom(ctx, W - 90, 1260, 42, 1.4, p.flower, p.core); blossom(ctx, W - 160, 1300, 24, 2.2, p.flower, p.core);
        return { brandY: 86, titleY: 492, box: { x: 140, y: 530, w: 800, h: 610 }, footY: 1210 };
      }
    },
    {
      name: "Mây sóng",
      draw(ctx, p, rand) {
        background(ctx, p);
        ctx.fillStyle = p.accent; ctx.globalAlpha = 0.16; ctx.beginPath(); ctx.arc(540, 240, 200, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.1; ctx.beginPath(); ctx.arc(540, 240, 250, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        cloud(ctx, 60, 330, 1, p.deco, 0.95); cloud(ctx, 880, 150, 0.9, p.deco, 0.95);
        const R = 64;
        [[1176, 0], [1236, R], [1296, 0]].forEach(([y, off], row) => {
          for (let x = -R + off - R; x < W + R * 2; x += R * 2) {
            ctx.fillStyle = row % 2 ? p.bg2 : p.deco;
            ctx.beginPath(); ctx.arc(x, y + R, R, Math.PI, 0); ctx.lineTo(x + R, H); ctx.lineTo(x - R, H); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = p.accent; ctx.globalAlpha = 0.5; ctx.lineWidth = 2;
            for (const k of [1, 0.66, 0.33]) { ctx.beginPath(); ctx.arc(x, y + R, R * k, Math.PI, 0); ctx.stroke(); }
            ctx.globalAlpha = 1;
          }
        });
        return { titleY: 275, box: { x: 140, y: 340, w: 800, h: 710 }, footY: 1112 };
      }
    },
    {
      name: "Bưu thiếp",
      draw(ctx, p, rand) {
        background(ctx, p);
        const X = 60, Y = 180, PW = 960, PH = 1020;
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
        ctx.fillStyle = p.panel; rr(ctx, X, Y, PW, PH, 20); ctx.fill(); ctx.restore();
        ctx.lineWidth = 12; ctx.setLineDash([34, 34]);
        ctx.strokeStyle = p.panelAccent; ctx.lineDashOffset = 0; rr(ctx, X + 18, Y + 18, PW - 36, PH - 36, 10); ctx.stroke();
        ctx.strokeStyle = p.panelInk; ctx.globalAlpha = 0.75; ctx.lineDashOffset = 34; rr(ctx, X + 18, Y + 18, PW - 36, PH - 36, 10); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.lineDashOffset = 0;
        /* tem */
        const sx = 800, sy = 236, sw = 150, sh = 180;
        ctx.fillStyle = p.bg; ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = p.panel;
        for (let i = 0; i <= 8; i++) { for (const yy of [sy, sy + sh]) { ctx.beginPath(); ctx.arc(sx + (i * sw) / 8, yy, 7, 0, Math.PI * 2); ctx.fill(); } }
        for (let i = 0; i <= 9; i++) { for (const xx of [sx, sx + sw]) { ctx.beginPath(); ctx.arc(xx, sy + (i * sh) / 9, 7, 0, Math.PI * 2); ctx.fill(); } }
        blossom(ctx, sx + sw / 2, sy + 76, 40, 0.3, p.flower, p.core);
        ctx.fillStyle = p.ink; ctx.font = f.sans(19, 700); spaced(ctx, "TẾT 2027", sx + sw / 2, sy + 156, 2, "center");
        /* dấu bưu điện */
        ctx.strokeStyle = p.panelInk; ctx.globalAlpha = 0.45; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(740, 330, 66, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(740, 330, 50, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = p.panelInk; ctx.font = f.sans(18, 700); ctx.textAlign = "center";
        ctx.fillText("LHU", 740, 325); ctx.font = f.sans(14, 600); ctx.fillText("06.02.2027", 740, 348);
        for (let i = 0; i < 4; i++) {
          ctx.beginPath(); const yy = 296 + i * 22; ctx.moveTo(560, yy);
          for (let x = 560; x <= 672; x += 28) ctx.quadraticCurveTo(x + 7, yy - 9, x + 14, yy), ctx.quadraticCurveTo(x + 21, yy + 9, x + 28, yy);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        return {
          brandY: 88, align: "left", titleY: 330, titleX: 124, titleW: 420, titleSize: 70, titleInk: p.panelAccent,
          box: { x: 124, y: 440, w: 832, h: 690 }, msg: { ink: p.panelInk, sub: p.panelAccent }, footY: 1262
        };
      }
    }
  ];

  /* ---------- phần chữ dùng chung ---------- */
  function brand(ctx, p, cfg, logo) {
    const y = cfg.brandY || 95;
    ctx.textAlign = "center";
    if (logo) {
      const ratio = logo.naturalWidth / logo.naturalHeight;
      let h = 76, w = h * ratio;
      if (w > 330) { w = 330; h = w / ratio; }
      const cy = y - 20;
      ctx.fillStyle = "#FFFFFF"; rr(ctx, 540 - w / 2 - 24, cy - h / 2 - 14, w + 48, h + 28, 18); ctx.fill();
      ctx.drawImage(logo, 540 - w / 2, cy - h / 2, w, h);
      ctx.fillStyle = p.accent; ctx.font = f.sans(20, 600);
      spaced(ctx, "CHUYẾN XE VỀ TẾT LHU 2027", 540, y + 70, 4, "center");
    } else {
      ctx.fillStyle = p.ink; ctx.font = f.sans(28, 700);
      spaced(ctx, "ĐẠI HỌC LẠC HỒNG", 540, y, 7, "center");
      ctx.fillStyle = p.accent; ctx.font = f.sans(20, 600);
      spaced(ctx, "CHUYẾN XE VỀ TẾT LHU 2027", 540, y + 38, 4, "center");
    }
  }
  function title(ctx, p, cfg) {
    const left = cfg.align === "left";
    const text = "Chúc Mừng Năm Mới";
    fitFont(ctx, text, cfg.titleW || 760, cfg.titleSize || 88, 44, f.script);
    ctx.fillStyle = cfg.titleInk || p.accent; ctx.textAlign = left ? "left" : "center";
    ctx.fillText(text, left ? cfg.titleX : 540, cfg.titleY || 270);
  }
  function footer(ctx, p, cfg) {
    const y = cfg.footY || 1225;
    ctx.textAlign = "center";
    ctx.fillStyle = p.ink; ctx.font = f.serif(33, 700, true);
    ctx.fillText("LHU đưa đón, Tết trọn vẹn sum vầy", 540, y);
    ctx.fillStyle = cfg.footPlain ? p.ink : p.accent; ctx.font = f.sans(19, 600);
    spaced(ctx, "XUÂN ĐINH MÙI 2027  ·  #ChuyenXeVeTetLHU2027", 540, y + 42, 2, "center");
  }
  function message(ctx, p, cfg, d) {
    const box = cfg.box, left = cfg.align === "left";
    const ink = (cfg.msg && cfg.msg.ink) || p.ink, sub = (cfg.msg && cfg.msg.sub) || p.accent;
    const x = left ? box.x : box.x + box.w / 2;
    const greet = "Gửi " + d.xh;
    const role = d.role ? d.role.toLocaleUpperCase("vi") : "";

    let ns, nameLines;
    for (ns = 112; ns >= 40; ns -= 4) {
      ctx.font = f.serif(ns, 800); nameLines = wrap(ctx, d.name, box.w);
      if (nameLines.length === 1 || (ns <= 72 && nameLines.length <= 2)) break;
    }
    const nameLH = ns * 1.16;
    let rs = 22; if (role) { rs = fitFont(ctx, role, box.w - 120, 22, 14, (s) => f.sans(s, 600)); }
    const roleH = role ? 86 : 26, greetH = 52, ornH = 54;
    let ws, wishLines, total;
    for (ws = 46; ws >= 22; ws -= 2) {
      ctx.font = f.sans(ws, 400); wishLines = wrap(ctx, d.wish, box.w);
      total = greetH + nameLines.length * nameLH + roleH + ornH + wishLines.length * ws * 1.52;
      if (total <= box.h) break;
    }
    let y = box.y + Math.max(0, (box.h - total) * (left ? 0.3 : 0.42));
    ctx.textAlign = left ? "left" : "center";

    ctx.fillStyle = sub; ctx.font = f.sans(34, 500); ctx.fillText(greet, x, y + 36); y += greetH;
    ctx.fillStyle = ink; ctx.font = f.serif(ns, 800);
    for (const l of nameLines) { ctx.fillText(l, x, y + ns * 0.92); y += nameLH; }

    if (role) {
      ctx.font = f.sans(rs, 600);
      const tw = spacedWidth(ctx, role, 3), pw = tw + 52, ph = 48;
      const px = left ? box.x : x - pw / 2;
      ctx.strokeStyle = sub; ctx.lineWidth = 2; rr(ctx, px, y + 14, pw, ph, 24); ctx.stroke();
      ctx.fillStyle = sub; spaced(ctx, role, px + 26, y + 14 + ph / 2 + rs * 0.36, 3, "left");
    }
    y += roleH;

    /* hoa văn ngăn cách */
    const ox = left ? box.x + 90 : x;
    ctx.strokeStyle = sub; ctx.lineWidth = 2; ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.moveTo(ox - 90, y + 20); ctx.lineTo(ox - 26, y + 20); ctx.moveTo(ox + 26, y + 20); ctx.lineTo(ox + 90, y + 20); ctx.stroke();
    ctx.globalAlpha = 1;
    blossom(ctx, ox, y + 20, 15, 0, sub, ink);
    y += ornH;

    ctx.fillStyle = ink; ctx.font = f.sans(ws, 400); ctx.textAlign = left ? "left" : "center";
    for (const l of wishLines) { ctx.fillText(l, x, y + ws); y += ws * 1.52; }
  }

  /* d = { xh, name, role, wish } ; scale để vẽ ảnh thu nhỏ */
  function render(canvas, layoutIdx, paletteIdx, d, scale, logo) {
    scale = scale || 1;
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.textBaseline = "alphabetic";
    const p = PALETTES[paletteIdx % PALETTES.length], L = LAYOUTS[layoutIdx % LAYOUTS.length];
    const cfg = L.draw(ctx, p, rng(1000 + layoutIdx * 97 + paletteIdx * 13));
    ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.shadowColor = "transparent";
    brand(ctx, p, cfg, logo);
    title(ctx, p, cfg);
    message(ctx, p, cfg, d);
    footer(ctx, p, cfg);
  }

  window.Cards = {
    W, H, PALETTES, LAYOUTS, render,
    FONTS: ['400 40px "Lexend"', '500 34px "Lexend"', '600 22px "Lexend"', '700 28px "Lexend"',
      '800 96px "Playfair Display"', 'italic 700 33px "Playfair Display"', '700 88px "Dancing Script"']
  };
})();
