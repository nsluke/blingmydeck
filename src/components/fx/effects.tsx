"use client";

import { useEffect, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { playAirhorn } from "@/lib/airhorn";

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
type Vars = CSSProperties & Record<`--${string}`, string | number>;

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Viewport position of an element's center, tracked through scroll and resize. */
function useAnchorPoint(ref: RefObject<HTMLElement | null>): { x: number; y: number } | null {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    let frame = 0;
    let last: { x: number; y: number } | null = null;
    const tick = () => {
      const el = ref.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const next = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        if (!last || Math.abs(next.x - last.x) > 0.5 || Math.abs(next.y - last.y) > 0.5) {
          last = next;
          setPoint(next);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ref]);
  return point;
}

/** Fixed, clipped, click-through layer over the viewport. */
function Overlay({ children, z = 55 }: { children: ReactNode; z?: number }) {
  return createPortal(
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: z }}>
      {children}
    </div>,
    document.body
  );
}

/** Spawns short-lived particles on an interval; each is dropped after `ttl`. */
function useSpawner<T>(every: number, ttl: number, make: (id: number) => T): Array<T & { id: number }> {
  const [items, setItems] = useState<Array<T & { id: number; born: number }>>([]);
  useEffect(() => {
    let id = 0;
    const spawn = () => {
      const now = Date.now();
      setItems((xs) => [...xs.filter((x) => now - x.born < ttl), { ...make(id), id: id++, born: now }]);
    };
    spawn();
    const t = setInterval(spawn, every);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [every, ttl]);
  return items;
}

// --- 50–100%: sparkles ------------------------------------------------------

export function Sparkles() {
  const [stars] = useState(() =>
    Array.from({ length: 9 }, () => ({
      left: `${rand(-25, 120)}%`,
      top: `${rand(-45, 125)}%`,
      size: rand(9, 17),
      duration: rand(1.4, 2.6),
      delay: rand(0, 2),
      color: pick(["#f5d97a", "#ffffff", "#e0c068"]),
    }))
  );
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {stars.map((s, i) => (
        <span
          key={i}
          className="fx-twinkle absolute"
          style={{ left: s.left, top: s.top, fontSize: s.size, color: s.color, animationDuration: `${s.duration}s`, animationDelay: `${s.delay}s` }}
        >
          ✦
        </span>
      ))}
    </span>
  );
}

// --- 100–500%: fireworks ------------------------------------------------------

export function Fireworks({ anchor }: { anchor: RefObject<HTMLElement | null> }) {
  const origin = useAnchorPoint(anchor);
  const bursts = useSpawner(420, 2200, () => {
    const hue = Math.floor(rand(0, 360));
    const count = 26;
    return {
      tx: rand(-300, 300),
      ty: rand(-330, -130),
      color: `hsl(${hue} 100% 65%)`,
      sparks: Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + rand(-0.12, 0.12);
        const d = rand(55, 125);
        return { dx: Math.cos(a) * d, dy: Math.sin(a) * d };
      }),
    };
  });
  if (!origin) return null;
  return (
    <Overlay>
      <div className="absolute" style={{ left: origin.x, top: origin.y }}>
        {bursts.map((b) => (
          <div key={b.id}>
            <span className="fx-rocket" style={{ "--tx": `${b.tx}px`, "--ty": `${b.ty}px`, "--c": b.color } as Vars} />
            {b.sparks.map((s, i) => (
              <span
                key={i}
                className="fx-spark"
                style={{ "--tx": `${b.tx}px`, "--ty": `${b.ty}px`, "--dx": `${s.dx}px`, "--dy": `${s.dy}px`, "--c": b.color } as Vars}
              />
            ))}
          </div>
        ))}
      </div>
    </Overlay>
  );
}

// --- 500–2000%: flames -----------------------------------------------------------

export function Flames() {
  const [tongues] = useState(() =>
    Array.from({ length: 18 }, () => ({
      left: `${rand(-5, 105)}%`,
      size: rand(14, 26),
      duration: rand(0.8, 1.4),
      delay: rand(0, 1.4),
      rise: rand(40, 70),
    }))
  );
  return (
    <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-1 top-0">
      {tongues.map((f, i) => (
        <span
          key={i}
          className="fx-flame"
          style={{ left: f.left, width: f.size, height: f.size * 1.3, animationDuration: `${f.duration}s`, animationDelay: `${f.delay}s`, "--rise": `-${f.rise}px` } as Vars}
        />
      ))}
    </span>
  );
}

