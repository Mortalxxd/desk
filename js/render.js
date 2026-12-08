/* 页面内容渲染：规格、表格、步骤、清单 */
(function () {
  const B = window.WWBOM, stats = B.stats, fmt = n => new Intl.NumberFormat('zh-CN').format(Math.round(n));
  const fmt1 = n => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 }).format(n);
  const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  const colorName = p => p.col === WW.COLOR.walnut ? '胡桃色' : p.col === WW.COLOR.walnutLight ? '胡桃浅' : '米白色';
  const matName = p => p.matName || (p.thick === 9 ? '9mm 中纤板插槽背板' : p.thick === 25 ? '25mm 胡桃多层台面' : (p.col === WW.COLOR.walnut ? '18mm 胡桃色双饰面颗粒板' : '18mm 米白双饰面颗粒板'));

  /* 规格 */
  const specs = [
    ['总宽', '7800', 'mm'], ['总高', '2700', 'mm'], ['进深', '355 / 500', 'mm（含门）'],
    ['投影面积', '21.06', 'm²'], ['柜体板', '18', 'mm'], ['背板', '9', 'mm 插槽']
  ];
  specs.forEach(([k, v, u]) => {
    const d = el('div'); d.innerHTML = `<dt>${k}</dt><dd>${v}<small>${u}</small></dd>`; $('#specs').appendChild(d);
  });

  /* 板材选型说明 */
  const mg = $('#matGuide tbody');
  if (mg) B.MATERIALS.forEach(m => {
    const tr = el('tr');
    tr.innerHTML = `<td><b>${m.part}</b></td><td class="fine">${m.std}</td><td>${m.use}</td><td class="fine">${m.why}</td><td class="mono">${m.price}</td><td class="fine">${m.up}</td>`;
    mg.appendChild(tr);
  });

  /* 拆单表 */
  const tb = $('#cutTable tbody');
  const rows = B.CUT.map(p => ({ ...p }));
  B.DRAWER_PARTS.forEach((p, i) => rows.push({ ref: p.ref, name: p.name, qty: p.qty, L: p.L, Wd: p.Wd, thick: p.thick, matClass: p.matClass, matName: p.matName, col: null, edge: p.edge, note: p.note }));
  rows.forEach(p => {
    const tr = el('tr');
    const mat = matName(p);
    tr.innerHTML = `<td class="mono">${p.ref || '—'}</td><td>${p.name}</td><td class="mono">${p.qty}</td>
      <td class="mono">${fmt(p.L)} × ${fmt(p.Wd)} × ${p.thick}</td><td>${mat}</td><td>${p.edge}</td><td class="fine">${p.note || ''}</td>`;
    tb.appendChild(tr);
  });
  const totalQty = rows.reduce((s, p) => s + p.qty, 0);
  [['部件种类', B.CUT.length + B.DRAWER_PARTS.length], ['总件数', totalQty], ['板材张数', B.NEST.reduce((s, g) => s + g.sheets.length, 0)], ['板材费', '¥' + fmt(stats.materialTotal)], ['板材加工费', '¥' + fmt(stats.processTotal)]].forEach(([k, v]) => {
    const d = el('div', 'stat'); d.innerHTML = `<b>${v}</b><span>${k}</span>`; $('#cutStats').appendChild(d);
  });

  /* 背板 / 柜体 / 柜门 分类汇总 */
  const mss = $('#matStats');
  if (mss) {
    [['背板', '背板'], ['柜体', '柜体'], ['柜门', '柜门'], ['台面', '台面']].forEach(([label, cls]) => {
      const r = B.MAT_SUMMARY.find(x => x.cls === cls);
      const d = el('div', 'stat');
      d.innerHTML = `<b>${r.sheets} 张</b><span>${label} · ${r.thick}mm · ¥${fmt(r.cost)}</span>`;
      mss.appendChild(d);
    });
    const d = el('div', 'stat');
    d.innerHTML = `<b>${stats.totalSheets} 张</b><span>板材合计 · ¥${fmt(stats.materialTotal)}</span>`;
    mss.appendChild(d);
  }

  const mst = $('#matSummaryTable tbody');
  if (mst) {
    const cell = (r, w) => {
      const list = r.byW[w] || [];
      return list.length ? list.map(x => `${x.qty} 张 ¥${x.price}${x.tone ? '（' + x.tone + '）' : ''}`).join(' + ') : '—';
    };
    B.MAT_SUMMARY.forEach(r => {
      const tr = el('tr');
      tr.innerHTML = `<td><b>${r.cls}</b></td><td class="mono">${r.pieces}</td><td class="fine">${r.name}</td>
        <td class="fine">${cell(r, 3050)}</td><td class="fine">${cell(r, 2440)}</td>
        <td class="mono"><b>${r.sheets}</b></td><td class="mono">¥${fmt(r.cost)}</td>`;
      mst.appendChild(tr);
    });
    const tr = el('tr');
    tr.innerHTML = `<td><b>合计</b></td><td class="mono"><b>${B.MAT_SUMMARY.reduce((s, r) => s + r.pieces, 0)}</b></td>
      <td colspan="3" class="fine">3050×1220 ${stats.sheetsLong} 张 / 2440×1220 ${stats.sheetsStd} 张；背板 9mm、柜体 18mm、柜门 18mm、台面 25mm；抽屉盒并入柜体（B 区 18mm 托底、D 区 9mm 入槽底板并入背板）</td>
      <td class="mono"><b>${stats.totalSheets}</b></td><td class="mono"><b>¥${fmt(stats.materialTotal)}</b></td>`;
    mst.appendChild(tr);
  }

  /* 各模块封边 */
  const et = $('#edgeTable tbody');
  if (et) {
    B.EDGE_BY_MODULE.forEach(r => {
      const tr = el('tr');
      tr.innerHTML = `<td><b>${r.k}</b> ${r.name}</td><td class="mono">${r.body.toFixed(1)} m</td>
        <td class="mono">${r.door.toFixed(1)} m</td><td class="mono">${r.drawer.toFixed(1)} m</td>
        <td class="mono"><b>${r.total.toFixed(1)} m</b></td><td class="mono">¥${fmt1(r.price)}</td>`;
      et.appendChild(tr);
    });
    const tr = el('tr');
    const sum = k => B.EDGE_BY_MODULE.reduce((s, r) => s + r[k], 0);
    tr.innerHTML = `<td><b>合计</b></td><td class="mono"><b>${sum('body').toFixed(1)} m</b></td>
      <td class="mono"><b>${sum('door').toFixed(1)} m</b></td><td class="mono"><b>${sum('drawer').toFixed(1)} m</b></td>
      <td class="mono"><b>${sum('total').toFixed(1)} m</b></td><td class="mono"><b>¥${fmt1(sum('price'))}</b></td>`;
    et.appendChild(tr);
  }
  const er = $('#edgeRate');
  if (er) er.textContent = `¥${B.edgeUnitPrice.toFixed(2)}/m`;

  /* 开料 */
  const nl = $('#nestingList');
  B.NEST.forEach(g => {
    const card = el('div', 'nest-card');
    const waste = (g.waste * 100).toFixed(1);
    let sheets = '';
    g.sheets.forEach((sh, si) => {
      let svg = `<svg viewBox="0 0 ${g.sheetW} ${g.sheetH}" class="sheet">`;
      svg += `<rect width="${g.sheetW}" height="${g.sheetH}" fill="#f3eee2" stroke="#c9bfae" stroke-width="6"/>`;
      sh.rows.forEach(row => row.items.forEach(it => {
        svg += `<rect x="${it.x}" y="${it.y}" width="${it.l}" height="${it.w}" fill="${it.it.col === WW.COLOR.walnut ? '#8a6647' : '#d8d5cd'}" stroke="#8d8474" stroke-width="5"/>`;
        svg += `<text x="${it.x + it.l / 2}" y="${it.y + it.w / 2 + 30}" font-size="${Math.min(70, it.w / 3)}" text-anchor="middle" fill="#494337">${it.it.ref || ''}</text>`;
      }));
      svg += '</svg>';
      const shUsed = sh.rows.reduce((a, r) => a + r.items.reduce((b, x) => b + x.l * x.w, 0), 0);
      const shUtil = Math.round(shUsed / (g.sheetW * g.sheetH) * 100);
      sheets += `<figure class="sheet-fig" data-sheet="${si}">${svg}<figcaption>第 ${si + 1} 张 · 利用率 ${shUtil}%</figcaption></figure>`;
    });
    card.innerHTML = `<header><h3>${g.name}</h3><p>${g.sheets.length} 张 · ${g.sheetW}×${g.sheetH} · 单张 ¥${g.sheetPrice} · 小计 ¥${fmt(g.sheets.length * g.sheetPrice)} · 损耗 ${waste}%</p></header>
      <div class="sheet-grid">${sheets}</div><p class="fine">同一材质会同时比较「2440 标准板」「3050 大板」和「3050 余料补小件」三种排法，取总价最低者，不再按单件长度一刀切。深色为胡桃色件，浅色为米白色件；编号对应拆单表。</p>`;
    nl.appendChild(card);
  });

  /* 五金 */
  const hw = $('#hwTable tbody');
  B.HARDWARE.forEach(h => {
    const tr = el('tr');
    tr.innerHTML = `<td>${h.name}</td><td class="fine">${h.spec}</td><td class="mono">${h.qty}</td><td>${h.unit}</td><td class="mono">¥${h.price}</td><td class="mono">¥${fmt(h.qty * h.price)}</td>`;
    hw.appendChild(tr);
  });

  /* 各模块五金 */
  const hm = $('#hwModuleTable tbody');
  if (hm) {
    const pair = (a, b, ua, ub) => (a || b) ? `${a} ${ua} / ${b} ${ub}` : '—';
    B.HW_BY_MODULE.forEach(r => {
      const tr = el('tr');
      tr.innerHTML = `<td><b>${r.k}</b> ${r.name}</td>
        <td class="mono">${pair(r.doors, r.hinges, '樘', '只')}</td>
        <td class="mono">${pair(r.flaps, r.flapHinges, '樘', '只')}</td>
        <td class="mono">${pair(r.drawers, r.slides, '只', '副')}</td>
        <td class="mono">${pair(r.shelves, r.pins, '块', '只')}</td>
        <td class="mono">${r.push} 套</td>
        <td class="mono">${pair(r.connectors, r.screws, '套', '只')}</td>
        <td class="mono">${pair(r.feet, r.anti, '只', '组')}</td>
        <td class="mono">¥${fmt1(r.cost)}</td>`;
      hm.appendChild(tr);
    });
    const s = k => B.HW_BY_MODULE.reduce((a, r) => a + r[k], 0);
    const tr = el('tr');
    tr.innerHTML = `<td><b>合计</b></td>
      <td class="mono"><b>${s('doors')} 樘 / ${s('hinges')} 只</b></td>
      <td class="mono"><b>${s('flaps')} 樘 / ${s('flapHinges')} 只</b></td>
      <td class="mono"><b>${s('drawers')} 只 / ${s('slides')} 副</b></td>
      <td class="mono"><b>${s('shelves')} 块 / ${s('pins')} 只</b></td>
      <td class="mono"><b>${s('push')} 套</b></td>
      <td class="mono"><b>${s('connectors')} 套 / ${s('screws')} 只</b></td>
      <td class="mono"><b>${s('feet')} 只 / ${s('anti')} 组</b></td>
      <td class="mono"><b>¥${fmt1(s('cost'))}</b></td>`;
    hm.appendChild(tr);
  }

  /* 材料预算 */
  const ct = $('#costTable tbody');
  B.COST.forEach(c => {
    const tr = el('tr');
    tr.innerHTML = `<td>${c.group}</td><td class="mono">${c.spec}</td><td class="mono">${c.qty}</td><td>${c.unit}</td><td class="mono">¥${c.price}</td><td class="mono">¥${fmt(c.qty * c.price)}</td>`;
    ct.appendChild(tr);
  });

  /* 代加工明细 */
  const pt = $('#processTable tbody');
  B.PROCESS.forEach(p => {
    const tr = el('tr');
    tr.innerHTML = `<td>${p.name}</td><td class="fine">${p.spec}</td><td class="mono">${fmt(p.qty)}</td><td>${p.unit}</td><td class="mono">¥${p.price}</td><td class="mono">¥${fmt(p.qty * p.price)}</td>`;
    pt.appendChild(tr);
  });
  const ptr = el('tr');
  ptr.innerHTML = `<td colspan="5"><b>板材加工费小计</b></td><td class="mono"><b>¥${fmt(stats.processTotal)}</b></td>`;
  pt.appendChild(ptr);

  const labor = stats.installTotal;
  const tr = el('tr');
  tr.innerHTML = `<td>安装费</td><td class="fine">按投影面积 ${stats.area}㎡ × ¥${stats.installRate}/㎡</td><td class="mono">${stats.area}</td><td>㎡</td><td class="mono">¥${stats.installRate}</td><td class="mono">¥${fmt(labor)}</td>`;
  ct.appendChild(tr);
  const grand = stats.total;
  $('#totalCard').innerHTML = `<div><span>板材</span><b>¥${fmt(stats.materialTotal)}</b></div>
    <div><span>五金</span><b>¥${fmt(stats.hardwareTotal)}</b></div>
    <div><span>板材加工（下料 + 封边）</span><b>¥${fmt(stats.processTotal)}</b></div>
    <div><span>安装费（¥${stats.installRate}/㎡）</span><b>¥${fmt(labor)}</b></div>
    <div class="grand"><span>估算合计</span><b>¥${fmt(grand)}</b></div>
    <p class="fine">价格为华东地区中端定制参考价，不含运输、电器与灯带；实际以供应商报价为准。</p>`;

  /* 步骤 */
  const steps = [
    ['现场复尺', '核对总宽 7800、总高 2700；B 区底柜总深 500（含门），其余柜体总深 355（含门）。标记插座、水管、踢脚位置，墙面垂直度 ≤3mm/2m。'],
    ['放线与找平', '按 A/B/C/D/E 五段弹线，地脚调平；地面高差用可调地脚吸收，禁止用木楔垫高。'],
    ['开料', '按拆单表先大后小开料；长度 ≤2436mm 的板件优先用 2440×1220 标准板，超长件才用 3050 大板。每件贴编号，避免同尺寸混料。'],
    ['封边', '白门四边封 1mm 米白 PVC；柜体与抽屉前边封 0.5mm 胡桃色 PVC；D 区电视左侧关柜门为胡桃色门板，按胡桃封边；两色分卷采购，封边后修边倒角 0.5mm。'],
    ['开槽', '背板四周开 10×8mm 插槽，9mm 背板入槽安装；D 区抽屉底板开 8mm 槽（B 区 18mm 底板托底固定，不开槽）。'],
    ['预钻', '侧板按 32mm 系统孔双列钻孔（距前后 37）；门板 Ø35 杯铰孔，杯位距边 22。'],
    ['分段组装', 'A/C/E 立柜先组框，B/D 横向柜后组；插槽背板最后入槽，先试装不涂胶。'],
    ['试装校方', '每段测两条对角线，差值 ≤2mm；检查层板孔位与门缝，合格后再锁固。'],
    ['上墙固定', '柜体按 600mm 间距打膨胀螺栓，柜与柜之间用连接件锁紧；顶部与墙面贴紧后打胶。'],
    ['台面安装', 'D 区 355 深台面就位；接缝处同色胶收口，前缘与门板平齐。'],
    ['承托条', 'B 区 1580 标高处安装 18×50 承托条，@600 膨胀螺栓固定墙体，上翻柜与顶柜坐落调平。'],
    ['门板安装', '自下而上挂门，先调上下缝再调左右缝，统一留 2mm；通高门需两人配合。'],
    ['抽屉调试', 'B 区 4 只大抽屉装 450mm 滑轨（建议重载），D 区 6 只装 300mm 滑轨；推拉 10 次检查全拉出与阻尼，面板缝与门板对齐。'],
    ['电视与收口', '按实际电视型号复核 1882×1058 占位与挂架孔距；收口打胶、清洁保护。']
  ];
  $('#steps').innerHTML = steps.map(([t, d], i) => `<li><span class="num">${String(i + 1).padStart(2, '0')}</span><div><h3>${t}</h3><p>${d}</p></div></li>`).join('');

  /* 验收 */
  const checks = [
    '柜体对角线差值 ≤2mm（每段必测）', '立面垂直度 ≤2mm / 2m，顶面水平 ≤2mm',
    '相邻门缝 2±0.5mm，上下缝一致', '门板平整无翘曲，关闭后无回弹',
    '抽屉全拉出顺畅，无卡顿与异响', '层板四角受力均匀，无翘曲、无晃动',
    '台面接缝 ≤0.5mm，同色胶收口', '上墙固定点每 600mm 一组，无松动',
    '开放格背板无钉眼、无划伤', '电视位净空 ≥1950×1150，散热缝 ≥20mm'
  ];
  $('#checks').innerHTML = checks.map(c => `<label class="check"><input type="checkbox"><span>${c}</span></label>`).join('');

  /* 假设 */
  const assume = [
    ['深度口径', '全部深度均为“含柜门”成品总深：常规柜 355（柜体 337 + 门 18），B 区餐边底柜 500（柜体 482 + 门 18）；台面 355 与门板前脸齐平。', '高'],
    ['板材', '全柜柜体与抽屉盒统一 18mm E0 双饰面颗粒板（深胡桃）；柜门与抽屉面 18mm PET 门板（颗粒板基材，米白），D 区电视左侧关柜门与柜体同色（胡桃）；背板 9mm E0 中纤板插槽背板。B 区大抽屉 18mm 托底，D 区抽屉 9mm 入槽底板。B/D 中空长跨背板用 18mm 结构背板。', '高'],
    ['计价口径', '板材按 2440/3050×1220 张计价；加工费只计下料、封边两项，均按张计、不分板规，开槽与打孔含在综合价内；安装费 60 元/㎡ × 投影面积 21.06㎡。', '高'],
    ['长跨结构', 'B 区 2400、D 区 2880 中空背板 18mm 仅作抗剪与柜体校正，不承担上柜重量；B 区另设 18×50 承托条，上柜荷载经承托条传墙。', '高'],
    ['台面', '仅 D 区设 355 深 25mm 胡桃台面；B 区中空不设台面/层板。', '中'],
    ['中空高度', 'B 区中空 1000–1580，净高 580，不设台面；如需操作台面，建议按 850–900 另设并调整底柜比例。', '中'],
    ['上翻柜内退', '上翻柜总深 280（柜体 262 + 门 18），门面相对 355 顶柜门面内退 75；门板顶部铰链，向上翻开。', '低'],
    ['B 区抽屉', '右侧抽屉区宽 800，为 4 只等高 250 的大抽屉（面板 800×250）；盒体 750×430×220，18mm 托底，配 450mm 三节滑轨（建议重载）。', '高'],
    ['B 区四门', '左侧 4 门按每门 400 均分，每 2 门对开。', '低'],
    ['无拉手', '按斜边免拉手 + 按弹器设计；如需明装拉手，另计五金与开孔。', '中'],
    ['85 吋电视', '按 16:9 约 1882×1058 占位，四周缝约 34 / 46mm；最终以电视型号与挂架尺寸复核。', '高'],
    ['E 区空调位', '取消右下柜门，按小米自然风 Pro 340×405×1863 预留落地设备位：不设底板与顶板，净高 1880，前凸约 202（约半个机身）。空调不计入拆单与预算，需预留 16A 插座与冷凝水排放。', '高'],
    ['踢脚与灯带', '参数表未含踢脚线与灯带；如需踢脚，底柜需内退 60–80 或加装踢脚板。', '中'],
    ['现场精度', '墙面垂直度 ≤3mm/2m、地面平整度 ≤2mm/2m；超差需现场调整或加收口条。', '中']
  ];
  $('#assume').innerHTML = assume.map(([k, v, lv]) => `<div class="assume-row"><span class="lv lv-${lv === '高' ? 'hi' : lv === '中' ? 'mid' : 'lo'}">${lv}</span><div><h3>${k}</h3><p>${v}</p></div></div>`).join('');

  /* 构件索引 */
  const legend = $('#legend');
  WW.MODULES.forEach(m => {
    const items = B.CUT.filter(p => p.mod === m.k);
    const box = el('div', 'legend-group');
    box.innerHTML = `<h4>${m.k} · ${m.name}<small>· ${m.w}×${m.h}×${m.d}</small></h4>`;
    items.forEach(p => {
      const b = el('button', 'legend-item');
      b.innerHTML = `<span class="mono">${p.ref}</span><span>${p.name}</span><em>${fmt(p.L)}×${fmt(p.Wd)}×${p.thick}</em>`;
      b.onclick = () => window.VIEWER3D && window.VIEWER3D.selectByRef(p.ref);
      box.appendChild(b);
    });
    legend.appendChild(box);
  });
  $('#legendCount').textContent = B.CUT.length + ' 类';

  /* CSV */
  $('#csvBtn').onclick = () => {
    const head = ['编号', '名称', '数量', '长(mm)', '宽(mm)', '厚(mm)', '材质/颜色', '封边', '备注'];
    const body = rows.map(p => [p.ref, p.name, p.qty, Math.round(p.L), Math.round(p.Wd), p.thick,
      matName(p), p.edge, p.note || '']);
    const csv = '\ufeff' + [head, ...body].map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = '一体柜拆单表.csv'; a.click();
  };

  /* 导航高亮 */
  const links = [...document.querySelectorAll('#nav a')];
  const obs = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section').forEach(s => obs.observe(s));
})();
