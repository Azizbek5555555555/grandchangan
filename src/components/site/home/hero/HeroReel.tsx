"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import Wave from "@/components/site/kit/Wave";
import { cn } from "@/lib/utils";
import { HERO_REEL as R } from "./reel";
import Snowfall from "./Snowfall";

export type HeroReelLabels = {
  /** Video tavsifi (figure aria-label) */
  video: string;
  play: string;
  pause: string;
  soundOn: string;
  soundOff: string;
  scroll: string;
};

type Props = {
  labels: HeroReelLabels;
  copy: ReactNode;
  facts: ReactNode;
  seal: ReactNode;
  waveClass: string;
  /** Qish mavsumi: yog'ayotgan qor va o'ram tayoqchasida qor */
  snow?: boolean;
};

const BTN =
  "flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-full border border-brand-gold/45 bg-night/65 text-brand-cream shadow-md shadow-night/40 transition duration-300 hover:border-brand-gold-light hover:bg-night/80 hover:text-brand-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-light focus-visible:ring-offset-2 focus-visible:ring-offset-night active:scale-95";

/** Oltin "o'ram tayoqchasi" (osma o'ramning tepa/past chetlari) */
const ROD = "absolute -inset-x-3 z-[2] h-2.5 rounded-full bg-gradient-to-b from-brand-gold-light to-brand-gold shadow-md shadow-night/60";

/**
 * 1-bo'lim: HERO — restoranning promo videosi (9:16, Reels formati).
 *
 * Vertikal video gorizontal ekranga cho'zilmaydi va kesilmaydi (videoga yozuvlar tushirilgan — yuqorida, o'rtada,
 * pastda): u oltin qo'sh ramkali "osma o'ram" ichida to'liq ko'rinadi. Bo'sh joyni shu videoning o'zi to'ldiradi —
 * xiralashtirilgan kichik nusxasi butun hero foni bo'lib o'ynaydi (asosiy video bilan sinxron), ustida tungi va
 * qizg'ish qatlamlar: hero videoning ranglari bilan "nafas oladi", matn esa o'qiladi.
 * - lg+: chapda sarlavha/tugmalar/raqamlar, o'ngda o'ram (balandlik ekranga qarab, 9:16).
 * - telefon/planshet: o'ram tepada (kenglik ekran balandligiga moslanadi — sarlavha birinchi ekranda ko'rinib turadi),
 *   matn uning ostida. Videoning ustiga matn qo'yilmaydi.
 *
 * Ijro: ovozsiz, takrorlanadi, inline. Video sahifa yuklangandan keyin yuklanadi (poster rasmi darhol — LCP),
 * ekrandan chiqsa to'xtaydi. prefers-reduced-motion yoki Save-Data — avto-ijro yo'q (poster + "Ijro" tugmasi).
 * Boshqaruv: to'xtatish/davom ettirish va ovoz (birinchi marta ovoz yoqilganda video boshidan boshlanadi).
 */
