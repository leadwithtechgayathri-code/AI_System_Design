"use client";

import { useEffect, useState, type RefObject } from "react";
import { BOARD } from "@/features/design/board";

export type Fit = {
  zoom: number;
  /** Size of the scrollable board area, px. */
  width: number;
  height: number;
  x: number;
  y: number;
  narrow: boolean;
};

/**
 * Scales the 960×520 board to the canvas, as the prototype does: fit on a laptop (never below
 * 65%), full width on a phone (never below 75%; scroll sideways to see the rest).
 */
export function fitBoard(width: number, height: number, narrow: boolean): Fit {
  const fit = narrow
    ? width / BOARD.width
    : Math.min(width / BOARD.width, height / BOARD.height, 1.2);
  const zoom = Math.max(narrow ? 0.75 : 0.65, fit);
  const w = Math.max(width, BOARD.width * zoom);
  const h = narrow ? BOARD.height * zoom + 16 : Math.max(height, BOARD.height * zoom);
  return {
    zoom,
    width: w,
    height: h,
    x: (w - BOARD.width * zoom) / 2,
    y: narrow ? 8 : (h - BOARD.height * zoom) / 2,
    narrow,
  };
}

export function useBoardFit(ref: RefObject<HTMLElement | null>): Fit | null {
  const [fit, setFit] = useState<Fit | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () =>
      setFit(fitBoard(el.clientWidth, el.clientHeight, window.innerWidth <= 1180));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return fit;
}
