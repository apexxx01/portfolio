"use client";

import { useEffect, useRef, useState } from "react";

export function CustomCursor() {
  const crossRef = useRef<HTMLDivElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [label, setLabel] = useState<string>("");
  const [active, setActive] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduced) return;

    document.documentElement.classList.add("pf-has-custom-cursor");

    let targetX = -100;
    let targetY = -100;
    let boxX = -100;
    let boxY = -100;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (crossRef.current) {
        crossRef.current.style.transform = `translate3d(${targetX - 7}px, ${targetY - 7}px, 0)`;
      }

      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-cursor], a, button",
      );
      if (el) {
        const customLabel = el.getAttribute("data-cursor");
        setLabel(customLabel ?? "");
        setActive(true);
      } else {
        setLabel("");
        setActive(false);
      }
    };

    const tick = () => {
      boxX += (targetX - boxX) * 0.2;
      boxY += (targetY - boxY) * 0.2;
      if (boxRef.current) {
        boxRef.current.style.transform = `translate3d(${boxX + 14}px, ${boxY + 14}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove("pf-has-custom-cursor");
      window.removeEventListener("mousemove", onMove);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <div ref={crossRef} className="pf-cursor-cross" aria-hidden="true" />
      <div
        ref={boxRef}
        className="pf-cursor-box"
        data-active={String(active && label.length > 0)}
        aria-hidden="true"
      >
        {label || "+"}
      </div>
    </>
  );
}
