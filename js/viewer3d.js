/* Three.js 交互 3D：旋转/缩放/平移、拆解、尺寸标注、点选 */
(function () {
  const canvas = document.getElementById('viewer3d');
  if (!canvas || !window.THREE) return;
  const { PARTS, W, H } = WW;
  const CX = -W / 2, CZ = -250;
  const scene = new THREE.Scene();
  // Three r128 不会自动把十六进制色从 sRGB 转线性，开启 sRGB 输出后需手动转换，否则整体发白
  const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
  scene.background = lin(0xe8e8e3);
  scene.fog = new THREE.Fog(lin(0xe8e8e3), 16000, 34000);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.NoToneMapping;

  let camera = new THREE.PerspectiveCamera(40, 1, 20, 60000);
  const target = new THREE.Vector3(0, 1350, 0);
  let radius = 12000, theta = 0.34, phi = 1.4;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfcac1, 0.62));
  const key = new THREE.DirectionalLight(0xffffff, 0.74); key.position.set(4200, 6800, 7200); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.27); fill.position.set(-5200, 2400, 4200); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xfff2dd, 0.24); rim.position.set(0, 3200, -6000); scene.add(rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26000, 14000), new THREE.MeshStandardMaterial({ color: lin(0x9c8163), roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -2; scene.add(floor);
  const grid = new THREE.GridHelper(20000, 40, 0x7f6549, 0x8d7458);
  grid.position.y = 0; grid.material.opacity = 0.4; grid.material.transparent = true; scene.add(grid);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(9000, 3200), new THREE.MeshStandardMaterial({ color: lin(0xd2d3ce), roughness: 1 }));
  wall.position.set(0, 1600, -270); scene.add(wall);

  const matCache = {}, mat = c => matCache[c] || (matCache[c] = new THREE.MeshStandardMaterial({ color: lin(c), roughness: 0.72, metalness: 0.04 }));
  /* 木色主题：深胡桃（默认）/ 原木色，只替换木饰面，灰色门板与内部浅色不变 */
  const OAK = {
    [WW.COLOR.walnut]: '#c9a87c',
    [WW.COLOR.walnutLight]: '#ddc19a',
    [WW.COLOR.niche]: '#8d6d4c'
  };
  let theme = 'walnut';
  const themeCol = c => theme === 'oak' && OAK[c] ? OAK[c] : c;
  const geoCache = new Map();
  function boxGeo(w, h, d) {
    const k = w + '|' + h + '|' + d;
    if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
    return geoCache.get(k);
  }
  const model = new THREE.Group(); scene.add(model);
  const meshes = [];
  const movers = [];
  let explodeV = 0;
  let showFronts = true, showBacks = true;
  let pickMode = 'anim';
  function applyLayers() {
    meshes.forEach(m => {
      const k = m.userData.p.kind;
      if (k === 'door' || k === 'drawer' || k === 'flap') m.visible = showFronts;
      else if (k === 'back') m.visible = showBacks;
    });
    if (selected && !selected.visible) selectMesh(null);
  }
  const edgeMat = new THREE.LineBasicMaterial({ color: lin('#3a3228'), transparent: true, opacity: 0.36 });

  /* 门板铰链侧：同模块、同高同宽的门按 x 排序两两成对，左门左铰、右门右铰 */
  const doorGroups = new Map();
  PARTS.filter(p => p.kind === 'door').forEach(p => {
    const k = `${p.mod}|${Math.round(p.y)}|${Math.round(p.h)}|${Math.round(p.w)}`;
    if (!doorGroups.has(k)) doorGroups.set(k, []);
    doorGroups.get(k).push(p);
  });
  const hingeLeft = new Set();
  doorGroups.forEach(list => {
    list.sort((a, b) => a.x - b.x);
    if (list.length >= 2) {
      for (let i = 0; i < list.length; i += 2) hingeLeft.add(list[i].ref);
    } else {
      const md = WW.MODULES.find(x => x.k === list[0].mod);
      if (!md || list[0].x + list[0].w / 2 < md.x + md.w / 2) hingeLeft.add(list[0].ref);
    }
  });

  /* 立式空调：按外形件拼出八棱柱机身 + 黑色出风带 + 蓝色氛围环 */
  const acMatCache = {};
  function acMat(q) {
    const key = [q.color, q.metalness, q.roughness, q.emissive, q.emissiveIntensity].join('|');
    if (!acMatCache[key]) {
      acMatCache[key] = new THREE.MeshStandardMaterial({
        color: lin(q.color),
        metalness: q.metalness || 0.2,
        roughness: q.roughness || 0.5,
        emissive: q.emissive ? lin(q.emissive) : 0x000000,
        emissiveIntensity: q.emissiveIntensity || 0,
        flatShading: true
      });
    }
    return acMatCache[key];
  }
  function buildAC(p) {
    const cx = p.x + p.w / 2 + CX, cz = p.z + p.d / 2 + CZ;
    const g = new THREE.Group();
    WW.acDetail(p).forEach(q => {
      let geo;
      if (q.shape === 'oct') {
        geo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, false);
        geo.rotateY(-Math.PI / 8);
        geo.scale(q.w / 2, q.h, q.d / 2);
      } else {
        geo = new THREE.BoxGeometry(q.w, q.h, q.d);
      }
      const m = new THREE.Mesh(geo, acMat(q));
      m.position.set(cx + q.x, q.y + q.h / 2, cz + q.z);
      g.add(m);
    });
    model.add(g);
  }

  PARTS.forEach(p => {
    if (p.kind === 'appliance') {
      // 不可见拾取体，选中框与点选尺寸仍可用；外形由 buildAC 绘制
      const hit = new THREE.Mesh(boxGeo(p.w, p.h, p.d), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(p.x + p.w / 2 + CX, p.y + p.h / 2, p.z + p.d / 2 + CZ);
      hit.userData.p = p; hit.userData.base = hit.position.clone(); hit.userData.baseColor = p.col;
      model.add(hit); meshes.push(hit);
      buildAC(p);
      return;
    }
    const geo = boxGeo(p.w, p.h, p.d);
    const m = new THREE.Mesh(geo, mat(themeCol(p.col)));
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edgeMat));
    m.userData.p = p;
    m.userData.baseColor = p.col;
    if (p.kind === 'flap') {
      // 上翻门：以顶部门缝为轴，点击向上翻开
      const pivot = new THREE.Group();
      pivot.position.set(p.x + p.w / 2 + CX, p.y + p.h, p.z + p.d + CZ);
      pivot.userData.base = pivot.position.clone();
      m.position.set(0, -p.h / 2, -p.d / 2);
      pivot.add(m); model.add(pivot);
      m.userData.pivot = pivot;
      movers.push({ mesh: m, pivot, type: 'flap', open: false, ang: 0, max: 1.28, sign: -1 });
    } else if (p.kind === 'door') {
      // 平开门：以门缝侧为竖轴，点击向外打开
      const left = hingeLeft.has(p.ref);
      const pivot = new THREE.Group();
      pivot.position.set(p.x + (left ? 0 : p.w) + CX, p.y + p.h / 2, p.z + p.d / 2 + CZ);
      pivot.userData.base = pivot.position.clone();
      m.position.set(left ? p.w / 2 : -p.w / 2, 0, 0);
      pivot.add(m); model.add(pivot);
      m.userData.pivot = pivot;
      movers.push({ mesh: m, pivot, type: 'door', open: false, ang: 0, max: 1.52, sign: left ? -1 : 1 });
    } else {
      m.position.set(p.x + p.w / 2 + CX, p.y + p.h / 2, p.z + p.d / 2 + CZ);
      m.userData.base = m.position.clone();
      model.add(m);
      if (p.kind === 'drawer') movers.push({ mesh: m, type: 'drawer', open: false, ang: 0, max: 0 });
    }
    meshes.push(m);
  });
  function toggleFront(m) {
    const h = movers.find(x => x.mesh === m);
    if (h) h.open = !h.open;
  }

  /* 尺寸标注 */
  const dimAll = new THREE.Group(), dimOver = new THREE.Group();
  scene.add(dimOver, dimAll);
  function label(text, x, y, z, size = 320) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,253,247,0.92)'; g.fillRect(8, 22, 496, 84);
    g.strokeStyle = '#8a5a33'; g.lineWidth = 4; g.strokeRect(8, 22, 496, 84);
    g.fillStyle = '#2a241c'; g.font = '600 68px "DIN Alternate", "PingFang SC", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66);
    const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter; tex.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.position.set(x, y, z); sp.scale.set(size * 4, size, 1);
    sp.renderOrder = 999;
    return sp;
  }
  const lineMat = new THREE.LineBasicMaterial({ color: lin(0x8a5a33) });
  function dimLine(a, b, text, group) {
    const g = new THREE.BufferGeometry().setFromPoints([a, b]);
    group.add(new THREE.Line(g, lineMat));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    group.add(label(text, mid.x, mid.y, mid.z + 60, 260));
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // 总体尺寸
  dimLine(V(CX, -260, 420), V(-CX, -260, 420), '7800', dimOver);
  dimLine(V(CX - 420, 0, 420), V(CX - 420, H, 420), '2700', dimOver);
  dimLine(V(-CX + 420, 120, CZ), V(-CX + 420, 120, CZ + 500), '500', dimOver);
  // 分段宽度
  WW.MODULES.forEach(m => {
    dimLine(V(m.x + CX, -620, 420), V(m.x + m.w + CX, -620, 420), String(m.w), dimAll);
  });
  // 高度链：B 左、D 右
  [[500, [[0, 1000], [1000, 1580], [1580, 1880], [1880, 2700]]], [3800, [[0, 250], [250, 530], [530, 1680], [1680, 1880], [1880, 2700]]]].forEach(([x, levels]) => {
    const bx = x + CX - 160;
    levels.forEach(([a, b]) => dimLine(V(bx, a, 380), V(bx, b, 380), String(b - a), dimAll));
  });
  dimAll.visible = false;

  /* 选择框 */
  const dummy = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); dummy.visible = false; scene.add(dummy);
  const selBox = new THREE.BoxHelper(dummy, lin(0xc2703a));
  selBox.visible = false; scene.add(selBox);
  let selected = null;
  const onSel = window.ON_PART_SELECT || function () {};
  function selectMesh(m) {
    selected = m;
    if (!m) { selBox.visible = false; onSel(null); return; }
    selBox.setFromObject(m); selBox.visible = true;
    onSel(m.userData.p);
  }

  /* 控制 */
  const pointers = new Map();
  let lastPinch = 0, moved = 0, last = { x: 0, y: 0 };
  const el = renderer.domElement;
  el.style.touchAction = 'none';
  function local(e) { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId); pointers.set(e.pointerId, local(e));
    moved = 0; last = local(e); lastPinch = 0;
  });
  el.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const p = local(e); pointers.set(e.pointerId, p);
    if (pointers.size === 1) {
      const dx = p.x - last.x, dy = p.y - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      theta -= dx * 0.006;
      phi = Math.max(0.22, Math.min(1.52, phi - dy * 0.005));
      last = p;
    } else if (pointers.size >= 2) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinch) radius = Math.max(1600, Math.min(30000, radius * lastPinch / d));
      lastPinch = d;
      moved += 6;
    }
  });
  function endPointer(e) {
    if (pointers.size === 1 && moved < 8) pick(e);
    pointers.delete(e.pointerId); lastPinch = 0;
  }
  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); lastPinch = 0; });
  el.addEventListener('wheel', e => { e.preventDefault(); radius = Math.max(1600, Math.min(30000, radius * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
  el.addEventListener('dblclick', () => { radius = Math.max(1800, radius * 0.55); });

  function pan(dx, dy) {
    const r = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
    const u = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
    target.addScaledVector(r, -dx * radius * 0.0016);
    target.addScaledVector(u, dy * radius * 0.0016);
    target.y = Math.max(-800, Math.min(4200, target.y));
    target.x = Math.max(-6000, Math.min(6000, target.x));
  }
  const ray = new THREE.Raycaster();
  function pick(e) {
    const p = local(e);
    ray.setFromCamera(new THREE.Vector2(p.x / el.clientWidth * 2 - 1, -(p.y / el.clientHeight) * 2 + 1), camera);
    const hit = ray.intersectObjects(meshes.filter(m => m.visible), false)[0];
    if (pickMode === 'info') {
      selectMesh(hit ? hit.object : null);
    } else {
      selectMesh(null);
      if (hit) toggleFront(hit.object);
    }
  }

  function resize() {
    const r = el.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (!fit.done) { fit.done = true; fitView(); }
  }
  const fit = { done: false };
  function fitView() {
    const v = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(v / 2) * camera.aspect);
    const narrow = camera.aspect < 1;
    radius = Math.max((W / 2 + 950) / Math.tan(hf / 2) * (narrow ? 1.15 : 1.08), H / 2 / Math.tan(v / 2) * 1.15, 7000);
    target.set(0, 1350, 0); theta = narrow ? 0.16 : 0.32; phi = 1.36;
  }
  /* 左右 45° 侧视：逐步拉远，直到整墙四角都落在画面安全区内 */
  function sideView(dir) {
    target.set(0, 1300, 0);
    theta = dir * 0.78;
    phi = 1.36;
    const corners = [];
    [CX, -CX].forEach(x => [0, H].forEach(y => [-270, 320].forEach(z => corners.push(V(x, y, z)))));
    radius = 6000;
    for (let i = 0; i < 24; i++) {
      updateCam();
      camera.updateMatrixWorld();
      const fit = corners.every(p => {
        const q = p.clone().project(camera);
        return Math.abs(q.x) <= 0.9 && Math.abs(q.y) <= 0.86;
      });
      if (fit) break;
      radius *= 1.06;
    }
  }
  function updateCam() {
    camera.position.set(
      target.x + radius * Math.sin(phi) * Math.sin(theta),
      target.y + radius * Math.cos(phi),
      target.z + radius * Math.sin(phi) * Math.cos(theta)
    );
    camera.lookAt(target);
  }
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    updateCam();
    movers.forEach(h => {
      const want = h.open ? 1 : 0;
      h.ang += (want - h.ang) * 0.18;
      if (h.type === 'flap') h.pivot.rotation.x = h.sign * h.ang * h.max;
      else if (h.type === 'door') h.pivot.rotation.y = h.sign * h.ang * h.max;
      else {
        const ex = h.mesh.userData.p.ex || [0, 0, 0];
        h.mesh.position.z = h.mesh.userData.base.z + ex[2] * explodeV * 900 + h.ang * 380;
      }
    });
    if (selBox.visible && selected) selBox.setFromObject(selected);
    renderer.render(scene, camera);
  }
  resize(); updateCam(); animate();

  window.VIEWER3D = {
    selectByRef(ref) {
      const m = meshes.find(x => x.userData.p.ref === ref);
      if (m) { selectMesh(m); this.focusOn(m.userData.p); }
    },
    focusOn(p) {
      target.set(p.x + p.w / 2 + CX, p.y + p.h / 2, 0);
      radius = Math.max(p.w, p.h) * 2.2 + 800;
    },
    setExplode(v) {
      explodeV = v;
      PARTS.forEach((p, i) => {
        const m = meshes[i], ex = p.ex || [0, 0, 0];
        const obj = m.userData.pivot || m;
        const b = obj.userData.base;
        obj.position.set(b.x + ex[0] * v * 900, b.y + ex[1] * v * 900, b.z + ex[2] * v * 900);
      });
      if (selected) selBox.setFromObject(selected);
    },
    setDims(mode) { dimOver.visible = mode !== 'off'; dimAll.visible = mode === 'all'; },
    setPickMode(v) {
      pickMode = v === 'info' ? 'info' : 'anim';
      if (pickMode !== 'info') selectMesh(null);
    },
    getPickMode() { return pickMode; },
    setFronts(v) { showFronts = !!v; applyLayers(); },
    setBacks(v) { showBacks = !!v; applyLayers(); },
    getLayers() { return { fronts: showFronts, backs: showBacks }; },
    setTheme(t) {
      theme = t === 'oak' ? 'oak' : 'walnut';
      meshes.forEach(m => {
        if (m.userData.p.kind === 'appliance') return;
        m.material = mat(themeCol(m.userData.baseColor));
      });
    },
    getTheme() { return theme; },
    view(name) {
      if (name === 'all') fitView();
      if (name === 'sideL') sideView(-1);
      if (name === 'sideR') sideView(1);
    },
    reset() { this.setExplode(0); selectMesh(null); fitView(); }
  };
})();
