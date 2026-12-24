import { useEffect, useRef } from 'react';

interface Flake { x: number; y: number; size: number; speed: number; drift: number; turn: number }

const flake = (width: number, height: number, y = Math.random() * height): Flake => {
  const depth = Math.random();
  return { x: Math.random() * width, y, size: 0.6 + depth * 2.2, speed: 14 + depth * 34, drift: 4 + Math.random() * 14, turn: Math.random() * Math.PI * 2 };
};

/** Snow over a scene, on one canvas. It stops while the page is hidden, and never falls for someone who asked for less motion. */
export default function Snowfall({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const pen = element?.getContext('2d');
    if (!element || !pen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let flakes: Flake[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = performance.now();
    const colour = getComputedStyle(element).color;

    const fit = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = element.clientWidth;
      height = element.clientHeight;
      element.width = width * ratio;
      element.height = height * ratio;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      // As dense on a phone as on a wide screen, within what a small device can draw.
      flakes = Array.from({ length: Math.min(170, Math.round((width * height) / 8500)) }, () => flake(width, height));
    };

    const draw = (now: number) => {
      const elapsed = Math.min(0.05, (now - last) / 1000);
      last = now;
      pen.clearRect(0, 0, width, height);
      pen.fillStyle = colour;
      flakes.forEach((one, index) => {
        one.y += one.speed * elapsed;
        one.turn += elapsed;
        const x = one.x + Math.sin(one.turn) * one.drift;
        if (one.y > height + 4) flakes[index] = flake(width, height, -4);
        pen.globalAlpha = 0.25 + one.size * 0.22;
        pen.beginPath();
        pen.arc(x, one.y, one.size, 0, Math.PI * 2);
        pen.fill();
      });
      frame = requestAnimationFrame(draw);
    };

    const pause = () => {
      cancelAnimationFrame(frame);
      if (document.visibilityState !== 'visible') return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    fit();
    pause();
    const size = new ResizeObserver(fit);
    size.observe(element);
    document.addEventListener('visibilitychange', pause);
    return () => { cancelAnimationFrame(frame); size.disconnect(); document.removeEventListener('visibilitychange', pause); };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className={className} />;
}
