"use client";

import { useEffect, useRef, useState } from "react";

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [label, setLabel] = useState("");
  const [active, setActive] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine) return;

    document.documentElement.classList.add("pf-has-custom-cursor");

    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mx - 3}px, ${my - 3}px, 0)`;
      }

      const target = e.target as HTMLElement | null;
      const interactive = target?.closest<HTMLElement>(
        "[data-cursor], a, button, input, textarea, select",
      );
      if (interactive) {
        setActive(true);
        setLabel(interactive.getAttribute("data-cursor") ?? "");
      } else {
        setActive(false);
        setLabel("");
      }
    };

    const tick = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      if (ringRef.current) {
        const size = active ? 34 : 17;
        ringRef.current.style.transform = `translate3d(${rx - size}px, ${ry - size}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove("pf-has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.cancelAnimationFrame(rafId);
    };
  }, [active]);

  return (
    <>
      <div ref={dotRef} className="pf-cursor-dot" aria-hidden="true" />
      <div
        ref={ringRef}
        className="pf-cursor-ring"
        data-active={String(active)}
        aria-hidden="true"
      >
        {label}
      </div>
    </>
  );
}
