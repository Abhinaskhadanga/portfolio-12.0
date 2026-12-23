import { useEffect } from 'react';

export default function PointerEffects({ less }: { less: boolean }) {
  useEffect(() => {
    if (less || !matchMedia('(any-hover: hover) and (any-pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const selector = '.work-card,.certificate-card,.bento article,.metrics > div,.sphere,.hero-art';
    let active: HTMLElement | null = null;
    let frame = 0, x = 0, y = 0, targetX = 0, targetY = 0;
    function reset() {
      if (active) {
        for (const property of ['--mx', '--my', '--rx', '--ry']) active.style.removeProperty(property);
        active = null;
      }
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function tick() {
      frame = 0;
      if (!active) return;
      x += (targetX - x) * .16;
      y += (targetY - y) * .16;
      active.style.setProperty('--mx', `${x * 100}%`);
      active.style.setProperty('--my', `${y * 100}%`);
      active.style.setProperty('--rx', `${(.5 - y) * 5}deg`);
      active.style.setProperty('--ry', `${(x - .5) * 5}deg`);
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > .001) frame = requestAnimationFrame(tick);
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      const element = event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
      if (element !== active) { reset(); active = element; x = y = .5; }
      if (!element) return;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      targetY = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      if (!frame) frame = requestAnimationFrame(tick);
    }
    document.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', reset);
    window.addEventListener('blur', reset);
    return () => {
      reset();
      document.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', reset);
      window.removeEventListener('blur', reset);
    };
  }, [less]);
  return null;
}

