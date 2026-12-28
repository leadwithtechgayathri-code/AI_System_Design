"use client";

import { animate } from "motion";
import { useEffect, useRef, useState } from "react";

type Props = {
  value: number | string;
  format: (v: number) => string;
  durationMs: number;
  reduced: boolean;
};

/** A number that counts from its previous value to the new one; text and reduced motion show the value at once. */
export function CountUp({ value, format, durationMs, reduced }: Props) {
  const [frame, setFrame] = useState<string | null>(null);
  const previous = useRef<number | null>(null);

  useEffect(() => {
    if (typeof value !== "number") return;
    const from = previous.current ?? 0;
    previous.current = value;
    if (reduced || from === value) return;
    const controls = animate(from, value, {
      duration: durationMs / 1000,
      ease: [0.33, 1, 0.68, 1],
      onUpdate: (v) => setFrame(format(v)),
      onComplete: () => setFrame(null),
    });
    return () => controls.stop();
  }, [value, format, durationMs, reduced]);

  return <>{frame ?? (typeof value === "number" ? format(value) : value)}</>;
}
