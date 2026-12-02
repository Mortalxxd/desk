/* 2D CAD 图纸：正立面、分区立面、剖面、俯视（单位 mm） */
(function () {
  const W = WW.W, H = WW.H, P = WW.PARTS, C = WW.COLOR;
  const n = v => Math.round(v);
  const S = y => H - y; // 模型高度 -> SVG 屏幕 y
  const rect = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
  const line = (x1, y1, x2, y2, cls = 'ln') => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" class="${cls}"/>`;
  const txt = (x, y, t, cls = 'tx', anchor = 'start', size = 56) => `<text x="${n(x)}" y="${n(y)}" class="${cls}" text-anchor="${anchor}" font-size="${size}">${t}</text>`;
  const fill = p => p.col === C.walnut ? '#7a5638' : p.col === C.walnutLight ? '#96704f' : p.col === C.niche ? '#4a3324' : p.col === C.tv ? '#23262b' : '#c3c6bf';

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
    P.filter(p => p.kind === 'back' && (!modKeys || modKeys.includes(p.mod))).forEach(p => { s += rect(p.x, S(p.y + p.h), p.w, p.h, '#5a3d2a', 'class="back-fill"'); });
    P.filter(p => p.kind === 'counter' && (!modKeys || modKeys.includes(p.mod))).forEach(p => {
      s += rect(p.x, S(p.y + p.h), p.w, p.h, '#6e4b33');
      s += rect(p.x, S(p.y + p.h), p.w, 6, '#a9825e');
    });
    P.filter(p => p.kind === 'tv' && (!modKeys || modKeys.includes(p.mod))).forEach(p => { s += rect(p.x, S(p.y + p.h), p.w, p.h, '#1f2226', 'rx="6"'); });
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
      </defs>${content}</svg>`;
  }

  const front = () => svgWrap(W + 1100, H + 800, -650, -650, frontBody(null), 'front');

  function modView(k) {
    const m = WW.MODULES.find(x => x.k === k);
    const padX = 220, padY = 320;
    let s = frontBody([k]);
    s += dimH(m.x, m.x + m.w, -120, n(m.w));
    s += dimV(m.x - 80, S(m.h), S(0), n(m.h));
    s += txt(m.x + m.w / 2, -180, m.name, 'mod-lbl', 'middle', 72);
    s += txt(m.x + m.w / 2, -278, m.k, 'mod-key', 'middle', 54);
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
      s += R(0, 1880, 350, 820, 'none', 'class="outline"');
      s += R(332, 1880, 18, 820, '#c3c6bf');
      s += R(0, 1880, 9, 820, '#d7d2c7');
      s += R(0, 1580, 250, 300, 'none', 'class="outline"');
      s += R(232, 1580, 18, 300, '#7a5638');
      s += R(0, 1555, 500, 25, '#6e4b33');
      s += R(0, 1000, 500, 555, 'none', 'class="outline"');
      s += R(0, 1000, 9, 555, '#5a3d2a');
      s += R(0, 0, 500, 1000, 'none', 'class="outline"');
      s += R(482, 0, 18, 1000, '#c3c6bf');
      s += R(0, 0, 9, 1000, '#d7d2c7');
      s += R(0, 1000, 500, 18, '#c3c6bf');
      s += R(0, 0, 500, 18, '#c3c6bf');
      s += dimH(0, 350, -160, '350');
      s += dimH(350, 500, -160, '150');
      s += dimH(0, 500, -270, '500 底柜最深');
      s += dimV(640, h - 1000, h, '1000') + dimV(640, h - 1580, h - 1000, '580') +
        dimV(640, h - 1880, h - 1580, '300') + dimV(640, h - 2700, h - 1880, '820');
      s += txt(170, -350, '剖面 1-1　餐边柜 B', 'title-t', 'middle', 76);
      s += txt(360, 1100, '上翻柜内退', 'note-t', 'start', 52);
      s += txt(360, 1180, '（深 250）', 'note-t', 'start', 52);
    } else {
      s += R(0, 530, 350, 1150, 'none', 'class="outline"');
      s += R(332, 530, 18, 1150, '#c3c6bf');
      s += R(62, 576, 45, 1058, '#23262b');
      s += R(0, 250, 350, 280, 'none', 'class="outline"');
      s += R(0, 250, 9, 280, '#5a3d2a');
      s += R(0, 0, 350, 250, 'none', 'class="outline"');
      s += R(332, 0, 18, 250, '#c3c6bf');
      s += R(0, 505, 350, 25, '#6e4b33');
      s += R(0, 1680, 350, 200, 'none', 'class="outline"');
      s += R(332, 1680, 18, 200, '#7a5638');
      s += dimH(0, 350, -160, '350');
      s += dimV(640, h - 250, h, '250') + dimV(640, h - 530, h - 250, '280') +
        dimV(640, h - 1680, h - 530, '1150') + dimV(640, h - 1880, h - 1680, '200') + dimV(640, h - 2700, h - 1880, '820');
      s += txt(170, -350, '剖面 2-2　电视柜 D', 'title-t', 'middle', 76);
      s += txt(420, 1150, '电视占位 1882×1058', 'note-t', 'start', 52);
      s += txt(420, 1230, '距侧边约 34 / 上下 46', 'note-t', 'start', 52);
    }
    return svgWrap(deep + 760, h + 700, -300, -450, s, 'section');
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
    let s = rect(0, 0, w, h, '#c3c6bf', 'rx="2" class="outline"');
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
      s += `<circle cx="37" cy="${h - y}" r="5" fill="#7a5638"/>`;
      s += `<circle cx="${w - 37}" cy="${h - y}" r="5" fill="#7a5638"/>`;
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
  window.WWDRAW = { front, modView, section, top, doorDetail, sideDetail, drawerDetail, dimH, dimV };
})();
