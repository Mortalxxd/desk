/* 方案预览：整墙 7800 一体柜，C 区替换为鱼缸展示柜（不进入拆单） */
(function () {
  const canvas = document.getElementById('viewerC');
  if (!canvas || !window.THREE || !window.WW) return;
  const C = WW.COLOR;
  const CX = -WW.W / 2, Z0 = -175;
  const OAK = { [C.walnut]: '#c39a63', [C.walnutLight]: '#d9b98a', [C.niche]: '#8a6748' };
  let theme = 'walnut';

  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene();
  scene.background = lin(0xe9e9e5);

  const camera = new THREE.PerspectiveCamera(34, 1, 40, 60000);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = false;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfcac1, 0.78));
  const key = new THREE.DirectionalLight(0xffffff, 0.78); key.position.set(5200, 7800, 8600); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.3); fill.position.set(-6200, 2600, 4800); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xfff2dd, 0.22); rim.position.set(0, 3200, -6400); scene.add(rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16000, 8000), new THREE.MeshStandardMaterial({ color: lin(0x9c8163), roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -1, 1300); scene.add(floor);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(9000, 3200), new THREE.MeshStandardMaterial({ color: lin(0xd2d3ce), roughness: 1 }));
  wall.position.set(0, 1600, -200); scene.add(wall);

  const edgeWood = new THREE.LineBasicMaterial({ color: lin(0x4b3021) });
  const edgeLight = new THREE.LineBasicMaterial({ color: lin(0xb3a48d) });
  const meshes = [];

  function mat(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: lin(color), roughness: 0.62, metalness: 0.02 }, opts || {}));
  }
  function box(x, y, z, w, h, d, color, edge, opts) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
    m.position.set(x + w / 2, y + h / 2, z + d / 2);
    scene.add(m);
    if (edge) {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edge);
      m.add(e);
    }
    m.userData.base = color;
    meshes.push(m);
    return m;
  }

  /* ---------- 现有柜体（A/B/D/E），C 区单独重构 ---------- */
  WW.PARTS.filter(p => p.mod !== 'C' && p.kind !== 'appliance').forEach(p => {
    const wood = p.col === C.walnut || p.col === C.walnutLight || p.col === C.niche;
    box(p.x + CX, p.y, p.z + Z0, p.w, p.h, p.d, p.col, wood ? edgeWood : edgeLight, {
      roughness: p.kind === 'tv' ? 0.35 : 0.64
    });
  });

  /* ---------- E 区立式空调：八棱柱机身 + 黑色出风带 + 蓝色氛围环 ---------- */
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
  WW.PARTS.filter(p => p.kind === 'appliance').forEach(p => {
    const cx = p.x + p.w / 2 + CX, cz = p.z + p.d / 2 + Z0;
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
      scene.add(m);
    });
  });

  /* ---------- C 区：0-1000 双门 / 1000-1580 鱼缸 / 1580-2700 双门 ---------- */
  const X = 2900, W = 900, H = 2700, D = 355, T = 18, CD = D - T;
  const add = (x, y, z, w, h, d, col, edge) => box(X + x + CX, y, z + Z0, w, h, d, col, edge);
  // 侧板在鱼缸段断开，让 900 长鱼缸完整贯通
  [[0], [W - T]].forEach(([sx]) => {
    add(sx, 0, 0, T, 1000, CD, C.interior, edgeLight);
    add(sx, 1580, 0, T, H - 1580, CD, C.interior, edgeLight);
  });
  add(T, H - T, 0, W - 2 * T, T, CD, C.interior, edgeLight);
  add(T, 0, 0, W - 2 * T, T, CD, C.interior, edgeLight);
  add(T, T, 0, W - 2 * T, H - 2 * T, 9, C.backGrey, edgeLight);
  // 中竖隔板只在鱼缸上下柜体段存在，鱼缸段不分割
  add(W / 2 - T / 2, T, 0, T, 1000 - T, CD, C.interior, edgeLight);
  add(W / 2 - T / 2, 1580, 0, T, H - 1580 - T, CD, C.interior, edgeLight);
  // 鱼缸上下横板
  add(T, 1000, 0, W - 2 * T, T, CD, C.walnut, edgeWood);
  add(T, 1562, 0, W - 2 * T, T, CD, C.walnut, edgeWood);
  // 上下两组双门
  [[0, 1000], [1580, 1120]].forEach(([gy, gh]) => {
    for (let i = 0; i < 2; i++) add(i * 450 + 1, gy + 1, CD, 448, gh - 2, T, C.grey, edgeLight);
  });

  /* ---------- 鱼缸：900 长，完整跨在 C 区两组下柜上 ---------- */
  const TW = 900, TH = 540, TD = 300;
  const tx = X + W / 2 + CX, ty = 1018, tz = 16 + Z0;
  const glassMat = new THREE.MeshStandardMaterial({ color: lin(0xdff0f5), roughness: 0.06, metalness: 0.05, transparent: true, opacity: 0.2, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, TD), glassMat);
  glass.position.set(tx, ty + TH / 2, tz + TD / 2); glass.renderOrder = 3; scene.add(glass);
  glass.add(new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: lin(0x9fc4cd), transparent: true, opacity: 0.65 })));
  const water = new THREE.Mesh(new THREE.BoxGeometry(TW - 12, TH - 70, TD - 12), new THREE.MeshStandardMaterial({ color: lin(0x3d8ea6), roughness: 0.18, metalness: 0.05, transparent: true, opacity: 0.3, depthWrite: false }));
  water.position.set(tx, ty + 40 + (TH - 70) / 2, tz + TD / 2); water.renderOrder = 2; scene.add(water);
  box(tx - TW / 2 + 8, ty + 8, tz + 8, TW - 16, 32, TD - 16, '#b9a27c', false);
  // 顶部灯带
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(TW - 40, 8, TD - 40), new THREE.MeshStandardMaterial({ color: 0xfff6e6, emissive: lin(0xfff3dc), emissiveIntensity: 1.1 }));
  lamp.position.set(tx, ty + TH - 12, tz + TD / 2); scene.add(lamp);
  const tankLight = new THREE.PointLight(0xfff0d8, 0.7, 1900); tankLight.position.set(tx, ty + TH - 60, tz + TD / 2 + 120); scene.add(tankLight);

  const fish = [];
  const fishColors = ['#e8792f', '#f0a53c', '#d95f2b'];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(26, 14, 10), mat(fishColors[i], { roughness: 0.4 }));
    body.scale.set(1.55, 0.9, 0.7); g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(18, 44, 8), mat(fishColors[i], { roughness: 0.4 }));
    tail.rotation.z = Math.PI / 2; tail.position.x = -48; tail.scale.set(1, 0.42, 1); g.add(tail);
    scene.add(g);
    fish.push({ g, t: i * 2.1, sp: 0.32 + i * 0.05, rx: 250 - i * 40, ry: 120 - i * 18, rz: 70 - i * 12, y: ty + 160 + i * 90 });
  }

  /* ---------- 相机与交互 ---------- */
  let theta = 0.22, phi = 1.4, radius = 12000, moved = false;
  const target = new THREE.Vector3(0, 1330, 40);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function homeView() {
    const tanV = Math.tan((camera.fov * Math.PI) / 360);
    const tanH = tanV * camera.aspect;
    radius = Math.max((H / 2 + 280) / tanV, (WW.W / 2 + 460) / tanH) * 1.06;
    theta = 0.22; phi = 1.4; moved = false;
    applyCamera();
  }
  function applyCamera() {
    const sp = Math.sin(phi);
    camera.position.set(target.x + radius * Math.sin(theta) * sp, target.y + radius * Math.cos(phi), target.z + radius * Math.cos(theta) * sp);
    camera.lookAt(target);
  }

  let drag = null;
  const pts = new Map();
  function touchDist() {
    const a = [...pts.values()];
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
  }
  canvas.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY };
    else if (pts.size === 2) drag = { dist: touchDist() };
  });
  canvas.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1 && drag && drag.x !== undefined) {
      theta -= (e.clientX - drag.x) * 0.0052;
      phi = clamp(phi - (e.clientY - drag.y) * 0.0045, 0.42, 1.52);
      drag = { x: e.clientX, y: e.clientY };
      moved = true; applyCamera();
    } else if (pts.size === 2 && drag && drag.dist) {
      const d = touchDist();
      radius = clamp(radius * (drag.dist / Math.max(d, 1)), 2200, 42000);
      drag = { dist: d }; moved = true; applyCamera();
    }
  });
  const endPointer = e => {
    pts.delete(e.pointerId);
    if (pts.size === 1) { const p = [...pts.values()][0]; drag = { x: p.x, y: p.y }; }
    else drag = null;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    radius = clamp(radius * (1 + e.deltaY * 0.0011), 2200, 42000);
    moved = true; applyCamera();
  }, { passive: false });

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(r.width, 1), h = Math.max(r.height, 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!moved) homeView();
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  function setTheme(t) {
    theme = t === 'oak' ? 'oak' : 'walnut';
    meshes.forEach(m => {
      const base = m.userData.base;
      if (!base) return;
      m.material.color.copy(lin(theme === 'oak' && OAK[base] ? OAK[base] : base));
    });
  }

  const clock = new THREE.Clock();
  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    fish.forEach(f => {
      f.t += f.sp * dt;
      f.g.position.set(
        tx + Math.cos(f.t) * f.rx,
        f.y + Math.sin(f.t * 1.6) * f.ry * 0.5,
        tz + TD / 2 + Math.sin(f.t) * f.rz
      );
      f.g.rotation.y = -f.t + Math.PI / 2;
    });
    renderer.render(scene, camera);
  }
  loop();

  window.PREVIEW3D = { setTheme, resetView: homeView };
})();
