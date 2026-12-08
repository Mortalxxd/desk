/* 一体柜几何模型（单位 mm）坐标：x 向右，y 向上，z 由背板 0 向前 */
(function () {
  const T = 18, BACK = 9, CT = 25, GAP = 2, GROOVE = 8;
  const COLOR = {
    grey: '#e9e3d5', greyDark: '#d8d1c1', walnut: '#5f3f2b', walnutLight: '#7a5439',
    interior: '#e4e0d6', backGrey: '#d7d2c7', niche: '#4a3324', tv: '#1b1d21', steel: '#8e9399',
    appliance: '#b4b7b3'
  };
  const PARTS = [];
  let seq = 0;
  function add(p) {
    p.id = ++seq;
    p.col = p.col || (p.mat === 'walnut' ? COLOR.walnut : COLOR.interior);
    PARTS.push(p);
  }
  // side panel
  function side(ref, name, mod, x, y, z, h, d, col, note) {
    add({ ref, name, mod, x, y, z, w: T, h, d, mat: '18', col, edge: '前边', note, kind: 'panel', ex: [x < 3900 ? -1 : 1, 0, 0] });
  }
  function horiz(ref, name, mod, x, y, z, w, d, mat, col, edge, note) {
    add({ ref, name, mod, x, y, z, w, h: T, d, mat: mat || '18', col, edge: edge || '前边', note, kind: 'panel', ex: [0, y < 1350 ? -1 : 1, 0] });
  }
  function back(ref, name, mod, x, y, z, w, h, col) {
    // 9mm 插槽背板：四周入槽 8mm，成品尺寸 = 内空 + 2×8
    add({ ref, name, mod, x: x - GROOVE, y: y - GROOVE, z, w: w + 2 * GROOVE, h: h + 2 * GROOVE, d: BACK, mat: '9', col: col || COLOR.backGrey, edge: '无', note: '9mm 插槽背板，四周入槽 8mm（槽宽 10、槽深 8）', kind: 'back', ex: [0, 0, -1] });
  }
  function shelf(ref, name, mod, x, y, z, w, d, col, note) {
    add({ ref, name, mod, x, y, z, w, h: T, d, mat: '18', col, edge: '前边', note: note || '活动层板，层板托', kind: 'shelf', ex: [0, 0.55, 0.45] });
  }
  function front(ref, name, mod, x, y, z, w, h, col, note, kind) {
    add({
      ref, name, mod, x: x + GAP / 2, y: y + GAP / 2, z, w: w - GAP, h: h - GAP, d: T, mat: '18',
      col, edge: '四边', note: note || '', kind: kind || 'door',
      ex: kind === 'flap' ? [0, 1.1, 0.7] : [0, 0, 1.4]
    });
  }
  function part(ref, name, mod, x, y, z, w, h, d, mat, col, edge, note, kind, ex) {
    add({ ref, name, mod, x, y, z, w, h, d, mat, col, edge, note, kind: kind || 'part', ex: ex || [0, 0, 1] });
  }

  /* 立式空调外形件：局部坐标以底面中心为原点，y 向上、z 向前，尺寸单位 mm。
     shape 'oct' = 八棱柱（前后为平面），'box' = 平板件；x/z 均为中心偏移，y 为底边高度。 */
  function acDetail(p) {
    const w = p.w, d = p.d, face = (d / 2) * Math.cos(Math.PI / 8);
    return [
      // 底座与机身
      { shape: 'oct', x: 0, y: 0, z: 0, w: w * 0.94, h: 96, d: d * 0.94, color: '#a8a6a0', metalness: 0.25, roughness: 0.7 },
      { shape: 'oct', x: 0, y: 88, z: 0, w: w, h: 1712, d: d, color: '#464a50', metalness: 0.55, roughness: 0.42 },
      // 顶部金属收口
      { shape: 'oct', x: 0, y: 1798, z: 0, w: w - 6, h: 34, d: d - 6, color: '#7b7f86', metalness: 0.82, roughness: 0.28 },
      { shape: 'oct', x: 0, y: 1830, z: 0, w: w - 26, h: 33, d: d - 28, color: '#8d9198', metalness: 0.7, roughness: 0.34 },
      // 底部蓝色氛围环
      { shape: 'oct', x: 0, y: 286, z: 0, w: w + 7, h: 10, d: d + 7, color: '#3f9fff', emissive: '#2f8dff', emissiveIntensity: 1.2, metalness: 0.2, roughness: 0.3 },
      // 正面黑色出风带 + 银色立柱
      { shape: 'box', x: 0, y: 322, z: face - 3, w: 118, h: 1336, d: 10, color: '#101216', metalness: 0.35, roughness: 0.45 },
      { shape: 'box', x: -62, y: 322, z: face - 3, w: 8, h: 1336, d: 8, color: '#b6bbc2', metalness: 0.9, roughness: 0.2 },
      { shape: 'box', x: 62, y: 322, z: face - 3, w: 8, h: 1336, d: 8, color: '#b6bbc2', metalness: 0.9, roughness: 0.2 },
      // 出风格栅
      ...[-36, -12, 12, 36].map(x => ({ shape: 'box', x, y: 400, z: face + 2, w: 3, h: 1150, d: 4, color: '#262a31', metalness: 0.4, roughness: 0.5 })),
      // 显示屏（深色边框 + 冷白屏）与顶部传感器
      { shape: 'box', x: 0, y: 1436, z: face + 2, w: 76, h: 112, d: 5, color: '#0e1116', metalness: 0.4, roughness: 0.4 },
      { shape: 'box', x: 0, y: 1448, z: face + 4, w: 58, h: 88, d: 3, color: '#cfe4ef', emissive: '#b9dcef', emissiveIntensity: 0.85, metalness: 0.1, roughness: 0.2 },
      { shape: 'box', x: 0, y: 1838, z: face - 14, w: 20, h: 8, d: 18, color: '#24272c', metalness: 0.5, roughness: 0.4 }
    ];
  }

  /* ---------------- A 左通高柜 500×2700×355（含门） ---------------- */
  (function A() {
    const x0 = 0, W = 500, H = 2700, D = 355, z0 = 0, cd = D - T, x1 = x0 + W, ix = x0 + T, iw = W - 2 * T;
    side('A-01', '左通高柜-左侧板', 'A', x0, 0, z0, H, cd, COLOR.interior);
    side('A-02', '左通高柜-右侧板', 'A', x1 - T, 0, z0, H, cd, COLOR.interior);
    horiz('A-03', '左通高柜-顶板', 'A', ix, H - T, z0, iw, cd);
    horiz('A-04', '左通高柜-底板', 'A', ix, 0, z0, iw, cd);
    back('A-05', '左通高柜-背板', 'A', ix, T, z0, iw, H - 2 * T);
    [1200, 1700, 2200].forEach((y, i) => shelf('A-06', `左通高柜-层板${i + 1}`, 'A', ix, y, z0 + BACK, iw, cd - BACK - 2, COLOR.interior, i === 0 ? '固定层板，距地 1200' : '活动层板'));
    front('A-D1', '左通高柜-通高门', 'A', x0, 0, cd, W, H, COLOR.grey, '单门，6 只杯铰', 'door');
  })();

  /* ---------------- B 餐边柜 2400 宽 ---------------- */
  (function B() {
    const x0 = 500, W = 2400, x1 = x0 + W;
    // 上柜 1880-2700，深 355（含门）
    const D1 = 355, cd1 = D1 - T, iw1 = W - 2 * T;
    side('B-01', '餐边柜上柜-左侧板', 'B', x0, 1880, 0, 820, cd1, COLOR.interior);
    side('B-02', '餐边柜上柜-右侧板', 'B', x1 - T, 1880, 0, 820, cd1, COLOR.interior);
    horiz('B-03', '餐边柜上柜-顶板', 'B', x0 + T, 2700 - T, 0, iw1, cd1);
    horiz('B-04', '餐边柜上柜-底板', 'B', x0 + T, 1880, 0, iw1, cd1);
    back('B-05', '餐边柜上柜-背板', 'B', x0 + T, 1898, 0, iw1, 784);
    const bayW = (iw1 - 2 * T) / 3;
    [1, 2].forEach(i => side('B-06', `餐边柜上柜-竖隔板${i}`, 'B', x0 + T + i * bayW, 1880 + T, 0, 820 - 2 * T, cd1, COLOR.interior));
    for (let i = 0; i < 3; i++) {
      const bx = x0 + T + i * (bayW + T);
      shelf('B-07', `餐边柜上柜-层板${i + 1}`, 'B', bx, 1880 + (820 - T) / 2, BACK, bayW, cd1 - BACK - 4, COLOR.interior);
      for (let j = 0; j < 2; j++) front('B-D' + (i * 2 + j + 1), `餐边柜上柜-门${i * 2 + j + 1}`, 'B', bx + j * (bayW / 2), 1880, cd1, bayW / 2, 820, COLOR.grey, '3 组对开门，单门约 400');
    }
    // 上翻柜 1580-1880，深 280（355 顶柜门面内退 75）
    const D2 = 280, cd2 = D2 - T;
    side('B-08', '餐边柜上翻柜-左侧板', 'B', x0, 1580, 0, 300, cd2, COLOR.interior);
    side('B-09', '餐边柜上翻柜-右侧板', 'B', x1 - T, 1580, 0, 300, cd2, COLOR.interior);
    horiz('B-10', '餐边柜上翻柜-顶板', 'B', x0 + T, 1880 - T, 0, iw1, cd2);
    horiz('B-11', '餐边柜上翻柜-底板', 'B', x0 + T, 1580, 0, iw1, cd2);
    back('B-12', '餐边柜上翻柜-背板', 'B', x0 + T, 1598, 0, iw1, 264);
    [1, 2].forEach(i => side('B-13', `餐边柜上翻柜-竖隔板${i}`, 'B', x0 + T + i * bayW, 1598, 0, 264, cd2, COLOR.interior));
    for (let i = 0; i < 3; i++) front('B-D' + (7 + i), `餐边柜上翻门${i + 1}`, 'B', x0 + i * 800, 1580, cd2, 800, 300, COLOR.walnut, '上翻门，胡桃色，顶部铰链向上开启，门面相对 355 顶柜门面内退 75', 'flap');
    // 中空 1000-1580，不设台面/层板
    part('B-14', '餐边柜-中空背板', 'B', x0 + T, 1000, 0, W - 2 * T, 580, 18, '18', COLOR.walnut, '无', '18mm 结构背板，2400 长跨抗剪、校正柜体', 'back', [0, 0, -1]);
    // 上柜承托条：18×50，膨胀螺栓固定墙体，上翻柜与顶柜坐落其上
    horiz('B-15', '餐边柜-上柜承托条', 'B', x0 + T, 1580 - T, 0, W - 2 * T, 50, '18', COLOR.interior, '无', '18×50 承托条，@600 膨胀螺栓固定墙体');
    // 底柜 0-1000，深 500（含门）
    const D3 = 500, cd3 = D3 - T, iw3 = W - 2 * T;
    side('B-16', '餐边柜底柜-左侧板', 'B', x0, 0, 0, 1000, cd3, COLOR.interior);
    side('B-17', '餐边柜底柜-右侧板', 'B', x1 - T, 0, 0, 1000, cd3, COLOR.interior);
    horiz('B-18', '餐边柜底柜-顶板', 'B', x0 + T, 1000 - T, 0, iw3, cd3);
    horiz('B-19', '餐边柜底柜-底板', 'B', x0 + T, 0, 0, iw3, cd3);
    back('B-20', '餐边柜底柜-背板', 'B', x0 + T, T, 0, iw3, 964);
    const lb = (iw3 - 2 * T) / 3;
    [1, 2].forEach(i => side('B-21', `餐边柜底柜-竖隔板${i}`, 'B', x0 + T + i * lb, T, 0, 964, cd3, COLOR.interior));
    for (let i = 0; i < 4; i++) front('B-D' + (10 + i), `餐边柜底柜-门${i + 1}`, 'B', x0 + i * 400, 0, cd3, 400, 1000, COLOR.grey, '左侧 4 门，每 2 门对开');
    for (let i = 0; i < 4; i++) {
      const dh = 1000 / 4;
      front('B-D' + (14 + i), `餐边柜-抽屉面${i + 1}`, 'B', x0 + 1600, i * dh, cd3, 800, dh, COLOR.grey, '右下角 4 只大抽屉，等高 250', 'drawer');
    }
  })();

  /* ---------------- C 通高高柜×2 900×2700×355（含门） ---------------- */
  (function C() {
    const x0 = 2900, W = 900, H = 2700, D = 355, cd = D - T, iw = W - 2 * T;
    side('C-01', '通高高柜-左侧板', 'C', x0, 0, 0, H, cd, COLOR.interior);
    side('C-02', '通高高柜-右侧板', 'C', x0 + W - T, 0, 0, H, cd, COLOR.interior);
    horiz('C-03', '通高高柜-顶板', 'C', x0 + T, H - T, 0, iw, cd);
    horiz('C-04', '通高高柜-底板', 'C', x0 + T, 0, 0, iw, cd);
    back('C-05', '通高高柜-背板', 'C', x0 + T, T, 0, iw, H - 2 * T);
    side('C-06', '通高高柜-中竖隔板', 'C', x0 + W / 2 - T / 2, T, 0, H - 2 * T, cd, COLOR.interior, '双柜各宽 450');
    const bayW = (iw - T) / 2;
    for (let b = 0; b < 2; b++) {
      const bx = x0 + T + b * (bayW + T);
      for (let i = 0; i < 5; i++) shelf('C-07', `通高高柜-层板${b * 5 + i + 1}`, 'C', bx, T + (i + 1) * ((H - 2 * T - 5 * T) / 6 + T), BACK, bayW, cd - BACK - 4, COLOR.interior, '内部 6 格均分');
    }
    for (let i = 0; i < 2; i++) front('C-D' + (i + 1), `通高高柜-门${i + 1}`, 'C', x0 + i * 450, 0, cd, 450, H, COLOR.grey, '通高门，各 6 只杯铰');
  })();

  /* ---------------- D 电视柜区 2880×2700 ---------------- */
  (function D() {
    const x0 = 3800, W = 2880, H = 2700, D0 = 355, cd = D0 - T, iw = W - 2 * T;
    // 顶柜 1880-2700
    side('D-01', '电视柜顶柜-左侧板', 'D', x0, 1880, 0, 820, cd, COLOR.interior);
    side('D-02', '电视柜顶柜-右侧板', 'D', x0 + W - T, 1880, 0, 820, cd, COLOR.interior);
    horiz('D-03', '电视柜顶柜-顶板', 'D', x0 + T, 2700 - T, 0, iw, cd);
    horiz('D-04', '电视柜顶柜-底板', 'D', x0 + T, 1880, 0, iw, cd);
    back('D-05', '电视柜顶柜-背板', 'D', x0 + T, 1898, 0, iw, 784);
    const tb = (iw - 2 * T) / 3;
    [1, 2].forEach(i => side('D-06', `电视柜顶柜-竖隔板${i}`, 'D', x0 + T + i * tb, 1898, 0, 784, cd, COLOR.interior));
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) front('D-D' + (i * 2 + j + 1), `电视柜顶柜-门${i * 2 + j + 1}`, 'D', x0 + i * 960 + j * 480, 1880, cd, 480, 820, COLOR.grey, '单门宽约 480');
    }
    // 上翻盖 1680-1880
    side('D-07', '电视柜上翻盖-左侧板', 'D', x0, 1680, 0, 200, cd, COLOR.interior);
    side('D-08', '电视柜上翻盖-右侧板', 'D', x0 + W - T, 1680, 0, 200, cd, COLOR.interior);
    horiz('D-09', '电视柜上翻盖-顶板', 'D', x0 + T, 1880 - T, 0, iw, cd);
    horiz('D-10', '电视柜上翻盖-底板', 'D', x0 + T, 1680, 0, iw, cd);
    back('D-11', '电视柜上翻盖-背板', 'D', x0 + T, 1698, 0, iw, 164);
    [1, 2].forEach(i => side('D-12', `电视柜上翻盖-竖隔板${i}`, 'D', x0 + T + i * tb, 1698, 0, 164, cd, COLOR.interior));
    for (let i = 0; i < 3; i++) front('D-D' + (7 + i), `电视柜上翻盖${i + 1}`, 'D', x0 + i * 960, 1680, cd, 960, 200, COLOR.walnut, '上翻盖，胡桃色', 'flap');
    // 电视中段 530-1680
    const tvY = 530, tvH = 1150;
    side('D-13', '电视区-左侧板', 'D', x0, tvY, 0, tvH, cd, COLOR.interior);
    side('D-14', '电视区-右侧板', 'D', x0 + W - T, tvY, 0, tvH, cd, COLOR.interior);
    horiz('D-15', '电视区-顶板', 'D', x0 + T, tvY + tvH - T, 0, iw, cd);
    horiz('D-16', '电视区-底板', 'D', x0 + T, tvY, 0, iw, cd);
    side('D-17', '电视区-左竖隔板', 'D', x0 + 465, tvY + T, 0, tvH - 2 * T, cd, COLOR.interior);
    side('D-18', '电视区-右竖隔板', 'D', x0 + W - 465 - T, tvY + T, 0, tvH - 2 * T, cd, COLOR.interior);
    part('D-19', '电视区-电视背板', 'D', x0 + 465 + T, tvY + T, 0, W - 2 * (465 + T), tvH - 2 * T, BACK, '9', COLOR.niche, '无', '胡桃色电视背板', 'back', [0, 0, -1]);
    // 电视位左右格子背板（左侧关柜、右侧开放格），补齐后不再直接见墙
    part('D-29', '电视区-左侧柜背板', 'D', x0 + T, tvY + T, 0, 465 - T, tvH - 2 * T, BACK, '9', COLOR.walnut, '无', '左侧关柜背板，胡桃色', 'back', [0, 0, -1]);
    part('D-30', '电视区-右侧开放格背板', 'D', x0 + W - 465, tvY + T, 0, 465 - T, tvH - 2 * T, BACK, '9', COLOR.walnut, '无', '右侧开放格背板，胡桃色', 'back', [0, 0, -1]);
    // 左侧关柜（门），右侧开放格（2 层板）
    const sideBay = 465 - T;
    for (let i = 0; i < 2; i++) shelf('D-20', `电视区右侧开放格-层板${i + 1}`, 'D', x0 + W - 465, tvY + T + (i + 1) * ((tvH - 2 * T - 2 * T) / 3 + T), BACK, sideBay, cd - BACK - 4, COLOR.walnutLight, '右侧开放格，胡桃色');
    for (let i = 0; i < 2; i++) shelf('D-31', `电视区左侧关柜-层板${i + 1}`, 'D', x0 + T, tvY + T + (i + 1) * ((tvH - 2 * T - 2 * T) / 3 + T), BACK, sideBay, cd - BACK - 4, COLOR.walnutLight, '左侧关柜加层板，与右侧对称');
    front('D-D10', '电视区-左侧柜门', 'D', x0, tvY, cd, 465, tvH, COLOR.walnut, '左侧关闭柜门，与柜体同色（胡桃色）');
    // 顶柜 820 高每格加一块层板，均分上下两层
    for (let i = 0; i < 3; i++) {
      const bx = x0 + T + i * (tb + T);
      shelf('D-32', `电视柜顶柜-层板${i + 1}`, 'D', bx, 1898 + (784 - T) / 2, BACK, tb, cd - BACK - 4, COLOR.interior, '顶柜内加层板，均分上下两层');
    }
    // 电视占位 85"
    part('D-TV', '电视占位 85吋', 'D', x0 + 465 + T + ((W - 2 * (465 + T)) - 1882) / 2, tvY + (tvH - 1058) / 2, 70, 1882, 1058, 45, 'tv', COLOR.tv, '无', '85吋 16:9 约 1882×1058，实际以型号复核', 'tv', [0, 0, 1.6]);
    // 中空 250-530
    part('D-21', '电视柜-中空背板', 'D', x0 + T, 250, 0, iw, 255, 18, '18', COLOR.walnut, '无', '18mm 结构背板，2880 长跨抗剪、校正柜体', 'back', [0, 0, -1]);
    part('D-22', '电视柜-中空台面', 'D', x0, 505, 0, W, CT, 355, '25', COLOR.walnut, '前边+两端', '胡桃色台面，与柜门齐平（总深 355）', 'counter', [0, 0.8, 0.4]);
    // 抽屉段 0-250
    side('D-23', '电视柜抽屉段-左侧板', 'D', x0, 0, 0, 250, cd, COLOR.interior);
    side('D-24', '电视柜抽屉段-右侧板', 'D', x0 + W - T, 0, 0, 250, cd, COLOR.interior);
    horiz('D-25', '电视柜抽屉段-顶板', 'D', x0 + T, 250 - T, 0, iw, cd);
    horiz('D-26', '电视柜抽屉段-底板', 'D', x0 + T, 0, 0, iw, cd);
    back('D-27', '电视柜抽屉段-背板', 'D', x0 + T, T, 0, iw, 214);

    for (let i = 1; i < 6; i++) side('D-28', `电视柜抽屉段-竖隔板${i}`, 'D', x0 + T + i * ((iw - 5 * T) / 6 + T), T, 0, 214, cd, COLOR.interior);
    for (let i = 0; i < 6; i++) front('D-D' + (11 + i), `电视柜-抽屉面${i + 1}`, 'D', x0 + i * 480, 0, cd, 480, 250, COLOR.grey, '6 只抽屉均分，单只约 480', 'drawer');
  })();

  /* ---------------- E 最右柜 1120×2700×355（含门） ---------------- */
  (function E() {
    const x0 = 6680, W = 1120, H = 2700, D = 355, cd = D - T, iw = W - 2 * T;
    // 顶柜 1880-2700
    side('E-01', '最右柜顶柜-左侧板', 'E', x0, 1880, 0, 820, cd, COLOR.interior);
    side('E-02', '最右柜顶柜-右侧板', 'E', x0 + W - T, 1880, 0, 820, cd, COLOR.interior);
    horiz('E-03', '最右柜顶柜-顶板', 'E', x0 + T, 2700 - T, 0, iw, cd);
    horiz('E-04', '最右柜顶柜-底板', 'E', x0 + T, 1880, 0, iw, cd);
    back('E-05', '最右柜顶柜-背板', 'E', x0 + T, 1898, 0, iw, 784);
    side('E-06', '最右柜顶柜-中竖隔板', 'E', x0 + W / 2 - T / 2, 1898, 0, 784, cd, COLOR.interior);
    for (let i = 0; i < 2; i++) front('E-D' + (i + 1), `最右柜顶柜-门${i + 1}`, 'E', x0 + i * 560, 1880, cd, 560, 820, COLOR.grey, '单门宽约 560');
    // 底柜 0-1880
    side('E-07', '最右柜底柜-左侧板', 'E', x0, 0, 0, 1880, cd, COLOR.interior);
    side('E-08', '最右柜底柜-右侧板', 'E', x0 + W - T, 0, 0, 1880, cd, COLOR.interior);
    horiz('E-09', '最右柜底柜-顶板', 'E', x0 + T, 1880 - T, 0, 551, cd, '18', COLOR.interior, '前边', '仅左半，右侧空调位不设顶板，净高 1880');
    horiz('E-10', '最右柜底柜-底板', 'E', x0 + T, 0, 0, 551, cd, '18', COLOR.interior, '前边', '仅左半，右侧空调位落地不设底板');
    back('E-11', '最右柜底柜-背板', 'E', x0 + T, T, 0, iw, 1844);
    side('E-12', '最右柜底柜-中竖隔板', 'E', x0 + W / 2 - T / 2, T, 0, 1844, cd, COLOR.interior);
    // 右下柜门取消，改为开放设备位：小米自然风 Pro 立式空调，约一半深度凸出柜门
    front('E-D3', '最右柜底柜-门1', 'E', x0, 0, cd, 560, 1880, COLOR.grey, '左侧门，右半为空调设备位');
    part('E-AC', '小米自然风 Pro 立式空调', 'E', x0 + W / 2 + T / 2 + (533 - 340) / 2, 0, 147, 340, 1863, 405, 'appliance', COLOR.appliance, '无', '340×405×1863，前凸约 202mm；设备位净宽 533，顶部留 17mm', 'appliance', [0, 0, 1.2]);
  })();

  /* 颜色口径：柜体 / 背板 / 层板 / 电视背板统一深胡桃；门板与抽屉面米白，
     例外：D 区电视左侧关柜门为柜体同色（胡桃） */
  const UNIFY = {};
  UNIFY[COLOR.interior] = COLOR.walnut;
  UNIFY[COLOR.backGrey] = COLOR.walnut;
  UNIFY[COLOR.walnutLight] = COLOR.walnut;
  UNIFY[COLOR.niche] = COLOR.walnut;
  PARTS.forEach(p => { if (UNIFY[p.col]) p.col = UNIFY[p.col]; });

  window.WW = {
    T, BACK, CT, GAP, GROOVE, COLOR, PARTS, acDetail,
    W: 7800, H: 2700, DMAX: 500,
    MODULES: [
      { k: 'A', name: '左通高柜', x: 0, w: 500, h: 2700, d: 355 },
      { k: 'B', name: '餐边柜', x: 500, w: 2400, h: 2700, d: 500 },
      { k: 'C', name: '通高高柜×2', x: 2900, w: 900, h: 2700, d: 355 },
      { k: 'D', name: '电视柜区', x: 3800, w: 2880, h: 2700, d: 355 },
      { k: 'E', name: '最右柜', x: 6680, w: 1120, h: 2700, d: 355 }
    ]
  };
})();
