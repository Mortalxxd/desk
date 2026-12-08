/* 交互：图纸缩放、3D 控制、构件卡片 */
(function () {
  const $ = s => document.querySelector(s);
  const nf = n => new Intl.NumberFormat('zh-CN').format(Math.round(n));

  /* ---------- 图纸切换 ---------- */
  const DRAW = [
    { k: 'overall', t: '整体标注图', note: '图 1　整体标注图：五段模块、总宽总高、门板分缝与深度口径；含图框与标题栏，可直接存图打印。', svg: () => WWDRAW.overall() },
    { k: 'front', t: '正立面图', note: '图 2　整体正立面：五段模块划分、门板分缝、开放区、台面与双侧高度链。', svg: () => WWDRAW.front() },
    { k: 'A', t: 'A 左通高柜', note: '图 3　A 段 500×2700×355（含门）：下部层板距地 1200，上部 1500 分 3 格，每格 500。', svg: () => WWDRAW.modView('A') },
    { k: 'B', t: 'B 餐边柜', note: '图 4　B 段 2400×2700：上柜 820 / 上翻 300 / 中空 580 / 底柜 1000；上柜 355（含门），上翻柜 280，底柜 500（含门），右下 4 只大抽屉；上翻门顶部铰链、向上翻开。', svg: () => WWDRAW.modView('B') },
    { k: 'C', t: 'C 通高高柜', note: '图 5　C 段 900×2700×355（含门）：两柜各 450，内部 6 格均分，层板 5 块。', svg: () => WWDRAW.modView('C') },
    { k: 'D', t: 'D 电视柜区', note: '图 6　D 段 2880×2700×355（含门）：顶柜 820 / 上翻 200 / 电视位 1150 / 中空 280 / 抽屉 250；下部 6 只抽屉。', svg: () => WWDRAW.modView('D') },
    { k: 'E', t: 'E 最右柜', note: '图 7　E 段 1120×2700×355（含门）：顶柜 820 双门；底柜 1880 左侧单门，右下预留立式空调设备位。', svg: () => WWDRAW.modView('E') },
    { k: 's1', t: '剖面 1-1', note: '图 8　B 段侧剖面：355 顶柜（柜体 337 + 门 18）、280 上翻柜、500 深底柜（柜体 482 + 门 18）；中空不设台面/层板。', svg: () => WWDRAW.section('B') },
    { k: 's2', t: '剖面 2-2', note: '图 9　D 段侧剖面：柜体 337 + 门 18 = 总深 355（含门），电视位净深 355，抽屉段 250 高，台面 25mm。', svg: () => WWDRAW.section('D') },
    { k: 'top', t: '俯视图', note: '图 10　平面关系：B 区底柜 500（含门）最突出；其余柜体 355（含门）。', svg: () => WWDRAW.top() },
    { k: 'pd', t: '门板大样', note: '图 11　通高门：498×2698，6 只 Ø35 杯铰，杯位距边 22，铰链中心自下 100 起均布。', svg: () => WWDRAW.doorDetail() },
    { k: 'ps', t: '侧板大样', note: '图 12　侧板 337 深：Ø5 双列系统孔，距前后边 37，孔距 32；后沿开 10×8mm 背板插槽。', svg: () => WWDRAW.sideDetail() },
    { k: 'pdr', t: '抽屉大样', note: '图 13　抽屉盒：B 区 4 只 750×430×220（面板 800×250），D 区 6 只 434×280×160（面板 480×250）；18mm 盒体，B 区 18mm 托底、D 区 9mm 底板入槽 8mm。', svg: () => WWDRAW.drawerDetail() }
  ];

  const tabs = $('#drawTabs'), stage = $('#cadstage'), wrap = $('#cadwrap');
  DRAW.forEach((d, i) => {
    const b = document.createElement('button');
    b.className = 'tab' + (i === 0 ? ' on' : ''); b.textContent = d.t; b.dataset.k = d.k;
    b.onclick = () => show(d, b);
    tabs.appendChild(b);
  });
  let current = DRAW[0];

  function show(d, btn) {
    current = d;
    stage.innerHTML = d.svg();
    wrap.classList.toggle('tall', ['A', 'B', 'C', 'D', 'E', 's1', 's2', 'pd', 'ps'].includes(d.k));
    $('#cadTitle').textContent = d.t;
    $('#cadNote').textContent = d.note;
    [...tabs.children].forEach(x => x.classList.toggle('on', x === btn));
    pz.reset();
  }

  /* ---------- 图纸缩放 ---------- */
  function panZoom(wrapEl, stageEl) {
    let s = 1, tx = 0, ty = 0;
    const pts = new Map(); let dist0 = 0, start = null, moved = 0;
    const apply = () => {
      stageEl.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
      wrapEl.style.touchAction = s > 1 ? 'none' : 'pan-y';
    };
    const zoomAt = (mx, my, k) => {
      const ns = Math.max(1, Math.min(14, s * k));
      const r = ns / s;
      tx = mx - (mx - tx) * r; ty = my - (my - ty) * r; s = ns;
      if (s === 1) { tx = 0; ty = 0; }
      apply();
    };
    wrapEl.addEventListener('pointerdown', e => {
      wrapEl.setPointerCapture(e.pointerId);
      const r = wrapEl.getBoundingClientRect();
      pts.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
      start = { x: e.clientX, y: e.clientY, tx, ty }; moved = 0; dist0 = 0;
    });
    wrapEl.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      const r = wrapEl.getBoundingClientRect();
      const p = { x: e.clientX - r.left, y: e.clientY - r.top };
      pts.set(e.pointerId, p);
      if (pts.size === 1 && start) {
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        moved += Math.abs(dx) + Math.abs(dy);
        if (s > 1) { tx = start.tx + dx; ty = start.ty + dy; apply(); }
      } else if (pts.size >= 2) {
        const a = [...pts.values()];
        const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        if (dist0) zoomAt((a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, d / dist0);
        dist0 = d; moved += 8;
      }
    });
    const up = e => {
      pts.delete(e.pointerId); dist0 = 0;
      if (pts.size === 0) start = null;
    };
    wrapEl.addEventListener('pointerup', up);
    wrapEl.addEventListener('pointercancel', up);
    wrapEl.addEventListener('wheel', e => {
      e.preventDefault();
      const r = wrapEl.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0014));
    }, { passive: false });
    wrapEl.addEventListener('dblclick', e => {
      const r = wrapEl.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, s > 2 ? 0.3 : 1.9);
    });
    const reset = () => { s = 1; tx = 0; ty = 0; apply(); };
    apply();
    return { reset, get s() { return s; }, zoom: k => zoomAt(wrapEl.clientWidth / 2, wrapEl.clientHeight / 2, k) };
  }
  const pz = panZoom(wrap, stage);

  document.querySelectorAll('.cad-actions [data-zoom]').forEach(b => {
    b.onclick = () => {
      const v = b.dataset.zoom;
      if (v === '0') pz.reset(); else pz.zoom(v > 0 ? 1.4 : 1 / 1.4);
    };
  });

  /* 全屏 */
  const card = document.querySelector('.cad-card');
  const fullBtn = document.querySelector('[data-full]');
  function toggleFull() {
    card.classList.toggle('full');
    fullBtn.textContent = card.classList.contains('full') ? '×' : '⤢';
    pz.reset();
  }
  fullBtn.onclick = toggleFull;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && card.classList.contains('full')) toggleFull(); });

  /* 存图：当前 SVG 图纸 → 白底 PNG，长边 4200px */
  async function savePng() {
    const svg = stage.querySelector('svg');
    if (!svg) return;
    const clone = svg.cloneNode(true);
    const srcEls = [svg, ...svg.querySelectorAll('*')];
    const dstEls = [clone, ...clone.querySelectorAll('*')];
    const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
      'font-family', 'font-size', 'font-weight', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'paint-order', 'opacity'];
    srcEls.forEach((el, i) => {
      const cs = getComputedStyle(el), st = dstEls[i].style;
      props.forEach(p => st.setProperty(p, cs.getPropertyValue(p)));
    });
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const vb = svg.viewBox.baseVal;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
      const scale = Math.min(4, 4200 / Math.max(vb.width, vb.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(vb.width * scale);
      cv.height = Math.round(vb.height * scale);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const a = document.createElement('a');
      a.download = '一体柜-' + current.t + '.png';
      a.href = cv.toDataURL('image/png');
      a.click();
    } catch (e) {
      alert('存图失败：' + e.message);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const saveBtn = document.querySelector('[data-save]');
  if (saveBtn) saveBtn.onclick = savePng;

  show(DRAW[0], tabs.children[0]);

  /* ---------- 3D 控制 ---------- */
  window.ON_PART_SELECT = function (p) {
    const card = $('#partCard');
    if (!p) { card.hidden = true; return; }
    const mod = WW.MODULES.find(m => m.k === p.mod);
    card.hidden = false;
    card.innerHTML = `<div class="pc-top"><span class="mono">${p.ref}</span><button id="pcClose" aria-label="关闭">×</button></div>
      <h4>${p.name}</h4>
      <dl>
        <div><dt>外廓尺寸</dt><dd class="mono">${nf(p.w)} × ${nf(p.h)} × ${nf(p.d)} mm</dd></div>
        <div><dt>所属模块</dt><dd>${p.mod} · ${mod ? mod.name : ''}</dd></div>
        <div><dt>材质</dt><dd>${p.kind === 'appliance' ? '设备占位（不计拆单）' : p.kind === 'tv' ? '电视占位（不计拆单）' : p.mat === '9' ? '9mm 中纤板插槽背板' : p.mat === '25' ? '25mm 胡桃台面' : ['door', 'drawer', 'flap'].includes(p.kind) ? '18mm PET 门板（颗粒板基材）' : p.col === WW.COLOR.walnut ? (window.VIEWER3D && window.VIEWER3D.getTheme() === 'oak' ? '18mm 原木色双饰面颗粒板' : '18mm 胡桃色双饰面颗粒板') : '18mm 米白双饰面颗粒板'}</dd></div>
        <div><dt>封边</dt><dd>${p.edge || '无'}</dd></div>
        ${p.note ? `<div><dt>备注</dt><dd>${p.note}</dd></div>` : ''}
      </dl>`;
    $('#pcClose').onclick = () => { card.hidden = true; };
  };

  const v3 = () => window.VIEWER3D;
  document.querySelectorAll('#views3d .chip').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('#views3d .chip').forEach(x => x.classList.toggle('on', x === b));
      v3() && v3().view(b.dataset.view);
    };
  });
  document.querySelectorAll('#layers3d [data-layer]').forEach(b => {
    b.onclick = () => {
      const hidden = !b.classList.contains('on');
      b.classList.toggle('on', hidden);
      b.setAttribute('aria-pressed', hidden);
      const v = v3();
      if (!v) return;
      if (b.dataset.layer === 'fronts') {
        v.setFronts(!hidden);
        b.textContent = hidden ? '显示柜门' : '隐藏柜门';
      } else {
        v.setBacks(!hidden);
        b.textContent = hidden ? '显示背板' : '隐藏背板';
      }
    };
  });
  const hint = document.querySelector('.viewer-hint');
  const PICK_HINT = { anim: '点击柜门 / 上翻门 / 抽屉可开合', info: '点击构件查看尺寸、材质与封边' };
  document.querySelectorAll('#pickMode [data-pick]').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('#pickMode [data-pick]').forEach(x => {
        const on = x === b;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on);
      });
      const v = v3();
      if (v) v.setPickMode(b.dataset.pick);
      if (hint) hint.textContent = PICK_HINT[b.dataset.pick];
    };
  });
  document.querySelectorAll('[data-theme]').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('[data-theme]').forEach(x => {
        const on = x.dataset.theme === b.dataset.theme;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on);
      });
      const v = v3();
      if (v) v.setTheme(b.dataset.theme);
      if (window.PREVIEW3D) window.PREVIEW3D.setTheme(b.dataset.theme);
    };
  });
  const ex = $('#explode');
  ex.oninput = () => v3() && v3().setExplode(+ex.value / 100);
  document.querySelectorAll('#dimsToggle button').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('#dimsToggle button').forEach(x => x.classList.toggle('on', x === b));
      v3() && v3().setDims(b.dataset.dim);
    };
  });
  $('#legendToggle').onclick = () => { const l = $('#legend'); l.hidden = !l.hidden; };

  /* 开料图放大 */
  const overlay = document.createElement('div');
  overlay.className = 'overlay'; overlay.hidden = true;
  overlay.innerHTML = '<div class="ov-head"><span id="ovTitle"></span><button id="ovClose">×</button></div><div class="ov-body"><div class="ov-stage"></div></div>';
  document.body.appendChild(overlay);
  const ovBody = overlay.querySelector('.ov-body'), ovStage = overlay.querySelector('.ov-stage');
  const opz = panZoom(ovBody, ovStage);
  function closeOverlay() { overlay.hidden = true; document.body.style.overflow = ''; }
  $('#ovClose').onclick = closeOverlay;
  overlay.addEventListener('click', e => { if (e.target === overlay) closeOverlay(); });
  document.addEventListener('click', e => {
    const fig = e.target.closest('.sheet-fig');
    if (!fig) return;
    const svg = fig.querySelector('svg').outerHTML;
    $('#ovTitle').textContent = '开料排版 · ' + fig.closest('.nest-card').querySelector('h3').textContent;
    ovStage.innerHTML = svg;
    opz.reset();
    overlay.hidden = false; document.body.style.overflow = 'hidden';
  });
})();
