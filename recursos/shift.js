// Adaptación de Shift, de Sean Free para Codrops.
// https://github.com/crnacura/AmbientCanvasBackgrounds/blob/master/js/shift.js
(() => {
  const canvas = document.querySelector('.shift-background');
  const context = canvas.getContext('2d');
  if (!context || !window.SimplexNoise) return;

  const noise = new SimplexNoise();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const frameInterval = 1000 / 30;
  let baseHue = 220;
  let circles = [];
  let frame;
  let lastTime = 0;

  function createCircle() {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const angle = Math.random() * Math.PI * 2;
    const speed = (.1 + Math.random()) / 4;
    const hue = baseHue + 60 * noise.noise3D(x * .006, y * .006, baseHue * .0015);
    return {
      x, y, hue, age: 0, lifetime: 150 + Math.random() * 200,
      radius: 25 + Math.random() * 50,
      dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed
    };
  }

  function paint(step) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    baseHue += step;
    for (let i = 0; i < circles.length; i++) {
      const circle = circles[i];
      circle.age += step;
      if (circle.age >= circle.lifetime) {
        circles[i] = createCircle();
        continue;
      }
      circle.x += circle.dx * step;
      circle.y += circle.dy * step;
      const alpha = 1 - Math.abs(2 * circle.age / circle.lifetime - 1);
      context.fillStyle = `hsla(${circle.hue}, 60%, 30%, ${alpha})`;
      context.beginPath();
      context.arc(circle.x, circle.y, circle.radius, 0, 2 * Math.PI);
      context.fill();
    }
  }

  function animate(now) {
    const elapsed = now - lastTime;
    if (elapsed >= frameInterval) {
      paint(Math.min(elapsed, 60) * .06);
      lastTime = now;
    }
    frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    if (!document.hidden && !reducedMotion.matches) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  function resize() {
    // El desenfoque permite dibujar a un cuarto de la resolución de pantalla.
    canvas.width = Math.max(1, Math.round(canvas.clientWidth / 4));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight / 4));
    const count = Math.min(150, Math.max(28, Math.round(canvas.width * canvas.height / 640)));
    circles = Array.from({ length: count }, () => {
      const circle = createCircle();
      circle.age = Math.random() * circle.lifetime;
      return circle;
    });
    paint(0);
  }

  resize();
  syncMotion();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
})();
