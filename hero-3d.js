(() => {
  "use strict";

  const mount = document.getElementById("hero3d");
  if (!mount) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobileQuery = window.matchMedia("(max-width: 700px)");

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
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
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

      // Warm espresso crema with a soft center and a darker edge.
      const coffee = context.createRadialGradient(438, 365, 26, 512, 512, 705);
      coffee.addColorStop(0, "#dca775");
      coffee.addColorStop(0.17, "#c38a58");
      coffee.addColorStop(0.43, "#a76740");
      coffee.addColorStop(0.76, "#764129");
      coffee.addColorStop(1, "#30150e");
      context.fillStyle = coffee;
      context.fillRect(0, 0, 1024, 1024);

      const cremaGlow = context.createRadialGradient(470, 420, 130, 512, 512, 540);
      cremaGlow.addColorStop(0, "rgba(255,229,194,0.16)");
      cremaGlow.addColorStop(0.58, "rgba(255,220,180,0.055)");
      cremaGlow.addColorStop(0.88, "rgba(246,181,121,0.18)");
      cremaGlow.addColorStop(1, "rgba(33,13,7,0.66)");
      context.fillStyle = cremaGlow;
      context.fillRect(0, 0, 1024, 1024);

      for (let i = 0; i < 980; i += 1) {
        const angle = i * 2.3999632297;
        const radius = 76 + ((i * 61) % 408);
        const x = 512 + Math.cos(angle) * radius;
        const y = 512 + Math.sin(angle) * radius;
        const inHeartZone = x > 284 && x < 740 && y > 280 && y < 820;
        if (inHeartZone && i % 8 !== 0) continue;
        const size = 0.55 + (i % 5) * 0.31;
        context.beginPath();
        context.fillStyle = i % 3 === 0
          ? "rgba(255,238,214,0.18)"
          : "rgba(54,24,13,0.13)";
        context.arc(x, y, size, 0, Math.PI * 2);
        context.fill();
      }

      const heart = new Path2D();
      heart.moveTo(512, 792);
      heart.bezierCurveTo(448, 735, 292, 628, 292, 470);
      heart.bezierCurveTo(292, 365, 366, 294, 455, 315);
      heart.bezierCurveTo(484, 322, 503, 342, 512, 367);
      heart.bezierCurveTo(521, 342, 540, 322, 569, 315);
      heart.bezierCurveTo(658, 294, 732, 365, 732, 470);
      heart.bezierCurveTo(732, 628, 576, 735, 512, 792);
      heart.closePath();

      context.save();
      context.shadowColor = "rgba(55,25,14,0.38)";
      context.shadowBlur = 18;
      context.shadowOffsetY = 5;
      context.fillStyle = "rgba(238,211,178,0.9)";
      context.fill(heart);
      context.restore();

      const milk = context.createLinearGradient(350, 292, 676, 804);
      milk.addColorStop(0, "#fffdf6");
      milk.addColorStop(0.24, "#fff8eb");
      milk.addColorStop(0.55, "#f8ead5");
      milk.addColorStop(0.82, "#f0ddc0");
      milk.addColorStop(1, "#e4c59d");
      context.fillStyle = milk;
      context.fill(heart);

      context.save();
      context.clip(heart);

      const foamHighlight = context.createRadialGradient(448, 390, 10, 492, 495, 360);
      foamHighlight.addColorStop(0, "rgba(255,255,255,0.78)");
      foamHighlight.addColorStop(0.42, "rgba(255,255,250,0.24)");
      foamHighlight.addColorStop(1, "rgba(232,204,169,0.04)");
      context.fillStyle = foamHighlight;
      context.fillRect(270, 280, 485, 540);

      const foamShade = context.createLinearGradient(390, 510, 650, 790);
      foamShade.addColorStop(0, "rgba(153,103,66,0.015)");
      foamShade.addColorStop(0.7, "rgba(138,83,49,0.075)");
      foamShade.addColorStop(1, "rgba(104,57,31,0.16)");
      context.fillStyle = foamShade;
      context.fillRect(280, 300, 470, 520);

      context.save();
      context.translate(512, 518);
      context.scale(0.86, 0.86);
      context.translate(-512, -518);
      context.lineWidth = 8;
      context.strokeStyle = "rgba(174,116,73,0.14)";
      context.stroke(heart);
      context.restore();

      context.save();
      context.translate(512, 518);
      context.scale(0.72, 0.72);
      context.translate(-512, -518);
      context.lineWidth = 6;
      context.strokeStyle = "rgba(255,255,249,0.42)";
      context.stroke(heart);
      context.restore();

      for (let i = 0; i < 780; i += 1) {
        const angle = i * 2.3999632297;
        const radius = 18 + ((i * 43) % 255);
        const x = 512 + Math.cos(angle) * radius;
        const y = 520 + Math.sin(angle) * radius * 1.12;
        const pore = 0.45 + (i % 4) * 0.25;
        context.beginPath();
        context.fillStyle = i % 3 === 0
          ? "rgba(255,255,255,0.25)"
          : "rgba(145,96,61,0.06)";
        context.arc(x, y, pore, 0, Math.PI * 2);
        context.fill();
      }

      context.lineCap = "round";
      context.beginPath();
      context.moveTo(430, 348);
      context.bezierCurveTo(374, 376, 356, 434, 390, 488);
      context.strokeStyle = "rgba(255,255,255,0.26)";
      context.lineWidth = 4.5;
      context.stroke();

      context.beginPath();
      context.moveTo(594, 348);
      context.bezierCurveTo(650, 376, 668, 434, 634, 488);
      context.strokeStyle = "rgba(255,255,255,0.22)";
      context.lineWidth = 4.5;
      context.stroke();
      context.restore();

      for (let i = 0; i < 220; i += 1) {
        const angle = i * 2.3999632297;
        const radius = 405 + ((i * 23) % 88);
        const x = 512 + Math.cos(angle) * radius;
        const y = 512 + Math.sin(angle) * radius;
        context.beginPath();
        context.fillStyle = i % 2
          ? "rgba(255,232,201,0.28)"
          : "rgba(43,19,11,0.16)";
        context.arc(x, y, 0.8 + (i % 4) * 0.38, 0, Math.PI * 2);
        context.fill();
      }

      context.beginPath();
      context.arc(512, 512, 496, 0, Math.PI * 2);
      context.lineWidth = 11;
      context.strokeStyle = "rgba(55,24,14,0.36)";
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
      shadow.position.set(0.06, -1.24, -0.08);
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
      new THREE.Vector2(0.025, -0.98),
      new THREE.Vector2(0.64, -0.98),
      new THREE.Vector2(0.82, -0.94),
      new THREE.Vector2(1.02, -0.83),
      new THREE.Vector2(1.22, -0.63),
      new THREE.Vector2(1.36, -0.34),
      new THREE.Vector2(1.44, -0.02),
      new THREE.Vector2(1.48, 0.29),
      new THREE.Vector2(1.47, 0.41),
      new THREE.Vector2(1.39, 0.44),
      new THREE.Vector2(1.35, 0.35),
      new THREE.Vector2(1.33, 0.06),
      new THREE.Vector2(1.25, -0.25),
      new THREE.Vector2(1.11, -0.53),
      new THREE.Vector2(0.92, -0.74),
      new THREE.Vector2(0.72, -0.84),
      new THREE.Vector2(0.025, -0.84)
    ];

    const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 144), ceramic);
    body.castShadow = true;
    body.receiveShadow = true;
    cup.add(body);

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.36, 0.21, -0.04),
      new THREE.Vector3(1.69, 0.28, -0.07),
      new THREE.Vector3(2.02, 0.1, -0.11),
      new THREE.Vector3(2.06, -0.24, -0.11),
      new THREE.Vector3(1.89, -0.53, -0.08),
      new THREE.Vector3(1.58, -0.64, -0.05),
      new THREE.Vector3(1.32, -0.52, -0.04)
    ]);

    const handle = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 96, 0.135, 20, false),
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
      new THREE.TorusGeometry(1.445, 0.055, 20, 160),
      rimMaterial
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.415;
    cup.add(rim);

    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(1.375, 160),
      new THREE.MeshPhysicalMaterial({
        color: 0x4b2517,
        roughness: 0.32,
        clearcoat: 0.18,
        side: THREE.DoubleSide
      })
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.365;
    cup.add(coffee);

    const latteTexture = createLatteTexture();
    const latte = new THREE.Mesh(
      new THREE.CircleGeometry(1.345, 160),
      new THREE.MeshPhysicalMaterial({
        map: latteTexture,
        roughness: 0.36,
        metalness: 0,
        clearcoat: 0.1,
        side: THREE.DoubleSide
      })
    );
    latte.rotation.x = -Math.PI / 2;
    latte.position.y = 0.377;
    cup.add(latte);

    const foot = new THREE.Mesh(
      new THREE.TorusGeometry(0.67, 0.065, 16, 128),
      rimMaterial
    );
    foot.rotation.x = Math.PI / 2;
    foot.position.y = -0.955;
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
      new THREE.CylinderGeometry(1.82, 1.68, 0.13, 144),
      saucerMaterial
    );
    saucerPlate.position.y = -1.12;
    saucerPlate.castShadow = true;
    saucer.add(saucerPlate);

    const saucerLip = new THREE.Mesh(
      new THREE.TorusGeometry(1.70, 0.038, 14, 144),
      rimMaterial
    );
    saucerLip.rotation.x = Math.PI / 2;
    saucerLip.position.y = -1.045;
    saucer.add(saucerLip);
    cup.add(saucer);

    steamGroup = new THREE.Group();
    cup.add(steamGroup);

    function createSteamTexture() {
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 320;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Steam texture context is unavailable.");

      // Layered transparent vapor clouds, with diffuse edges and no visible tube stroke.
      for (let i = 0; i < 15; i += 1) {
        const progress = i / 14;
        const y = 286 - progress * 254;
        const x = 80 + Math.sin(progress * 5.1) * 13 + Math.cos(progress * 8.2) * 5;
        const radiusX = 15 + Math.sin(progress * Math.PI) * 12;
        const radiusY = 22 + Math.sin(progress * Math.PI) * 8;
        const gradient = context.createRadialGradient(x, y, 2, x, y, Math.max(radiusX, radiusY));
        gradient.addColorStop(0, "rgba(255,250,242,0.15)");
        gradient.addColorStop(0.38, "rgba(255,248,238,0.09)");
        gradient.addColorStop(0.76, "rgba(255,244,230,0.025)");
        gradient.addColorStop(1, "rgba(255,244,230,0)");
        context.fillStyle = gradient;
        context.beginPath();
        context.ellipse(x, y, radiusX, radiusY, Math.sin(progress * 4) * 0.18, 0, Math.PI * 2);
        context.fill();
      }

      context.save();
      context.filter = "blur(12px)";
      const veil = context.createLinearGradient(80, 36, 80, 290);
      veil.addColorStop(0, "rgba(255,250,242,0.015)");
      veil.addColorStop(0.5, "rgba(255,248,238,0.055)");
      veil.addColorStop(1, "rgba(255,248,238,0.015)");
      context.fillStyle = veil;
      context.beginPath();
      context.ellipse(80, 166, 18, 124, 0.04, 0, Math.PI * 2);
      context.fill();
      context.restore();

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      return texture;
    }

    const steamTexture = createSteamTexture();
    const steamStrands = [-0.34, 0.02, 0.36];

    steamStrands.forEach((originX, strandIndex) => {
      for (let puffIndex = 0; puffIndex < 4; puffIndex += 1) {
        const material = new THREE.SpriteMaterial({
          map: steamTexture,
          color: 0xfff6ed,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.NormalBlending
        });
        const puff = new THREE.Sprite(material);
        const widthScale = 0.3 + ((puffIndex + strandIndex) % 3) * 0.045;
        const heightScale = 0.62 + ((puffIndex * 2 + strandIndex) % 3) * 0.1;
        puff.scale.set(widthScale, heightScale, 1);
        puff.position.set(originX, 0.48, -0.08);
        puff.userData = {
          originX,
          phase: (puffIndex / 4 + strandIndex * 0.19) % 1,
          speed: 0.24 + strandIndex * 0.025 + puffIndex * 0.008,
          widthScale,
          heightScale,
          opacity: 0.62 + ((puffIndex + strandIndex) % 2) * 0.08,
          drift: 0.07 + strandIndex * 0.018
        };
        steamGroup.add(puff);
      }
    });

    let coffeeBeanMaps = null;
    let pistachioShellMaps = null;
    let pistachioKernelMaps = null;

    function createSurfaceMaps(kind) {
      const width = 512;
      const height = 256;
      const colorCanvas = document.createElement("canvas");
      colorCanvas.width = width;
      colorCanvas.height = height;
      const colorContext = colorCanvas.getContext("2d");
      if (!colorContext) throw new Error("Surface texture context is unavailable.");

      const bumpCanvas = document.createElement("canvas");
      bumpCanvas.width = width;
      bumpCanvas.height = height;
      const bumpContext = bumpCanvas.getContext("2d");
      if (!bumpContext) throw new Error("Surface bump context is unavailable.");

      const isBean = kind === "bean";
      const base = colorContext.createLinearGradient(0, 0, width, height);
      if (isBean) {
        base.addColorStop(0, "#d0d0d0");
        base.addColorStop(0.28, "#9e9e9e");
        base.addColorStop(0.56, "#c3c3c3");
        base.addColorStop(1, "#858585");
      } else if (kind === "shell") {
        base.addColorStop(0, "#efefef");
        base.addColorStop(0.45, "#c9c9c9");
        base.addColorStop(1, "#a9a9a9");
      } else {
        base.addColorStop(0, "#e9e9e9");
        base.addColorStop(0.48, "#bdbdbd");
        base.addColorStop(1, "#d8d8d8");
      }
      colorContext.fillStyle = base;
      colorContext.fillRect(0, 0, width, height);

      // Deterministic pores, roasting flecks and subtle natural streaks.
      const random = (seed) => {
        const value = Math.sin(seed * 127.1 + (isBean ? 11.7 : kind === "shell" ? 37.1 : 71.9)) * 43758.5453;
        return value - Math.floor(value);
      };

      const speckCount = isBean ? 1900 : kind === "shell" ? 1250 : 900;
      for (let i = 0; i < speckCount; i += 1) {
        const x = random(i + 1) * width;
        const y = random(i + 2101) * height;
        const radius = isBean ? 0.35 + random(i + 4301) * 1.4 : 0.3 + random(i + 6301) * 1.1;
        const shade = Math.round(92 + random(i + 8501) * 118);
        const alpha = isBean ? 0.055 + random(i + 10101) * 0.12 : 0.035 + random(i + 12101) * 0.11;
        colorContext.beginPath();
        colorContext.fillStyle = `rgba(${shade},${shade},${shade},${alpha})`;
        colorContext.ellipse(x, y, radius * (isBean ? 1.8 : 1.15), radius, random(i + 14101) * Math.PI, 0, Math.PI * 2);
        colorContext.fill();
      }

      // Long grain lines catch the light as the small objects rotate.
      const streakCount = isBean ? 44 : kind === "shell" ? 56 : 32;
      for (let i = 0; i < streakCount; i += 1) {
        const x = random(i + 16101) * width;
        const y = random(i + 18101) * height;
        const length = (isBean ? 8 : 5) + random(i + 20101) * (isBean ? 42 : 26);
        const bend = (random(i + 22101) - 0.5) * 10;
        colorContext.beginPath();
        colorContext.moveTo(x, y);
        colorContext.quadraticCurveTo(x + length * 0.5, y + bend, x + length, y + bend * 0.35);
        colorContext.strokeStyle = isBean
          ? `rgba(45,45,45,${0.045 + random(i + 24101) * 0.08})`
          : kind === "shell"
            ? `rgba(82,82,82,${0.035 + random(i + 26101) * 0.07})`
            : `rgba(72,72,72,${0.035 + random(i + 28101) * 0.055})`;
        colorContext.lineWidth = 0.45 + random(i + 30101) * 1.1;
        colorContext.stroke();
      }

      if (isBean) {
        const shine = colorContext.createRadialGradient(130, 75, 5, 180, 110, 190);
        shine.addColorStop(0, "rgba(255,255,255,0.13)");
        shine.addColorStop(1, "rgba(255,255,255,0)");
        colorContext.fillStyle = shine;
        colorContext.fillRect(0, 0, width, height);
      } else if (kind === "kernel") {
        const flesh = colorContext.createRadialGradient(210, 90, 8, 260, 128, 230);
        flesh.addColorStop(0, "rgba(255,255,255,0.18)");
        flesh.addColorStop(0.65, "rgba(255,255,255,0.015)");
        flesh.addColorStop(1, "rgba(30,30,30,0.10)");
        colorContext.fillStyle = flesh;
        colorContext.fillRect(0, 0, width, height);
      }

      bumpContext.fillStyle = "#808080";
      bumpContext.fillRect(0, 0, width, height);
      const bumpSpecks = isBean ? 2200 : 1500;
      for (let i = 0; i < bumpSpecks; i += 1) {
        const x = random(i + 32001) * width;
        const y = random(i + 34001) * height;
        const radius = 0.25 + random(i + 36001) * (isBean ? 1.5 : 1.1);
        const light = Math.round(92 + random(i + 38001) * 75);
        bumpContext.beginPath();
        bumpContext.fillStyle = `rgba(${light},${light},${light},0.28)`;
        bumpContext.ellipse(x, y, radius * 1.5, radius, random(i + 40001) * Math.PI, 0, Math.PI * 2);
        bumpContext.fill();
      }

      const map = new THREE.CanvasTexture(colorCanvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
      map.needsUpdate = true;

      const bumpMap = new THREE.CanvasTexture(bumpCanvas);
      bumpMap.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
      bumpMap.needsUpdate = true;

      return { map, bumpMap };
    }

    function createCoffeeBean(color, scale) {
      if (!coffeeBeanMaps) coffeeBeanMaps = createSurfaceMaps("bean");
      const bean = new THREE.Group();

      // Slightly tapered, asymmetrical oval rather than a perfect sphere.
      const beanGeometry = new THREE.SphereGeometry(0.18, 48, 32);
      const positions = beanGeometry.attributes.position;
      for (let i = 0; i < positions.count; i += 1) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);
        const taper = 1 - 0.19 * Math.pow(Math.abs(x) / 0.18, 2.15);
        positions.setY(i, y * taper + 0.006 * Math.sin(x * 19));
        positions.setZ(i, z * taper);
      }
      beanGeometry.computeVertexNormals();

      const shellMaterial = new THREE.MeshPhysicalMaterial({
        color: color,
        map: coffeeBeanMaps.map,
        bumpMap: coffeeBeanMaps.bumpMap,
        bumpScale: 0.014,
        roughness: 0.52,
        metalness: 0.015,
        clearcoat: 0.22,
        clearcoatRoughness: 0.48
      });
      const shell = new THREE.Mesh(beanGeometry, shellMaterial);
      shell.scale.set(1.38, 0.86, 0.52);
      shell.castShadow = true;
      shell.receiveShadow = true;
      bean.add(shell);

      // The center crease has a dark recessed line and two roasted, raised edges.
      const grooveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, -0.015, 0.039),
        new THREE.Vector3(-0.145, -0.012, 0.074),
        new THREE.Vector3(-0.055, -0.004, 0.09),
        new THREE.Vector3(0.045, 0.005, 0.09),
        new THREE.Vector3(0.145, 0.014, 0.075),
        new THREE.Vector3(0.22, 0.02, 0.04)
      ]);
      const groove = new THREE.Mesh(
        new THREE.TubeGeometry(grooveCurve, 48, 0.012, 8, false),
        new THREE.MeshStandardMaterial({
          color: 0x1c0c07,
          roughness: 0.92,
          metalness: 0,
          transparent: true,
          opacity: 0.94
        })
      );
      bean.add(groove);

      const lipMaterial = new THREE.MeshStandardMaterial({
        color: 0x9b5b35,
        roughness: 0.7,
        metalness: 0.01
      });
      [-1, 1].forEach((side) => {
        const lipCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.205, -0.015 + side * 0.009, 0.041),
          new THREE.Vector3(-0.13, -0.012 + side * 0.009, 0.077),
          new THREE.Vector3(-0.045, -0.004 + side * 0.009, 0.092),
          new THREE.Vector3(0.06, 0.005 + side * 0.009, 0.092),
          new THREE.Vector3(0.15, 0.014 + side * 0.009, 0.077),
          new THREE.Vector3(0.205, 0.02 + side * 0.009, 0.042)
        ]);
        const lip = new THREE.Mesh(
          new THREE.TubeGeometry(lipCurve, 40, 0.0048, 6, false),
          lipMaterial
        );
        bean.add(lip);
      });

      // Small soft roast highlights help the bean read as glossy but not plastic.
      const glintCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.13, 0.095, 0.074),
        new THREE.Vector3(-0.04, 0.119, 0.083),
        new THREE.Vector3(0.045, 0.115, 0.083),
        new THREE.Vector3(0.105, 0.088, 0.068)
      ]);
      const glint = new THREE.Mesh(
        new THREE.TubeGeometry(glintCurve, 24, 0.0035, 6, false),
        new THREE.MeshBasicMaterial({ color: 0xe2ad78, transparent: true, opacity: 0.34 })
      );
      bean.add(glint);

      bean.scale.setScalar(scale || 1);
      return bean;
    }

    function createPistachio(scale) {
      if (!pistachioShellMaps) pistachioShellMaps = createSurfaceMaps("shell");
      if (!pistachioKernelMaps) pistachioKernelMaps = createSurfaceMaps("kernel");
      const pistachio = new THREE.Group();

      // Pale split hull with a gently tapered almond profile.
      const shellGeometry = new THREE.SphereGeometry(0.135, 40, 28);
      const shellPositions = shellGeometry.attributes.position;
      for (let i = 0; i < shellPositions.count; i += 1) {
        const x = shellPositions.getX(i);
        const y = shellPositions.getY(i);
        const z = shellPositions.getZ(i);
        const taper = 1 - 0.16 * Math.pow(Math.abs(x) / 0.135, 2);
        shellPositions.setY(i, y * taper);
        shellPositions.setZ(i, z * taper);
      }
      shellGeometry.computeVertexNormals();

      const shell = new THREE.Mesh(
        shellGeometry,
        new THREE.MeshPhysicalMaterial({
          color: 0xd8c39d,
          map: pistachioShellMaps.map,
          bumpMap: pistachioShellMaps.bumpMap,
          bumpScale: 0.012,
          roughness: 0.82,
          metalness: 0,
          clearcoat: 0.06,
          clearcoatRoughness: 0.7
        })
      );
      shell.scale.set(1.22, 0.68, 0.64);
      shell.castShadow = true;
      shell.receiveShadow = true;
      pistachio.add(shell);

      // The green kernel sits proud of the split shell, with visible fibrous grain.
      const kernelGeometry = new THREE.SphereGeometry(0.105, 40, 28);
      const kernelPositions = kernelGeometry.attributes.position;
      for (let i = 0; i < kernelPositions.count; i += 1) {
        const x = kernelPositions.getX(i);
        const y = kernelPositions.getY(i);
        const z = kernelPositions.getZ(i);
        const taper = 1 - 0.21 * Math.pow(Math.abs(x) / 0.105, 2);
        kernelPositions.setY(i, y * taper + 0.003 * Math.sin(x * 28));
        kernelPositions.setZ(i, z * taper);
      }
      kernelGeometry.computeVertexNormals();

      const kernel = new THREE.Mesh(
        kernelGeometry,
        new THREE.MeshPhysicalMaterial({
          color: 0xa3b85d,
          map: pistachioKernelMaps.map,
          bumpMap: pistachioKernelMaps.bumpMap,
          bumpScale: 0.009,
          roughness: 0.76,
          metalness: 0,
          clearcoat: 0.08,
          clearcoatRoughness: 0.65
        })
      );
      kernel.scale.set(1.12, 0.58, 0.53);
      kernel.position.z = 0.048;
      kernel.castShadow = true;
      kernel.receiveShadow = true;
      pistachio.add(kernel);

      // Thin ivory shell edges frame the exposed kernel.
      const shellEdgeMaterial = new THREE.MeshStandardMaterial({
        color: 0xead9b8,
        roughness: 0.82
      });
      [-1, 1].forEach((side) => {
        const edgeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.145, side * 0.043, 0.045),
          new THREE.Vector3(-0.082, side * 0.064, 0.074),
          new THREE.Vector3(0, side * 0.063, 0.081),
          new THREE.Vector3(0.085, side * 0.049, 0.07),
          new THREE.Vector3(0.145, side * 0.025, 0.045)
        ]);
        const edge = new THREE.Mesh(
          new THREE.TubeGeometry(edgeCurve, 32, 0.0045, 6, false),
          shellEdgeMaterial
        );
        pistachio.add(edge);
      });

      // A delicate central groove makes the kernel look split and fibrous.
      const kernelGroove = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.105, 0.004, 0.092),
        new THREE.Vector3(-0.05, 0.006, 0.102),
        new THREE.Vector3(0.015, 0.002, 0.103),
        new THREE.Vector3(0.075, -0.004, 0.087),
        new THREE.Vector3(0.105, -0.008, 0.066)
      ]);
      pistachio.add(new THREE.Mesh(
        new THREE.TubeGeometry(kernelGroove, 28, 0.003, 6, false),
        new THREE.MeshStandardMaterial({ color: 0x61733a, roughness: 0.86 })
      ));

      pistachio.scale.setScalar(scale || 1);
      return pistachio;
    }

    // The outer orbit stays beyond the cup, handle and saucer clearance area.
    const garnish = [
      { object: createCoffeeBean(0x4b2416, 1.08), radiusX: 2.92, radiusZ: 2.84, height: 1.28, phase: 0.1, orbitSpeed: 0.24, spin: 0.48, clearanceRadius: 0.26 },
      { object: createCoffeeBean(0x63351e, 0.92), radiusX: 2.86, radiusZ: 2.82, height: 0.5, phase: 1.7, orbitSpeed: -0.31, spin: -0.42, clearanceRadius: 0.23 },
      { object: createCoffeeBean(0x3b1b11, 0.98), radiusX: 2.94, radiusZ: 2.88, height: -0.9, phase: 3.2, orbitSpeed: 0.36, spin: 0.38, clearanceRadius: 0.24 },
      { object: createCoffeeBean(0x744126, 0.88), radiusX: 2.88, radiusZ: 2.83, height: -0.25, phase: 4.55, orbitSpeed: -0.27, spin: -0.54, clearanceRadius: 0.22 },
      { object: createPistachio(1.05), radiusX: 2.87, radiusZ: 2.82, height: 1.95, phase: 0.9, orbitSpeed: -0.2, spin: 0.34, clearanceRadius: 0.17 },
      { object: createPistachio(0.92), radiusX: 2.9, radiusZ: 2.85, height: -1.35, phase: 2.55, orbitSpeed: 0.25, spin: -0.3, clearanceRadius: 0.16 },
      { object: createPistachio(0.86), radiusX: 2.95, radiusZ: 2.89, height: 0.05, phase: 5.3, orbitSpeed: -0.34, spin: 0.46, clearanceRadius: 0.15 }
    ];

    garnish.forEach((item, index) => {
      item.object.position.set(
        Math.cos(item.phase) * item.radiusX,
        item.height,
        Math.sin(item.phase) * item.radiusZ
      );
      item.object.rotation.set(index * 0.24, index * 0.38, index * 0.16);
      item.baseRotation = item.object.rotation.clone();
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

        steamGroup.children.forEach((puff) => {
          const data = puff.userData;
          const phase = (elapsed * data.speed + data.phase) % 1;
          const envelope = Math.sin(Math.PI * phase);
          puff.position.x = data.originX +
            Math.sin(elapsed * 0.72 + data.phase * 7.1) * data.drift +
            Math.sin(elapsed * 0.31 + data.phase * 11.7) * data.drift * 0.42;
          puff.position.y = 0.48 + phase * 1.92;
          puff.position.z = -0.08 + Math.sin(elapsed * 0.45 + data.phase * 5) * 0.025;
          puff.rotation.z = Math.sin(elapsed * 0.62 + data.phase * 8) * 0.08;
          puff.material.opacity = data.opacity * Math.pow(Math.max(0, envelope), 1.35);
          puff.scale.set(
            data.widthScale * (0.78 + phase * 0.82),
            data.heightScale * (0.82 + phase * 0.58),
            1
          );
        });

        floaters.forEach((item, index) => {
          const angle = item.phase + elapsed * item.orbitSpeed + heroScrollProgress * 0.22;
          // Gentle independent tumble and wobble expose the textured surfaces as they orbit.
          item.object.rotation.y += delta * item.spin * 1.35;
          item.object.rotation.x = item.baseRotation.x + Math.sin(elapsed * 0.82 + item.phase) * 0.2;
          item.object.rotation.z = item.baseRotation.z + Math.cos(elapsed * 0.68 + item.phase * 1.4) * 0.22;
          let orbitX = Math.cos(angle) * item.radiusX;
          let orbitZ = Math.sin(angle) * item.radiusZ;

          // Final clearance guard: keep each entire bean or pistachio outside the cup.
          const orbitDistance = Math.hypot(orbitX, orbitZ);
          const minimumOrbitDistance = 2.52 + item.clearanceRadius;
          if (orbitDistance < minimumOrbitDistance) {
            const safeScale = minimumOrbitDistance / Math.max(orbitDistance, 0.001);
            orbitX *= safeScale;
            orbitZ *= safeScale;
          }

          item.object.position.x = orbitX;
          item.object.position.z = orbitZ;
          item.object.position.y = item.height + Math.sin(elapsed * 0.85 + index * 0.9) * 0.16;
        });
      } else {
        cup.rotation.set(0.18, -0.2, 0);
        cup.position.y = -0.08;
        steamGroup.children.forEach((puff) => {
          puff.material.opacity = 0.22;
          puff.position.y = 1.05 + puff.userData.phase * 0.15;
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
        pointer.yaw = -0.2;
        pointer.targetYaw = -0.2;
        pointer.pitch = 0;
        pointer.targetPitch = 0;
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
      const disposedGeometries = new Set();
      const disposedMaterials = new Set();
      const disposedTextures = new Set();
      scene.traverse((object) => {
        if (object.geometry && !disposedGeometries.has(object.geometry)) {
          disposedGeometries.add(object.geometry);
          object.geometry.dispose();
        }
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (disposedMaterials.has(material)) return;
            disposedMaterials.add(material);
            [
              "map", "bumpMap", "normalMap", "roughnessMap", "metalnessMap",
              "aoMap", "emissiveMap", "alphaMap", "displacementMap", "lightMap"
            ].forEach((textureKey) => {
              const texture = material[textureKey];
              if (!texture || disposedTextures.has(texture)) return;
              disposedTextures.add(texture);
              texture.dispose();
            });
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
