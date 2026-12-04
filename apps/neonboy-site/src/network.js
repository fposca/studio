export function mountNetworks(motion) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  document.querySelectorAll('.network-zone').forEach(zone => {
    const canvas = zone.querySelector('.network-canvas'), ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    let width = 1, height = 1, columns = 1, rows = 1, visible = true, dirty = true, age = 0, last = 0;
    let mouse = { x: -1000, y: -1000 }, target = { ...mouse };
    const step = coarse ? 58 : 49;
    function resize() {
      width = zone.clientWidth; height = zone.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      columns = Math.ceil(width / step) + 2; rows = Math.ceil(height / step) + 2; dirty = true;
    }
    new ResizeObserver(resize).observe(zone);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; dirty = true; last = 0; }).observe(zone);
    zone.addEventListener('pointermove', event => { const b = zone.getBoundingClientRect(); target = { x: event.clientX - b.left, y: event.clientY - b.top }; dirty = true; }, { passive: true });
    zone.addEventListener('pointerleave', () => { target = { x: -1000, y: -1000 }; dirty = true; });
    motion.subscribe(() => { dirty = true; });
    function draw(now) {
      requestAnimationFrame(draw);
      if (!visible || document.hidden) { last = now; return; }
      if (motion.paused && !dirty) return;
      if (!dirty && now - last < (coarse ? 55 : 34)) return;
      const dt = Math.min(.06, (now - (last || now)) / 1000); last = now;
      if (!motion.paused) age += dt;
      mouse.x += (target.x - mouse.x) * .12; mouse.y += (target.y - mouse.y) * .12;
      ctx.clearRect(0, 0, width, height);
      const nodes = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
        const bx = c * step - step / 2, by = r * step - step / 2;
        const dx = bx - mouse.x, dy = by - mouse.y, distance = Math.hypot(dx, dy), influence = Math.max(0, 1 - distance / 260);
        const wave = Math.sin(c * .42 + r * .28 + age * .6) * 5;
        nodes.push({ x: bx + wave + (dx / (distance || 1)) * influence * 30, y: by + Math.cos(c * .2 - age * .5) * 7 + (dy / (distance || 1)) * influence * 30, light: influence });
      }
      ctx.lineWidth = .7;
      nodes.forEach((p, i) => {
        ctx.strokeStyle = `rgba(130,194,123,${.12 + p.light * .42})`;
        const neighbours = [i % columns < columns - 1 ? nodes[i + 1] : null, nodes[i + columns]];
        ctx.beginPath(); neighbours.forEach(n => { if (n) { ctx.moveTo(p.x, p.y); ctx.lineTo(n.x, n.y); } }); ctx.stroke();
        if (p.light > .12 || i % 13 === 0) { ctx.fillStyle = `rgba(197,255,89,${.12 + p.light * .75})`; ctx.fillRect(p.x - 1, p.y - 1, p.light > .6 ? 3 : 2, p.light > .6 ? 3 : 2); }
        if (i % 17 === 0) { ctx.font = '9px monospace'; ctx.fillStyle = `rgba(149,214,129,${.16 + p.light * .4})`; ctx.fillText((i + Math.floor(age / 3)) % 2 ? '01' : '10', p.x + 6, p.y - 6); }
      });
      dirty = false;
    }
    resize(); requestAnimationFrame(draw);
  });
}
