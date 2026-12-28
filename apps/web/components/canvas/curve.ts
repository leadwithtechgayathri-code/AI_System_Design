import { NODE } from "@/features/design/board";

type Pt = { x: number; y: number };
const f = (v: number) => v.toFixed(1);

/**
 * The prototype's wire: leaves the side facing the target (sideways when the target is more
 * to the side, up or down otherwise) and ends just short of the target for the arrowhead.
 */
export function wirePath(a: Pt, b: Pt): string {
  const ca = { x: a.x + NODE.width / 2, y: a.y + NODE.height / 2 };
  const cb = { x: b.x + NODE.width / 2, y: b.y + NODE.height / 2 };
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;
  if (Math.abs(dx) >= Math.abs(dy) * 0.8) {
    const sx = Math.sign(dx) || 1;
    const p = { x: ca.x + sx * (NODE.width / 2 + 2), y: ca.y };
    const q = { x: cb.x - sx * (NODE.width / 2 + 7), y: cb.y };
    const h = Math.max(30, Math.abs(q.x - p.x) * 0.5);
    return `M${f(p.x)} ${f(p.y)}C${f(p.x + sx * h)} ${f(p.y)} ${f(q.x - sx * h)} ${f(q.y)} ${f(q.x)} ${f(q.y)}`;
  }
  const sy = Math.sign(dy) || 1;
  const p = { x: ca.x, y: ca.y + sy * (NODE.height / 2 + 2) };
  const q = { x: cb.x, y: cb.y - sy * (NODE.height / 2 + 7) };
  const h = Math.max(24, Math.abs(q.y - p.y) * 0.5);
  return `M${f(p.x)} ${f(p.y)}C${f(p.x)} ${f(p.y + sy * h)} ${f(q.x)} ${f(q.y - sy * h)} ${f(q.x)} ${f(q.y)}`;
}
