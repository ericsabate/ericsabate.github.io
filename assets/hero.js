/* The pavement of Barcelona as a chart.
   Panot tiles rise as bars, one hour overloads, nine tiles (nine extra dock doors) take the load. */
(() => {
  const box = document.getElementById('scene'), hero = document.getElementById('top');
  const es = document.documentElement.lang === 'es', pill = document.getElementById('pill'), btn = document.getElementById('motion');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.startHero = () => {
    const T = window.THREE;
    let ren;
    try { ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }) } catch (e) { return }
    const phone = innerWidth < 760;
    ren.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.75));
    ren.outputEncoding = T.sRGBEncoding;
    ren.shadowMap.enabled = true;
    ren.shadowMap.type = T.PCFSoftShadowMap;
    box.appendChild(ren.domElement);

    const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 90);
    const DAY = new T.Color('#d8d4cb'), NIGHT = new T.Color('#0b1626'), bg = DAY.clone();
    scene.background = bg;
    scene.fog = new T.Fog(bg, 17, 34);

    /* ---------- the panot tile, drawn once ---------- */
    const draw = (base, dark, mid, lite, soft) => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), k = 6.4;
      const flower = (fill, d) => {
        g.save(); g.translate(d, d); g.fillStyle = fill;
        for (const [x, y, a] of [[0, 0, 0], [256, 0, 1], [256, 256, 2], [0, 256, 3]]) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, 7.5 * k, a * Math.PI / 2, (a + 1) * Math.PI / 2); g.fill() }
        for (const [x, y, rx, ry] of [[20, 11, 4, 6.4], [20, 29, 4, 6.4], [11, 20, 6.4, 4], [29, 20, 6.4, 4]]) { g.beginPath(); g.ellipse(x * k, y * k, rx * k, ry * k, 0, 0, 7); g.fill() }
        g.beginPath(); g.arc(128, 128, 2.6 * k, 0, 7); g.fill(); g.restore();
      };
      g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      if (soft) g.filter = 'blur(3px)';
      flower(dark, 5); flower(lite, -4); flower(mid, 0);
      g.filter = 'none'; g.strokeStyle = soft ? '#555' : 'rgba(60,50,35,.28)'; g.lineWidth = 7; g.strokeRect(0, 0, 256, 256);
      const t = new T.CanvasTexture(c); t.anisotropy = 8; if (!soft) t.encoding = T.sRGBEncoding; return t;
    };
    const map = draw('#f4f1ea', '#c3bba9', '#e6e0d3', '#ffffff'), bump = draw('#999', '#777', '#fff', '#fff', true);
    const side = new T.MeshStandardMaterial({ roughness: .85 });
    const top = new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: .03, roughness: .8 });

    const NX = phone ? 20 : 42, NZ = phone ? 24 : 24, N = NX * NZ, DEEP = 5;
    const geo = new T.BoxGeometry(.982, DEEP, .982); geo.translate(0, -DEEP / 2, 0);
    const mesh = new T.InstancedMesh(geo, [side, side, top, side, side, side], N);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);

    const grout = new T.Mesh(new T.PlaneGeometry(90, 60), new T.MeshStandardMaterial({ color: new T.Color('#a59d8d').convertSRGBToLinear(), roughness: 1 }));
    grout.rotation.x = -Math.PI / 2; grout.position.y = -.16; scene.add(grout);

    const sun = new T.DirectionalLight('#fff1dc', 1); sun.position.set(-9, 8, 3); sun.castShadow = true;
    sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 15, bottom: -15, near: 1, far: 40 });
    const sky = new T.HemisphereLight('#dfeaff', '#a89a80', .42); scene.add(sun, sky);
    const lampW = new T.PointLight('#5b8fff', 0, 16, 1.6); lampW.position.set(3, 4, 4); scene.add(lampW);

    /* ---------- layout: one row of the pavement is the chart ---------- */
    const ox = phone ? 9 : 22, oz = phone ? 15 : 14;
    const X = new Float32Array(N), Z = new Float32Array(N), cur = new Float32Array(N), rnd = new Float32Array(N), col = new Float32Array(N * 3);
    const BARS = phone ? [.9, 1.25, 1.1, 1.6, 1.45, 1.05, .8] : [.95, .85, 1.2, 1.4, 1.15, 1.3, 1.55, 1.7, 1.5, 1.1, 1.25, .95, .75];
    const x0 = phone ? -3 : -2, HOT = phone ? 3 : 7, row = phone ? 1 : 0;
    const role = new Int16Array(N).fill(-1), door = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      X[i] = i % NX - ox; Z[i] = Math.floor(i / NX) - oz; rnd[i] = Math.abs(Math.sin(i * 91.7) * 437.5) % 1;
      const b = X[i] - x0; if (Z[i] === row && b >= 0 && b < BARS.length) role[i] = b;
      const hx = x0 + HOT; if (Z[i] >= row + 2 && Z[i] <= row + 4 && Math.abs(X[i] - hx) <= 1) door[i] = 1;   // 3 × 3 = nine doors
    }
    const C = { stone: new T.Color('#d6d1c6'), blue: new T.Color('#2f6ef5'), coral: new T.Color('#ff5a3c'), teal: new T.Color('#14b8a6') };
    for (const k in C) C[k].convertSRGBToLinear();
    for (let i = 0; i < N; i++) C.stone.toArray(col, i * 3);
    mesh.instanceColor = new T.InstancedBufferAttribute(col, 3);

    /* ---------- the story, on a loop ---------- */
    const LOOP = 13, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
    const rings = []; let said = '';
    const say = (key, html) => { if (said === key) return; said = key; if (key) pill.innerHTML = html; pill.className = key ? 'on ' + key : '' };
    const ptr = { x: 99, z: 99, on: 0 }, ray = new T.Raycaster(), ndc = new T.Vector2(), hit = new T.Vector3(), floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const aim = e => { const r = box.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, cam); return ray.ray.intersectPlane(floor, hit) };
    if (!calm) {
      hero.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && aim(e)) { ptr.x = hit.x; ptr.z = hit.z; ptr.on = 1 } });
      hero.addEventListener('pointerleave', () => ptr.on = 0);
      hero.addEventListener('pointerdown', e => { if (!e.target.closest('a,button') && aim(e)) rings.push({ x: hit.x, z: hit.z, t: now }) });
    }

    const o = new T.Object3D(), c = new T.Color(), v = new T.Vector3();
    let now = 0, ps = 0, night = 0, fired = -1;
    function frame(dt, snap) {
      now += dt;
      const t = calm ? 9 : now % LOOP, n = Math.floor(now / LOOP), intro = calm ? 1 : now;
      const over = sm(2.6, 4.2, t) * (1 - sm(6.2, 7.4, t)), fix = sm(6.2, 7.2, t) * (1 - sm(11.6, 12.8, t));
      if (!calm && t > 6.2 && fired !== n) { fired = n; rings.push({ x: x0 + HOT, z: row + 3, t: now }) }
      while (rings.length && now - rings[0].t > 4) rings.shift();
      ps += ((ptr.on ? 1 : 0) - ps) * (1 - Math.exp(-dt * 5));
      const kh = snap ? 1 : 1 - Math.exp(-dt * 7), kc = snap ? 1 : 1 - Math.exp(-dt * 5);
      for (let i = 0; i < N; i++) {
        const x = X[i], z = Z[i], b = role[i];
        let h = rnd[i] * .05 + .07 * Math.sin(x * .55 + now * .7) * Math.cos(z * .5 - now * .5), k = C.stone, mix = 0;
        if (b >= 0) {
          const near = Math.abs(b - HOT);
          h = BARS[b] * (.96 + .04 * Math.sin(now * .9 + b));
          k = C.blue; mix = 1;
          if (near <= 1) { h += over * (near ? .75 : 1.9) * (phone ? .7 : 1); if (over > .35) k = C.coral; else if (fix > .3) k = C.teal; h -= fix * (near ? .1 : .25) }
        } else if (door[i]) { h += fix * .55; k = C.teal; mix = fix }
        const dx = x - ptr.x, dz = z - ptr.z; h += ps * .5 * Math.exp(-(dx * dx + dz * dz) / 3.2) * (b >= 0 ? .4 : 1);
        for (const r of rings) { const a = now - r.t, d = Math.hypot(x - r.x, z - r.z) - a * 5.2; h += .42 * Math.exp(-d * d / .9) * Math.exp(-a * 1.1) }
        h *= sm(0, 1, intro * 1.1 - (Math.hypot(x, z - 6) * .055));
        cur[i] += (h - cur[i]) * kh;
        c.copy(C.stone); if (mix) c.lerp(k, mix); else c.multiplyScalar(.95 + rnd[i] * .09);
        const j = i * 3; col[j] += (c.r - col[j]) * kc; col[j + 1] += (c.g - col[j + 1]) * kc; col[j + 2] += (c.b - col[j + 2]) * kc;
        o.position.set(x, cur[i], z); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;

      /* scrolling down is the sun going down */
      const want = sm(.22, .85, scrollY / hero.offsetHeight); night += (want - night) * (snap ? 1 : 1 - Math.exp(-dt * 9));
      bg.copy(DAY).lerp(NIGHT, night); scene.fog.color.copy(bg);
      hero.style.setProperty('--ground', '#' + bg.getHexString());
      sun.intensity = 1.02 - .84 * night; sun.color.set('#fff1dc').lerp(c.set('#7fa2e8'), night); sun.position.set(-9 - 4 * night, 8 - 3 * night, 3);
      sky.intensity = .42 - .22 * night; lampW.intensity = 1.6 * night;
      place(calm ? 0 : Math.sin(now * .12) * .5);
      if (over > .4) say('hot', es ? '<b>215%</b> de carga, 32 camiones en cola' : '<b>215%</b> dock load, 32 trucks waiting'); else if (fix > .4) say('ok', es ? '<b>+9 muelles</b> 94%, sin cola' : '<b>+9 doors</b> 94%, no queue'); else say('');
      if (said) { v.set(x0 + HOT, cur[(row + oz) * NX + x0 + HOT + ox] + .35, row).project(cam); const w = box.clientWidth, hh = pill.offsetWidth / 2 + 14; pill.style.transform = `translate(${Math.min(w - hh, Math.max(hh, (v.x + 1) / 2 * w))}px,${(1 - v.y) / 2 * box.clientHeight}px) translate(-50%,-100%)` }
      ren.render(scene, cam);
    }
    function place(s) {
      if (phone) { cam.position.set(-3.2 + s * .5, 10.5, 15); cam.lookAt(-.2, 3.1, -3.1) }
      else { cam.position.set(-7.5 + s, 8.6, 14.5); cam.lookAt(.35, 1.75, -.4) }
    }
    function size() { const w = box.clientWidth, h = box.clientHeight; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = phone ? 40 : w / h < 1.4 ? 38 : 32; cam.updateProjectionMatrix(); if (!run) frame(0, true) }

    let run = false, seen = true, paused = calm, last = 0;
    const loop = ts => { if (!run) return; const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts; frame(dt); requestAnimationFrame(loop) };
    const set = () => { const go = seen && !paused && !document.hidden; if (go && !run) { run = true; last = performance.now(); requestAnimationFrame(loop) } else if (!go) run = false };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; set() }).observe(hero);
    document.addEventListener('visibilitychange', set);
    addEventListener('scroll', () => { if (paused && seen) frame(0, true) }, { passive: true });
    new ResizeObserver(size).observe(box);
    if (!calm) { btn.hidden = false; btn.onclick = () => { paused = !paused; btn.textContent = paused ? (es ? 'Reanudar animación' : 'Play motion') : (es ? 'Pausar animación' : 'Pause motion'); set() } }
    size(); if (calm) frame(0, true); else set();
    box.classList.add('on');
    window.__hero = { at: t => { paused = true; run = false; now = t; frame(0, true); frame(0, true) } };
  };
})();
