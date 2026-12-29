# ProDev_AI System Design Lab

Interactive website where learners, from freshers to architects, learn AI system design by building architectures on a canvas, running them in a live simulation and getting a scored design review.

Name: "ProDev_AI System Design Lab" (final; defined in `apps/web/lib/site.ts`). Free for learners. Domain not decided yet; live at https://ai-system-design-psi.vercel.app. Independent site, not part of Quantix AI Labs.

## Source documents

- Master plan: `docs/PLAN.md` (summary of the full plan doc)
- Simulation and scoring rules: `docs/SIMULATION_SPEC.md`; this is the source of truth for every number the engine uses
- Current release tasks: `docs/R1_TASKS.md` (Release 0: `docs/R0_TASKS.md`)
- Working prototype: `prototype/index.html`. One-file HTML that shows the agreed flow, interactions, animations and look. Port its behaviour; do not copy its code structure.

## Stack

| Layer | Choice |
| --- | --- |
| Monorepo | pnpm workspaces |
| Web app | Next.js (App Router), TypeScript (strict), Tailwind CSS |
| Canvas | React Flow (`@xyflow/react`) |
| Animation | Framer Motion for UI; SVG + requestAnimationFrame for packets |
| Simulation | `packages/sim-engine`: pure TypeScript, no React, no DOM; runs in a Web Worker |
| Content | `content/` folder: problems, lessons and components as JSON, checked by Zod |
| Tests | Vitest (engine and logic), Playwright (flows) |
| Backend | None: no login or accounts; progress stays in the browser |
| Hosting | Vercel for `apps/web` |

## Folder layout

```
apps/web/                 Next.js site
packages/sim-engine/      analyze(), model(), trip(), scoring; fully unit-tested
packages/ui/              shared components and design tokens
content/components.json   component catalogue with simulation values
content/problems/*.json   one file per problem, following the 15-part template
content/lessons/*.json    one file per lesson
prototype/                reference prototype, never imported
docs/                     plan, specs, tasks
```

## Rules

- The engine is deterministic: the same design and seed give the same metrics. Randomness only in packet animation, from a seeded generator.
- All simulation numbers live in `content/components.json` or a problem file, never hard-coded in UI code.
- A problem is data. Adding a problem must not need code changes.
- Every engine function has unit tests, including the prototype's reference cases in `docs/SIMULATION_SPEC.md`.
- Keep components small; no file over about 300 lines.
- Label simulated numbers as approximate in the UI.

## Design system (60-30-10)

| Share | Token | Light | Dark | Used for |
| --- | --- | --- | --- | --- |
| 60% | `--bg`, `--surface` | `#f6f6f3`, `#ffffff` | `#13141d`, `#1c1e2b` | Canvas ground, panels, cards |
| 30% | `--brand`, `--head`, `--tint` | `#2d3277`, `#2d3277`, `#ecedf8` | `#a3a9f2`, `#262a63`, `#222547` | Header, brief panel, headings, icons, wires |
| 10% | `--accent` | `#c2410c` | `#ff8f5e` | Primary action and live traffic only |
| Status | `--good`, `--bad`, `--warn` | `#17774c`, `#bf2530`, `#8f5500` | `#58d3a3`, `#ff8086`, `#f5bb52` | Pass, fail, warning; always with icon and text |

Other tokens: `--ink` `#1b1d2e` / `#eef0f7`, `--quiet` `#555869` / `#adb1c6`, `--line` `#dedcd6` / `#323548`, `--wire` `#7c80b8` / `#7d83c9`.
Type: Inter Tight (headings, figures) and Inter (text). Body 16px; nothing below 13px. Radius 10–12px.

## Accessibility (required, WCAG 2.1 AA)

- Contrast AA for all text and controls in both themes.
- Status never by colour alone: icon + word (Met / Missed, Overloaded).
- Packets differ by shape: dot = question, ring = answer, square = failed, diamond = attack.
- Full keyboard path: add components from the palette with Enter; focus a component, Enter to start a connection, Enter on the target to finish; arrows move; Delete removes; Escape cancels.
- A Connections list with Remove buttons as the non-pointer alternative to clicking wires.
- 44px targets, visible focus ring, labelled controls, `aria-live` for guidance and results.
- `prefers-reduced-motion`: same results, no motion.

## Definition of done (every task)

- Matches the prototype's behaviour for that feature
- Unit tests pass; Playwright flow passes
- Works at 1440px, 900px and 390px, light and dark
- Keyboard-only check done
- No console errors
