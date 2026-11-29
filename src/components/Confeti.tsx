"use client";

import { useMemo } from "react";

const COLORS = ["#2e8a57", "#e9b949", "#e07a63", "#a9cdb5", "#f2d27a", "#1c5a3c"];

/** Pluja de confeti (només decorativa). */
export function Confeti({ quantitat = 50 }: { quantitat?: number }) {
  const peces = useMemo(
    () =>
      Array.from({ length: quantitat }, (_, i) => ({
        left: (i * 37) % 100,
        delay: ((i * 53) % 100) / 50,
        dur: 2.5 + ((i * 29) % 100) / 50,
        color: COLORS[i % COLORS.length],
        mida: 6 + (i % 4) * 2,
        rodo: i % 3 === 0,
      })),
    [quantitat],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {peces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 block"
          style={{
            left: `${p.left}%`,
            width: p.mida,
            height: p.rodo ? p.mida : p.mida * 1.6,
            background: p.color,
            borderRadius: p.rodo ? "50%" : 2,
            animation: `confeti ${p.dur}s linear ${p.delay}s both`,
          }}
        />
      ))}
    </div>
  );
}
