(() => {
  "use strict";

  const stage = document.querySelector(".hero-photo-stage");
  if (!stage) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches) return;

  let dragging = false;
  let pointerId = null;
  let lastX = 0;
  let lastY = 0;
  let tiltX = 0;
  let tiltY = 0;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function paint() {
    stage.style.setProperty("--hero-photo-tilt-x", tiltX.toFixed(2) + "deg");
    stage.style.setProperty("--hero-photo-tilt-y", tiltY.toFixed(2) + "deg");
    stage.style.setProperty("--hero-photo-shift-x", (tiltY * -0.34).toFixed(2) + "px");
    stage.style.setProperty("--hero-photo-shift-y", (tiltX * 0.26).toFixed(2) + "px");

    const rect = stage.getBoundingClientRect();
    const glowX = clamp(50 + tiltY * 2.1, 20, 80);
    const glowY = clamp(36 - tiltX * 2.2, 18, 72);
    stage.style.setProperty("--hero-glow-x", glowX + "%");
    stage.style.setProperty("--hero-glow-y", glowY + "%");
  }

  function followPointer(event) {
    if (dragging && event.pointerId === pointerId) {
      const rect = stage.getBoundingClientRect();
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;

      // Drag rotates the photograph slightly in perspective without turning it into a flat card.
      tiltY = clamp(tiltY + (dx / Math.max(1, rect.width)) * 24, -13, 13);
      tiltX = clamp(tiltX - (dy / Math.max(1, rect.height)) * 16, -7, 7);
      paint();
      return;
    }

    if (event.pointerType !== "mouse") return;
    const rect = stage.getBoundingClientRect();
    const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1) - 0.5;
    const ny = clamp((event.clientY - rect.top) / rect.height, 0, 1) - 0.5;
    tiltY = nx * 13;
    tiltX = -ny * 8;
    paint();
  }

  function beginDrag(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragging = true;
    pointerId = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    stage.classList.add("is-interacting");
    if (typeof stage.setPointerCapture === "function") {
      try { stage.setPointerCapture(event.pointerId); } catch (_) { /* optional enhancement */ }
    }
  }

  function endDrag(event) {
    if (!dragging || event.pointerId !== pointerId) return;
    dragging = false;
    pointerId = null;
    stage.classList.remove("is-interacting");

    if (event.pointerType === "mouse") {
      followPointer(event);
    } else {
      tiltX = 0;
      tiltY = 0;
      paint();
    }
  }

  function resetTilt() {
    if (dragging) return;
    tiltX = 0;
    tiltY = 0;
    paint();
  }

  function keyboardTilt(event) {
    const step = event.shiftKey ? 5 : 2;
    let handled = true;
    switch (event.key) {
      case "ArrowLeft": tiltY = clamp(tiltY - step, -13, 13); break;
      case "ArrowRight": tiltY = clamp(tiltY + step, -13, 13); break;
      case "ArrowUp": tiltX = clamp(tiltX + step, -7, 7); break;
      case "ArrowDown": tiltX = clamp(tiltX - step, -7, 7); break;
      case "Home": tiltX = 0; tiltY = 0; break;
      default: handled = false;
    }
    if (handled) {
      event.preventDefault();
      paint();
    }
  }

  stage.addEventListener("pointermove", followPointer, { passive: true });
  stage.addEventListener("pointerdown", beginDrag, { passive: true });
  stage.addEventListener("pointerup", endDrag, { passive: true });
  stage.addEventListener("pointercancel", endDrag, { passive: true });
  stage.addEventListener("lostpointercapture", endDrag, { passive: true });
  stage.addEventListener("pointerleave", resetTilt, { passive: true });
  stage.addEventListener("keydown", keyboardTilt);
  window.addEventListener("blur", resetTilt, { passive: true });
})();
