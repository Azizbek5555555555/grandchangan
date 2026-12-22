"use client";

import { useEffect, useRef } from "react";

/**
 * Hero'da yog'ayotgan qor (qish / Yangi yil kayfiyati) — canvas 2D, ikki qatlam:
 * - `back` — uzoqdagi mayda, sekin parchalar: video va matn ORTIDA (fon ichida yog'adi);
 * - `front` — yaqindagi yirikroq, tezroq parchalar va bir nechta xira "bokeh": hammasining OLDIDA.
 * Shunday qilib o'ram (video) qor ichida osilib turgandek chuqurlik hosil bo'ladi.
 *
 * Yengil: bitta rAF sikli ikkala canvas'ni chizadi, parcha — oldindan chizilgan yumshoq doira (drawImage),
 * DPR ≤ 1.5, parchalar soni maydonga qarab (telefonda kam). Hero ekrandan chiqsa to'xtaydi.
 * prefers-reduced-motion — qor yo'q. Rang — `text-brand-cream` tokenidan (canvas'ning CSS rangi).
 *
 * Mavsum (qish oylari) — `season.ts`, server'da tekshiriladi: mavsumdan tashqari komponent render bo'lmaydi.
 */

type Flake = {
  /** Asosiy x (shamol bilan suriladi), y, radius (px) */
  bx: number;
  y: number;
  r: number;
  /** Tushish tezligi (px/s), shaffoflik, chayqalish amplitudasi (px), chastotasi (rad/s), fazasi */
  vy: number;
  a: number;
  sway: number;
  freq: number;
  phase: number;
  /** Chuqurlik 0..1 — shamol ta'siri ham shunga qarab */
  z: number;
};

const SPRITE = 64;

function makeFlake(front: boolean, w: number, h: number, spread: boolean): Flake {
  const bokeh = front && Math.random() < 0.08;
  // Uzoq qatlamda chuqurlik 0..0.55, yaqinda 0.55..1 (ko'pchilik — uzoqroq)
  const z = front ? 0.55 + Math.random() * 0.45 : Math.pow(Math.random(), 1.4) * 0.55;
  const r = bokeh ? 4.5 + Math.random() * 4 : 0.6 + z * 2.6 + Math.random() * 0.5;
  return {
    bx: Math.random() * (w + 40) - 20,
    y: spread ? Math.random() * h : -r * 3 - Math.random() * h * 0.3,
    r,
    vy: bokeh ? 70 + Math.random() * 30 : 16 + z * 52 + Math.random() * 10,
    a: bokeh ? 0.1 + Math.random() * 0.1 : 0.3 + z * 0.5,
    sway: 5 + z * 16 + Math.random() * 6,
    freq: 0.35 + Math.random() * 0.6,
    phase: Math.random() * Math.PI * 2,
    z: bokeh ? 1 : z,
  };
}

export default function Snowfall() {
  const backRef = useRef<HTMLCanvasElement | null>(null);
  const frontRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const back = backRef.current;
    const front = frontRef.current;
    if (!back || !front) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cb = back.getContext("2d");
    const cf = front.getContext("2d");
    if (!cb || !cf) return;

    // Yumshoq qor parchasi: token rangida doira, chetlari shaffof (radial niqob)
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = SPRITE;
    const sc = sprite.getContext("2d");
    if (!sc) return;
    sc.fillStyle = getComputedStyle(back).color;
    sc.fillRect(0, 0, SPRITE, SPRITE);
    sc.globalCompositeOperation = "destination-in";
    const g = sc.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.42, "rgba(0,0,0,0.85)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    sc.fillStyle = g;
    sc.fillRect(0, 0, SPRITE, SPRITE);

    let w = 0;
    let h = 0;
    let backFlakes: Flake[] = [];
    let frontFlakes: Flake[] = [];

    const fit = (cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D, dpr: number) => {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const resize = () => {
      const rect = back.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const first = w === 0;
      w = rect.width;
      h = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      fit(back, cb, dpr);
      fit(front, cf, dpr);
      // Parchalar soni maydonga qarab: 1440×900 da ~130 (uzoq) + ~55 (yaqin)
      const area = w * h;
      const nBack = Math.round(Math.min(150, Math.max(45, area / 10000)));
      // Telefonda o'ram ekranning ko'p qismini egallaydi — oldingi qatlam zichroq
      const nFront = Math.round(Math.min(60, Math.max(18, area / (w < 768 ? 12000 : 24000))));
      const sync = (arr: Flake[], n: number, isFront: boolean) => {
        const out = arr.slice(0, n);
        while (out.length < n) out.push(makeFlake(isFront, w, h, true));
        // O'lcham o'zgarsa — chegaradan tashqaridagilar ichkariga
        if (!first) out.forEach((f) => { if (f.bx > w + 20) f.bx = Math.random() * w; });
        return out;
      };
      backFlakes = sync(backFlakes, nBack, false);
      frontFlakes = sync(frontFlakes, nFront, true);
    };
    resize();

    let raf = 0;
    let last = 0;
    let t = Math.random() * 100;
    let running = false;

    const draw = (ctx: CanvasRenderingContext2D, arr: Flake[], dt: number, wind: number, isFront: boolean) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of arr) {
        f.y += f.vy * dt;
        f.bx += wind * (0.35 + f.z) * dt;
        if (f.y - f.r * 2 > h) Object.assign(f, makeFlake(isFront, w, h, false));
        if (f.bx > w + 30) f.bx -= w + 60;
        else if (f.bx < -30) f.bx += w + 60;
        const x = f.bx + Math.sin(t * f.freq + f.phase) * f.sway;
        const d = f.r * 3.6;
        ctx.globalAlpha = f.a;
        ctx.drawImage(sprite, x - d / 2, f.y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      t += dt;
      // Yengil, sekin o'zgaruvchan shamol (px/s)
      const wind = 6 + Math.sin(t * 0.07) * 12 + Math.sin(t * 0.23) * 4;
      draw(cb, backFlakes, dt, wind, false);
      draw(cf, frontFlakes, dt, wind, true);
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
    io.observe(back);
    const ro = new ResizeObserver(resize);
    ro.observe(back);
    // Qor sekin paydo bo'ladi
    back.dataset.on = "";
    front.dataset.on = "";

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  const base =
    "pointer-events-none absolute inset-0 size-full text-brand-cream opacity-0 transition-opacity duration-[2000ms] data-[on]:opacity-100";
  return (
    <>
      <canvas ref={backRef} aria-hidden="true" className={`${base} z-[1]`} />
      <canvas ref={frontRef} aria-hidden="true" className={`${base} z-20`} />
    </>
  );
}
