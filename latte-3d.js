(() => {
  const mount = document.querySelector('#journeyCup');
  if (!mount) return;

  const boot3D = async () => {
    let THREE;
    try {
      THREE = await import('./assets/vendor/three.module.js');
    } catch (error) {
      console.warn('HUMMUS 3D latte: the local 3D engine could not be loaded; using the CSS fallback.', error);
      return;
    }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let renderer;
  let resizeObserver;
  let visibilityObserver;
  let isVisible = true;
  let elapsed = 0;
  let lastTime = 0;

  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      premultipliedAlpha: false
    });
  } catch (error) {
    console.warn('HUMMUS 3D latte: WebGL is unavailable; using the CSS fallback.', error);
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.domElement.className = 'latte-webgl-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.setAttribute('role', 'presentation');
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0.08, 0.35, 8.35);
  camera.lookAt(0, 0.08, 0);

  const hemisphere = new THREE.HemisphereLight(0xffead4, 0x3c2418, 1.85);
  scene.add(hemisphere);

  const keyLight = new THREE.DirectionalLight(0xffe6ca, 3.2);
  keyLight.position.set(-3.8, 5.2, 4.6);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf1c89d, 1.25);
  fillLight.position.set(4.2, 1.5, 2.8);
  scene.add(fillLight);

  const rimLight = new THREE.PointLight(0xfff1df, 28, 12, 2);
  rimLight.position.set(-2.7, 2.6, -2.5);
  scene.add(rimLight);

  function makeLatteTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas texture is unavailable.');

    ctx.save();
    ctx.beginPath();
    ctx.arc(512, 512, 506, 0, Math.PI * 2);
    ctx.clip();

    const base = ctx.createRadialGradient(430, 335, 30, 512, 512, 600);
    base.addColorStop(0, '#d49a65');
    base.addColorStop(0.36, '#a96237');
    base.addColorStop(0.76, '#6b351f');
    base.addColorStop(1, '#3a1c12');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 1024, 1024);

    const crema = ctx.createRadialGradient(512, 512, 370, 512, 512, 505);
    crema.addColorStop(0, 'rgba(255,224,184,0)');
    crema.addColorStop(0.82, 'rgba(238,185,128,0.08)');
    crema.addColorStop(0.94, 'rgba(246,207,158,0.36)');
    crema.addColorStop(1, 'rgba(67,31,17,0.38)');
    ctx.fillStyle = crema;
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(247,211,169,0.22)';
    ctx.beginPath();
    ctx.arc(512, 512, 476, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle crema flecks and tiny microfoam bubbles.
    for (let i = 0; i < 150; i += 1) {
      const angle = i * 2.3999632297;
      const radius = 280 + ((i * 47) % 190);
      const x = 512 + Math.cos(angle) * radius;
      const y = 512 + Math.sin(angle) * radius;
      const size = 1.4 + ((i * 13) % 9) * 0.34;
      ctx.beginPath();
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,235,204,0.22)' : 'rgba(55,25,14,0.13)';
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    // A layered milk rosetta: broad lower leaves taper into a fine tulip crown.
    const milk = ctx.createLinearGradient(330, 240, 700, 820);
    milk.addColorStop(0, '#fff9e9');
    milk.addColorStop(0.48, '#f5e2c5');
    milk.addColorStop(1, '#d9b98f');

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i += 1) {
      const y = 770 - i * 78;
      const width = 142 - i * 13;
      const rise = 43 + i * 1.5;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(512, y + 27);
        ctx.bezierCurveTo(
          512 + side * width * 0.18, y + 12,
          512 + side * width * 0.72, y + 10,
          512 + side * width, y - rise
        );
        ctx.bezierCurveTo(
          512 + side * width * 0.78, y + 22,
          512 + side * width * 0.34, y + 37,
          512, y + 27
        );
        ctx.closePath();
        ctx.fillStyle = milk;
        ctx.globalAlpha = 0.94;
        ctx.fill();
        ctx.globalAlpha = 0.82;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,250,235,0.88)';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(512 + side * 5, y + 19);
        ctx.quadraticCurveTo(
          512 + side * width * 0.5, y + 2,
          512 + side * width * 0.88, y - rise + 12
        );
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255,252,240,0.74)';
        ctx.stroke();
      }
    }

    // Tulip crown and the continuous central stem.
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(512, 286);
    ctx.bezierCurveTo(425, 248, 425, 167, 512, 135);
    ctx.bezierCurveTo(599, 167, 599, 248, 512, 286);
    ctx.fillStyle = milk;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,250,237,0.92)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(512, 830);
    ctx.bezierCurveTo(485, 650, 535, 468, 512, 205);
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(255,248,229,0.98)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(512, 794);
    ctx.quadraticCurveTo(450, 770, 399, 730);
    ctx.moveTo(512, 794);
    ctx.quadraticCurveTo(574, 770, 625, 730);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,246,224,0.9)';
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    texture.needsUpdate = true;
    return texture;
  }

  function makeGroundShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const gradient = ctx.createRadialGradient(256, 128, 8, 256, 128, 125);
    gradient.addColorStop(0, 'rgba(22,12,7,0.48)');
    gradient.addColorStop(0.45, 'rgba(31,18,11,0.22)');
    gradient.addColorStop(1, 'rgba(31,18,11,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 256);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  const shadowTexture = makeGroundShadow();
  if (shadowTexture) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 2.7),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        depthWrite: false,
        opacity: 0.9
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0.12, -1.58, -0.08);
    scene.add(shadow);
  }

  const cup = new THREE.Group();
  cup.rotation.y = -0.22;
  scene.add(cup);

  const ceramic = new THREE.MeshPhysicalMaterial({
    color: 0xf1e3d0,
    roughness: 0.23,
    metalness: 0.025,
    clearcoat: 0.82,
    clearcoatRoughness: 0.17,
    side: THREE.DoubleSide
  });

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.99, 0.56, -0.08),
    new THREE.Vector3(1.42, 0.62, -0.12),
    new THREE.Vector3(1.82, 0.42, -0.15),
    new THREE.Vector3(1.94, 0.04, -0.15),
    new THREE.Vector3(1.86, -0.42, -0.13),
    new THREE.Vector3(1.54, -0.76, -0.1),
    new THREE.Vector3(1.02, -0.78, -0.06)
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 88, 0.155, 18, false),
    ceramic
  );
  handle.position.z = -0.12;
  handle.castShadow = true;
  handle.receiveShadow = true;
  cup.add(handle);

  const profile = [
    new THREE.Vector2(0.025, -1.43),
    new THREE.Vector2(0.68, -1.43),
    new THREE.Vector2(0.79, -1.4),
    new THREE.Vector2(0.86, -1.31),
    new THREE.Vector2(0.92, -1.08),
    new THREE.Vector2(1.0, -0.42),
    new THREE.Vector2(1.09, 0.42),
    new THREE.Vector2(1.16, 1.08),
    new THREE.Vector2(1.18, 1.17),
    new THREE.Vector2(1.105, 1.18),
    new THREE.Vector2(1.055, 1.1),
    new THREE.Vector2(1.01, 0.43),
    new THREE.Vector2(0.93, -0.36),
    new THREE.Vector2(0.85, -1.08),
    new THREE.Vector2(0.77, -1.28),
    new THREE.Vector2(0.68, -1.32),
    new THREE.Vector2(0.025, -1.32)
  ];

  const bodyGeometry = new THREE.LatheGeometry(profile, 144);
  bodyGeometry.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeometry, ceramic);
  body.castShadow = true;
  body.receiveShadow = true;
  cup.add(body);

  const rimMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf4e8d8,
    roughness: 0.2,
    metalness: 0.02,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12
  });
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.145, 0.052, 18, 144),
    rimMaterial
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.16;
  rim.castShadow = true;
  cup.add(rim);

  const innerCoffee = new THREE.Mesh(
    new THREE.CircleGeometry(1.055, 144),
    new THREE.MeshPhysicalMaterial({
      color: 0x472316,
      roughness: 0.34,
      clearcoat: 0.18,
      side: THREE.DoubleSide
    })
  );
  innerCoffee.rotation.x = -Math.PI / 2;
  innerCoffee.position.y = 1.105;
  cup.add(innerCoffee);

  const latte = new THREE.Mesh(
    new THREE.CircleGeometry(1.025, 144),
    new THREE.MeshPhysicalMaterial({
      map: makeLatteTexture(),
      roughness: 0.36,
      metalness: 0,
      clearcoat: 0.12,
      side: THREE.DoubleSide
    })
  );
  latte.rotation.x = -Math.PI / 2;
  latte.position.y = 1.112;
  cup.add(latte);

  const foot = new THREE.Mesh(
    new THREE.TorusGeometry(0.745, 0.075, 16, 120),
    rimMaterial
  );
  foot.rotation.x = Math.PI / 2;
  foot.position.y = -1.405;
  cup.add(foot);

  const footInset = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.045, 96),
    new THREE.MeshStandardMaterial({ color: 0xd4c0a7, roughness: 0.34 })
  );
  footInset.position.y = -1.43;
  cup.add(footInset);

  const steam = new THREE.Group();
  cup.add(steam);

  function addSteam(x, height, phase) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 1.27, 0.05),
      new THREE.Vector3(x - 0.12, 1.55, 0.06),
      new THREE.Vector3(x + 0.11, 1.84, 0.04),
      new THREE.Vector3(x - 0.06, 2.12, 0.02),
      new THREE.Vector3(x + 0.05, height, 0)
    ]);
    const material = new THREE.MeshBasicMaterial({
      color: 0xf8ead8,
      transparent: true,
      opacity: 0.26,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 42, 0.014, 7, false),
      material
    );
    mesh.userData.phase = phase;
    mesh.userData.baseY = 0;
    steam.add(mesh);
  }

  addSteam(-0.46, 2.56, 0.2);
  addSteam(0.02, 2.72, 1.8);
  addSteam(0.48, 2.54, 3.35);

  const clock = new THREE.Clock();

  function resize() {
    const rect = mount.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function render(time) {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    if (!reducedMotion.matches) elapsed += delta;

    if (!reducedMotion.matches) {
      cup.rotation.y = -0.22 + (elapsed / 34) * Math.PI * 2;
      cup.rotation.x = 0.035 + Math.sin(elapsed * 0.65) * 0.025;
      cup.position.y = Math.sin(elapsed * 0.88) * 0.065;

      steam.children.forEach((mesh) => {
        const phase = mesh.userData.phase;
        mesh.position.y = Math.sin(elapsed * 1.35 + phase) * 0.065;
        mesh.material.opacity = 0.12 + (0.5 + 0.5 * Math.sin(elapsed * 1.8 + phase)) * 0.2;
      });
    } else {
      cup.rotation.set(0.035, -0.22, 0);
      cup.position.y = 0;
      steam.children.forEach((mesh) => {
        mesh.material.opacity = 0.16;
      });
    }

    renderer.render(scene, camera);
  }

  function start() {
    if (isVisible && document.visibilityState !== 'hidden') {
      lastTime = 0;
      renderer.setAnimationLoop(render);
    }
  }

  function stop() {
    renderer.setAnimationLoop(null);
    lastTime = 0;
  }

  resize();
  render(0);
  mount.classList.add('webgl-ready');

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
  } else {
    window.addEventListener('resize', resize, { passive: true });
  }

  if ('IntersectionObserver' in window) {
    visibilityObserver = new IntersectionObserver((entries) => {
      isVisible = Boolean(entries[0] && entries[0].isIntersecting);
      if (isVisible) start();
      else stop();
    }, { threshold: 0.02 });
    visibilityObserver.observe(mount);
  } else {
    start();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
    else start();
  });

  reducedMotion.addEventListener?.('change', () => {
    if (reducedMotion.matches) {
      cup.rotation.set(0.035, -0.22, 0);
      cup.position.y = 0;
      steam.children.forEach((mesh) => { mesh.material.opacity = 0.16; });
      renderer.render(scene, camera);
    } else {
      start();
    }
  });

  renderer.domElement.addEventListener('webglcontextlost', () => {
    mount.classList.remove('webgl-ready');
    stop();
  }, { once: true });
  };

  if ('IntersectionObserver' in window) {
    const lazyObserver = new IntersectionObserver((entries, observer) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        boot3D();
      }
    }, { rootMargin: '280px 0px' });
    lazyObserver.observe(mount);
  } else {
    boot3D();
  }
})();
