import React from "react";
import { useCurrentFrame } from "remotion";
import { EASE, tween } from "../motion";

export type CursorKey = { at: number; x: number; y: number; click?: boolean };

/**
 * Human cursor. Moves on a gentle arc with an ease that front-loads speed and
 * settles slowly (how hands actually move), overshoots by a hair, and presses
 * with a subtle squash. Coordinates are in stage pixels.
 */
export const Cursor: React.FC<{ keys: CursorKey[]; size?: number; showAt?: number; hideAt?: number }> = ({ keys, size = 26, showAt = 0, hideAt = 1e9 }) => {
  const frame = useCurrentFrame();
  let x = keys[0].x;
  let y = keys[0].y;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (frame >= a.at) {
      const raw = Math.min(1, Math.max(0, (frame - a.at) / Math.max(1, b.at - a.at)));
      const p = EASE.quintOut(raw);
      const over = Math.sin(raw * Math.PI) * 0.02;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const arc = Math.sin(p * Math.PI) * Math.min(60, dist * 0.08);
      const nx = -(b.y - a.y) / (dist || 1);
      const ny = (b.x - a.x) / (dist || 1);
      x = a.x + (b.x - a.x) * (p + over * (1 - p)) + nx * arc;
      y = a.y + (b.y - a.y) * (p + over * (1 - p)) + ny * arc;
    }
  }
  let press = 0;
  keys.forEach((k) => {
    if (!k.click) return;
    const d = frame - k.at;
    if (d >= 0 && d < 7) press = Math.max(press, Math.sin((d / 7) * Math.PI));
  });
  const vis = tween(frame, [showAt, showAt + 6], [0, 1]) * (1 - tween(frame, [hideAt, hideAt + 6], [0, 1]));
  return (
    <>
      {keys
        .filter((k) => k.click)
        .map((k, i) => {
          const d = frame - k.at;
          if (d < 0 || d > 18) return null;
          const p = tween(d, [0, 18], [0, 1], EASE.expoOut);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: k.x - 22 * p,
                top: k.y - 22 * p,
                width: 44 * p,
                height: 44 * p,
                borderRadius: 99,
                background: `rgba(120,120,130,${0.22 * (1 - p)})`,
                pointerEvents: "none",
              }}
            />
          );
        })}
      <div
        style={{
          position: "absolute",
          left: x - size * 0.12,
          top: y - size * 0.08,
          opacity: vis,
          transform: `scale(${1 - press * 0.14})`,
          transformOrigin: "12% 8%",
          filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.28))",
          pointerEvents: "none",
          zIndex: 50,
        }}
      >
        <svg width={size} height={size * 1.3} viewBox="0 0 20 26">
          <path d="M1.5 1.5 L1.5 20.5 L6.2 16.2 L9.6 24 L12.9 22.6 L9.6 15 L16.2 15 Z" fill="#0b0b0c" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </div>
    </>
  );
};
