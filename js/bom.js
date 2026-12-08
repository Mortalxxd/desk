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
    if (cls === '背板') return w ? '9mm 胡桃色中纤板插槽背板' : '9mm 米白中纤板插槽背板';
    if (cls === '台面') return '25mm 胡桃实木多层台面';
    if (cls === '柜门') return w ? '18mm 胡桃色 PET 门板（颗粒板基材）' : '18mm 米白 PET 门板（颗粒板基材）';
    if (cls === '抽屉盒') return '15mm 桦木多层板（抽屉盒）';
    if (cls === '抽屉底板') return '5mm 中纤板（抽屉底板）';
    return w ? '18mm 胡桃色双饰面颗粒板（柜体）' : '18mm 米白双饰面颗粒板（柜体）';
  }

  /* 行业常用板材与本方案选型（用于预算页板材说明） */
  const MATERIALS = [
    {
      part: '柜体', std: '18mm 双饰面颗粒板（刨花板）', use: '18mm E0 级双饰面颗粒板',
      why: '定制柜行业主流，握钉力与平整度够用，性价比最高；潮湿环境可升级 18mm 多层板。',
      price: '米白 ¥158/张 · 胡桃 ¥245/张（2440×1220）', up: '换 18mm 多层板约 +25%'
    },
    {
      part: '柜门', std: '18mm PET / 饰面门板', use: '18mm PET 门板，颗粒板基材',
      why: 'PET 膜耐刮、耐污、不易黄变，是当前平板门主流；基材用 E0 颗粒板，预算充足可换多层板基材。',
      price: '米白 ¥185/张 · 胡桃 ¥275/张（2440×1220）', up: '多层板基材约 +15%'
    },
    {
      part: '背板', std: '9mm 中纤板 / 多层板插槽背板', use: '9mm E0 中纤板双饰面插槽背板',
      why: '行业标准做法，四周入槽 8mm，不钉不贴；中纤板平整、易开槽，9mm 厚不易变形。',
      price: '米白 ¥78/张 · 胡桃 ¥90/张（2440×1220）', up: '换 9mm 多层板约 +20%'
    },
    {
      part: '台面', std: '25mm 实木多层板 / 岩板 / 石英石', use: '25mm 胡桃实木多层台面',
      why: '与柜门同色木纹，边缘可做同色封边；长度超过 2440 需用 3050 大板。',
      price: '¥460/张（3050×1220）', up: '换岩板/石英石另计'
    },
    {
      part: '抽屉盒', std: '15mm 多层板 + 5mm 底板', use: '15mm 桦木多层板 + 5mm 中纤底板',
      why: '多层板纵横交错、抗弯好，适合抽屉盒；底板入槽 8mm，承重优于薄密度板。',
      price: '盒体 ¥135/张 · 底板 ¥65/张（2440×1220）', up: '换 18mm 盒体约 +10%'
    }
  ];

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
    DRAWER_PARTS.push({ ref: pre + '-1', name: d.zone + '-侧板', L: d.bd, Wd: d.bh, thick: 15, matClass: '抽屉盒', matName: '15mm 桦木多层板', col: null, qty: d.qty * 2, edge: '上边', note: '抽屉盒侧板，滑轨侧', mod: di === 0 ? 'B' : 'D' });
    DRAWER_PARTS.push({ ref: pre + '-2', name: d.zone + '-前后板', L: d.bw - 2 * d.wall, Wd: d.bh, thick: 15, matClass: '抽屉盒', matName: '15mm 桦木多层板', col: null, qty: d.qty * 2, edge: '上边', note: '抽屉盒前后板', mod: di === 0 ? 'B' : 'D' });
    DRAWER_PARTS.push({ ref: pre + '-3', name: d.zone + '-底板', L: d.bw - 2 * d.wall, Wd: d.bd, thick: 5, matClass: '抽屉底板', matName: '5mm 中纤板', col: null, qty: d.qty, edge: '无', note: '5mm 底板，四周入槽 8mm', mod: di === 0 ? 'B' : 'D' });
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

  /* 货架式排版，锯缝 4mm；可向已有板件继续填件，用于跨板规利用余料 */
  function nest(items, sheetW, sheetH, kerf, initial, allowNew = true) {
    const sheets = initial || [];
    const leftover = [];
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
        if (!allowNew) { leftover.push({ ...it, qty: 1 }); return; }
        const [l, w] = orients.find(([a, b]) => a <= sheetW && b <= sheetH) || orients[0];
        sheets.push({ w: sheetW, h: sheetH, rows: [{ y: 0, h: w, x: l + kerf, items: [{ it, x: 0, y: 0, l, w }] }] });
      }
    });
    const used = sheets.reduce((s, sh) => s + sh.rows.reduce((a, r) => a + r.items.reduce((b, x) => b + x.l * x.w, 0), 0), 0);
    const total = sheets.length * sheetW * sheetH;
    return { sheets, leftover, used, total, waste: total ? 1 - used / total : 0 };
  }

  /* 同一材质组内比较三种排法，取总价最低：
     A 长件用 3050，短件先塞 3050 余料，再开 2440（跨板规余料复用）
     B 整组用 3050（适合小件多、3050 余料能吸收的组）
     C 整组用 2440（无超长件时） */
  function planGroup(items, cls, col) {
    const p3050 = priceOf(cls, col, 3050), p2440 = priceOf(cls, col, 2440);
    const long = items.filter(it => Math.max(it.L, it.Wd) > 2436);
    const short = items.filter(it => Math.max(it.L, it.Wd) <= 2436);
    const cands = [];
    const sh = 1220, kerf = 4;
    if (long.length) {
      const r3050 = nest(long, 3050, sh, kerf);
      if (short.length) {
        const fill = nest(short, 3050, sh, kerf, r3050.sheets, false);
        if (fill.leftover.length) {
          const r2440 = nest(fill.leftover, 2440, sh, kerf);
          const cost = r3050.sheets.length * p3050 + r2440.sheets.length * p2440;
          cands.push({ cost, bins: [{ sw: 3050, r: r3050 }, { sw: 2440, r: r2440 }] });
        } else {
          cands.push({ cost: r3050.sheets.length * p3050, bins: [{ sw: 3050, r: r3050 }] });
        }
      } else {
        cands.push({ cost: r3050.sheets.length * p3050, bins: [{ sw: 3050, r: r3050 }] });
      }
    }
    if (p3050 > 0) {
      const all = nest(items, 3050, sh, kerf);
      cands.push({ cost: all.sheets.length * p3050, bins: [{ sw: 3050, r: all }] });
    }
    if (!long.length) {
      const all = nest(items, 2440, sh, kerf);
      cands.push({ cost: all.sheets.length * p2440, bins: [{ sw: 2440, r: all }] });
    }
    cands.sort((a, b) => a.cost - b.cost || a.bins.reduce((s, x) => s + x.r.sheets.length, 0) - b.bins.reduce((s, x) => s + x.r.sheets.length, 0));
    return cands[0];
  }

  const groups = {};
  ALL.forEach(it => {
    const key = it.matClass + '|' + colorKey(it.matClass, it.col);
    (groups[key] = groups[key] || { matClass: it.matClass, col: it.col, thick: it.thick, items: [] }).items.push(it);
  });
  const NEST = [];
  Object.keys(groups).forEach(k => {
    const g = groups[k];
    const tone = (g.matClass === '抽屉盒' || g.matClass === '抽屉底板') ? '' : (colorKey(g.matClass, g.col) === 'walnut' ? '胡桃色 · ' : '米白色 · ');
    const plan = planGroup(g.items, g.matClass, g.col);
    plan.bins.forEach(b => {
      NEST.push({
        key: k + '|' + b.sw, matClass: g.matClass, thick: g.thick, col: g.col,
        sheetW: b.sw, sheetH: 1220, sheetPrice: priceOf(g.matClass, g.col, b.sw), ...b.r,
        name: g.matClass + ' · ' + tone + b.sw + '×1220'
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
  const edgeLen = p => p.edge === '四边' ? 2 * (p.L + p.Wd) : p.edge === '前边' || p.edge === '上边' ? p.L : p.edge === '前边+两端' ? p.L + 2 * p.Wd : 0;
  const edgeClass = p => p.matClass === '柜门' ? 'door' : (p.matClass === '抽屉盒' || p.matClass === '抽屉底板') ? 'drawer' : 'body';
  let edgeDoor = 0, edgeBody = 0, edgeDrawer = 0;
  const edgeMod = {};
  WW.MODULES.forEach(m => edgeMod[m.k] = { k: m.k, name: m.name, body: 0, door: 0, drawer: 0 });
  ALL.forEach(p => {
    const m = edgeLen(p) * p.qty / 1000, cls = edgeClass(p);
    if (cls === 'door') edgeDoor += m; else if (cls === 'drawer') edgeDrawer += m; else edgeBody += m;
    if (edgeMod[p.mod]) edgeMod[p.mod][cls] += m;
  });
  const edgeMeters = edgeDoor + edgeBody + edgeDrawer;
  const backSlot = ALL.filter(p => p.matClass === '背板' && (p.note || '').includes('插槽')).reduce((s, p) => s + 2 * (p.L + p.Wd) * p.qty / 1000, 0);
  const drawerSlot = DRAWER_PARTS.filter(p => p.matClass === '抽屉底板').reduce((s, p) => s + 2 * (p.L + p.Wd) * p.qty / 1000, 0);

  /* 材料费用：按材质 + 板规汇总张数 */
  const MAT_NAME = { '柜体': '18mm 双饰面颗粒板', '柜门': '18mm PET 门板', '背板': '9mm 中纤板插槽背板', '台面': '25mm 胡桃多层板', '抽屉盒': '15mm 桦木多层板', '抽屉底板': '5mm 中纤板' };
  const costMap = {};
  NEST.forEach(n => {
    const k = n.matClass + '|' + colorKey(n.matClass, n.col) + '|' + n.sheetW;
    const noTone = ['抽屉盒', '抽屉底板'].includes(n.matClass);
    const toneName = colorKey(n.matClass, n.col) === 'walnut' ? '胡桃' : '米白';
    if (!costMap[k]) costMap[k] = {
      group: n.matClass + '　' + MAT_NAME[n.matClass] + (noTone ? '' : '· ' + toneName),
      spec: n.sheetW + '×1220', qty: 0, unit: '张', price: n.sheetPrice,
      matClass: n.matClass, sheetW: n.sheetW, tone: noTone ? '' : toneName
    };
    costMap[k].qty += n.sheets.length;
  });
  const COST = Object.values(costMap).filter(c => c.qty > 0);
  const materialTotal = COST.reduce((s, c) => s + c.qty * c.price, 0);

  /* 按背板 / 柜体 / 柜门 / 台面 / 抽屉分类汇总板材 */
  const MAT_SPEC = {
    '背板': { thick: 9, name: '9mm E0 中纤板双饰面插槽背板' },
    '柜体': { thick: 18, name: '18mm E0 双饰面颗粒板' },
    '柜门': { thick: 18, name: '18mm PET 门板（颗粒板基材）' },
    '台面': { thick: 25, name: '25mm 胡桃实木多层板' },
    '抽屉盒': { thick: 15, name: '15mm 桦木多层板' },
    '抽屉底板': { thick: 5, name: '5mm 中纤板' }
  };
  const MAT_SUMMARY = ['背板', '柜体', '柜门', '台面', '抽屉盒', '抽屉底板'].map(cls => {
    const rows = COST.filter(c => c.matClass === cls);
    if (!rows.length) return null;
    const byW = { 3050: [], 2440: [] };
    rows.forEach(c => (byW[c.sheetW] || []).push({ qty: c.qty, price: c.price, tone: c.tone }));
    return {
      cls, ...MAT_SPEC[cls],
      pieces: ALL.filter(p => p.matClass === cls).reduce((s, p) => s + p.qty, 0),
      sheets: rows.reduce((s, c) => s + c.qty, 0),
      cost: rows.reduce((s, c) => s + c.qty * c.price, 0),
      byW
    };
  }).filter(Boolean);

  /* 板材加工费：行业通价，不区分板规，只按下料张数与封边张数计
     背板开槽、杯铰孔、系统孔、连接件孔按惯例含在两项综合价内 */
  const totalSheets = NEST.reduce((s, n) => s + n.sheets.length, 0);
  const PROCESS = [
    { name: '下料 / 开料', spec: '不分 3050 / 2440 板规，按板材张数计；含开槽、打孔', qty: totalSheets, unit: '张', price: 30 },
    { name: '封边', spec: '按板材张数计；柜体 0.5mm、门板 1mm 同色 PVC', qty: totalSheets, unit: '张', price: 40 }
  ];
  const processTotal = PROCESS.reduce((s, p) => s + p.qty * p.price, 0);

  /* 按模块封边：封边费按米数占比分摊，合计与加工费中的封边费一致 */
  const edgeUnitPrice = edgeMeters ? (totalSheets * 40) / edgeMeters : 0;
  const EDGE_BY_MODULE = WW.MODULES.map(m => {
    const e = edgeMod[m.k];
    const total = e.body + e.door + e.drawer;
    return { k: m.k, name: m.name, body: e.body, door: e.door, drawer: e.drawer, total, price: total * edgeUnitPrice };
  });

  /* 按模块五金：门板 / 上翻 / 抽屉 / 层板按实际件数，连接件与螺丝按柜体板件数分摊 */
  function alloc(total, weights) {
    const sum = weights.reduce((a, b) => a + b, 0) || 1;
    const raw = weights.map(w => total * w / sum);
    const out = raw.map(Math.floor);
    const rest = total - out.reduce((a, b) => a + b, 0);
    raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0])
      .slice(0, rest).forEach(([, i]) => out[i]++);
    return out;
  }
  const HW_PRICE = { hinge: 12, flap: 32, slide: 38, pin: 0.6, push: 15, conn: 1.2, screw: 0.15, feet: 3.5, anti: 8 };
  const baseFeet = { A: 4, B: 8, C: 6, D: 8, E: 2 };
  const modRows = WW.MODULES.map(m => {
    const ps = WW.PARTS.filter(p => p.mod === m.k);
    const doorParts = ps.filter(p => p.kind === 'door');
    const flapParts = ps.filter(p => p.kind === 'flap');
    const drawerParts = ps.filter(p => p.kind === 'drawer');
    const adjShelves = ps.filter(p => p.kind === 'shelf' && !(p.note || '').includes('固定'));
    return {
      k: m.k, name: m.name,
      doors: doorParts.length,
      hinges: doorParts.reduce((s, p) => s + hingeCount(p.h), 0),
      flaps: flapParts.length,
      flapHinges: flapParts.reduce((s, p) => s + (p.w > 800 ? 3 : 2), 0),
      drawers: drawerParts.length,
      slides: drawerParts.length,
      shelves: adjShelves.length,
      pins: adjShelves.length * 4,
      push: doorParts.length + flapParts.length,
      panels: ps.filter(p => p.kind === 'panel').length,
      feet: baseFeet[m.k] || 4,
      anti: Math.ceil(m.w / 600)
    };
  });
  const connAlloc = alloc(180, modRows.map(r => r.panels));
  const screwAlloc = alloc(320, modRows.map(r => r.panels));
  modRows.forEach((r, i) => {
    r.connectors = connAlloc[i];
    r.screws = screwAlloc[i];
    r.cost = r.hinges * HW_PRICE.hinge + r.flapHinges * HW_PRICE.flap + r.slides * HW_PRICE.slide +
      r.pins * HW_PRICE.pin + r.push * HW_PRICE.push + r.connectors * HW_PRICE.conn + r.screws * HW_PRICE.screw +
      r.feet * HW_PRICE.feet + r.anti * HW_PRICE.anti;
  });
  const HW_BY_MODULE = modRows;

  /* 安装费：按投影面积 60 元/㎡ */
  const area = 21.06;
  const installRate = 60;
  const installTotal = area * installRate;

  window.WWBOM = {
    CUT, DRAWERS, DRAWER_PARTS, ALL, NEST, HARDWARE, COST, PROCESS, MATERIALS,
    MAT_SUMMARY, EDGE_BY_MODULE, edgeUnitPrice, HW_BY_MODULE,
    stats: {
      doors, flaps, drawers, hinges, flapHinges, shelves: shelfCount, adjustable,
      edgeMeters, edgeDoor, edgeBody, edgeDrawer, backSlot, drawerSlot, totalSheets, area, installRate, installTotal,
      sheetsLong: NEST.filter(n => n.sheetW === 3050).reduce((s, n) => s + n.sheets.length, 0),
      sheetsStd: NEST.filter(n => n.sheetW === 2440).reduce((s, n) => s + n.sheets.length, 0),
      materialTotal, hardwareTotal, processTotal,
      total: materialTotal + hardwareTotal + processTotal + installTotal
    }
  };
})();