// --- 2000–10000%: lasers -----------------------------------------------------------

const LASER_COLORS = ["#ff2bd6", "#22d3ee", "#a3e635", "#f43f5e", "#facc15"];

export function Lasers({ anchor }: { anchor: RefObject<HTMLElement | null> }) {
  const origin = useAnchorPoint(anchor);
  const beams = useSpawner(110, 700, () => ({ angle: rand(0, 360), color: pick(LASER_COLORS), thick: rand(2, 5) }));
  if (!origin) return null;
  return (
    <Overlay>
      <div className="absolute" style={{ left: origin.x, top: origin.y }}>
        <span className="fx-muzzle" />
        {beams.map((b) => (
          <span key={b.id} className="fx-laser" style={{ "--a": `${b.angle}deg`, "--c": b.color, height: b.thick } as Vars} />
        ))}
      </div>
    </Overlay>
  );
}

// --- above 10000%: the montage -------------------------------------------------------

const PHRASES = ["NO SCOPE", "360°", "GET REKT", "BLING COMBO", "SO SHINY", "DEAL WITH IT", "WOW", "MAX BLING", "CRITICAL HIT", "BIG MONEY", "OH NO HE DIDN'T", "SHEESH"];
const STICKERS = ["😎", "🔥", "💯", "👌", "💥", "🎯", "💎", "🌈", "🚀", "⚡", "🤑", "✨"];

export function Montage({
  anchor,
  pctLabel,
  onStop,
}: {
  anchor: RefObject<HTMLElement | null>;
  pctLabel: string;
  onStop: () => void;
}) {
  const origin = useAnchorPoint(anchor);
  const things = useSpawner(170, 1400, () => {
    const kind = pick(["text", "text", "sticker", "sticker", "hit", "hit", "flare"] as const);
    return {
      kind,
      x: rand(4, 92),
      y: rand(8, 88),
      rot: rand(-35, 35),
      size: kind === "text" ? rand(28, 64) : kind === "sticker" ? rand(48, 110) : rand(40, 90),
      content: kind === "text" ? pick([...PHRASES, `+${pctLabel}%`]) : pick(STICKERS),
    };
  });

  // Rainbow + shake on the page itself (not the overlay) while the montage runs
  useEffect(() => {
    document.documentElement.classList.add("fx-montage");
    return () => document.documentElement.classList.remove("fx-montage");
  }, []);

  return (
    <>
      <Overlay>
        <div className="fx-rainbow-wash" />
        <div className="fx-vignette" />
        {things.map((t) =>
          t.kind === "hit" ? (
            <svg key={t.id} className="fx-hit" viewBox="0 0 40 40" style={{ left: `${t.x}vw`, top: `${t.y}vh`, width: t.size, height: t.size }}>
              <path d="M6 6l9 9M34 6l-9 9M6 34l9-9M34 34l-9-9" stroke="white" strokeWidth="4" strokeLinecap="square" />
            </svg>
          ) : t.kind === "flare" ? (
            <span key={t.id} className="fx-flare" style={{ left: `${t.x}vw`, top: `${t.y}vh` }} />
          ) : (
            <span
              key={t.id}
              className={t.kind === "text" ? "fx-mlg-text" : "fx-sticker"}
              style={{ left: `${t.x}vw`, top: `${t.y}vh`, fontSize: t.size, "--r": `${t.rot}deg` } as Vars}
            >
              {t.content}
            </span>
          )
        )}
        <svg className="fx-triangle" viewBox="0 0 100 90">
          <polygon points="50,4 96,86 4,86" fill="rgba(250,204,21,0.15)" stroke="#facc15" strokeWidth="4" />
          <ellipse cx="50" cy="58" rx="16" ry="9" fill="white" />
          <circle cx="50" cy="58" r="6" fill="#111" />
        </svg>
        {origin && (
          <span className="fx-shades" style={{ left: origin.x, top: origin.y }}>
            😎
          </span>
        )}
      </Overlay>
      {createPortal(
        <div className="fixed bottom-4 right-4 z-[56] flex gap-2">
          <button
            type="button"
            onClick={playAirhorn}
            className="rounded-lg bg-black/80 px-3 py-2 text-sm font-bold text-white ring-2 ring-white/70 hover:bg-black"
          >
            📯 Airhorn
          </button>
          <button
            type="button"
            onClick={onStop}
            className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-black hover:bg-gray-200"
          >
            Calm down
          </button>
        </div>,
        document.body
      )}
    </>
  );
}
