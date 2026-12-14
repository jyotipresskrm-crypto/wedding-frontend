"use client";

import { type CSSProperties, useMemo } from "react";

interface ConfettiParticle {
  id: number;
  fromLeft: boolean;
  color: string;
  sizeClass: string;
  midX: string;
  endX: string;
  peakY: string;
  rotMid: string;
  rotEnd: string;
  duration: string;
  delay: string;
}

const CONFETTI_COLORS = [
  "#f43f5e",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#8b5cf6",
  "#fb7185",
  "#eab308",
  "#38bdf8",
];

function createConfettiBurst(count = 140): ConfettiParticle[] {
  return Array.from({ length: count }).map((_, idx) => {
    const fromLeft = idx % 2 === 0;
    const spreadX = 8 + Math.random() * 88;
    const drift = (Math.random() - 0.5) * 18;
    const peakHeight = 45 + Math.random() * 52;
    const dir = fromLeft ? 1 : -1;
    const sizeRoll = Math.random();
    const isRound = sizeRoll < 0.25;
    const sizeClass = isRound
      ? sizeRoll < 0.12
        ? "h-2.5 w-2.5 rounded-full"
        : "h-3.5 w-3.5 rounded-full"
      : sizeRoll < 0.6
        ? "h-3.5 w-1.5 rounded-xs"
        : "h-4.5 w-2.5 rounded-xs";

    return {
      id: idx,
      fromLeft,
      color:
        CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)] ??
        "#f43f5e",
      sizeClass,
      midX: `${dir * spreadX * 0.62}vw`,
      endX: `${dir * (spreadX + drift)}vw`,
      peakY: `-${peakHeight}vh`,
      rotMid: `${dir * (160 + Math.random() * 220)}deg`,
      rotEnd: `${dir * (480 + Math.random() * 480)}deg`,
      duration: `${(1.9 + Math.random() * 1.3).toFixed(2)}s`,
      delay: `${(Math.random() * 0.14).toFixed(2)}s`,
    };
  });
}

interface CelebrationBoomProps {
  boomKey: number;
  count?: number;
}

export function CelebrationBoom({ boomKey, count = 140 }: CelebrationBoomProps) {
  const particles = useMemo(
    () => (boomKey > 0 ? createConfettiBurst(count) : []),
    [boomKey, count]
  );

  if (boomKey <= 0) return null;

  return (
    <div
      key={boomKey}
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      <div className="animate-celebration-glow absolute inset-0 bg-radial from-rose-300/50 via-amber-200/25 to-transparent" />
      {particles.map((p) => (
        <span
          key={p.id}
          className={`animate-confetti-cannon absolute bottom-0 ${
            p.fromLeft ? "left-1" : "right-1"
          } ${p.sizeClass}`}
          style={
            {
              backgroundColor: p.color,
              animationDuration: p.duration,
              animationDelay: p.delay,
              "--mid-x": p.midX,
              "--end-x": p.endX,
              "--peak-y": p.peakY,
              "--rot-mid": p.rotMid,
              "--rot-end": p.rotEnd,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
