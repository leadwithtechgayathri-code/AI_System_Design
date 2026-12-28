/** The design board in board units; components are placed and clamped inside it. */
export const BOARD = { width: 960, height: 520 } as const;
export const NODE = { width: 160, height: 64 } as const;

export const clampX = (x: number) => Math.max(0, Math.min(BOARD.width - NODE.width, Math.round(x)));
export const clampY = (y: number) =>
  Math.max(0, Math.min(BOARD.height - NODE.height, Math.round(y)));
