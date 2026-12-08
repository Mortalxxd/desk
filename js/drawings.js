/* 2D CAD 图纸：正立面、分区立面、剖面、俯视（单位 mm） */
(function () {
  const W = WW.W, H = WW.H, P = WW.PARTS, C = WW.COLOR;
  const T = WW.T, BK = WW.BACK;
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
  /* 连续尺寸链：xs 为分段边界，labels 缺省按段长 */
  const chainH = (xs, y, labels, size = 52) => xs.slice(0, -1).map((x, i) => dimH(x, xs[i + 1], y, labels ? labels[i] : n(xs[i + 1] - x), size)).join('');
  const chainV = (x, ys, labels, size = 52) => ys.slice(0, -1).map((y, i) => dimV(x, y, ys[i + 1], labels ? labels[i] : n(Math.abs(ys[i + 1] - y)), size)).join('');
  const txtLines = (x, y, arr, cls = 'note-t', anchor = 'start', size = 46, lh = 1.3) => arr.map((t, i) => txt(x, y + i * size * lh, t, cls, anchor, size)).join('');
  /* 两列尺寸表：左项目、右数值 */
  function table(x, y, w, title, rows, opt = {}) {
    const rh = opt.rowH || 96, hh = opt.headH || 104, fs = opt.font || 46;
    const th = hh + rows.length * rh;
    let s = rect(x, y, w, th, '#fffdf8', 'class="outline"');
    s += rect(x, y, w, hh, '#f3ecdd');
    s += line(x, y + hh, x + w, y + hh, 'ln-dim');
    s += txt(x + 20, y + 68, title, 'title-t', 'start', 50);
    rows.forEach((r, i) => {
      const ry = y + hh + i * rh;
      if (i) s += line(x, ry, x + w, ry, 'tbl-ln');
      s += txt(x + 20, ry + rh * 0.66, r[0], 'note-t', 'start', fs - 4);
      s += txt(x + w - 20, ry + rh * 0.66, r[1], 'dim-t', 'end', fs);
    });
    return s;
  }
  /* 多列尺寸索引表 */
  function gridTable(x, y, w, colW, head, rows, opt = {}) {
    const rh = opt.rowH || 104, hh = opt.headH || 108, fs = opt.font || 46;
    const th = hh + rows.length * rh;
    let s = rect(x, y, w, th, '#fffdf8', 'class="outline"');
    s += rect(x, y, w, hh, '#f3ecdd');
    s += line(x, y + hh, x + w, y + hh, 'ln-dim');
    let cx = x;
    colW.slice(0, -1).forEach(cw => { cx += cw; s += line(cx, y, cx, y + th, 'tbl-ln'); });
    rows.forEach((r, i) => { if (i) s += line(x, y + hh + i * rh, x + w, y + hh + i * rh, 'tbl-ln'); });
    const put = (vals, ry, cls, fz) => {
      let px = x;
      vals.forEach((v, i) => { s += txt(px + 16, ry + rh * 0.66, v, cls, 'start', fz); px += colW[i]; });
    };
    put(head, y, 'title-t', fs);
    rows.forEach((r, i) => put(r, y + hh + i * rh, 'note-t', fs - 2));
    return s;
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

  /* 整体标注图：正立面 + 区段尺寸索引 + 图框 + 标题栏，适合直接存图打印 */
  function overall() {
    let s = frontBody(null);
    const bw = 2500, bh = 700, bx = W - bw, by = H + 420;
    // 区段尺寸索引表（左）
    s += txt(0, H + 340, '分区详细尺寸见图 3–7；剖面深度见图 8–9（单位 mm，比例 1:20）', 'note-t', 'start', 48);
    s += gridTable(0, by, 5100, [340, 300, 320, 620, 3520],
      ['区段', '宽', '高', '深（含门）', '分层 / 分格 / 内空 / 门板'],
      [
        ['A 左通高柜', '500', '2700', '355（体337+门18）', '层板 3 块 @1200/1700/2200；净高 1182/482/482/464；门 498×2698'],
        ['B 餐边柜', '2400', '2700', '355；底柜 500', '1000+580+300+820；上柜 3 格净 776、6 门 388；上翻 3 门 800；底柜 3 格净 776、4 门 400；右抽 4×800×250'],
        ['C 通高高柜×2', '900', '2700', '355（体337+门18）', '2 门 450；净宽 423；6 格净高 429；层板 5 块'],
        ['D 电视柜区', '2880', '2700', '355（体337+门18）', '250+280+1150+200+820；顶柜 3 格净 936、6 门 480；电视位净 1914×1114；6 抽 480×250；电视左门同柜体色'],
        ['E 最右柜', '1120', '2700', '355（体337+门18）', '顶柜 2 门 560、净格 533；底柜门 560；设备位净 533×1880']
      ], { rowH: 104, headH: 108, font: 44 });
    // 标题栏（右）
    s += rect(bx, by, bw, bh, '#fffdf8', 'class="outline"');
    s += line(bx, by + 130, bx + bw, by + 130, 'ln-dim');
    s += line(bx, by + 410, bx + bw, by + 410, 'ln-dim');
    s += line(bx + 1500, by + 130, bx + 1500, by + bh, 'ln-dim');
    s += line(bx, by + 560, bx + bw, by + 560, 'ln-dim');
    s += txt(bx + 40, by + 95, '一体柜（餐边柜 + 电视柜）', 'title-t', 'start', 72);
    s += txt(bx + 40, by + 235, '单位：mm　比例：1:20', 'note-t', 'start', 50);
    s += txt(bx + 40, by + 315, '柜体 18mm 双饰面板 / 柜门 18mm PET', 'note-t', 'start', 50);
    s += txt(bx + 40, by + 385, '背板 9mm 插槽板（入槽 8）', 'note-t', 'start', 50);
    s += txt(bx + 40, by + 480, '总宽 7800 × 总高 2700', 'note-t', 'start', 54);
    s += txt(bx + 40, by + 545, '深 355（含门） / B 底柜 500（含门）', 'note-t', 'start', 46);
    s += txt(bx + 1540, by + 235, '图号', 'note-t', 'start', 44);
    s += txt(bx + 1540, by + 315, 'JC-00', 'mod-key', 'start', 62);
    s += txt(bx + 1540, by + 480, '日期', 'note-t', 'start', 44);
    s += txt(bx + 1540, by + 545, '2026-12', 'note-t', 'start', 46);
    return svgWrap(W + 1500, H + 2000, -750, -750, s, 'overall');
  }

  const front = () => svgWrap(W + 1100, H + 1000, -650, -650, frontBody(null), 'front');

  /* 各分区详细尺寸数据：w=底宽链，top=上部分格净宽，vr=右侧高度链，
     v2=次级高度链，v2dims=单独净高，inside=图内净空标注（x 相对分段左） */
  const MDIM = {
    A: {
      w: [0, 500], wl: ['500'], top: [[18, 482, '内空 464']],
      vr: [0, 1200, 1700, 2200, 2700], vrl: ['1200', '500', '500', '500'], v2: null,
      rows: [
        ['外形（宽×高）', '500 × 2700'], ['深度', '355（柜体 337 + 门 18）'],
        ['门板', '498 × 2698（1 樘）'], ['内空', '464 × 2664'],
        ['层板', '3 块 @ 1200 / 1700 / 2200'], ['净高', '1182 / 482 / 482 / 464'],
        ['背板', '9mm 入槽 8']
      ],
      inside: [[250, 600, '净高 1182'], [250, 1455, '482'], [250, 1955, '482'], [250, 2450, '464']],
      notes: ['层板 18mm 活动层板（层板托）：下部净高 1182，上部三格净高 482 / 482 / 464', '门板 498×2698 = 洞口 500×2700 − 门缝 2；柜体深 337 + 门 18 = 355']
    },
    B: {
      w: [0, 400, 800, 1200, 1600, 2400], wl: ['400', '400', '400', '400', '800'], top: [[18, 794, '776'], [812, 1588, '776'], [1606, 2382, '776']],
      vr: [0, 1000, 1580, 1880, 2700], vrl: ['1000', '580', '300', '820'],
      v2: [0, 250, 500, 750, 1000], v2l: ['250', '250', '250', '250'],
      rows: [
        ['外形（宽×高）', '2400 × 2700'], ['分层高度', '1000 + 580 + 300 + 820'],
        ['上柜深', '355（柜体 337 + 门 18）'], ['上柜分格', '3 格净 776；门 6 × 388'],
        ['上柜内', '每格 2 层，净高 383'], ['上翻柜', '3 樘 800×300（门 798×298）'],
        ['上翻深', '280（柜体 262 + 门 18）'], ['底柜深', '500（柜体 482 + 门 18）'],
        ['底柜分格', '3 格净 776；门 4 × 400'], ['右抽屉', '4 只 800×250（盒 750×430×220）'],
        ['背板', '9mm 入槽 8']
      ],
      inside: [[406, 2260, '净776 / 383×2', 40], [1200, 2260, '净776 / 383×2', 40], [1994, 2260, '净776 / 383×2', 40],
        [406, 480, '净776', 40], [1200, 480, '净776', 40], [1994, 480, '净776', 40],
        [1200, 1290, '中空 580（无台面）', 42], [400, 1855, '800', 38], [1200, 1855, '800', 38], [2000, 1855, '800', 38]],
      notes: ['上柜 6 门 / 上翻 3 樘（顶部铰链向上开启，门 798×298）/ 底柜 4 门 + 右下 4 抽；中空 580 不设台面', '深度：上柜 355、上翻 280（较顶柜门面内退 75）、底柜 500；背板 9 入槽 8']
    },
    C: {
      w: [0, 450, 900], wl: ['450', '450'], top: [[18, 441, '423'], [459, 882, '423']],
      vr: [0, 2700], vrl: ['2700'], v2: null,
      v2cells: [[18, 447], [465, 894], [912, 1341], [1359, 1788], [1806, 2235], [2253, 2682]],
      rows: [
        ['外形（宽×高）', '900 × 2700'], ['深度', '355（柜体 337 + 门 18）'],
        ['门板', '2 樘 450 × 2698'], ['内空', '净宽 423 × 净高 2664'],
        ['分格', '6 格净高 429（层板 5 块）'], ['背板', '9mm 入槽 8']
      ],
      inside: [[230, 1350, '6 格 ×429', 40], [670, 1350, '6 格 ×429', 40]],
      notes: ['两柜各 450（门 448×2698）；内部 6 格均分，净高 429，活动层板 5 块', '柜体 337 + 门 18 = 355；背板 9 入槽 8']
    },
    D: {
      w: [0, 480, 960, 1440, 1920, 2400, 2880], wl: ['480', '480', '480', '480', '480', '480'],
      top: [[18, 954, '936'], [972, 1908, '936'], [1926, 2862, '936']],
      vr: [0, 250, 530, 1680, 1880, 2700], vrl: ['250', '280', '1150', '200', '820'],
      v2: null, v2dims: [[548, 1662, '1114']],
      rows: [
        ['外形（宽×高）', '2880 × 2700'], ['分层高度', '250 + 280 + 1150 + 200 + 820'],
        ['深度', '355（柜体 337 + 门 18）'], ['顶柜', '3 格净 936；门 6 × 480'],
        ['顶柜内', '每格 2 层，净高 383'], ['电视位', '净 1914 × 1114；电视 1882×1058'],
        ['两侧格', '左侧关柜门 465（柜体同色）；右侧开放格净 447（2 层板）'], ['上翻盖', '3 × 960×200（门 958×198）'],
        ['抽屉', '6 × 480×250（盒 434×280×160）'], ['台面', '25 厚，y 505–530，深 355'],
        ['背板', '9mm 入槽 8']
      ],
      inside: [[486, 2260, '净936 / 383×2', 40], [1440, 2260, '净936 / 383×2', 40], [2394, 2260, '净936 / 383×2', 40],
        [232, 1100, '净447', 38], [2648, 1100, '净447', 38],
        [1440, 1700, '电视位净 1914×1114', 42, 'in-tv'], [1440, 400, '中空 280 / 台面 25', 40]],
      notes: ['顶柜 6 门 / 上翻 3 樘 / 电视位净 1914×1114（电视 1882×1058，左右 16、上下 28）/ 下部 6 抽', '电视左侧关柜门为柜体同色（胡桃色），右侧为胡桃色开放格；其余门板/抽屉面为米白色', '深度：柜体 337 + 门 18 = 355；台面 25；抽屉盒 434×280×160，滑轨 300']
    },
    E: {
      w: [0, 560, 1120], wl: ['560', '560'], top: [[18, 551, '533'], [569, 1102, '533']],
      vr: [0, 1880, 2700], vrl: ['1880', '820'], v2: null, v2dims: [[0, 1863, '1863', 44], [1863, 1880, '17', 34]],
      rows: [
        ['外形（宽×高）', '1120 × 2700'], ['深度', '355（柜体 337 + 门 18）'],
        ['顶柜', '2 门 560；净格 533'], ['底柜', '左门 560；左格净 533'],
        ['设备位', '净 533 × 1880（右侧开放）'], ['空调', '340 × 405 × 1863，前凸约 200'],
        ['背板', '9mm 入槽 8']
      ],
      inside: [[284, 2260, '净533', 40], [836, 2260, '净533', 40], [284, 900, '净533×1880', 40], [836, 900, '设备位 533×1880', 40]],
      notes: ['顶柜 2 门 560；底柜左门 560，右下开放设备位（净 533×1880，顶部余 17）', '立式空调 340×405×1863，前凸约 200；深度 355（柜体 337 + 门 18）']
    }
  };

  function modView(k) {
    const m = WW.MODULES.find(x => x.k === k), D = MDIM[k];
    let s = frontBody([k]);
    // 外链：总宽、总高
    s += dimH(m.x, m.x + m.w, -120, n(m.w), 60);
    s += dimV(m.x - 90, S(m.h), S(0), n(m.h), 60);
    s += txt(m.x + m.w / 2, -205, m.name, 'mod-lbl', 'middle', 72);
    s += txt(m.x + m.w / 2, -295, m.k + ' 段　单位 mm　比例 1:20', 'mod-key', 'middle', 46);
    // 内链：上部分格净宽
    (D.top || []).forEach(([a, b, t]) => { s += dimH(m.x + a, m.x + b, -445, t, 46); });
    // 内链：底部宽度分格（门 / 抽屉）
    s += chainH(D.w.map(v => m.x + v), H + 175, D.wl, 46);
    // 内链：右侧高度分带
    s += chainV(m.x + m.w + 90, D.vr.map(v => S(v)), D.vrl, 50);
    // 次级高度链 / 净高
    if (D.v2) s += chainV(m.x + m.w + 235, D.v2.map(v => S(v)), D.v2l, 44);
    (D.v2cells || []).forEach(([a, b]) => { s += dimV(m.x + m.w + 235, S(b), S(a), n(b - a), 40); });
    (D.v2dims || []).forEach(([a, b, t, sz]) => { s += dimV(m.x + m.w + 235, S(b), S(a), t, sz || 44); });
    if (D.v2) s += txtLines(m.x + m.w + 268, S(520), ['右抽', '4×250'], 'note-t', 'start', 38, 1.15);
    // 图内净空标注
    (D.inside || []).forEach(([x, y, t, sz, cls]) => { s += txt(m.x + x, S(y), t, cls || 'in-t', 'middle', sz || 42); });
    // 尺寸表
    s += table(m.x + m.w + 430, -250, 1250, `${m.k} 段尺寸表（mm）`, D.rows, { font: 44 });
    // 图注
    s += txtLines(m.x, H + 285, D.notes, 'note-t', 'start', 44, 1.28);
    s += txt(m.x + m.w + 430 + 1250, H + 390, '单位 mm　比例 1:20', 'note-t', 'end', 40);
    if (k === 'B') {
      // 上翻柜上下分缝阴影，让 300 高上翻柜读成独立柜体
      s += rect(m.x, S(1880), m.w, 10, 'rgba(42,36,28,.34)');
      s += rect(m.x, S(1580) - 8, m.w, 8, 'rgba(42,36,28,.26)');
      P.filter(p => p.mod === 'B' && p.kind === 'flap').forEach(p => {
        s += txt(p.x + p.w / 2, S(p.y + p.h / 2) + 30, '↑', 'flap-arrow', 'middle', 120);
        s += `<circle cx="${n(p.x + 26)}" cy="${n(S(p.y + p.h) + 24)}" r="7" fill="#efe8da" stroke="#4a3826" stroke-width="3"/>`;
        s += `<circle cx="${n(p.x + p.w - 26)}" cy="${n(S(p.y + p.h) + 24)}" r="7" fill="#efe8da" stroke="#4a3826" stroke-width="3"/>`;
      });
    }
    const left = m.x - 260, right = m.x + m.w + 430 + 1250 + 120;
    return svgWrap(right - left, H + 430 + 600, left, -600, s, 'mod-' + k);
  }

  /* 侧剖面：x = 进深，y = 高度（屏幕坐标） */
  function section(which) {
    const deep = which === 'B' ? 500 : 355, h = 2700;
    const R = (x, y, w, hh, f, ex = '') => rect(x, h - y - hh, w, hh, f, ex);
    let s = R(0, 0, deep + 60, h, '#f7f3e9');
    s += R(-90, 0, 90, h, '#d8d3c7');
    for (let y = 0; y < h; y += 80) s += `<line x1="-90" y1="${h - y}" x2="0" y2="${h - y}" class="hatch"/>`;
    if (which === 'B') {
      /* 355 深顶柜（含门，1880–2700） */
      s += R(0, 1880, 337, 820, '#ece5d6');
      s += R(0, 1880, 337, 820, 'none', 'class="outline"');
      s += R(337, 1880, 18, 820, '#ddd5c5');
      s += R(0, 1880, 9, 820, '#d7d2c7');
      /* 280 深上翻柜（1580–1880）：较 355 顶柜前脸内退 57 */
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
      s += dimH(280, 355, -160, '75');
      s += dimH(355, 500, -160, '145');
      s += dimV(640, h - 1000, h, '1000') + dimV(640, h - 1580, h - 1000, '580') +
        dimV(640, h - 1880, h - 1580, '300') + dimV(640, h - 2700, h - 1880, '820');
      s += dimV(760, 0, h, '2700', 44);
      /* 深度成分链：柜体 + 门 18 */
      s += dimH(0, 482, h + 80, '482', 46) + dimH(482, 500, h + 80, '18', 38);
      s += dimH(0, 337, h + 165, '337', 46) + dimH(337, 355, h + 165, '18', 38);
      s += dimH(0, 262, h + 250, '262', 46) + dimH(262, 280, h + 250, '18', 38);
      s += txt(-20, h + 330, '深度链：底柜 482+18=500 ｜ 顶柜 337+18=355 ｜ 上翻柜 262+18=280', 'note-t', 'start', 44);
      s += txt(0, -390, '剖面 1-1　餐边柜 B', 'title-t', 'start', 72);
      s += txtLines(800, -330, ['上翻柜总深 280（柜体 262 + 门 18）', '顶柜总深 355（柜体 337 + 门 18），门面较上翻柜外凸 75', '底柜总深 500（柜体 482 + 门 18），较顶柜外凸 145', '背板 9 入槽 8；门板 18；上柜承托条 18×50'], 'note-t', 'start', 46, 1.35);
    } else {
      s += R(0, 530, 355, 1150, 'none', 'class="outline"');
      s += R(337, 530, 18, 1150, '#ddd5c5');
      s += R(62, 576, 45, 1058, '#23262b');
      s += R(0, 250, 355, 280, 'none', 'class="outline"');
      s += R(0, 250, 18, 280, '#4b3021');
      s += R(0, 0, 355, 250, 'none', 'class="outline"');
      s += R(337, 0, 18, 250, '#ddd5c5');
      s += R(0, 505, 355, 25, '#5f3f2b');
      s += R(0, 1680, 337, 200, '#ece5d6');
      s += R(0, 1680, 337, 200, 'none', 'class="outline"');
      s += R(337, 1680, 18, 200, '#6a472c');
      s += `<g transform="rotate(-70 355 ${h - 1880})">${rect(337, h - 1880, 18, 200, 'none', 'class="flap-open"')}</g>`;
      s += `<path d="M 355 ${h - 1880} A 200 200 0 0 0 543 ${h - 1812}" fill="none" class="cl" marker-end="url(#arw)"/>`;
      s += `<circle cx="355" cy="${h - 1880}" r="9" fill="#fffdf7" stroke="#8a5a33" stroke-width="4"/>`;
      s += dimH(0, 355, -160, '355（含门）');
      s += dimH(0, 337, -80, '337', 46) + dimH(337, 355, -80, '18', 38);
      s += dimV(640, h - 250, h, '250') + dimV(640, h - 530, h - 250, '280') +
        dimV(640, h - 1680, h - 530, '1150') + dimV(640, h - 1880, h - 1680, '200') + dimV(640, h - 2700, h - 1880, '820');
      s += dimV(760, h - 1662, h - 548, '1114', 44);
      s += dimV(395, 0, h, '2700', 44);
      s += dimV(-60, h - 530, h - 505, '25', 36);
      s += dimH(0, 337, h + 80, '337', 46) + dimH(337, 355, h + 80, '18', 38);
      s += txt(-20, h + 165, '深度链：柜体 337 + 门 18 = 355；台面 25（y 505–530）；电视位净深 337', 'note-t', 'start', 44);
      s += txt(0, -390, '剖面 2-2　电视柜 D', 'title-t', 'start', 72);
      s += txtLines(850, -330, ['电视占位 1882×1058，位净 1914×1114', '左右约 16、上下约 28', '柜体 337 + 门 18 = 355；抽屉盒 434×280×160', '台面 25；上翻盖 200；背板 9 入槽 8'], 'note-t', 'start', 46, 1.35);
    }
    return svgWrap(deep + 2450, h + 1050, -320, -500, s, 'section');
  }

  /* 俯视图（x = 宽，y = 进深，屏幕向下即向外） */
  function top() {
    let s = '';
    WW.MODULES.forEach(m => {
      s += rect(m.x, 0, m.w, m.d, '#f4efe4', 'class="outline"');
      s += rect(m.x, 0, m.w, BK, '#4b3021');
      s += rect(m.x, m.d - T, m.w, T, '#ddd5c5');
      s += txt(m.x + m.w / 2, -60, m.k, 'mod-key', 'middle', 58);
    });
    // B：底柜 500 深，上柜 355 深（虚线示意）
    s += rect(500, 0, 2400, 500, '#efe9dd', 'class="outline"');
    s += rect(500, 0, 2400, BK, '#4b3021');
    s += rect(500, 482, 2400, T, '#ddd5c5');
    s += line(500, 355, 2900, 355, 'cl');
    // 宽度链
    s += chainH([0, 500, 2900, 3800, 6680, 7800], 680, ['500', '2400', '900', '2880', '1120'], 52);
    s += dimH(0, 7800, 810, '7800', 56);
    // 深度链
    s += dimV(-150, 0, 355, '355', 46);
    s += dimV(-280, 0, 500, '500', 46);
    s += dimV(7960, 0, 355, '355', 46);
    s += dimV(2860, 355, 500, '145', 40);
    // 图内深度
    [[250, '355'], [3350, '355'], [5240, '355'], [7240, '355']].forEach(([x, t]) => { s += txt(x, 190, t, 'in-t', 'middle', 42); });
    s += txt(1700, 250, '500（底柜）', 'in-t', 'middle', 42);
    s += txt(1700, 400, '上柜 355 / 门 18 / 背 9', 'note-t', 'middle', 38);
    s += txt(0, 980, '俯视图　上侧为墙面，下侧为外沿；深度均为含柜门总深：B 底柜 500，其余 355；门 18、背板 9', 'note-t', 'start', 50);
    return svgWrap(8500, 1160, -340, -160, s, 'top');
  }

  /* 部件加工大样 */
  function doorDetail() {
    const w = 498, h = 2698;
    let s = rect(0, 0, w, h, '#ddd5c5', 'rx="2" class="outline"');
    [100, 600, 1100, 1600, 2100, 2596].forEach(y => {
      s += `<circle cx="22" cy="${h - y}" r="17.5" fill="none" class="hole"/>`;
      s += `<line x1="0" y1="${h - y}" x2="44" y2="${h - y}" class="cl"/>`;
      s += txt(60, h - y + 18, 'Ø35', 'note-t', 'start', 46);
    });
    s += dimV(-90, 0, h, '2698', 50) + dimH(0, w, h + 90, '498', 50);
    s += dimH(0, 22, h + 160, '22', 42);
    // 铰链中心链：自下 100 起，间距 500，顶 496
    s += chainV(600, [0, 102, 598, 1098, 1598, 2098, 2598, 2698], ['102', '496', '500', '500', '500', '500', '100'], 40);
    s += txtLines(0, -320, ['门板大样　498 × 2698 × 18', '6 只 Ø35 杯铰；杯孔距门边 22，孔深 12.5；铰链中心自下 100 起，间距 500（顶 496）', '门缝 2mm：成品 498 = 洞口 500 − 2；PET 门板四边封边'], 'note-t', 'start', 46, 1.35);
    return svgWrap(w + 2400, h + 620, -160, -400, s, 'part-door');
  }
  function sideDetail() {
    const w = 337, h = 2700;
    let s = rect(0, 0, w, h, '#e4e0d6', 'class="outline"');
    // 后沿背板插槽：槽深 8、槽宽 10
    s += rect(0, 0, 8, h, '#cbbf9f');
    s += line(8, 0, 8, h, 'ln-dim');
    for (let y = 100; y <= 2600; y += 32) {
      s += `<circle cx="37" cy="${h - y}" r="5" fill="#6a472c"/>`;
      s += `<circle cx="${w - 37}" cy="${h - y}" r="5" fill="#6a472c"/>`;
    }
    s += dimV(-80, 0, h, '2700', 50) + dimH(0, w, h + 80, '337', 50);
    s += dimH(0, 37, h + 150, '37', 40) + dimH(w - 37, w, h + 150, '37', 40);
    s += dimH(0, 8, h + 220, '8', 40);
    // 孔距 32 示例
    s += dimV(w + 90, h - 532, h - 500, '32', 34);
    s += txtLines(0, -300, ['侧板大样　337 × 2700 × 18', 'Ø5 双列系统孔：距前后边 37，孔距 32，自下 100 至 2596 共 79 孔/列', '后沿开 10×8mm 背板插槽（槽宽 10、槽深 8）'], 'note-t', 'start', 46, 1.35);
    return svgWrap(w + 1750, h + 720, -160, -380, s, 'part-side');
  }
  function drawerDetail() {
    let s = '';
    const wall = 18;
    // B 区：750×430×220，18mm 托底
    const bx = 80, by = 150, bw = 750, bhh = 220;
    s += rect(bx, by, bw, bhh, '#f2ecdf', 'class="outline"');
    s += rect(bx, by, wall, bhh, '#c9b28f', 'class="outline"');
    s += rect(bx + bw - wall, by, wall, bhh, '#c9b28f', 'class="outline"');
    s += rect(bx, by + bhh - wall, bw, wall, '#d2bd97', 'class="outline"');
    s += dimH(bx, bx + bw, by - 55, '盒宽 750（内空 714）', 42);
    s += dimV(bx - 70, by, by + bhh, '220', 44);
    s += dimH(bx, bx + wall, by + bhh + 60, '18', 36);
    // D 区：434×280×160，9mm 底板入槽
    const dx = 1050, dy = 210, dw = 434, dh = 160;
    s += rect(dx, dy, dw, dh, '#f2ecdf', 'class="outline"');
    s += rect(dx, dy, wall, dh, '#c9b28f', 'class="outline"');
    s += rect(dx + dw - wall, dy, wall, dh, '#c9b28f', 'class="outline"');
    s += rect(dx, dy + dh - 9, dw, 9, '#d2bd97', 'class="outline"');
    s += dimH(dx, dx + dw, dy - 55, '盒宽 434（内空 398）', 42);
    s += dimV(dx - 70, dy, dy + dh, '160', 44);
    s += dimH(dx, dx + dw, dy + dh + 55, '底板 9 入槽 8', 38);
    s += txtLines(80, 500, ['B 区 4 只：盒 750×430×220，面板 800×250，18mm 托底，滑轨 450', 'D 区 6 只：盒 434×280×160，面板 480×250，9mm 底板入槽 8，滑轨 300', '盒体 18mm 同色板；面板尺寸 = 洞口 − 2（门缝 2）'], 'note-t', 'start', 44, 1.35);
    return svgWrap(1900, 760, -120, -110, s, 'part-drawer');
  }
  window.WWDRAW = { overall, front, modView, section, top, doorDetail, sideDetail, drawerDetail, dimH, dimV };
})();
