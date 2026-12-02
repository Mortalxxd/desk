/* 方案预览：C 区通高柜鱼缸方案（独立模型，不进入 WW.PARTS / 拆单） */
(function () {
  const cv = document.getElementById('viewerC');
  if (!cv || !window.THREE) return;

  const D = 350, T = 18, W = 900, H = 2700;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x11151a);

  const camera = new THREE.PerspectiveCamera(32, 1, 10, 30000);
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.outputEncoding = THREE.sRGBEncoding;

  const group = new THREE.Group();
  scene.add(group);

  const geoCache = new Map();
  const boxGeo = (w, h, d) => {
    const k = w + '|' + h + '|' + d;
    if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
    return geoCache.get(k);
  };
  const matCache = new Map();
  const mat = (color, opt) => {
    const k = color + '|' + (opt ? JSON.stringify(opt) : '');
    if (!matCache.has(k)) {
      const o = Object.assign({ color: new THREE.Color(color), roughness: 0.72, metalness: 0.04 }, opt || {});
      delete o.noEdge; delete o.glass;
      matCache.set(k, new THREE.MeshStandardMaterial(o));
    }
    return matCache.get(k);
  };
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x14181c, transparent: true, opacity: 0.34 });
  const glassEdge = new THREE.LineBasicMaterial({ color: 0x8fc6d6, transparent: true, opacity: 0.35 });
  const wood = [];
  const OAK_WOOD = '#c9a87c';
  let theme = 'walnut';

  function box(w, h, d, x, y, z, color, opt) {
    const geo = boxGeo(w, h, d);
    const m = new THREE.Mesh(geo, mat(theme === 'oak' && color === C.walnut ? OAK_WOOD : color, opt));
    m.position.set(x + w / 2, y + h / 2, z + d / 2);
    if (!opt || !opt.noEdge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), opt && opt.glass ? glassEdge : edgeMat));
    group.add(m);
    if (color === C.walnut) wood.push(m);
    return m;
  }

  const C = { grey: '#b9bcb6', interior: '#e4e0d6', walnut: '#5f3f2b', back: '#cfc9bc' };
  const x0 = -W / 2, iw = W - 2 * T, cd = D - T;

  /* 柜体 */
  box(T, H, cd, x0, 0, 0, C.interior);
  box(T, H, cd, x0 + W - T, 0, 0, C.interior);
  box(iw, T, cd, x0 + T, 0, 0, C.interior);
  box(iw, T, cd, x0 + T, H - T, 0, C.interior);
  box(iw, H - 2 * T, 9, x0 + T, T, 0, C.back);

  /* 上下段中竖隔板，鱼缸段断开 */
  box(T, 1000 - T, cd, -T / 2, T, 0, C.interior);
  box(T, H - 1580 - T, cd, -T / 2, 1580, 0, C.interior);

  /* 1000 底板 / 1580 顶板（鱼缸上下沿） */
  box(iw, T, cd, x0 + T, 1000 - T, 0, C.walnut);
  box(iw, T, cd, x0 + T, 1580, 0, C.walnut);

  /* 下柜双门 0–1000 */
  for (let i = 0; i < 2; i++) box(449, 998, T, x0 + i * 450, 1, cd, C.grey);
  /* 上柜双门 1580–2700 */
  for (let i = 0; i < 2; i++) box(449, 1118, T, x0 + i * 450, 1581, cd, C.grey);

  /* 鱼缸段外框：两侧胡桃立板收口 */
  box(T, 580, 22, x0 + T, 1000, cd, C.walnut);
  box(T, 580, 22, x0 + W - 2 * T, 1000, cd, C.walnut);

  /* 鱼缸：800×540×300，玻璃 8mm，基本填满 580 高展示段 */
  const tw = 800, th = 540, td = 300;
  const tx = -tw / 2, tz = (D - td) / 2 + 10, ty = 1020;
  const glass = { transparent: true, opacity: 0.18, roughness: 0.08, metalness: 0.1, glass: true, depthWrite: false };
  /* 深色背景 */
  box(tw, th, 10, tx, ty, tz - 10, '#0b1216', { noEdge: true });
  /* 水体 */
  box(tw - 16, th - 40, td - 16, tx + 8, ty + 30, tz + 8, '#2f8fa3', { transparent: true, opacity: 0.28, roughness: 0.25, depthWrite: false });
  /* 底砂 */
  box(tw - 20, 40, td - 20, tx + 10, ty + 10, tz + 10, '#c9b48a', { noEdge: true });
  /* 玻璃四壁 + 底 */
  box(tw, th, 8, tx, ty, tz + td - 8, '#bfe6f0', glass);
  box(tw, th, 8, tx, ty, tz, '#bfe6f0', glass);
  box(8, th, td - 16, tx, ty, tz + 8, '#bfe6f0', glass);
  box(8, th, td - 16, tx + tw - 8, ty, tz + 8, '#bfe6f0', glass);
  box(tw - 16, 8, td - 16, tx + 8, ty, tz + 8, '#bfe6f0', glass);
  /* 顶部灯带 */
  box(tw - 60, 10, 40, tx + 30, ty + th - 24, tz + td / 2 - 20, '#f2f6ff', {
    emissive: new THREE.Color(0xdfefff), emissiveIntensity: 1.1, noEdge: true
  });

  /* 鱼 */
  const fishGeo = new THREE.SphereGeometry(1, 16, 12);
  const fishes = [];
  [['#e8843c', 0.42, -0.18, 0.62], ['#e8b23c', 0.5, 0.12, 0.48], ['#d95f4a', 0.34, 0.06, 0.36]].forEach(([col, s, yy, ph], i) => {
    const f = new THREE.Mesh(fishGeo, mat(col, { roughness: 0.55 }));
    f.scale.set(115 * s, 42 * s, 20 * s);
    f.position.set(tx + tw * (0.35 + 0.2 * i), ty + th * 0.55 + yy * 60, tz + td * 0.55);
    group.add(f);
    fishes.push({ m: f, y: f.position.y, ph, sp: 0.5 + i * 0.17, amp: 140 - i * 28 });
  });

  /* 地面 */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: 0x191f26, roughness: 0.94 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3;
  scene.add(floor);

  /* 灯光 */
  scene.add(new THREE.HemisphereLight(0xdfe8f2, 0x1a1d21, 0.7));
  const key = new THREE.DirectionalLight(0xfff3e2, 0.95); key.position.set(-2600, 3600, 3200); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbcd4e8, 0.42); fill.position.set(3000, 1800, 1600); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd9ad, 0.55); rim.position.set(800, 2400, -2600); scene.add(rim);
  const tankLight = new THREE.PointLight(0x9fd8ff, 0.9, 1800); tankLight.position.set(0, 1420, 240); scene.add(tankLight);

  /* 相机控制 */
  const target = new THREE.Vector3(0, 1330, D / 2);
  let radius = 5200, theta = 0.34, phi = 1.32;
  let drag = false, px = 0, py = 0, homed = false;

  /* 整体视角：按当前画幅比例算出可完整容纳柜体的距离 */
  function homeView() {
    const v = camera.fov * Math.PI / 180;
    const rV = (H / 2 + 170) / Math.tan(v / 2);
    const rH = (W / 2 + 300) / Math.tan(Math.atan(Math.tan(v / 2) * camera.aspect));
    radius = Math.max(rV, rH) * 1.1;
    target.set(0, 1330, D / 2);
    theta = 0.34; phi = 1.32;
  }

  function updateCam() {
    const sp = Math.sin(phi), cp = Math.cos(phi);
    camera.position.set(
      target.x + radius * sp * Math.sin(theta),
      target.y + radius * cp,
      target.z + radius * sp * Math.cos(theta)
    );
    camera.lookAt(target);
  }

  function resize() {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    if (!homed) { homed = true; homeView(); }
  }
  new ResizeObserver(resize).observe(cv);
  window.addEventListener('resize', resize);

  cv.addEventListener('pointerdown', e => {
    drag = true; px = e.clientX; py = e.clientY;
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    theta -= (e.clientX - px) * 0.006;
    phi = Math.max(0.62, Math.min(1.62, phi - (e.clientY - py) * 0.004));
    px = e.clientX; py = e.clientY;
  });
  const stop = () => { drag = false; };
  cv.addEventListener('pointerup', stop);
  cv.addEventListener('pointercancel', stop);
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    radius = Math.max(2600, Math.min(12000, radius + e.deltaY * 2.2));
  }, { passive: false });

  const resetBtn = document.getElementById('previewReset');
  if (resetBtn) resetBtn.onclick = () => homeView();

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.elapsedTime;
    fishes.forEach(f => {
      f.m.position.x = -tw / 2 + tw * 0.5 + Math.sin(t * f.sp + f.ph) * f.amp;
      f.m.position.y = f.y + Math.sin(t * 1.3 + f.ph) * 12;
      f.m.rotation.y = Math.cos(t * f.sp + f.ph) > 0 ? 0 : Math.PI;
    });
    updateCam();
    renderer.render(scene, camera);
  }
  resize(); updateCam(); animate();

  window.PREVIEW3D = {
    resetView: homeView,
    setTheme(t) {
      theme = t === 'oak' ? 'oak' : 'walnut';
      wood.forEach(m => { m.material = mat(theme === 'oak' ? OAK_WOOD : C.walnut); });
    }
  };
})();
