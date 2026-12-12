/* Optional Wallzz+ celebration. Loaded only after a plan becomes active. */
export function createCelebration({ PN, mosRows, esc, art, ic, hap }) {
  let state = null;

  function close(immediate) {
    const current = state;
    if (!current) return;
    state = null;
    cancelAnimationFrame(current.raf);
    removeEventListener('resize', current.resize);
    current.el.classList.add('out');
    const remove = () => current.el.remove();
    if (immediate) remove();
    else setTimeout(remove, 260);
    hap('soft');
  }

  function celebrate(plan, changed) {
    if (state) close(true);
    const el = document.createElement('div');
    el.id = 'cel';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    const benefits = [
      ['wpg', 'بدون تبلیغات'],
      ['#ff4fa3', 'مجموعه‌های نامحدود'],
      ['#2ecc71', 'دانلود با کیفیت اصلی'],
      ['#8b7bff', 'علاقه‌مندی‌هایتان روی همه‌ی دستگاه‌ها'],
      ['#fff', 'مرور سریع‌تر']
    ];
    const montage = (() => {
      try {
        const model = mosRows();
        return model.rows.map((row, index) => {
          const images = row.map((wall) => `<img alt="" src="${esc(art(wall))}">`).join('');
          const speed = index === 1 ? 25 : 30;
          const duration = Math.round(model.cnt * model.stride / speed);
          return `<div class="mrow ${index === 1 ? '' : 'r'}"><div class="trk" style="animation-duration:${duration}s">${images + images}</div></div>`;
        }).join('');
      } catch (e) {
        return '';
      }
    })();
    const heading = changed ? 'اشتراک شما بروز شد' : 'تبریک! والز+ فعال شد';
    el.setAttribute('aria-label', heading);
    el.innerHTML = `<div class="mos">${montage}</div><div class="ce_ov"></div><canvas></canvas><button class="ce_cx" data-cel="x" aria-label="بستن">${ic('x')}</button><div class="ce_cm"><div class="ce_cc"><i></i><i></i><i></i><div class="ce_cb">${ic('crown')}</div></div><h2>${heading}</h2><p class="ce_cs">${changed ? 'تغییرات تازه‌تان از همین حالا فعال است.' : 'از همین حالا بدون تبلیغ و با همه‌ی امکانات لذت ببرید.'}</p><span class="ce_cp">${ic('crown')}طرح ${PN[plan]}</span><ul>${benefits.map((item, index) => `<li style="--n:${index}"><i ${item[0] === 'wpg' ? 'class="wg"' : `style="color:${item[0]}"`}>+</i>${item[1]}</li>`).join('')}</ul></div><button class="ce_cn" data-cel="x">شروع لذت بردن</button>`;
    document.body.appendChild(el);

    const current = { el, raf: 0, resize: null };
    state = current;
    let y0 = null;
    let dy = 0;
    el.addEventListener('click', (event) => {
      if (event.target.closest('[data-cel]') || !event.target.closest('.ce_cm')) close();
    });
    el.addEventListener('pointerdown', (event) => { y0 = event.clientY; dy = 0; });
    el.addEventListener('pointermove', (event) => {
      if (y0 == null) return;
      dy = event.clientY - y0;
      if (Math.abs(dy) > 8) {
        el.style.animation = 'none';
        el.style.transform = 'translateY(' + dy * 0.7 + 'px)';
        el.style.opacity = Math.max(0.35, 1 - Math.abs(dy) / 380);
      }
    });
    const up = () => {
      if (y0 == null) return;
      y0 = null;
      if (Math.abs(dy) > 90) {
        el.style.transition = 'transform .25s,opacity .25s';
        el.style.transform = 'translateY(' + (dy > 0 ? '110%' : '-110%') + ')';
        el.style.opacity = '0';
        const old = state;
        state = null;
        if (old) {
          cancelAnimationFrame(old.raf);
          removeEventListener('resize', old.resize);
        }
        setTimeout(() => el.remove(), 260);
        return;
      }
      el.style.transition = 'transform .25s,opacity .25s';
      el.style.transform = '';
      el.style.opacity = '';
      setTimeout(() => { el.style.transition = ''; }, 260);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    hap('ok');
    const focus = el.querySelector('.ce_cn');
    if (focus) { try { focus.focus({ preventScroll: true }); } catch (e) {} }
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;

    const canvas = el.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const fit = () => {
      width = innerWidth;
      height = innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    current.resize = fit;
    addEventListener('resize', fit);
    const colors = ['#ffd36b', '#ffb02e', '#2ecc71', '#8b7bff', '#ff4fa3', '#5ad7ff', '#ffffff'];
    const particles = [];
    const burst = (count, ox, oy) => {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25;
        const velocity = 7 + Math.random() * 10;
        particles.push({ x: ox, y: oy, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity, g: 0.2 + Math.random() * 0.1, w: 5 + Math.random() * 7, h: 3 + Math.random() * 5, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35, c: colors[i % colors.length], k: Math.random() < 0.28 ? 1 : 0, f: Math.random() * 6.28, l: 0 });
      }
    };
    const rain = (count) => {
      for (let i = 0; i < count; i++) particles.push({ x: Math.random() * width, y: -20 - Math.random() * height * 0.35, vx: (Math.random() - 0.5) * 1.4, vy: 1.6 + Math.random() * 2.4, g: 0.012, w: 5 + Math.random() * 6, h: 3 + Math.random() * 5, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.2, c: colors[(Math.random() * colors.length) | 0], k: Math.random() < 0.3 ? 1 : 0, f: Math.random() * 6.28, l: 0 });
    };
    const origin = () => ({ x: width / 2, y: Math.min(height * 0.3, height / 2 - 110) });
    setTimeout(() => { if (state === current) { const point = origin(); burst(70, point.x, point.y); } }, 260);
    setTimeout(() => { if (state === current) { const point = origin(); burst(45, point.x, point.y); rain(40); } }, 900);
    setTimeout(() => { if (state === current) rain(34); }, 1900);
    let last = performance.now();
    const tick = (time) => {
      if (state !== current) return;
      const factor = Math.min((time - last) / 16.67, 2.5);
      last = time;
      ctx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        particle.vx *= Math.pow(0.992, factor);
        particle.vy += particle.g * factor;
        if (particle.vy > 5.5 && particle.g > 0.1) particle.vy *= Math.pow(0.96, factor);
        particle.x += particle.vx * factor + Math.sin(particle.f += 0.07 * factor) * 0.6;
        particle.y += particle.vy * factor;
        particle.r += particle.vr * factor;
        particle.l += factor;
        if (particle.y > height + 30) { particles.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.r);
        ctx.fillStyle = particle.c;
        ctx.globalAlpha = Math.min(1, particle.l / 6);
        if (particle.k) { ctx.beginPath(); ctx.arc(0, 0, particle.w / 2.2, 0, 6.283); ctx.fill(); }
        else { ctx.scale(1, Math.cos(particle.r * 2.2) * 0.8 + 0.2); ctx.fillRect(-particle.w / 2, -particle.h / 2, particle.w, particle.h); }
        ctx.restore();
      }
      current.raf = requestAnimationFrame(tick);
    };
    current.raf = requestAnimationFrame(tick);
  }

  return { celebrate, close, isOpen: () => !!state };
}
