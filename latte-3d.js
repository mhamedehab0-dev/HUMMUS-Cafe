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
  const isMobile = window.matchMedia('(max-width: 700px)').matches;
  let renderer;
  let resizeObserver;
  let visibilityObserver;
  let isVisible = true;
  let elapsed = 0;
  let lastTime = 0;

  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isMobile,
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.6));
  renderer.domElement.className = 'latte-webgl-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.setAttribute('role', 'presentation');
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0.08, 2.05, 8.35);
  camera.lookAt(0, 0.08, 0);

  const hemisphere = new THREE.HemisphereLight(0xffead4, 0x3c2418, 1.85);
  scene.add(hemisphere);

  const keyLight = new THREE.DirectionalLight(0xffe6ca, 3.2);
  keyLight.position.set(-3.8, 5.2, 4.6);
  scene.add(keyLight);

  if (!isMobile) {
    const fillLight = new THREE.DirectionalLight(0xf1c89d, 1.25);
    fillLight.position.set(4.2, 1.5, 2.8);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xfff1df, 28, 12, 2);
    rimLight.position.set(-2.7, 2.6, -2.5);
    scene.add(rimLight);
  }

  function makeLatteTexture() {
    const canvas = document.createElement('canvas');
    const textureSize = isMobile ? 512 : 1024;
    canvas.width = textureSize;
    canvas.height = textureSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas texture is unavailable.');
    ctx.scale(textureSize / 1024, textureSize / 1024);

    ctx.save();
    ctx.beginPath();
    ctx.arc(512, 512, 506, 0, Math.PI * 2);
    ctx.clip();

    // A layered espresso base with a warm crema highlight.
    const base = ctx.createRadialGradient(390, 330, 24, 512, 512, 620);
    base.addColorStop(0, '#dba575');
    base.addColorStop(0.32, '#b87345');
    base.addColorStop(0.72, '#743c24');
    base.addColorStop(1, '#3d1d12');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 1024, 1024);

    const crema = ctx.createRadialGradient(512, 512, 356, 512, 512, 506);
    crema.addColorStop(0, 'rgba(255,226,190,0)');
    crema.addColorStop(0.73, 'rgba(255,218,174,0.025)');
    crema.addColorStop(0.9, 'rgba(239,184,125,0.22)');
    crema.addColorStop(0.97, 'rgba(248,211,163,0.5)');
    crema.addColorStop(1, 'rgba(67,31,17,0.38)');
    ctx.fillStyle = crema;
    ctx.fillRect(0, 0, 1024, 1024);

    // Fine crema freckles stay close to the edge, leaving the art clean.
    for (let i = 0; i < 176; i += 1) {
      const angle = i * 2.3999632297;
      const radius = 342 + ((i * 37) % 132);
      const x = 512 + Math.cos(angle) * radius;
      const y = 512 + Math.sin(angle) * radius;
      const size = 1.1 + ((i * 11) % 8) * 0.32;
      ctx.beginPath();
      ctx.fillStyle = i % 3 === 0
        ? 'rgba(255,238,211,0.28)'
        : 'rgba(61,27,15,0.16)';
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    const milk = ctx.createLinearGradient(340, 150, 690, 870);
    milk.addColorStop(0, '#fffdf3');
    milk.addColorStop(0.42, '#fff2dc');
    milk.addColorStop(0.78, '#ecd1aa');
    milk.addColorStop(1, '#d4ad80');

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Nine paired, tapered leaves build a balanced, feathered rosetta.
    for (let i = 0; i < 9; i += 1) {
      const y = 830 - i * 70;
      const spread = 154 - i * 11;
      const tipY = y - 50;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(512, y + 30);
        ctx.bezierCurveTo(
          512 + side * spread * 0.22, y - 4,
          512 + side * spread * 0.68, y - 10,
          512 + side * spread, tipY
        );
        ctx.bezierCurveTo(
          512 + side * spread * 0.82, y + 13,
          512 + side * spread * 0.34, y + 36,
          512, y + 30
        );
        ctx.closePath();
        ctx.fillStyle = milk;
        ctx.globalAlpha = 0.96;
        ctx.fill();
        ctx.globalAlpha = 0.78;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,250,237,0.9)';
        ctx.stroke();

        // A fine vein gives each leaf a wet-milk highlight.
        ctx.beginPath();
        ctx.moveTo(512 + side * 7, y + 22);
        ctx.quadraticCurveTo(
          512 + side * spread * 0.54, y + 2,
          512 + side * spread * 0.9, tipY + 11
        );
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(255,255,247,0.72)';
        ctx.stroke();
      }
    }

    // A clear, hand-poured heart replaces the straight central stem.
    const heartFill = ctx.createLinearGradient(390, 300, 650, 700);
    heartFill.addColorStop(0, '#fffef6');
    heartFill.addColorStop(0.55, '#fff2dd');
    heartFill.addColorStop(1, '#e8c69e');

    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(512, 674);
    ctx.bezierCurveTo(454, 625, 338, 542, 326, 430);
    ctx.bezierCurveTo(314, 328, 431, 274, 512, 383);
    ctx.bezierCurveTo(593, 274, 710, 328, 698, 430);
    ctx.bezierCurveTo(686, 542, 570, 625, 512, 674);
    ctx.closePath();
    ctx.fillStyle = heartFill;
    ctx.shadowColor = 'rgba(255,245,224,0.24)';
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(255,252,241,0.94)';
    ctx.stroke();

    // Delicate inner pour lines give the heart a natural milk-art finish.
    ctx.beginPath();
    ctx.moveTo(512, 625);
    ctx.bezierCurveTo(465, 573, 397, 518, 390, 438);
    ctx.bezierCurveTo(385, 385, 441, 365, 512, 444);
    ctx.bezierCurveTo(583, 365, 639, 385, 634, 438);
    ctx.bezierCurveTo(627, 518, 559, 573, 512, 625);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,255,247,0.7)';
    ctx.stroke();

    // A soft crema ripple anchors the heart without a long straight line.
    ctx.beginPath();
    ctx.moveTo(420, 714);
    ctx.quadraticCurveTo(512, 754, 604, 714);
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(255,244,223,0.72)';
    ctx.stroke();

    // A few tiny foam highlights make the crema feel less vector-perfect.
    for (let i = 0; i < 48; i += 1) {
      const x = 430 + ((i * 67) % 165);
      const y = 310 + ((i * 43) % 420);
      const size = 0.8 + (i % 3) * 0.45;
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,246,0.28)';
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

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

  const ceramic = isMobile
    ? new THREE.MeshStandardMaterial({
        color: 0xf1e3d0,
        roughness: 0.3,
        metalness: 0.015,
        side: THREE.DoubleSide
      })
    : new THREE.MeshPhysicalMaterial({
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
    new THREE.TubeGeometry(handleCurve, isMobile ? 56 : 88, 0.155, isMobile ? 10 : 18, false),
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

  const bodyGeometry = new THREE.LatheGeometry(profile, isMobile ? 88 : 144);
  bodyGeometry.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeometry, ceramic);
  body.castShadow = true;
  body.receiveShadow = true;
  cup.add(body);

  const rimMaterial = isMobile
    ? new THREE.MeshStandardMaterial({ color: 0xf4e8d8, roughness: 0.28, metalness: 0.01 })
    : new THREE.MeshPhysicalMaterial({
        color: 0xf4e8d8,
        roughness: 0.2,
        metalness: 0.02,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12
      });
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.145, 0.052, isMobile ? 12 : 18, isMobile ? 88 : 144),
    rimMaterial
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.16;
  rim.castShadow = true;
  cup.add(rim);

  const innerCoffee = new THREE.Mesh(
    new THREE.CircleGeometry(1.055, isMobile ? 88 : 144),
    isMobile
      ? new THREE.MeshStandardMaterial({ color: 0x472316, roughness: 0.38, side: THREE.DoubleSide })
      : new THREE.MeshPhysicalMaterial({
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
    new THREE.CircleGeometry(1.025, isMobile ? 88 : 144),
    isMobile
      ? new THREE.MeshStandardMaterial({ map: makeLatteTexture(), roughness: 0.4, side: THREE.DoubleSide })
      : new THREE.MeshPhysicalMaterial({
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

  function addSteam(x, height, phase, width = 1) {
    const points = [
      new THREE.Vector3(x, 1.28, 0.04),
      new THREE.Vector3(x - 0.12 * width, 1.48, 0.05),
      new THREE.Vector3(x + 0.15 * width, 1.72, 0.02),
      new THREE.Vector3(x - 0.13 * width, 1.98, 0),
      new THREE.Vector3(x + 0.12 * width, 2.22, -0.02),
      new THREE.Vector3(x - 0.08 * width, height, -0.04)
    ];
    const curve = new THREE.CatmullRomCurve3(points);
    const material = new THREE.MeshBasicMaterial({
      color: 0xfff0df,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, isMobile ? 32 : 64, 0.018 * width, isMobile ? 5 : 8, false),
      material
    );
    mesh.userData.phase = phase;
    mesh.userData.originX = x;
    mesh.userData.width = width;
    mesh.userData.height = height;
    mesh.userData.baseOpacity = 0.2 + (width * 0.035);
    steam.add(mesh);
    if (isMobile) return;

    // A finer companion wisp creates a soft, layered vapor edge.
    const fineCurve = new THREE.CatmullRomCurve3(points.map((point, index) =>
      new THREE.Vector3(
        point.x + (index % 2 ? 0.045 : -0.035) * width,
        point.y,
        point.z + 0.025
      )
    ));
    const fineMaterial = new THREE.MeshBasicMaterial({
      color: 0xffe8d1,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const fine = new THREE.Mesh(
      new THREE.TubeGeometry(fineCurve, isMobile ? 24 : 64, 0.007 * width, isMobile ? 4 : 6, false),
      fineMaterial
    );
    fine.userData.phase = phase + 0.65;
    fine.userData.originX = x + 0.04;
    fine.userData.width = width * 0.72;
    fine.userData.height = height * 0.94;
    fine.userData.baseOpacity = 0.1;
    steam.add(fine);
  }

  if (isMobile) {
    addSteam(-0.42, 2.65, 0.25, 0.9);
    addSteam(0, 2.9, 1.7, 1);
    addSteam(0.42, 2.65, 3.1, 0.9);
  } else {
    addSteam(-0.55, 2.58, 0.15, 0.82);
    addSteam(-0.28, 2.86, 1.15, 1.08);
    addSteam(0.02, 2.7, 2.2, 0.9);
    addSteam(0.32, 2.92, 3.1, 1.12);
    addSteam(0.58, 2.62, 4.15, 0.78);
  }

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
      const scrollTurn = Number.parseFloat(mount.style.getPropertyValue('--cup-scroll-turn')) || 0;
      const scrollRotation = THREE.MathUtils.degToRad(scrollTurn);
      const idleRotation = elapsed * (Math.PI * 2 / 22);
      cup.rotation.y = -0.22 + scrollRotation + idleRotation;
      cup.rotation.x = 0.035 + Math.sin(elapsed * 0.65) * 0.025;
      cup.position.y = Math.sin(elapsed * 0.88) * 0.065;

      steam.children.forEach((mesh) => {
        const phase = mesh.userData.phase;
        const width = mesh.userData.width || 1;
        mesh.position.x = Math.sin(elapsed * 0.72 + phase) * 0.075 * width;
        mesh.position.y = Math.sin(elapsed * 0.92 + phase) * 0.12;
        mesh.rotation.z = Math.sin(elapsed * 0.58 + phase) * 0.075;
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 1.35 + phase);
        mesh.material.opacity = mesh.userData.baseOpacity * (0.42 + pulse * 0.72);
        const fade = Math.max(0.18, 1 - elapsed % 5.5 / 6.8);
        mesh.scale.y = 0.94 + pulse * 0.16;
        mesh.material.opacity *= fade;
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
    if (!isVisible || document.visibilityState === 'hidden') return;
    if (reducedMotion.matches) {
      stop();
      cup.rotation.set(0.035, -0.22, 0);
      cup.position.y = 0;
      steam.children.forEach((mesh) => { mesh.material.opacity = 0.16; });
      renderer.render(scene, camera);
      return;
    }
    lastTime = 0;
    renderer.setAnimationLoop(render);
  }

  function stop() {
    renderer.setAnimationLoop(null);
    lastTime = 0;
  }

  // Compile the first frame before revealing WebGL. This avoids a brief
  // low-quality/unfinished-looking frame while mobile GPUs prepare shaders.
  if (typeof renderer.compileAsync === 'function') {
    try {
      await renderer.compileAsync(scene, camera);
    } catch (error) {
      console.warn('HUMMUS 3D latte: shader pre-compilation was unavailable; continuing with the normal renderer.', error);
    }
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
      stop();
      cup.rotation.set(0.035, -0.22, 0);
      cup.position.y = 0;
      steam.children.forEach((mesh) => { mesh.material.opacity = 0.16; });
      renderer.render(scene, camera);
    } else {
      start();
    }
  });

  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    mount.classList.remove('webgl-ready');
    stop();
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    resize();
    mount.classList.add('webgl-ready');
    start();
  });
  };

  // Start preparing the cup immediately. The animation loop itself remains
  // visibility-aware, so rendering pauses while this section is off-screen.
  // This removes the visible CSS-cup -> WebGL-cup swap when visitors reach it.
  boot3D();
})();
