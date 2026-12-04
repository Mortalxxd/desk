/* 拆单、排版、五金、代加工与预算计算 */
(function () {
  const WW = window.WW, T = WW.T;
  const FRONT = p => p.kind === 'door' || p.kind === 'drawer' || p.kind === 'flap';
  const isWalnut = p => p.col === WW.COLOR.walnut || p.col === WW.COLOR.walnutLight;

  function dims(p) {
    if (p.kind === 'back') return [p.w, p.h];
    if (p.kind === 'shelf' || p.kind === 'counter' || p.kind === 'tv') return [p.w, p.d];
    if (FRONT(p)) return [p.h, p.w];
    if (p.kind === 'panel') return (p.w === T) ? [p.h, p.d] : [p.w, p.d];
    return [p.w, p.h];
  }
  function groupKey(p) {
    if (FRONT(p)) return [p.kind, p.col, p.w, p.h, p.note].join('|');
    return [p.ref, p.w, p.h, p.d, p.col].join('|');
  }

  /* 材质分类：背板 / 柜体 / 柜门 / 台面 / 抽屉盒 / 抽屉底板 */
  function matClassOf(p) {
    if (p.mat === '9') return '背板';
    if (p.mat === '25') return '台面';
    if (FRONT(p)) return '柜门';
    return '柜体';
  }
  function matLabel(p) {
    const cls = p.matClass || matClassOf(p);
    const w = isWalnut(p);
    if (cls === '背板') return w ? '9mm 胡桃色插槽背板' : '9mm 米白插槽背板';
    if (cls === '台面') return '25mm 胡桃实木多层台面';
    if (cls === '柜门') return w ? '18mm 胡桃色 PET 门板' : '18mm 米白 PET 门板';
    if (cls === '抽屉盒') return '15mm 桦木多层板（抽屉盒）';
    if (cls === '抽屉底板') return '5mm 中纤板（抽屉底板）';
    return w ? '18mm 胡桃色双饰面柜体板' : '18mm 米白双饰面柜体板';
  }

  function cutlist() {
    const map = new Map();
    WW.PARTS.forEach(p => {
      if (p.kind === 'tv' || p.kind === 'appliance') return;
      const k = groupKey(p), [L, Wd] = dims(p), cls = matClassOf(p);
      if (!map.has(k)) map.set(k, {
        ref: p.ref, name: p.name, L, Wd, thick: +p.mat, mat: p.mat, matClass: cls,
        matName: matLabel(p), col: p.col, edge: p.edge, note: p.note || '', qty: 0, kind: p.kind, mod: p.mod
      });
      map.get(k).qty++;
    });
    return [...map.values()].sort((a, b) => (b.L * b.Wd) - (a.L * a.Wd));
  }
  const CUT = cutlist();

  /* 抽屉盒：B 餐边柜右下角 3 只大抽屉 + D 电视柜下部 6 只抽屉
     盒体 15mm 多层板，底板 5mm 中纤板入槽 8mm */
  const DRAWERS = [
    { zone: 'B 餐边柜右下 3 只大抽屉', qty: 3, bw: 750, bd: 430, bh: 300, slide: 450, wall: 15, front: '800×333' },
    { zone: 'D 电视柜下部 6 只抽屉', qty: 6, bw: 434, bd: 280, bh: 160, slide: 300, wall: 15, front: '480×250' }
  ];
  const DRAWER_PARTS = [];
  DRAWERS.forEach((d, di) => {
    const pre = 'DRW-' + (di + 1);
    DRAWER_PARTS.push({ ref: pre + '-1', name: d.zone + '-侧板', L: d.bd, Wd: d.bh, thick: 15, matClass: '抽屉盒', matName: '15mm 桦木多层板', col: null, qty: d.qty * 2, edge: '上边', note: '抽屉盒侧板，滑轨侧' });
    DRAWER_PARTS.push({ ref: pre + '-2', name: d.zone + '-前后板', L: d.bw - 2 * d.wall, Wd: d.bh, thick: 15, matClass: '抽屉盒', matName: '15mm 桦木多层板', col: null, qty: d.qty * 2, edge: '上边', note: '抽屉盒前后板' });
    DRAWER_PARTS.push({ ref: pre + '-3', name: d.zone + '-底板', L: d.bw - 2 * d.wall, Wd: d.bd, thick: 5, matClass: '抽屉底板', matName: '5mm 中纤板', col: null, qty: d.qty, edge: '无', note: '5mm 底板，四周入槽 8mm' });
  });

  const ALL = CUT.concat(DRAWER_PARTS);

  /* 标准板与单价：3050×1220 大板 / 2440×1220 标准板
     长度（含旋转后）不超过 2436 的板件优先排 2440 板，降低单张成本 */
  const SHEET_PRICE = {
    '柜体|light': { 3050: 195, 2440: 158 },
    '柜体|walnut': { 3050: 300, 2440: 245 },
    '柜门|light': { 3050: 228, 2440: 185 },
    '柜门|walnut': { 3050: 340, 2440: 275 },
    '背板|light': { 3050: 95, 2440: 78 },
    '背板|walnut': { 3050: 110, 2440: 90 },
    '台面|walnut': { 3050: 460, 2440: 375 },
    '抽屉盒|none': { 3050: 0, 2440: 135 },
    '抽屉底板|none': { 3050: 0, 2440: 65 }
  };
  const colorKey = (cls, col) => cls === '抽屉盒' || cls === '抽屉底板' ? 'none' : ((col === WW.COLOR.walnut || col === WW.COLOR.walnutLight) ? 'walnut' : 'light');
  const priceOf = (cls, col, sw) => (SHEET_PRICE[cls + '|' + colorKey(cls, col)] || { 3050: 200, 2440: 160 })[sw];

  /* 货架式排版，锯缝 4mm */
  function nest(items, sheetW, sheetH, kerf) {
    const sheets = [];
    const sorted = [];
    items.forEach(it => { for (let i = 0; i < it.qty; i++) sorted.push(it); });
    sorted.sort((a, b) => Math.max(b.L, b.Wd) - Math.max(a.L, a.Wd) || b.L * b.Wd - a.L * a.Wd);
    const rotateOK = () => true;
    sorted.forEach(it => {
      const orients = [[it.L, it.Wd]];
      if (rotateOK()) orients.push([it.Wd, it.L]);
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
    const total = sheets.length * sheetW * sheetH;
    return { sheets, used, total, waste: total ? 1 - used / total : 0 };
  }

  const groups = {};
  ALL.forEach(it => {
    const key = it.matClass + '|' + colorKey(it.matClass, it.col);
    (groups[key] = groups[key] || { matClass: it.matClass, col: it.col, thick: it.thick, items: [] }).items.push(it);
  });
  const NEST = [];
  Object.keys(groups).forEach(k => {
    const g = groups[k];
    const bins = { 3050: [], 2440: [] };
    g.items.forEach(it => {
      const longest = Math.max(it.L, it.Wd);
      bins[longest > 2440 - 4 ? 3050 : 2440].push(it);
    });
    const tone = (g.matClass === '抽屉盒' || g.matClass === '抽屉底板') ? '' : (colorKey(g.matClass, g.col) === 'walnut' ? '胡桃色 · ' : '米白色 · ');
    [3050, 2440].forEach(sw => {
      if (!bins[sw].length) return;
      const sh = 1220, r = nest(bins[sw], sw, sh, 4);
      NEST.push({
        key: k + '|' + sw, matClass: g.matClass, thick: g.thick, col: g.col,
        sheetW: sw, sheetH: sh, sheetPrice: priceOf(g.matClass, g.col, sw), ...r,
        name: g.matClass + ' · ' + tone + sw + '×1220'
      });
    });
  });
  NEST.sort((a, b) => a.matClass.localeCompare(b.matClass, 'zh') || a.sheetW - b.sheetW);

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
    { name: '上翻门专用铰链 / 支撑', spec: '带阻尼，宽门 3 只', qty: flapHinges, unit: '只', price: 32 },
    { name: '三节滚珠滑轨（全拉出）', spec: 'B 区 450mm ×3 副；D 区 300mm ×6 副', qty: drawers, unit: '副', price: 38 },
    { name: '层板托 Ø5', spec: '可调层板每块 4 只', qty: adjustable * 4, unit: '只', price: 0.6 },
    { name: '柜体连接件（三合一 / 偏心件）', spec: '按柜体拼装点位', qty: 180, unit: '套', price: 1.2 },
    { name: '自攻 / 刨花板螺丝 4×40', spec: '预钻，含背板固定', qty: 320, unit: '只', price: 0.15 },
    { name: '免拉手斜边 + 按弹器', spec: '无明装拉手方案，部分门配按弹', qty: doors + flaps, unit: '套', price: 15 },
    { name: '可调地脚 M8', spec: '踢脚内缩 50，找平地面', qty: 28, unit: '只', price: 3.5 },
    { name: '墙面防倾倒固定件', spec: '膨胀螺栓 + 连接角码，每 600mm 一组', qty: 14, unit: '组', price: 8 }
  ];
  const hardwareTotal = HARDWARE.reduce((s, h) => s + h.qty * h.price, 0);

  /* 封边、开槽、打孔等代加工量 */
  let edgeDoor = 0, edgeBody = 0;
  ALL.forEach(p => {
    const len = p.edge === '四边' ? 2 * (p.L + p.Wd) : p.edge === '前边' || p.edge === '上边' ? p.L : p.edge === '前边+两端' ? p.L + 2 * p.Wd : 0;
    if (p.matClass === '柜门') edgeDoor += len * p.qty / 1000;
    else edgeBody += len * p.qty / 1000;
  });
  const edgeMeters = edgeDoor + edgeBody;
  const backSlot = ALL.filter(p => p.matClass === '背板' && (p.note || '').includes('插槽')).reduce((s, p) => s + 2 * (p.L + p.Wd) * p.qty / 1000, 0);
  const drawerSlot = DRAWER_PARTS.filter(p => p.matClass === '抽屉底板').reduce((s, p) => s + 2 * (p.L + p.Wd) * p.qty / 1000, 0);

  /* 材料费用：按材质 + 板规汇总张数 */
  const costMap = {};
  NEST.forEach(n => {
    const k = n.matClass + '|' + colorKey(n.matClass, n.col) + '|' + n.sheetW;
    if (!costMap[k]) costMap[k] = { group: n.matClass + (colorKey(n.matClass, n.col) === 'walnut' ? '（胡桃色）' : n.matClass === '柜体' || n.matClass === '柜门' || n.matClass === '背板' ? '（米白色）' : ''), spec: n.sheetW + '×1220', qty: 0, unit: '张', price: n.sheetPrice };
    costMap[k].qty += n.sheets.length;
  });
  const COST = Object.values(costMap).filter(c => c.qty > 0);
  const materialTotal = COST.reduce((s, c) => s + c.qty * c.price, 0);

  /* 代加工（参考价，华东地区中小定制厂） */
  const sheetsLong = NEST.filter(n => n.sheetW === 3050).reduce((s, n) => s + n.sheets.length, 0);
  const sheetsStd = NEST.filter(n => n.sheetW === 2440).reduce((s, n) => s + n.sheets.length, 0);
  const PROCESS = [
    { name: '开料 / 裁切（3050 大板）', spec: '电子锯或推台锯，含锯缝损耗', qty: sheetsLong, unit: '张', price: 40 },
    { name: '开料 / 裁切（2440 标准板）', spec: '小板优先，降低单张成本', qty: sheetsStd, unit: '张', price: 32 },
    { name: '封边（柜体 / 背板）', spec: '0.5mm 同色 PVC，含封边条与加工', qty: Math.round(edgeBody), unit: 'm', price: 1.8 },
    { name: '封边（门板四边）', spec: '1mm 同色 PVC，四边全封', qty: Math.round(edgeDoor), unit: 'm', price: 2.5 },
    { name: '背板开槽', spec: '9mm 插槽，槽宽 10mm × 槽深 8mm，四周贯通', qty: Math.round(backSlot), unit: 'm', price: 3.0 },
    { name: '抽屉底板开槽', spec: '5mm 底板入槽 8mm，四周', qty: Math.round(drawerSlot), unit: 'm', price: 2.0 },
    { name: '杯铰孔 Ø35', spec: '杯位距边 22，深 12.5', qty: hinges, unit: '孔', price: 3.0 },
    { name: '系统孔 / 层板孔 Ø5', spec: '32mm 排孔，双列', qty: shelfCount * 4 + doors * 4, unit: '孔', price: 0.3 },
    { name: '连接件孔（三合一）', spec: '柜体拼装点位', qty: 180, unit: '孔', price: 0.8 },
    { name: '抽屉盒加工 / 组装', spec: '15mm 盒体 + 5mm 底板，含开槽与封边', qty: drawers, unit: '只', price: 28 }
  ];
  const processTotal = PROCESS.reduce((s, p) => s + p.qty * p.price, 0);

  window.WWBOM = {
    CUT, DRAWERS, DRAWER_PARTS, ALL, NEST, HARDWARE, COST, PROCESS,
    stats: {
      doors, flaps, drawers, hinges, flapHinges, shelves: shelfCount, adjustable,
      edgeMeters, backSlot, drawerSlot, sheetsLong, sheetsStd,
      materialTotal, hardwareTotal, processTotal, total: materialTotal + hardwareTotal + processTotal
    }
  };
})();
