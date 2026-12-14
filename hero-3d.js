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
  let pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let resizeHandler;
  let visibilityHandler;
  let reducedMotionHandler;
  let pointerMoveHandler;
  let pointerLeaveHandler;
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

      // Deep espresso crema with a warm caramel highlight in the centre.
      const coffee = context.createRadialGradient(430, 360, 45, 512, 512, 660);
      coffee.addColorStop(0, "#dba875");
      coffee.addColorStop(0.25, "#bd8050");
      coffee.addColorStop(0.57, "#874b2d");
      coffee.addColorStop(0.84, "#562b1b");
      coffee.addColorStop(1, "#32170f");
      context.fillStyle = coffee;
      context.fillRect(0, 0, 1024, 1024);

      const crema = context.createRadialGradient(512, 505, 310, 512, 512, 510);
      crema.addColorStop(0, "rgba(255,228,190,0)");
      crema.addColorStop(0.72, "rgba(255,221,181,0.05)");
      crema.addColorStop(0.91, "rgba(238,177,116,0.28)");
      crema.addColorStop(1, "rgba(35,15,9,0.68)");
      context.fillStyle = crema;
      context.fillRect(0, 0, 1024, 1024);

      // Fine crema freckles around the outer ring, leaving the latte-art area clean.
      for (let i = 0; i < 150; i += 1) {
        const angle = i * 2.3999632297;
        const radius = 390 + ((i * 29) % 95);
        const x = 512 + Math.cos(angle) * radius;
        const y = 512 + Math.sin(angle) * radius;
        context.beginPath();
        context.fillStyle = i % 2 === 0 ? "rgba(255,240,218,0.2)" : "rgba(42,18,10,0.17)";
        context.arc(x, y, 1.2 + ((i * 7) % 5) * 0.35, 0, Math.PI * 2);
        context.fill();
      }

      const foam = context.createLinearGradient(360, 230, 690, 820);
      foam.addColorStop(0, "#fffef5");
      foam.addColorStop(0.44, "#fff2dc");
      foam.addColorStop(0.82, "#f1d5ad");
      foam.addColorStop(1, "#dcb98c");

      context.lineCap = "round";
      context.lineJoin = "round";

      // A clear rosetta: layered leaves flowing into the heart, with dark crema channels.
      context.save();
      context.shadowColor = "rgba(255,245,222,0.2)";
      context.shadowBlur = 12;
      context.beginPath();
      context.moveTo(512, 800);
      context.bezierCurveTo(465, 708, 405, 614, 382, 510);
      context.bezierCurveTo(360, 409, 423, 348, 512, 320);
      context.bezierCurveTo(601, 348, 664, 409, 642, 510);
      context.bezierCurveTo(619, 614, 559, 708, 512, 800);
      context.closePath();
      context.fillStyle = foam;
      context.fill();
      context.restore();

      // Alternating feather leaves, each with a little espresso channel for definition.
      for (let i = 0; i < 6; i += 1) {
        const y = 680 - i * 58;
        const spread = 112 - i * 7;
        for (const side of [-1, 1]) {
          context.beginPath();
          context.moveTo(512, y + 36);
          context.bezierCurveTo(
            512 + side * 26, y + 5,
            512 + side * (spread - 12), y - 2,
            512 + side * spread, y - 48
          );
          context.bezierCurveTo(
            512 + side * (spread - 35), y - 37,
            512 + side * 40, y - 3,
            512, y + 36
          );
          context.closePath();
          context.fillStyle = i % 2 === 0 ? "#fffdf2" : "#f5e4c9";
          context.globalAlpha = 0.97;
          context.fill();
          context.globalAlpha = 0.62;
          context.lineWidth = 4;
          context.strokeStyle = "#9c603b";
          context.stroke();
        }
      }
      context.globalAlpha = 1;

      // Crisp central heart, deliberately larger and brighter so it reads on mobile.
      const heart = context.createLinearGradient(390, 300, 650, 705);
      heart.addColorStop(0, "#fffef8");
      heart.addColorStop(0.55, "#fff1d9");
      heart.addColorStop(1, "#e9c99f");
      context.beginPath();
      context.moveTo(512, 690);
      context.bezierCurveTo(445, 628, 322, 548, 315, 430);
      context.bezierCurveTo(307, 322, 432, 276, 512, 390);
      context.bezierCurveTo(592, 276, 717, 322, 709, 430);
      context.bezierCurveTo(702, 548, 579, 628, 512, 690);
      context.closePath();
      context.fillStyle = heart;
      context.shadowColor = "rgba(255,247,228,0.35)";
      context.shadowBlur = 18;
      context.fill();
      context.shadowBlur = 0;
      context.lineWidth = 9;
      context.strokeStyle = "rgba(255,253,244,0.98)";
      context.stroke();

      // Inner heart contour and the final milk-pour tail.
      context.beginPath();
      context.moveTo(512, 635);
      context.bezierCurveTo(458, 585, 383, 516, 379, 438);
      context.bezierCurveTo(376, 381, 438, 352, 512, 441);
      context.bezierCurveTo(586, 352, 648, 381, 645, 438);
      context.bezierCurveTo(641, 516, 566, 585, 512, 635);
      context.lineWidth = 7;
      context.strokeStyle = "rgba(255,255,247,0.82)";
      context.stroke();

      context.beginPath();
      context.moveTo(512, 790);
      context.bezierCurveTo(488, 833, 470, 847, 454, 854);
      context.moveTo(512, 790);
      context.bezierCurveTo(536, 833, 554, 847, 570, 854);
      context.lineWidth = 7;
      context.strokeStyle = "#f8e7ca";
      context.stroke();

      // Thin dark crema ring gives the white art a sharper silhouette.
      context.beginPath();
      context.arc(512, 512, 494, 0, Math.PI * 2);
      context.lineWidth = 14;
      context.strokeStyle = "rgba(61,27,15,0.48)";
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
        pointer.x += (pointer.targetX - pointer.x) * 0.055;
        pointer.y += (pointer.targetY - pointer.y) * 0.055;

        const scrollTurn = heroScrollProgress * 0.52;
        cup.rotation.y = -0.2 + pointer.x * 0.2 + Math.sin(elapsed * 0.3) * 0.085 + scrollTurn;
        cup.rotation.x = 0.18 - pointer.y * 0.12 + Math.sin(elapsed * 0.62) * 0.025 + heroScrollProgress * 0.045;
        cup.rotation.z = pointer.x * -0.03;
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
      const nextX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const nextY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      const strength = coarsePointer.matches ? 0.42 : 1;
      pointer.targetX = clamp(nextX, -1, 1) * strength;
      pointer.targetY = clamp(nextY, -1, 1) * strength;
    }

    function resetPointer() {
      pointer.targetX = 0;
      pointer.targetY = 0;
    }

    pointerMoveHandler = updatePointer;
    pointerLeaveHandler = resetPointer;
    mount.addEventListener("pointermove", pointerMoveHandler, { passive: true });
    mount.addEventListener("pointerleave", pointerLeaveHandler, { passive: true });
    mount.addEventListener("pointercancel", pointerLeaveHandler, { passive: true });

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
      mount.removeEventListener("pointerleave", pointerLeaveHandler);
      mount.removeEventListener("pointercancel", pointerLeaveHandler);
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
