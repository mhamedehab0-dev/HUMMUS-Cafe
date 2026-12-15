
(() => {
  const sceneMessages = {
    home: { en: "A little more than coffee.", ar: "أكتر من مجرد قهوة." },
    manifesto: { en: "Take your time.", ar: "خد وقتك." },
    day: { en: "Find your rhythm.", ar: "ابدأ يومك بمزاجك." },
    menu: { en: "Pick your ritual.", ar: "اختار طقسك." },
    signature: { en: "Try something unexpected.", ar: "جرّب حاجة مختلفة." },
    bakery: { en: "Fresh from the oven.", ar: "لسه طالع من الفرن." },
    story: { en: "Good things are shared.", ar: "أحلى الحاجات بتتشارك." },
    visit: { en: "See you at HUMMUS.", ar: "مستنيينك في حمص." }
  };

  const sections = Object.keys(sceneMessages)
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if (!sections.length || document.getElementById("hummusMascot")) return;

  const mascot = document.createElement("aside");
  mascot.id = "hummusMascot";
  mascot.className = "hummus-mascot is-ready";
  mascot.setAttribute("aria-hidden", "true");

  const figure = document.createElement("span");
  figure.className = "hummus-mascot__figure";

  const image = document.createElement("img");
  image.className = "hummus-mascot__image";
  image.src = "assets/hummus-mascot.webp";
  image.alt = "";
  image.width = 180;
  image.height = 270;
  image.loading = "eager";
  image.decoding = "async";
  image.draggable = false;

  const beanOne = document.createElement("i");
  beanOne.className = "hummus-mascot__bean hummus-mascot__bean--one";
  const beanTwo = document.createElement("i");
  beanTwo.className = "hummus-mascot__bean hummus-mascot__bean--two";
  figure.append(image, beanOne, beanTwo);

  const bubble = document.createElement("span");
  bubble.className = "hummus-mascot__bubble";

  mascot.append(figure, bubble);
  document.body.append(mascot);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let activeScene = "";
  let bubbleTimer = 0;

  const isArabic = () =>
    document.documentElement.dir === "rtl" ||
    document.documentElement.lang.toLowerCase().startsWith("ar");

  const renderMessage = () => {
    if (!activeScene || !sceneMessages[activeScene]) return;
    const copy = sceneMessages[activeScene];
    bubble.textContent = isArabic() ? copy.ar : copy.en;
  };

  const setScene = (id) => {
    if (!sceneMessages[id] || activeScene === id) return;
    activeScene = id;
    mascot.dataset.scene = id;
    renderMessage();
    mascot.classList.add("is-speaking");
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => {
      mascot.classList.remove("is-speaking");
    }, reducedMotion.matches ? 2200 : 2900);
  };

  setScene("home");

  if ("IntersectionObserver" in window) {
    const sceneObserver = new IntersectionObserver((entries) => {
      const candidates = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (candidates[0]) setScene(candidates[0].target.id);
    }, {
      rootMargin: "-22% 0px -28% 0px",
      threshold: [0.08, 0.2, 0.38, 0.58]
    });
    sections.forEach((section) => sceneObserver.observe(section));
  } else {
    let scheduled = false;
    const detectScene = () => {
      scheduled = false;
      const focusY = window.innerHeight * 0.52;
      let nearest = sections[0];
      let nearestDistance = Infinity;
      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        const distance = focusY < rect.top
          ? rect.top - focusY
          : focusY > rect.bottom
            ? focusY - rect.bottom
            : 0;
        if (distance < nearestDistance) {
          nearest = section;
          nearestDistance = distance;
        }
      });
      if (nearest) setScene(nearest.id);
    };
    const scheduleDetection = () => {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(detectScene);
    };
    window.addEventListener("scroll", scheduleDetection, { passive: true });
    window.addEventListener("resize", scheduleDetection);
    detectScene();
  }

  const updatePaused = () => {
    const drawerOpen = Boolean(document.getElementById("drawer")?.classList.contains("open"));
    const mobileMenuOpen = Boolean(document.getElementById("mobilemenu")?.classList.contains("open"));
    mascot.classList.toggle("is-paused", drawerOpen || mobileMenuOpen);
  };

  const uiObserver = new MutationObserver(updatePaused);
  uiObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  ["drawer", "mobilemenu"].forEach((id) => {
    const node = document.getElementById(id);
    if (node) uiObserver.observe(node, { attributes: true, attributeFilter: ["class"] });
  });

  const languageObserver = new MutationObserver(renderMessage);
  languageObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang", "dir"]
  });

  updatePaused();
})();
