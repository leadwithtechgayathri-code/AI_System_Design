"use client";

import { ViewportPortal } from "@xyflow/react";
import { useEffect, useState } from "react";
import { useLab } from "@/features/design/LabProvider";
import { PacketPlayer } from "@/features/sim/player";

/**
 * SVG layer in board coordinates for packets, ripples and floating labels. The portal target
 * appears after the first render, so the layers are tracked with callback refs.
 */
export function SimLayer() {
  const { registerPlayer } = useLab().sim;
  const [packets, setPackets] = useState<SVGGElement | null>(null);
  const [fx, setFx] = useState<SVGGElement | null>(null);

  useEffect(() => {
    const root = document.getElementById("stage");
    if (!packets || !fx || !root) return;
    const player = new PacketPlayer(packets, fx, root);
    registerPlayer(player);
    return () => {
      player.stop();
      registerPlayer(null);
    };
  }, [packets, fx, registerPlayer]);

  return (
    <ViewportPortal>
      <svg className="lab-sim-layer" width="1" height="1" aria-hidden="true">
        <g ref={setFx} />
        <g ref={setPackets} />
      </svg>
    </ViewportPortal>
  );
}
