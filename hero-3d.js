(() => {
  "use strict";

  const mount = document.getElementById("hero3d");
  if (!mount) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobileQuery = window.matchMedia("(max-width: 700px)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");

  let renderer;
  let resizeObserver;
  let visibilityObserver;
  let animationRunning = false;
  let pageVisible = document.visibilityState !== "hidden";
  let inView = true;
  let disposed = false;
  let elapsed = 0;
  let lastFrameTime = 0;
  let qualityWindowStart = 0;
  let qualityFrames = 0;
  let lastQualityChange = 0;
  let currentDpr = 1;
  let maxDpr = 2;
  let minDpr = 1;
  let heroScrollProgress = 0;
  let width = 1;
  let height = 1;
  let THREE;
  let cup;
  let steamGroup;
  let floaters = [];
  let pointer = {
    yaw: -0.2,
    targetYaw: -0.2,
    pitch: 0,
    targetPitch: 0,
    dragging: false,
    pointerId: null,
    lastClientX: 0,
    lastClientY: 0
  };
  let resizeHandler;
  let visibilityHandler;
  let reducedMotionHandler;
  let pointerMoveHandler;
  let pointerLeaveHandler;
  let pointerDownHandler;
  let pointerUpHandler;
  let scrollHandler;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  async function boot() {
    try {
      THREE = await import("./assets/vendor/three.module.js");
    } catch (error) {
      console.warn("HUMMUS hero 3D: Three.js could not be loaded. The photo fallback remains active.", error);
      return;
    }

    const isMobile = mobileQuery.matches;
    const deviceDpr = window.devicePixelRatio || 1;
    maxDpr = isMobile ? 1.65 : 2;
    minDpr = isMobile ? Math.min(deviceDpr, 1) : Math.min(deviceDpr, 1.25);

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
        premultipliedAlpha: false
      });
    } catch (error) {
      console.warn("HUMMUS hero 3D: WebGL is unavailable. The photo fallback remains active.", error);
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    currentDpr = clamp(deviceDpr, minDpr, maxDpr);
    renderer.setPixelRatio(currentDpr);
    renderer.domElement.className = "hero-3d-canvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.setAttribute("role", "presentation");
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
    // Slightly elevated product angle keeps the latte art visible instead of edge-on.
    camera.position.set(0.1, 2.55, 8.05);
    camera.lookAt(0, 0.08, 0);

    scene.add(new THREE.HemisphereLight(0xffead5, 0x3a2114, 1.75));

    const keyLight = new THREE.DirectionalLight(0xffe8cf, 3.1);
    keyLight.position.set(-3.8, 5.3, 4.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc9d9aa, 1.15);
    fillLight.position.set(4.1, 1.7, 3.2);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xffc88c, 24, 11, 2);
    rimLight.position.set(-2.8, 2.8, -2.2);
    scene.add(rimLight);

    const softLight = new THREE.PointLight(0xfff2df, 7, 8, 2);
    softLight.position.set(1.7, 0.8, 4.2);
    scene.add(softLight);

    function createLatteTexture() {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 1024;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas texture context is unavailable.");

      context.save();
      context.beginPath();
      context.arc(512, 512, 506, 0, Math.PI * 2);
      context.clip();

      // Espresso crema: darker at the edge, warm and softly illuminated near the centre.
      const coffee = context.createRadialGradient(438, 350, 35, 512, 512, 690);
      coffee.addColorStop(0, "#d9a574");
      coffee.addColorStop(0.2, "#bd8051");
      coffee.addColorStop(0.48, "#985a37");
      coffee.addColorStop(0.76, "#68351f");
      coffee.addColorStop(1, "#32170f");
      context.fillStyle = coffee;
      context.fillRect(0, 0, 1024, 1024);

      const crema = context.createRadialGradient(512, 500, 280, 512, 512, 520);
      crema.addColorStop(0, "rgba(255,231,198,0)");
      crema.addColorStop(0.72, "rgba(255,221,184,0.035)");
      crema.addColorStop(0.91, "rgba(233,170,111,0.22)");
      crema.addColorStop(1, "rgba(35,15,9,0.72)");
      context.fillStyle = crema;
      context.fillRect(0, 0, 1024, 1024);

      // A restrained crema ring and tiny natural bubbles keep the surface from looking flat.
      for (let i = 0; i < 210; i += 1) {
        const angle = i * 2.3999632297;
        const radius = 375 + ((i * 31) % 116);
        const x = 512 + Math.cos(angle) * radius;
        const y = 512 + Math.sin(angle) * radius;
        const insideArt = x > 315 && x < 710 && y > 245 && y < 850;
        if (insideArt) continue;
        context.beginPath();
        context.fillStyle = i % 3 === 0 ? "rgba(255,241,220,0.18)" : "rgba(49,22,12,0.15)";
        context.arc(x, y, 1 + ((i * 7) % 4) * 0.32, 0, Math.PI * 2);
        context.fill();
      }

      context.lineCap = "round";
      context.lineJoin = "round";

      // Soft microfoam body: a tapered leaf, not a heart or a drawn cartoon outline.
      const foam = context.createLinearGradient(350, 250, 690, 830);
      foam.addColorStop(0, "#fffdf4");
      foam.addColorStop(0.38, "#fff5e4");
      foam.addColorStop(0.74, "#f3dfc2");
      foam.addColorStop(1, "#e5c49c");

      context.save();
      context.shadowColor = "rgba(255,240,215,0.18)";
      context.shadowBlur = 16;
      context.beginPath();
      context.moveTo(512, 830);
      context.bezierCurveTo(462, 745, 352, 650, 337, 523);
      context.bezierCurveTo(320, 402, 408, 292, 512, 258);
      context.bezierCurveTo(616, 292, 704, 402, 687, 523);
      context.bezierCurveTo(672, 650, 562, 745, 512, 830);
      context.closePath();
      context.fillStyle = foam;
      context.fill();
      context.restore();

      // Classic rosetta feathering: alternating milk leaves separated by fine crema channels.
      for (let i = 0; i < 11; i += 1) {
        const progress = (i + 1) / 12;
        const y = 724 - i * 39;
        const spread = 28 + Math.sin(progress * Math.PI) * 126;
        const lobeHeight = 48 - Math.abs(0.5 - progress) * 9;

        for (const side of [-1, 1]) {
          const offset = side < 0 ? -2 : 2;
          const leaf = context.createLinearGradient(
            512,
            y - 28,
            512 + side * spread,
            y + 34
          );
          leaf.addColorStop(0, i % 2 === 0 ? "#fffdf5" : "#fff7e8");
          leaf.addColorStop(0.55, "#f8e9d2");
          leaf.addColorStop(1, "#e9cba7");

          context.beginPath();
          context.moveTo(512, y + 19 + offset);
          context.bezierCurveTo(
            512 + side * spread * 0.26,
            y + 9,
            512 + side * spread * 0.72,
            y - lobeHeight * 0.2,
            512 + side * spread,
            y - lobeHeight * 0.72
          );
          context.bezierCurveTo(
            512 + side * spread * 0.73,
            y - 5,
            512 + side * spread * 0.31,
            y + lobeHeight * 0.2,
            512,
            y + 28 + offset
          );
          context.closePath();
          context.fillStyle = leaf;
          context.shadowColor = "rgba(77,39,21,0.12)";
          context.shadowBlur = 5;
          context.fill();
          context.shadowBlur = 0;

          // Fine caramel edge: this reads as crema between milk ribbons, not an ink outline.
          context.beginPath();
          context.moveTo(512 + side * 5, y + 16);
          context.bezierCurveTo(
            512 + side * spread * 0.3,
            y + 7,
            512 + side * spread * 0.77,
            y - 13,
            512 + side * spread * 0.98,
            y - lobeHeight * 0.72
          );
          context.lineWidth = 3;
          context.strokeStyle = "rgba(126, seventy, 44, 0.0)";
          context.strokeStyle = "rgba(126,70,44,0.42)";
          context.stroke();

          // A soft milk highlight follows each feather and gives it a poured, rounded edge.
          context.beginPath();
          context.moveTo(512 + side * 7, y + 11);
          context.quadraticCurveTo(
            512 + side * spread * 0.52,
            y - 4,
            512 + side * spread * 0.84,
            y - lobeHeight * 0.58
          );
          context.lineWidth = 2.2;
          context.strokeStyle = "rgba(255,255,246,0.62)";
          context.stroke();
        }
      }

      // The pull-through vein: one delicate, slightly organic line running to the leaf tip.
      const spine = context.createLinearGradient(512, 255, 512, 832);
      spine.addColorStop(0, "rgba(255,255,246,0.86)");
      spine.addColorStop(0.48, "rgba(255,249,234,0.96)");
      spine.addColorStop(1, "rgba(238,211,176,0.92)");
      context.beginPath();
      context.moveTo(512, 824);
      context.bezierCurveTo(500, 690, 523, 560, 511, 430);
      context.bezierCurveTo(505, 355, 512, 302, 512, 265);
      context.lineWidth = 10;
      context.strokeStyle = spine;
      context.shadowColor = "rgba(255,249,230,0.28)";
      context.shadowBlur = 8;
      context.stroke();
      context.shadowBlur = 0;

      // A few tiny, low-contrast microfoam flecks add surface detail without visual noise.
      for (let i = 0; i < 115; i += 1) {
        const x = 512 + Math.sin(i * 12.9898) * 118;
        const y = 505 + Math.cos(i * 7.233) * 222;
        const normalized = ((x - 512) * (x - 512)) / (155 * 155) +
          ((y - 530) * (y - 530)) / (300 * 300);
        if (normalized > 1) continue;
        context.beginPath();
        context.fillStyle = i % 2 === 0 ? "rgba(255,255,248,0.2)" : "rgba(151,91,54,0.1)";
        context.arc(x, y, 0.8 + (i % 3) * 0.35, 0, Math.PI * 2);
        context.fill();
      }

      // Natural crema edge around the cup's inner surface.
      context.beginPath();
      context.arc(512, 512, 494, 0, Math.PI * 2);
      context.lineWidth = 13;
      context.strokeStyle = "rgba(61,27,15,0.43)";
      context.stroke();
      context.restore();

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
      texture.needsUpdate = true;
      return texture;
    }

    function createSoftShadow() {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 256;
      const context = canvas.getContext("2d");
      if (!context) return null;
      const gradient = context.createRadialGradient(256, 128, 4, 256, 128, 126);
      gradient.addColorStop(0, "rgba(12,7,4,0.5)");
      gradient.addColorStop(0.48, "rgba(18,10,6,0.22)");
      gradient.addColorStop(1, "rgba(18,10,6,0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 512, 256);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    }

    const shadowTexture = createSoftShadow();
    if (shadowTexture) {
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(5.4, 2.7),
        new THREE.MeshBasicMaterial({
          map: shadowTexture,
          transparent: true,
          depthWrite: false,
          opacity: 0.88
        })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0.06, -1.62, -0.08);
      scene.add(shadow);
    }

    cup = new THREE.Group();
    cup.position.y = -0.08;
    cup.scale.setScalar(1.07);
    scene.add(cup);

    const ceramic = new THREE.MeshPhysicalMaterial({
      color: 0xf1e3d1,
      roughness: 0.22,
      metalness: 0.015,
      clearcoat: 0.88,
      clearcoatRoughness: 0.16,
      side: THREE.DoubleSide
    });

    const profile = [
      new THREE.Vector2(0.025, -1.34),
      new THREE.Vector2(0.65, -1.34),
      new THREE.Vector2(0.77, -1.31),
      new THREE.Vector2(0.84, -1.21),
      new THREE.Vector2(0.9, -0.98),
      new THREE.Vector2(0.98, -0.4),
      new THREE.Vector2(1.06, 0.36),
      new THREE.Vector2(1.12, 1.02),
      new THREE.Vector2(1.14, 1.12),
      new THREE.Vector2(1.07, 1.14),
      new THREE.Vector2(1.02, 1.06),
      new THREE.Vector2(0.97, 0.36),
      new THREE.Vector2(0.89, -0.34),
      new THREE.Vector2(0.82, -0.97),
      new THREE.Vector2(0.74, -1.2),
      new THREE.Vector2(0.65, -1.24),
      new THREE.Vector2(0.025, -1.24)
    ];

    const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 144), ceramic);
    body.castShadow = true;
    body.receiveShadow = true;
    cup.add(body);

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.98, 0.55, -0.08),
      new THREE.Vector3(1.36, 0.62, -0.1),
      new THREE.Vector3(1.76, 0.42, -0.12),
      new THREE.Vector3(1.86, 0.02, -0.13),
      new THREE.Vector3(1.78, -0.42, -0.11),
      new THREE.Vector3(1.47, -0.73, -0.08),
      new THREE.Vector3(1.0, -0.76, -0.05)
    ]);

    const handle = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 96, 0.15, 18, false),
      ceramic
    );
    handle.castShadow = true;
    cup.add(handle);

    const rimMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xf7ead9,
      roughness: 0.2,
      metalness: 0.015,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12
    });

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1.11, 0.052, 18, 144),
      rimMaterial
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.11;
    cup.add(rim);

    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(1.035, 144),
      new THREE.MeshPhysicalMaterial({
        color: 0x4b2517,
        roughness: 0.32,
        clearcoat: 0.18,
        side: THREE.DoubleSide
      })
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 1.055;
    cup.add(coffee);

    const latteTexture = createLatteTexture();
    const latte = new THREE.Mesh(
      new THREE.CircleGeometry(1.01, 144),
      new THREE.MeshPhysicalMaterial({
        map: latteTexture,
        roughness: 0.36,
        metalness: 0,
        clearcoat: 0.1,
        side: THREE.DoubleSide
      })
    );
    latte.rotation.x = -Math.PI / 2;
    latte.position.y = 1.066;
    cup.add(latte);

    const foot = new THREE.Mesh(
      new THREE.TorusGeometry(0.71, 0.07, 16, 120),
      rimMaterial
    );
    foot.rotation.x = Math.PI / 2;
    foot.position.y = -1.32;
    cup.add(foot);

    const saucer = new THREE.Group();
    const saucerMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe8d7c1,
      roughness: 0.28,
      metalness: 0.01,
      clearcoat: 0.72,
      clearcoatRoughness: 0.22
    });

    const saucerPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.42, 0.13, 128),
      saucerMaterial
    );
    saucerPlate.position.y = -1.46;
    saucerPlate.castShadow = true;
    saucer.add(saucerPlate);

    const saucerLip = new THREE.Mesh(
      new THREE.TorusGeometry(1.36, 0.035, 12, 128),
      rimMaterial
    );
    saucerLip.rotation.x = Math.PI / 2;
    saucerLip.position.y = -1.385;
    saucer.add(saucerLip);
    cup.add(saucer);

    steamGroup = new THREE.Group();
    cup.add(steamGroup);

    function addSteam(x, height, phase, widthScale) {
      const points = [
        new THREE.Vector3(x, 1.2, 0.02),
        new THREE.Vector3(x - 0.11 * widthScale, 1.43, 0.02),
        new THREE.Vector3(x + 0.13 * widthScale, 1.68, 0),
        new THREE.Vector3(x - 0.1 * widthScale, 1.94, -0.02),
        new THREE.Vector3(x + 0.12 * widthScale, 2.18, -0.03),
        new THREE.Vector3(x - 0.07 * widthScale, height, -0.04)
      ];
      const curve = new THREE.CatmullRomCurve3(points);
      const material = new THREE.MeshBasicMaterial({
        color: 0xfff0df,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const wisp = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 72, 0.018 * widthScale, 8, false),
        material
      );
      wisp.userData.phase = phase;
      wisp.userData.originX = x;
      wisp.userData.width = widthScale;
      wisp.userData.baseOpacity = 0.18;
      steamGroup.add(wisp);
    }

    addSteam(-0.48, 2.58, 0.2, 0.88);
    addSteam(-0.22, 2.82, 1.4, 1.05);
    addSteam(0.08, 2.7, 2.6, 0.9);
    addSteam(0.38, 2.88, 3.6, 1.1);
    addSteam(0.57, 2.58, 4.5, 0.82);

    function createCoffeeBean(color, scale) {
      const bean = new THREE.Group();
      const shellMaterial = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.42,
        metalness: 0.02
      });
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 28, 20),
        shellMaterial
      );
      shell.scale.set(1.3, 0.78, 0.48);
      bean.add(shell);

      const grooveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.12, -0.12, 0.075),
        new THREE.Vector3(-0.055, -0.055, 0.09),
        new THREE.Vector3(0.015, 0.015, 0.09),
        new THREE.Vector3(0.105, 0.12, 0.06)
      ]);
      const groove = new THREE.Mesh(
        new THREE.TubeGeometry(grooveCurve, 24, 0.012, 6, false),
        new THREE.MeshBasicMaterial({ color: 0x2a120b, transparent: true, opacity: 0.62 })
      );
      bean.add(groove);
      bean.scale.setScalar(scale || 1);
      return bean;
    }

    function createPistachio(scale) {
      const pistachio = new THREE.Group();
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 22, 16),
        new THREE.MeshStandardMaterial({ color: 0x6c8150, roughness: 0.52 })
      );
      shell.scale.set(1.15, 0.64, 0.6);
      pistachio.add(shell);

      const kernel = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 22, 16),
        new THREE.MeshStandardMaterial({ color: 0xc7c98b, roughness: 0.58 })
      );
      kernel.scale.set(1.1, 0.55, 0.58);
      kernel.position.z = 0.035;
      pistachio.add(kernel);
      pistachio.scale.setScalar(scale || 1);
      return pistachio;
    }

    const garnish = [
      { object: createCoffeeBean(0x4b2416, 1.08), radiusX: 2.25, radiusZ: 1.2, height: 1.28, phase: 0.1, orbitSpeed: 0.24, spin: 0.48 },
      { object: createCoffeeBean(0x63351e, 0.92), radiusX: 2.42, radiusZ: 1.28, height: 0.5, phase: 1.7, orbitSpeed: -0.31, spin: -0.42 },
      { object: createCoffeeBean(0x3b1b11, 0.98), radiusX: 2.12, radiusZ: 1.05, height: -0.9, phase: 3.2, orbitSpeed: 0.36, spin: 0.38 },
      { object: createCoffeeBean(0x744126, 0.88), radiusX: 2.5, radiusZ: 1.32, height: -0.25, phase: 4.55, orbitSpeed: -0.27, spin: -0.54 },
      { object: createPistachio(1.05), radiusX: 2.2, radiusZ: 1.15, height: 1.95, phase: 0.9, orbitSpeed: -0.2, spin: 0.34 },
      { object: createPistachio(0.92), radiusX: 2.35, radiusZ: 1.22, height: -1.65, phase: 2.55, orbitSpeed: 0.25, spin: -0.3 },
      { object: createPistachio(0.86), radiusX: 2.55, radiusZ: 1.35, height: 0.05, phase: 5.3, orbitSpeed: -0.34, spin: 0.46 }
    ];

    garnish.forEach((item, index) => {
      item.object.position.set(
        Math.cos(item.phase) * item.radiusX,
        item.height,
        Math.sin(item.phase) * item.radiusZ
      );
      item.object.rotation.set(index * 0.24, index * 0.38, index * 0.16);
      scene.add(item.object);
      floaters.push(item);
    });

    const orbitMaterial = new THREE.MeshBasicMaterial({
      color: 0xd9a26d,
      transparent: true,
      opacity: 0.22
    });
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.008, 8, 180),
      orbitMaterial
    );
    orbit.rotation.set(1.12, 0.16, -0.22);
    orbit.position.y = -0.02;
    scene.add(orbit);

    const orbitSecond = new THREE.Mesh(
      new THREE.TorusGeometry(2.78, 0.005, 8, 180),
      new THREE.MeshBasicMaterial({
        color: 0x9eab72,
        transparent: true,
        opacity: 0.14
      })
    );
    orbitSecond.rotation.set(0.95, -0.48, 0.32);
    orbitSecond.position.y = 0.04;
    scene.add(orbitSecond);

    function resize() {
      if (!renderer || disposed) return;
      const rect = mount.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    function setQuality(nextDpr) {
      const next = clamp(nextDpr, minDpr, maxDpr);
      if (Math.abs(next - currentDpr) < 0.04) return;
      currentDpr = next;
      renderer.setPixelRatio(currentDpr);
      resize();
      lastQualityChange = performance.now();
    }

    function updateAdaptiveQuality(time) {
      qualityFrames += 1;
      if (!qualityWindowStart) qualityWindowStart = time;
      const windowDuration = time - qualityWindowStart;
      if (windowDuration < 2600) return;

      const fps = (qualityFrames * 1000) / windowDuration;
      qualityFrames = 0;
      qualityWindowStart = time;

      if (time - lastQualityChange < 5200) return;
      if (fps < 43 && currentDpr > minDpr + 0.03) {
        setQuality(currentDpr - 0.15);
      } else if (fps > 57 && currentDpr < maxDpr - 0.05) {
        setQuality(currentDpr + 0.1);
      }
    }

    function renderFrame(time) {
      if (disposed || !renderer) return;
      const delta = lastFrameTime ? Math.min((time - lastFrameTime) / 1000, 0.05) : 0;
      lastFrameTime = time;
      if (!reducedMotion.matches) elapsed += delta;

      if (!reducedMotion.matches) {
        // Smoothly follow the user's 360-degree yaw and gentle vertical tilt.
        pointer.yaw += (pointer.targetYaw - pointer.yaw) * 0.12;
        pointer.pitch += (pointer.targetPitch - pointer.pitch) * 0.12;

        const scrollTurn = heroScrollProgress * 0.52;
        cup.rotation.y = pointer.yaw + Math.sin(elapsed * 0.3) * 0.028 + scrollTurn;
        cup.rotation.x = 0.18 + pointer.pitch + Math.sin(elapsed * 0.62) * 0.018 + heroScrollProgress * 0.045;
        cup.rotation.z = clamp(pointer.pitch * -0.075, -0.08, 0.08);
        cup.position.y = -0.08 + Math.sin(elapsed * 0.88) * 0.055 + heroScrollProgress * 0.12;

        steamGroup.children.forEach((mesh) => {
          const phase = mesh.userData.phase;
          const scale = mesh.userData.width;
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 1.25 + phase);
          mesh.position.x = Math.sin(elapsed * 0.72 + phase) * 0.06 * scale;
          mesh.position.y = Math.sin(elapsed * 0.9 + phase) * 0.1;
          mesh.rotation.z = Math.sin(elapsed * 0.54 + phase) * 0.06;
          mesh.material.opacity = mesh.userData.baseOpacity * (0.42 + pulse * 0.65);
          mesh.scale.y = 0.95 + pulse * 0.13;
        });

        floaters.forEach((item, index) => {
          const angle = item.phase + elapsed * item.orbitSpeed + heroScrollProgress * 0.22;
          item.object.rotation.y += delta * item.spin * 1.2;
          item.object.rotation.x += delta * 0.16;
          item.object.rotation.z = Math.sin(elapsed * 0.7 + item.phase) * 0.18;
          item.object.position.x = Math.cos(angle) * item.radiusX;
          item.object.position.z = Math.sin(angle) * item.radiusZ;
          item.object.position.y = item.height + Math.sin(elapsed * 0.85 + index * 0.9) * 0.16;
        });
      } else {
        cup.rotation.set(0.18, -0.2, 0);
        cup.position.y = -0.08;
        steamGroup.children.forEach((mesh) => {
          mesh.material.opacity = 0.13;
        });
      }

      renderer.render(scene, camera);
      if (!reducedMotion.matches) updateAdaptiveQuality(time);
    }

    function start() {
      if (disposed || animationRunning || !pageVisible || !inView) return;
      resize();
      lastFrameTime = 0;
      if (reducedMotion.matches) {
        renderFrame(performance.now());
        return;
      }
      renderer.setAnimationLoop(renderFrame);
      animationRunning = true;
    }

    function stop() {
      if (!renderer || !animationRunning) return;
      renderer.setAnimationLoop(null);
      animationRunning = false;
      lastFrameTime = 0;
      qualityFrames = 0;
      qualityWindowStart = 0;
    }

    function updatePointer(event) {
      if (reducedMotion.matches) return;
      const rect = mount.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      // Mouse hover maps the full stage width to a complete 360-degree rotation.
      if (event.pointerType === "mouse" && !pointer.dragging) {
        const normalizedX = clamp((event.clientX - rect.left) / rect.width, 0, 1);
        const normalizedY = clamp((event.clientY - rect.top) / rect.height, 0, 1);
        pointer.targetYaw = -0.2 + (normalizedX - 0.5) * Math.PI * 2;
        pointer.targetPitch = clamp((0.5 - normalizedY) * 0.92, -0.48, 0.48);
        return;
      }

      // Touch and click-drag use incremental movement, so the cup can keep spinning past 360 degrees.
      if (!pointer.dragging || event.pointerId !== pointer.pointerId) return;
      const deltaX = event.clientX - pointer.lastClientX;
      const deltaY = event.clientY - pointer.lastClientY;
      pointer.lastClientX = event.clientX;
      pointer.lastClientY = event.clientY;
      pointer.targetYaw += (deltaX / rect.width) * Math.PI * 2;
      pointer.targetPitch = clamp(
        pointer.targetPitch + (deltaY / rect.height) * 1.05,
        -0.72,
        0.72
      );
    }

    function beginPointerInteraction(event) {
      if (reducedMotion.matches) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      pointer.dragging = true;
      pointer.pointerId = event.pointerId;
      pointer.lastClientX = event.clientX;
      pointer.lastClientY = event.clientY;
      mount.classList.add("is-dragging");

      if (typeof mount.setPointerCapture === "function") {
        try {
          mount.setPointerCapture(event.pointerId);
        } catch (error) {
          // Pointer capture is an enhancement; ordinary pointer events still work without it.
        }
      }
    }

    function endPointerInteraction(event) {
      if (!pointer.dragging || event.pointerId !== pointer.pointerId) return;
      pointer.dragging = false;
      pointer.pointerId = null;
      mount.classList.remove("is-dragging");

      // After a mouse drag, continue responding to hover; touch keeps the chosen viewing angle.
      if (event.pointerType === "mouse") updatePointer(event);
    }

    function leavePointer() {
      if (pointer.dragging) return;
      pointer.targetPitch = 0;
      mount.classList.remove("is-dragging");
    }

    pointerMoveHandler = updatePointer;
    pointerLeaveHandler = leavePointer;
    pointerDownHandler = beginPointerInteraction;
    pointerUpHandler = endPointerInteraction;
    mount.addEventListener("pointermove", pointerMoveHandler, { passive: true });
    mount.addEventListener("pointerdown", pointerDownHandler, { passive: true });
    mount.addEventListener("pointerup", pointerUpHandler, { passive: true });
    mount.addEventListener("pointercancel", pointerUpHandler, { passive: true });
    mount.addEventListener("lostpointercapture", pointerUpHandler, { passive: true });
    mount.addEventListener("pointerleave", pointerLeaveHandler, { passive: true });

    resizeHandler = resize;
    window.addEventListener("resize", resizeHandler, { passive: true });
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(mount);
    }

    visibilityObserver = new IntersectionObserver((entries) => {
      inView = Boolean(entries[0] && entries[0].isIntersecting);
      if (inView) start();
      else stop();
    }, { threshold: 0.03 });
    visibilityObserver.observe(mount);

    visibilityHandler = () => {
      pageVisible = document.visibilityState !== "hidden";
      if (pageVisible) start();
      else stop();
    };
    document.addEventListener("visibilitychange", visibilityHandler);

    scrollHandler = () => {
      const rect = mount.getBoundingClientRect();
      const travel = Math.max(1, rect.height * 0.9);
      heroScrollProgress = clamp(-rect.top / travel, 0, 1);
    };
    window.addEventListener("scroll", scrollHandler, { passive: true });
    scrollHandler();

    reducedMotionHandler = () => {
      stop();
      if (reducedMotion.matches) {
        pointer.targetX = 0;
        pointer.targetY = 0;
        renderFrame(performance.now());
      } else {
        start();
      }
    };
    reducedMotion.addEventListener("change", reducedMotionHandler);

    renderer.domElement.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      stop();
      mount.classList.remove("webgl-ready");
    });

    renderer.domElement.addEventListener("webglcontextrestored", () => {
      resize();
      mount.classList.add("webgl-ready");
      start();
    });

    resize();
    renderFrame(performance.now());
    mount.classList.add("webgl-ready");
    start();

    window.addEventListener("pagehide", cleanup, { once: true });

    function cleanup() {
      if (disposed) return;
      disposed = true;
      stop();
      if (resizeObserver) resizeObserver.disconnect();
      if (visibilityObserver) visibilityObserver.disconnect();
      window.removeEventListener("resize", resizeHandler);
      window.removeEventListener("scroll", scrollHandler);
      document.removeEventListener("visibilitychange", visibilityHandler);
      reducedMotion.removeEventListener("change", reducedMotionHandler);
      mount.removeEventListener("pointermove", pointerMoveHandler);
      mount.removeEventListener("pointerdown", pointerDownHandler);
      mount.removeEventListener("pointerup", pointerUpHandler);
      mount.removeEventListener("pointercancel", pointerUpHandler);
      mount.removeEventListener("lostpointercapture", pointerUpHandler);
      mount.removeEventListener("pointerleave", pointerLeaveHandler);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (material.map) material.map.dispose();
            material.dispose();
          });
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    }
  }

  boot().catch((error) => {
    console.error("HUMMUS hero 3D: an unexpected setup error occurred. The photo fallback remains active.", error);
    if (renderer) {
      renderer.dispose();
      renderer.domElement.remove();
    }
    mount.classList.remove("webgl-ready");
  });
})();
