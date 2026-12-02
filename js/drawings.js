/* 2D CAD 图纸：正立面、分区立面、剖面、俯视（单位 mm） */
(function () {
  const W = WW.W, H = WW.H, P = WW.PARTS, C = WW.COLOR;
  const n = v => Math.round(v);
  const S = y => H - y; // 模型高度 -> SVG 屏幕 y
  const rect = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
  const line = (x1, y1, x2, y2, cls = 'ln') => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" class="${cls}"/>`;
  const txt = (x, y, t, cls = 'tx', anchor = 'start', size = 56) => `<text x="${n(x)}" y="${n(y)}" class="${cls}" text-anchor="${anchor}" font-size="${size}">${t}</text>`;
  const fill = p => p.col === C.walnut ? '#6a472c' : p.col === C.walnutLight ? '#84603f' : p.col === C.niche ? '#3f2a1d' : p.col === C.tv ? '#23262b' : '#e6dfd1';

  function dimH(x1, x2, y, label, size = 52) {
    return line(x1, y - 22, x1, y + 22, 'ln-dim') + line(x2, y - 22, x2, y + 22, 'ln-dim') +
      line(x1, y, x2, y, 'ln-dim') + txt((x1 + x2) / 2, y - 18, label, 'dim-t', 'middle', size);
  }
  function dimV(x, y1, y2, label, size = 52) {
    const cy = (y1 + y2) / 2;
    return line(x - 22, y1, x + 22, y1, 'ln-dim') + line(x - 22, y2, x + 22, y2, 'ln-dim') +
      line(x, y1, x, y2, 'ln-dim') + `<text x="${n(x - 16)}" y="${n(cy)}" class="dim-t" text-anchor="middle" font-size="${size}" transform="rotate(-90 ${n(x - 16)} ${n(cy)})">${label}</text>`;
  }

  /* 立面零件（门/抽屉/翻门 + 台面 + 开放区），坐标为模型坐标 */
  function frontBody(modKeys, opt) {
    const showDims = !opt || opt.showDims !== false;
    let s = '';
    WW.MODULES.filter(m => !modKeys || modKeys.includes(m.k)).forEach(m => {
      s += rect(m.x, S(m.h), m.w, m.h, 'url(#frame)', 'class="mod-bg"');
    });
    P.filter(p => p.kind === 'back' && (!modKeys || modKeys.includes(p.mod))).forEach(p => { s += rect(p.x, S(p.y + p.h), p.w, p.h, '#4b3021', 'class="back-fill"'); });
    P.filter(p => p.kind === 'counter' && (!modKeys || modKeys.includes(p.mod))).forEach(p => {
      s += rect(p.x, S(p.y + p.h), p.w, p.h, '#5f3f2b');
      s += rect(p.x, S(p.y + p.h), p.w, 6, '#a07850');
    });
    P.filter(p => p.kind === 'tv' && (!modKeys || modKeys.includes(p.mod))).forEach(p => { s += rect(p.x, S(p.y + p.h), p.w, p.h, '#1f2226', 'rx="6"'); });
    P.filter(p => p.kind === 'appliance' && (!modKeys || modKeys.includes(p.mod))).forEach(p => {
      const top = S(p.y + p.h), cx = p.x + p.w / 2;
      // 机身、顶部金属收口与底座
      s += rect(p.x, top, p.w, p.h, '#4a4e54', 'rx="30" class="appliance"');
      s += rect(p.x + 10, top + 6, p.w - 20, 30, '#7d8188', 'rx="12"');
      s += rect(p.x + 24, top + 38, p.w - 48, 18, '#8f939a', 'rx="8"');
      s += rect(p.x + 8, S(p.y + 96), p.w - 16, 96, '#a8a6a0', 'rx="16"');
      // 底部蓝色氛围环
      s += rect(p.x + 2, S(p.y + 298), p.w - 4, 12, '#3f9fff', 'rx="6"');
      // 正面黑色出风带与银色立柱
      s += rect(cx - 59, S(p.y + 1658), 118, 1336, '#121418', 'rx="14"');
      s += rect(cx - 66, S(p.y + 1658), 8, 1336, '#b7bcc3', 'rx="3"');
      s += rect(cx + 58, S(p.y + 1658), 8, 1336, '#b7bcc3', 'rx="3"');
      for (let x = cx - 36; x <= cx + 36; x += 24) s += line(x, S(p.y + 1550), x, S(p.y + 420), 'ap-grille');
      // 显示屏（深色边框 + 冷白屏）
      s += rect(cx - 38, S(p.y + 1548), 76, 112, '#0e1116', 'rx="8"');
      s += rect(cx - 29, S(p.y + 1536), 58, 88, '#cfe4ef', 'rx="5"');
      s += rect(cx - 8, S(p.y + 1502), 16, 4, '#7fa3b6', 'rx="2"');
    });
    P.filter(p => p.kind === 'shelf' && (!modKeys || modKeys.includes(p.mod))).forEach(p => { s += rect(p.x, S(p.y + p.h), p.w, p.h, fill(p), 'class="shelf"'); });
    P.filter(p => ['door', 'drawer', 'flap'].includes(p.kind) && (!modKeys || modKeys.includes(p.mod))).forEach(p => {
      s += rect(p.x, S(p.y + p.h), p.w, p.h, fill(p), 'class="front" rx="2"');
    });
    WW.MODULES.forEach(m => {
      if (modKeys && !modKeys.includes(m.k)) return;
      s += `<rect x="${m.x}" y="${S(m.h)}" width="${m.w}" height="${m.h}" fill="none" class="outline"/>`;
    });
    if (!modKeys && showDims) {
      WW.MODULES.forEach(m => {
        s += dimH(m.x, m.x + m.w, -110, n(m.w));
        s += txt(m.x + m.w / 2, -170, m.name, 'mod-lbl', 'middle', 74);
        s += txt(m.x + m.w / 2, -268, m.k, 'mod-key', 'middle', 54);
      });
      s += dimH(0, W, -380, '总宽 7800');
      s += dimV(-120, 0, H, '总高 2700');
      [[0, 1000, '1000'], [1000, 1580, '580'], [1580, 1880, '300'], [1880, 2700, '820']].forEach(([a, b, t]) => {
        s += dimV(-390, S(b), S(a), t);
      });
      [[0, 250, '250'], [250, 530, '280'], [530, 1680, '1150'], [1680, 1880, '200'], [1880, 2700, '820']].forEach(([a, b, t]) => {
        s += dimV(W + 120, S(b), S(a), t);
      });
      s += txt(-400, 200, '餐边柜高度链', 'note-t', 'middle', 54);
      s += txt(W + 240, 200, '电视柜高度链', 'note-t', 'middle', 54);
      s += txt(0, H + 250, '单位：mm　比例 1:20　A 左通高柜 / B 餐边柜 / C 通高高柜×2 / D 电视柜区 / E 最右柜', 'note-t', 'start', 56);
    }
    return s;
  }

  function svgWrap(w, h, minX, minY, content, cls) {
    return `<svg class="cad ${cls || ''}" viewBox="${n(minX)} ${n(minY)} ${n(w)} ${n(h)}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="frame" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#faf7f0"/><path d="M0 60 L60 0" stroke="#efe9dc" stroke-width="5"/></pattern>
        <marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#8a5a33"/></marker>
      </defs>${content}</svg>`;
  }

  const front = () => svgWrap(W + 1100, H + 800, -650, -650, frontBody(null), 'front');

  function modView(k) {
    const m = WW.MODULES.find(x => x.k === k);
    const padX = 220, padY = 440;
    let s = frontBody([k]);
    s += dimH(m.x, m.x + m.w, -110, n(m.w));
    s += dimV(m.x - 80, S(m.h), S(0), n(m.h));
    s += txt(m.x + m.w / 2, -240, m.name, 'mod-lbl', 'middle', 72);
    s += txt(m.x + m.w / 2, -352, m.k, 'mod-key', 'middle', 54);
    const chains = {
      A: [[0, 1200], [1200, 2700]],
      B: [[0, 1000], [1000, 1580], [1580, 1880], [1880, 2700]],
      C: [[0, 2700]],
      D: [[0, 250], [250, 530], [530, 1680], [1680, 1880], [1880, 2700]],
      E: [[0, 1880], [1880, 2700]]
    }[k] || [];
    chains.forEach(([a, b]) => { s += dimV(m.x + m.w + 90, S(b), S(a), n(b - a)); });
    if (k === 'B' || k === 'D') {
      s += txt(m.x + m.w + 140, 260, '高度链', 'note-t', 'middle', 48);
    }
    if (k === 'B') {
      // 上翻柜上下分缝阴影，让 300 高上翻柜读成独立柜体
      s += rect(m.x, S(1880), m.w, 10, 'rgba(42,36,28,.34)');
      s += rect(m.x, S(1580) - 8, m.w, 8, 'rgba(42,36,28,.26)');
      P.filter(p => p.mod === 'B' && p.kind === 'flap').forEach(p => {
        s += txt(p.x + p.w / 2, S(p.y + p.h / 2) + 30, '↑', 'flap-arrow', 'middle', 120);
        s += `<circle cx="${n(p.x + 26)}" cy="${n(S(p.y + p.h) + 24)}" r="7" fill="#efe8da" stroke="#4a3826" stroke-width="3"/>`;
        s += `<circle cx="${n(p.x + p.w - 26)}" cy="${n(S(p.y + p.h) + 24)}" r="7" fill="#efe8da" stroke="#4a3826" stroke-width="3"/>`;
      });
      s += txt(m.x + m.w / 2, H + 250, 'B 区上翻门 3 樘：顶部铰链，向上开启（门板 798×298）', 'note-t', 'middle', 50);
    }
    return svgWrap(m.w + padX * 2, m.h + padY * 2, m.x - padX, -padY, s, 'mod-' + k);
  }

  /* 侧剖面：x = 进深，y = 高度（屏幕坐标） */
  function section(which) {
    const deep = which === 'B' ? 500 : 350, h = 2700;
    const R = (x, y, w, hh, f, ex = '') => rect(x, h - y - hh, w, hh, f, ex);
    let s = R(0, 0, deep + 60, h, '#f7f3e9');
    s += R(-90, 0, 90, h, '#d8d3c7');
    for (let y = 0; y < h; y += 80) s += `<line x1="-90" y1="${h - y}" x2="0" y2="${h - y}" class="hatch"/>`;
    if (which === 'B') {
      /* 350 深顶柜（1880–2700） */
      s += R(0, 1880, 350, 820, '#ece5d6');
      s += R(0, 1880, 350, 820, 'none', 'class="outline"');
      s += R(332, 1880, 18, 820, '#ddd5c5');
      s += R(0, 1880, 9, 820, '#d7d2c7');
      /* 280 深上翻柜（1580–1880）：350 顶柜前脸内退 70 */
      s += R(0, 1580, 280, 300, '#efe8d9');
      s += R(0, 1580, 280, 300, 'none', 'class="outline"');
      s += R(0, 1580, 9, 300, '#d7d2c7');
      s += R(0, 1580, 280, 18, '#dcd5c6');
      s += R(0, 1862, 280, 18, '#dcd5c6');
      s += R(262, 1580, 18, 300, '#6a472c');
      /* 门板开启位：绕顶部门缝 (280,1880) 向上翻开，虚线表示 */
      s += `<g transform="rotate(-70 280 ${h - 1880})">${rect(262, h - 1880, 18, 300, 'none', 'class="flap-open"')}</g>`;
      s += `<path d="M 280 ${h - 1880} A 300 300 0 0 0 562 ${h - 1777}" fill="none" class="cl" marker-end="url(#arw)"/>`;
      s += `<circle cx="280" cy="${h - 1880}" r="9" fill="#fffdf7" stroke="#8a5a33" stroke-width="4"/>`;
      s += R(0, 1000, 500, 580, '#f2ecdf');
      s += R(0, 1000, 500, 580, 'none', 'class="outline"');
      s += R(0, 1000, 18, 580, '#4b3021');
      s += R(0, 1562, 50, 18, '#ddd5c5');
      s += R(0, 1562, 50, 18, 'none', 'class="outline"');
      s += R(0, 0, 500, 1000, '#f2ecdf');
      s += R(0, 0, 500, 1000, 'none', 'class="outline"');
      s += R(482, 0, 18, 1000, '#ddd5c5');
      s += R(0, 0, 9, 1000, '#d7d2c7');
      s += R(0, 1000, 500, 18, '#ddd5c5');
      s += R(0, 0, 500, 18, '#ddd5c5');
      s += dimH(0, 280, -160, '280');
      s += dimH(280, 350, -160, '70');
      s += dimH(350, 500, -160, '150');
      s += dimV(640, h - 1000, h, '1000') + dimV(640, h - 1580, h - 1000, '580') +
        dimV(640, h - 1880, h - 1580, '300') + dimV(640, h - 2700, h - 1880, '820');
      s += txt(0, -390, '剖面 1-1　餐边柜 B', 'title-t', 'start', 76);
      s += txt(760, -300, '上翻柜体深 280', 'note-t', 'start', 58);
      s += txt(760, -225, '顶柜 350 前脸内退 70', 'note-t', 'start', 58);
      s += txt(760, -150, '门板顶部铰链，向上翻开', 'note-t', 'start', 58);
    } else {
      s += R(0, 530, 350, 1150, 'none', 'class="outline"');
      s += R(332, 530, 18, 1150, '#ddd5c5');
      s += R(62, 576, 45, 1058, '#23262b');
      s += R(0, 250, 350, 280, 'none', 'class="outline"');
      s += R(0, 250, 18, 280, '#4b3021');
      s += R(0, 0, 350, 250, 'none', 'class="outline"');
      s += R(332, 0, 18, 250, '#ddd5c5');
      s += R(0, 505, 350, 25, '#5f3f2b');
      s += R(0, 1680, 350, 200, '#ece5d6');
      s += R(0, 1680, 350, 200, 'none', 'class="outline"');
      s += R(332, 1680, 18, 200, '#6a472c');
      s += `<g transform="rotate(-70 350 ${h - 1880})">${rect(332, h - 1880, 18, 200, 'none', 'class="flap-open"')}</g>`;
      s += `<path d="M 350 ${h - 1880} A 200 200 0 0 0 538 ${h - 1812}" fill="none" class="cl" marker-end="url(#arw)"/>`;
      s += `<circle cx="350" cy="${h - 1880}" r="9" fill="#fffdf7" stroke="#8a5a33" stroke-width="4"/>`;
      s += dimH(0, 350, -160, '350');
      s += dimV(640, h - 250, h, '250') + dimV(640, h - 530, h - 250, '280') +
        dimV(640, h - 1680, h - 530, '1150') + dimV(640, h - 1880, h - 1680, '200') + dimV(640, h - 2700, h - 1880, '820');
      s += txt(0, -390, '剖面 2-2　电视柜 D', 'title-t', 'start', 76);
      s += txt(760, -300, '电视占位 1882×1058', 'note-t', 'start', 58);
      s += txt(760, -225, '距侧边约 34 / 上下 46', 'note-t', 'start', 58);
    }
    return svgWrap(deep + 1600, h + 900, -300, -480, s, 'section');
  }

  /* 俯视图（x = 宽，y = 进深，屏幕向下即向外） */
  function top() {
    const d = 500;
    let s = '';
    WW.MODULES.forEach(m => { s += rect(m.x, 0, m.w, m.d, '#f4efe4', 'class="outline"'); });
    s += rect(500, 0, 2400, 500, '#efe9dd', 'class="outline"');
    s += rect(500, 0, 2400, 350, '#e4dccd');
    s += rect(0, 0, 7800, 350, 'none');
    s += rect(3800, 0, 2880, 350, '#e4dccd');
    s += dimH(0, 500, 700, '500') + dimH(500, 2900, 700, '2400') + dimH(2900, 3800, 700, '900') + dimH(3800, 6680, 700, '2880') + dimH(6680, 7800, 700, '1120');
    s += dimH(0, 7800, 810, '7800');
    s += dimV(-160, 0, 350, '350') + dimV(-160, 0, 500, '500') + dimV(7980, 0, 350, '350');
    s += txt(0, 980, '俯视图　上侧为墙面，下侧为外沿；仅餐边柜底柜深 500，其余 350', 'note-t', 'start', 56);
    s += txt(1700, 220, '底柜深 500', 'mod-lbl', 'middle', 62);
    return svgWrap(8500, 1120, -240, -120, s, 'top');
  }

  /* 部件加工大样 */
  function doorDetail() {
    const w = 496, h = 2696;
    let s = rect(0, 0, w, h, '#ddd5c5', 'rx="2" class="outline"');
    [100, 600, 1100, 1600, 2100, 2596].forEach(y => {
      s += `<circle cx="22" cy="${h - y}" r="17.5" fill="none" class="hole"/>`;
      s += `<line x1="0" y1="${h - y}" x2="44" y2="${h - y}" class="cl"/>`;
      s += txt(60, h - y + 18, 'Ø35', 'note-t', 'start', 46);
    });
    s += dimV(-90, 0, h, '2698') + dimH(0, w, h + 90, '496');
    s += dimH(0, 22, h + 160, '22');
    s += txt(-140, -80, '门板大样：6 只 Ø35 杯铰，杯位距边 22mm，铰链中心自下 100 起均布', 'note-t', 'start', 54);
    return svgWrap(w + 420, h + 420, -220, -180, s, 'part-door');
  }
  function sideDetail() {
    const w = 332, h = 2700;
    let s = rect(0, 0, w, h, '#e4e0d6', 'class="outline"');
    for (let y = 100; y <= 2600; y += 32) {
      s += `<circle cx="37" cy="${h - y}" r="5" fill="#6a472c"/>`;
      s += `<circle cx="${w - 37}" cy="${h - y}" r="5" fill="#6a472c"/>`;
    }
    s += dimV(-80, 0, h, '2700') + dimH(0, w, h + 80, '332');
    s += dimH(0, 37, h + 150, '37') + dimH(w - 37, w, h + 150, '37');
    s += txt(-120, -90, '侧板大样：Ø5 层板孔，双列，距前后边 37mm，孔距 32mm（系统孔）', 'note-t', 'start', 52);
    return svgWrap(w + 360, h + 380, -200, -190, s, 'part-side');
  }
  function drawerDetail() {
    let s = '';
    const x0 = 60, y0 = 40, bw = 460, bh = 200, wall = 15;
    s += rect(x0, y0, wall, bh, '#c9b28f', 'class="outline"');
    s += rect(x0 + bw - wall, y0, wall, bh, '#c9b28f', 'class="outline"');
    s += rect(x0, y0 + bh - wall, bw, wall, '#c9b28f', 'class="outline"');
    s += rect(x0 + 12, y0 + bh - 5, bw - 24, 5, '#d8c9aa');
    s += rect(x0 - 18, y0 + 30, 18, 40, '#9aa0a6');
    s += txt(x0 + bw + 40, y0 + 70, '15mm 多层板抽屉盒', 'note-t', 'start', 46);
    s += txt(x0 + bw + 40, y0 + 125, '5mm 底板入槽 8mm', 'note-t', 'start', 46);
    s += txt(x0 + bw + 40, y0 + 180, '滑轨：B 区 450 / D 区 300', 'note-t', 'start', 46);
    s += dimH(x0, x0 + bw, y0 - 30, '内宽 750 / 434');
    s += dimV(x0 - 70, y0, y0 + bh, '180 / 160');
    return svgWrap(880, 360, -100, -60, s, 'part-drawer');
  }
  /* 整体标注图：出图版式（图框 + 标题栏），供预览与存图 */
  function overall() {
    const M = 160;
    const offX = M + 440, offY = M + 760;
    const sheetW = offX + W + 620 + M;
    const sheetH = offY + H + 340 + 330 + M + 20;
    let s = `<rect x="0" y="0" width="${sheetW}" height="${sheetH}" fill="#fffdf7"/>`;
    s += `<rect x="${M / 2}" y="${M / 2}" width="${sheetW - M}" height="${sheetH - M}" fill="none" stroke="#9a8a72" stroke-width="6"/>`;
    s += txt(offX - 240, M + 120, '一体柜整体标注图', 'title-t', 'start', 96);
    s += txt(offX - 240, M + 205, '五段模块 · 门板分缝 · 总宽 / 总高 / 进深 · 双侧高度链', 'note-t', 'start', 54);
    s += txt(sheetW - M - 40, M + 120, '单位 mm　比例 1:20　图号 FD-00', 'note-t', 'end', 52);
    s += txt(sheetW - M - 40, M + 205, '进深：B 区底柜 500 / 其余 350（B 区上翻柜 280）', 'note-t', 'end', 52);
    s += `<g transform="translate(${offX} ${offY})">${frontBody(null)}</g>`;
    const tbW = 1900, tbH = 330, tbX = sheetW - M - tbW, tbY = sheetH - M - tbH;
    s += `<rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="#fffdf7" stroke="#6b5a45" stroke-width="5"/>`;
    s += line(tbX, tbY + 110, tbX + tbW, tbY + 110, 'ln-dim') + line(tbX, tbY + 220, tbX + tbW, tbY + 220, 'ln-dim');
    s += line(tbX + 1180, tbY + 110, tbX + 1180, tbY + tbH, 'ln-dim');
    s += txt(tbX + 28, tbY + 74, '图名：整体标注图（正立面）', 'title-t', 'start', 50);
    s += txt(tbX + 28, tbY + 184, '单位：mm　比例：1:20', 'tx', 'start', 46);
    s += txt(tbX + 1208, tbY + 184, '图号：FD-00', 'tx', 'start', 46);
    s += txt(tbX + 28, tbY + 294, '项目：餐边柜 × 电视柜一体背景墙', 'tx', 'start', 46);
    s += txt(tbX + 1208, tbY + 294, '日期：2026-12-02', 'tx', 'start', 46);
    return svgWrap(sheetW, sheetH, 0, 0, s, 'overall');
  }

  window.WWDRAW = { overall, front, modView, section, top, doorDetail, sideDetail, drawerDetail, dimH, dimV };
})();
