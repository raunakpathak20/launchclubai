import React from "react";
import { useCurrentFrame } from "remotion";
import { EASE, tween, useLayout } from "../motion";
import { useField, useTheme } from "../theme";

/** Short caption chip that rises in at the bottom-left of a product shot. */
export const Caption: React.FC<{ text: string; delay?: number }> = ({ text, delay = 14 }) => {
  const f = useCurrentFrame();
  const field = useField();
  const { font } = useTheme();
  const { portrait } = useLayout();
  const p = tween(f, [delay, delay + 16], [0, 1], EASE.expoOut);
  return (
    <div style={{ position: "absolute", left: portrait ? 60 : 80, bottom: portrait ? 140 : 72, overflow: "hidden", borderRadius: 12 }}>
      <div
        style={{
          transform: `translateY(${(1 - p) * 110}%)`,
          background: field.fg,
          color: field.bg,
          fontFamily: font,
          fontWeight: 560,
          fontSize: portrait ? 34 : 30,
          letterSpacing: "-0.02em",
          padding: "16px 24px",
          borderRadius: 12,
        }}
      >
        {text}
      </div>
    </div>
  );
};
