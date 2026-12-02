/* 拆单、排版、五金与预算计算 */
(function () {
  const WW = window.WW, T = WW.T;
  const AREA = p => p.w * p.h;
  const kindOf = p => p.kind;

  function dims(p) {
    if (p.kind === 'back') return [p.w, p.h];
    if (p.kind === 'shelf' || p.kind === 'counter' || p.kind === 'tv') return [p.w, p.d];
    if (p.kind === 'door' || p.kind === 'drawer' || p.kind === 'flap') return [p.h, p.w];
    if (p.kind === 'panel') return (p.w === T) ? [p.h, p.d] : [p.w, p.d];
    return [p.w, p.h];
  }
  function groupKey(p) {
    if (p.kind === 'door' || p.kind === 'drawer' || p.kind === 'flap') return [p.kind, p.col, p.w, p.h, p.note].join('|');
    return [p.ref, p.w, p.h, p.d, p.col].join('|');
  }

  function cutlist() {
    const map = new Map();
    WW.PARTS.forEach(p => {
      if (p.kind === 'tv' || p.kind === 'appliance') return;
      const k = groupKey(p), [L, Wd] = dims(p);
      if (!map.has(k)) map.set(k, { ref: p.ref, name: p.name, L, Wd, thick: +p.mat, mat: p.mat === '9' ? '背板' : p.mat === '25' ? '台面' : '柜体板', col: p.col, edge: p.edge, note: p.note || '', qty: 0, kind: p.kind, mod: p.mod });
      map.get(k).qty++;
    });
    return [...map.values()].sort((a, b) => (b.L * b.Wd) - (a.L * a.Wd));
  }
  const CUT = cutlist();

  /* 抽屉盒（15mm 多层板 + 5mm 底板），按柜体内部尺寸补全 */
  const DRAWERS = [
    { zone: 'B 餐边柜', qty: 4, bw: 750, bd: 430, bh: 180, slide: 450, wall: 15 },
    { zone: 'D 电视柜', qty: 6, bw: 434, bd: 280, bh: 160, slide: 300, wall: 15 }
  ];
  const DRAWER_PARTS = [];
  DRAWERS.forEach(d => {
    DRAWER_PARTS.push({ name: d.zone + '-抽屉侧板', L: d.bd, Wd: d.bh, thick: 15, mat: '抽屉盒', qty: d.qty * 2, edge: '上边' });
    DRAWER_PARTS.push({ name: d.zone + '-抽屉前后板', L: d.bw - 2 * d.wall, Wd: d.bh, thick: 15, mat: '抽屉盒', qty: d.qty * 2, edge: '上边' });
    DRAWER_PARTS.push({ name: d.zone + '-抽屉底板', L: d.bw - 2 * d.wall, Wd: d.bd, thick: 5, mat: '抽屉底板', qty: d.qty, edge: '无' });
  });

  /* 标准板排版：简单货架式算法，锯缝 4mm */
  function nest(items, sheetW, sheetH, kerf) {
    const sheets = [];
    const sorted = [];
    items.forEach(it => { for (let i = 0; i < it.qty; i++) sorted.push(it); });
    sorted.sort((a, b) => Math.max(b.L, b.Wd) - Math.max(a.L, a.Wd) || b.L * b.Wd - a.L * a.Wd);
    const rotateOK = it => it.mat !== '胡桃色饰面';
    sorted.forEach(it => {
      const orients = [[it.L, it.Wd]];
      if (rotateOK(it)) orients.push([it.Wd, it.L]);
      let placed = false;
      for (const sh of sheets) {
        if (placed) break;
        for (const [l, w] of orients) {
          for (const row of sh.rows) {
            if (w <= row.h && row.x + l + kerf <= sheetW) {
              row.items.push({ it, x: row.x, y: row.y, l, w });
              row.x += l + kerf; placed = true; break;
            }
          }
          if (placed) break;
          const newY = sh.rows.length ? sh.rows[sh.rows.length - 1].y + sh.rows[sh.rows.length - 1].h + kerf : 0;
          if (w <= sheetH - newY) {
            const row = { y: newY, h: w, x: l + kerf, items: [{ it, x: 0, y: newY, l, w }] };
            sh.rows.push(row); placed = true; break;
          }
        }
      }
      if (!placed) {
        const [l, w] = orients.find(([a, b]) => a <= sheetW && b <= sheetH) || orients[0];
        sheets.push({ w: sheetW, h: sheetH, rows: [{ y: 0, h: w, x: l + kerf, items: [{ it, x: 0, y: 0, l, w }] }] });
      }
    });
    const used = sheets.reduce((s, sh) => s + sh.rows.reduce((a, r) => a + r.items.reduce((b, x) => b + x.l * x.w, 0), 0), 0);
    return { sheets, used, total: sheets.length * sheetW * sheetH, waste: 1 - used / (sheets.length * sheetW * sheetH) };
  }
  const groups = {};
  CUT.forEach(p => {
    const key = p.thick + '|' + p.col;
    (groups[key] = groups[key] || { thick: p.thick, col: p.col, items: [] }).items.push(p);
  });
  const NEST = Object.keys(groups).map(k => {
    const g = groups[k];
    const black = g.col === WW.COLOR.walnut || g.thick === 25;
    const sw = 3050, sh = 1220;
    const r = nest(g.items, sw, sh, 4);
    return { key: k, thick: g.thick, col: g.col, name: g.thick === 9 ? '背板 9mm · ' + (g.col === WW.COLOR.walnut ? '胡桃色' : '月灰色') : g.thick === 25 ? '胡桃台面 25mm' : (black ? '胡桃色柜体板 18mm' : '月灰色柜体板 18mm'), sheetW: sw, sheetH: sh, ...r };
  });

  /* 五金 */
  function hingeCount(h) { return h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : h <= 2400 ? 5 : 6; }
  let hinges = 0, flapHinges = 0, doors = 0, flaps = 0;
  WW.PARTS.forEach(p => {
    if (p.kind === 'door') { doors++; hinges += hingeCount(p.h); }
    if (p.kind === 'flap') { flaps++; flapHinges += p.w > 800 ? 3 : 2; }
  });
  const drawers = DRAWERS.reduce((s, d) => s + d.qty, 0);
  const shelfCount = WW.PARTS.filter(p => p.kind === 'shelf').length;
  const adjustable = WW.PARTS.filter(p => p.kind === 'shelf' && !(p.note || '').includes('固定')).length;

  const HARDWARE = [
    { name: 'Ø35 杯式暗铰链（全盖，0 曲柄）', spec: '门高 ≤900 用 2 只；>1600 用 4–6 只', qty: hinges, unit: '只', price: 12 },
    { name: '上翻门专用铰链/支撑', spec: '带阻尼，宽门 3 只', qty: flapHinges, unit: '只', price: 32 },
    { name: '三节滚珠滑轨（全拉出）', spec: 'B 区 450mm ×4 副；D 区 300mm ×6 副', qty: drawers, unit: '副', price: 38 },
    { name: '层板托 Ø5', spec: '可调层板每块 4 只', qty: adjustable * 4, unit: '只', price: 0.6 },
    { name: '柜体连接件（三合一/偏心件）', spec: '按柜体拼装点位', qty: 180, unit: '套', price: 1.2 },
    { name: '自攻/刨花板螺丝 4×40', spec: '预钻，含背板固定', qty: 320, unit: '只', price: 0.15 },
    { name: '免拉手斜边 + 按弹器', spec: '无明装拉手方案，部分门配按弹', qty: doors + flaps, unit: '套', price: 15 },
    { name: '可调地脚 M8', spec: '踢脚内缩 50，找平地面', qty: 28, unit: '只', price: 3.5 },
    { name: '墙面防倾倒固定件', spec: '膨胀螺栓 + 连接角码，每 600mm 一组', qty: 14, unit: '组', price: 8 },
    { name: '封边条（同色）', spec: '0.5mm PVC，按延米', qty: 0, unit: 'm', price: 1.2 }
  ];

  const edgeMeters = CUT.reduce((s, p) => {
    const len = p.edge === '四边' ? 2 * (p.L + p.Wd) : p.edge === '前边' ? p.L : p.edge === '前边+两端' ? p.L + 2 * p.Wd : 0;
    return s + len * p.qty / 1000;
  }, 0);
  HARDWARE[HARDWARE.length - 1].qty = Math.round(edgeMeters * 1.15);

  const COST = [
    { group: '柜体板 18mm 月灰', qty: NEST.filter(n => n.thick === 18 && n.col === WW.COLOR.interior).reduce((s, n) => s + n.sheets.length, 0), unit: '张', price: 195 },
    { group: '柜体板 18mm 胡桃', qty: NEST.filter(n => n.thick === 18 && n.col === WW.COLOR.walnut).reduce((s, n) => s + n.sheets.length, 0), unit: '张', price: 300 },
    { group: '背板 9mm', qty: NEST.filter(n => n.thick === 9).reduce((s, n) => s + n.sheets.length, 0), unit: '张', price: 95 },
    { group: '台面 25mm 胡桃', qty: NEST.filter(n => n.thick === 25).reduce((s, n) => s + n.sheets.length, 0), unit: '张', price: 460 }
  ];
  const materialTotal = COST.reduce((s, c) => s + c.qty * c.price, 0);
  const hardwareTotal = HARDWARE.reduce((s, h) => s + h.qty * h.price, 0);

  window.WWBOM = {
    CUT, DRAWERS, DRAWER_PARTS, NEST, HARDWARE, COST,
    stats: { doors, flaps, drawers, hinges, flapHinges, shelves: shelfCount, adjustable, edgeMeters, materialTotal, hardwareTotal, total: materialTotal + hardwareTotal }
  };
})();