export default function HeroReel({ labels, copy, facts, seal, waveClass, snow = false }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ambRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLElement | null>(null);
  const barRef = useRef<HTMLSpanElement | null>(null);
  const heardOnce = useRef(false);

  /** Sahifa yuklandi — video yuklanishi mumkin */
  const [loaded, setLoaded] = useState(false);
  /** To'xtatilgan: foydalanuvchi bosgan, reduced-motion / Save-Data yoki brauzer avto-ijroga ruxsat bermagan */
  const [stopped, setStopped] = useState(false);
  const [inView, setInView] = useState(true);
  /** Birinchi kadr chiqdi — poster o'rnida video */
  const [shown, setShown] = useState(false);
  const [muted, setMuted] = useState(true);

  const want = loaded && !stopped && inView;

  // ---------- Boshlanish ----------
  useEffect(() => {
    const v = videoRef.current;
    if (v) v.muted = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (reduce || saveData) setStopped(true);

    // Video — sahifa to'liq yuklangach (LCP va asosiy skriptlarga xalaqit bermasin)
    let idle = 0;
    const markLoaded = () => {
      idle = window.setTimeout(() => setLoaded(true), 250);
    };
    if (document.readyState === "complete") markLoaded();
    else window.addEventListener("load", markLoaded, { once: true });
    // Dev rejimda "load" kech kelishi mumkin
    const fallback = window.setTimeout(() => setLoaded(true), 4000);

    const el = frameRef.current;
    const io = el ? new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.2 }) : null;
    if (el && io) io.observe(el);

    return () => {
      window.removeEventListener("load", markLoaded);
      window.clearTimeout(idle);
      window.clearTimeout(fallback);
      io?.disconnect();
    };
  }, []);

  // ---------- Video hodisalari: progress chizig'i va fon videosi sinxroni ----------
  useEffect(() => {
    const v = videoRef.current;
    const a = ambRef.current;
    const bar = barRef.current;
    if (!v) return;
    let raf = 0;
    let n = 0;
    const tick = () => {
      if (v.duration > 0) {
        if (bar) bar.style.transform = `scaleX(${v.currentTime / v.duration})`;
        // Fon videosi asosiydan ortda qolmasin (~0.5 s da bir tekshiriladi)
        if (a && ++n % 30 === 0 && a.readyState >= 2 && Math.abs(a.currentTime - v.currentTime) > 0.3) a.currentTime = v.currentTime;
      }
      raf = requestAnimationFrame(tick);
    };
    const onPlaying = () => {
      setShown(true);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
      if (a) {
        if (a.readyState >= 1) a.currentTime = v.currentTime;
        a.play().catch(() => {});
      }
    };
    const onPause = () => {
      cancelAnimationFrame(raf);
      a?.pause();
    };
    v.addEventListener("playing", onPlaying);
    v.addEventListener("pause", onPause);
    v.addEventListener("waiting", onPause);
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("waiting", onPause);
    };
  }, []);

  // ---------- Ijro / to'xtash ----------
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !loaded) return;
    if (want) {
      v.play().catch((e: unknown) => {
        // Brauzer avto-ijroga ruxsat bermadi (masalan, iPhone quvvat tejash rejimi) — poster va "Ijro" tugmasi qoladi
        if (e instanceof DOMException && e.name === "NotAllowedError") setStopped(true);
      });
    } else v.pause();
  }, [want, loaded]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (!stopped) {
      setStopped(true);
      return;
    }
    setStopped(false);
    setLoaded(true);
    // Bosish hodisasi ichida — iPhone'da ham ishlaydi
    v.play().catch(() => {});
  };

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    const next = !muted;
    v.muted = next;
    setMuted(next);
    if (!next) {
      // Birinchi marta ovoz bilan — video boshidan (gap o'rtasidan boshlanmasin)
      if (!heardOnce.current) {
        heardOnce.current = true;
        v.currentTime = 0;
      }
      setStopped(false);
      setLoaded(true);
      v.play().catch(() => {});
    }
  };

  const preload = loaded && !stopped ? "auto" : "none";

  return (
    <section className="relative isolate overflow-hidden bg-night text-brand-cream">
      {/* ================= Fon: videoning xira nusxasi + tungi qatlamlar ================= */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={R.ambientPoster} alt="" width={144} height={256} decoding="async" className="absolute inset-0 size-full scale-110 object-cover" />
        <video
          ref={ambRef}
          muted
          loop
          playsInline
          preload={preload}
          tabIndex={-1}
          disablePictureInPicture
          className={cn("absolute inset-0 size-full scale-110 object-cover opacity-0 transition-opacity duration-1000", shown && "opacity-100")}
        >
          <source src={R.ambient} type="video/mp4" />
        </video>

        {/* Rang va o'qilish qatlamlari (tokenlar) */}
        <span className="absolute inset-0 bg-night/45" />
        <span className="absolute inset-0 bg-wine/25" />
        <span className="absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_40%,transparent_30%,var(--color-night)_110%)]" />
        {/* Header ostida */}
        <span className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-night/80 to-transparent lg:h-48" />
        {/* Chap tomonda matn uchun (lg) */}
        <span className="absolute inset-y-0 left-0 hidden w-[68%] bg-gradient-to-r from-night/90 via-night/50 to-transparent lg:block" />
        {/* Pastda — raqamlar lentasi va to'lqin uchun */}
        <span className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-night via-night/70 to-transparent lg:h-[42%]" />
        <span className="absolute -left-40 bottom-[-12rem] hidden size-[48rem] bg-[radial-gradient(closest-side,var(--color-fire-deep),transparent)] opacity-30 lg:block" />
        {/* Kirish pardasi */}
        <span className="absolute inset-0 bg-night opacity-0 transition-opacity duration-[1600ms] ease-out starting:opacity-70 motion-reduce:transition-none" />
      </div>

      {/* Nozik panjara naqsh */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 [mask-image:linear-gradient(to_top,black,transparent_60%)] lg:[mask-image:linear-gradient(to_right,black,transparent_45%)]">
        <span className="lattice-bg absolute inset-0 text-brand-gold/[0.06]" />
      </div>

      {/* Qish: yog'ayotgan qor (uzoq qatlam — kontent ortida, yaqin qatlam — oldida) */}
      {snow && <Snowfall />}

      {/* ================= Chap chet (keng ekranda): vertikal xitoycha yozuv, muhr va scroll ko'rsatkichi ================= */}
      <div aria-hidden="true" className="pointer-events-none absolute bottom-28 left-6 top-[27%] z-10 hidden flex-col items-center justify-between min-[1400px]:flex 2xl:left-12">
        <div className="flex flex-col items-center gap-4">
          <span className="h-16 w-px bg-gradient-to-b from-transparent to-brand-gold/70" />
          <p lang="zh" className="font-cn text-2xl leading-[1.2] tracking-[0.3em] text-brand-gold-light [writing-mode:vertical-rl]">
            {Array.from("宾至如归").map((ch, i) => (
              <span
                key={i}
                className="inline-block transition-[opacity,translate] duration-700 ease-out starting:-translate-y-2 starting:opacity-0 motion-reduce:transition-none"
                style={{ transitionDelay: `${250 + i * 110}ms` }}
              >
                {ch}
              </span>
            ))}
          </p>
          <span lang="zh" className="flex size-10 items-center justify-center rounded-[3px] bg-fire font-cn text-sm leading-none text-brand-cream shadow-lg shadow-night/50 [writing-mode:vertical-rl]">
            长安
          </span>
        </div>
        <div className="flex flex-col items-center gap-3">
          <span className="text-[10px] font-semibold uppercase tracking-[0.45em] text-brand-cream/75 [writing-mode:vertical-rl]">{labels.scroll}</span>
          <span className="relative h-16 w-px overflow-hidden bg-brand-cream/20">
            <span className="scroll-cue-dot absolute left-[-2.5px] top-1 size-1.5 rounded-full bg-brand-gold-light motion-reduce:[animation:none]" />
          </span>
        </div>
      </div>

      {/* ================= Kontent =================
          md+ da o'ng chetda sayt ScrollRail'i turadi — kontent unga tegmasin (md:pr-[4.5rem]).
          --reel-h: lg+ da o'ram balandligi (ekran balandligiga qarab) */}
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col px-5 pb-20 pt-24 [--reel-h:clamp(22rem,calc(100svh-15rem),46rem)] sm:px-8 sm:pb-24 sm:pt-32 md:pr-[4.5rem] min-[1344px]:pr-8 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:grid-rows-[1fr_auto] lg:gap-x-16 lg:pb-28 lg:pt-32 xl:gap-x-28">
        {/* ---------- Video: oltin ramkali osma o'ram ---------- */}
        <figure
          ref={frameRef}
          aria-label={labels.video}
          className="relative mx-auto mb-14 w-[min(100%,max(12rem,calc((100svh-15rem)*9/16)))] sm:w-[min(100%,max(12rem,calc((100svh-17rem)*9/16)))] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:mb-0 lg:w-[calc(var(--reel-h)*9/16)] lg:self-center"
        >
          {/* O'ram chapida katta vertikal yozuv (lavhadagi 長安大飯店) */}
          <p
            aria-hidden="true"
            lang="zh"
            className="font-cn absolute right-full top-4 mr-10 hidden text-6xl leading-[1.12] text-brand-gold/55 transition-opacity delay-700 duration-1000 starting:opacity-0 motion-reduce:transition-none xl:block"
            style={{ writingMode: "vertical-rl" }}
          >
            长安大饭店
          </p>

          <span aria-hidden="true" className={cn(ROD, "-top-2.5")} />
          {/* Qish: tepa tayoqchaga qo'ngan qor */}
          {snow && (
            <svg
              aria-hidden="true"
              viewBox="0 0 400 14"
              preserveAspectRatio="none"
              className="absolute -inset-x-1.5 -top-[1.2rem] z-[3] h-3.5 w-[calc(100%+0.75rem)] transition-opacity delay-1000 duration-1000 starting:opacity-0 motion-reduce:transition-none"
            >
              <path
                className="fill-brand-cream"
                d="M0 14 C6 12.2 13 10.6 24 10 C40 9.2 52 7.6 70 7 C92 6.3 104 4.8 128 4.5 C150 4.2 161 5.4 182 4.8 C206 4 220 2.8 246 3.2 C270 3.6 281 5.2 304 5.4 C326 5.6 341 6.9 360 8.5 C376 9.8 389 11.4 400 14 Z"
              />
              <path className="fill-brand-cream-dim" d="M0 14 C30 12.4 70 12 120 12.2 C180 12.4 240 11.6 300 12 C350 12.3 380 12.8 400 14 Z" />
            </svg>
          )}

          {/* Ramka: tepadan pastga "ochiladi" (pastki tayoqcha bilan birga) */}
          <div className="@container relative aspect-[9/16] overflow-hidden border border-brand-gold/70 bg-night-2 shadow-2xl shadow-night/80 transition-[clip-path] duration-[1500ms] ease-out-expo [clip-path:inset(0)] starting:[clip-path:inset(0_0_100%_0)] motion-reduce:transition-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={R.poster}
              alt=""
              width={R.w}
              height={R.h}
              fetchPriority="high"
              draggable={false}
              className="absolute inset-0 size-full select-none object-cover"
            />
            <video
              ref={videoRef}
              muted
              loop
              playsInline
              preload={preload}
              disablePictureInPicture
              disableRemotePlayback
              aria-hidden="true"
              tabIndex={-1}
              className={cn("absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-700", shown && "opacity-100")}
            >
              <source src={R.av1} type='video/mp4; codecs="av01.0.05M.08, opus"' />
              <source src={R.h264} type="video/mp4" />
            </video>

            {/* Ichki oltin chiziq va pastki soya (tugmalar o'qilishi uchun) */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-[6px] border border-brand-gold/35" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-night/65 to-transparent" />

            {/* Hali ijro etilmagan va to'xtatilgan (reduced-motion / Save-Data) — markazda katta "Ijro" */}
            {stopped && !shown && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label={labels.play}
                className="absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-brand-gold-light/70 bg-night/60 text-brand-gold-light shadow-xl shadow-night/50 outline outline-1 outline-offset-[6px] outline-brand-gold/40 transition hover:bg-night/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-light"
              >
                <Play size={28} className="translate-x-0.5" aria-hidden="true" />
              </button>
            )}

            {/* Boshqaruv */}
            <div className="absolute bottom-4 right-4 z-[1] flex items-center gap-2 transition-opacity delay-[1200ms] duration-700 starting:opacity-0 motion-reduce:transition-none">
              <button type="button" onClick={togglePlay} aria-label={stopped ? labels.play : labels.pause} className={BTN}>
                {stopped ? <Play size={15} className="translate-x-px" aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={toggleSound}
                aria-label={muted ? labels.soundOn : labels.soundOff}
                className={cn(BTN, muted && "@min-[17rem]:pl-3.5 @min-[17rem]:pr-4")}
              >
                {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
                {/* Tor o'ramda (kichik telefon) — faqat belgi */}
                {muted && <span aria-hidden="true" className="hidden text-xs font-semibold tracking-wide @min-[17rem]:inline">{labels.soundOn}</span>}
              </button>
            </div>

            {/* Progress */}
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-brand-cream/15">
              <span ref={barRef} className="absolute inset-0 origin-left bg-gradient-to-r from-brand-gold to-brand-gold-light [transform:scaleX(0)]" />
            </span>
          </div>

          <span aria-hidden="true" className={cn(ROD, "top-full transition-[top] duration-[1500ms] ease-out-expo starting:top-0 motion-reduce:transition-none")} />

          {/* Muhr (ixtiyoriy): o'ramning chap pastki burchagida (tugmalar o'ngda) */}
          {seal && (
            <div className="pointer-events-none absolute -bottom-9 -left-4 z-[3] size-[4.5rem] transition-[opacity,scale] delay-[1100ms] duration-[1200ms] ease-out-expo starting:scale-75 starting:opacity-0 motion-reduce:transition-none sm:size-24 lg:-left-14 lg:bottom-[16%] lg:size-28">
              {seal}
            </div>
          )}
        </figure>

        {/* ---------- Sarlavha, tavsif, tugmalar ---------- */}
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end lg:pb-10">{copy}</div>

        {/* ---------- Raqamlar lentasi ---------- */}
        <div className="mt-10 lg:col-start-1 lg:row-start-2 lg:mt-0">{facts}</div>
      </div>

      <Wave className={waveClass} />
    </section>
  );
}
