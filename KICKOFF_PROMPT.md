# First prompt for Claude Code

Unzip this kit into an empty folder (for example `D:/Prodev/ai-system-design-lab`), open Claude Code in that folder, and paste:

---

Read CLAUDE.md, then docs/PLAN.md, docs/SIMULATION_SPEC.md and docs/R0_TASKS.md, and open prototype/index.html to understand the agreed flow, look and animations.

We are building Release 0. Start with task 1 (monorepo setup) only. Before writing code, show me a short plan for task 1: the folders, packages and scripts you will create. Wait for my approval, then build it, run the checks in the task's "Done when", and stop. Report what you built and what's next.

After each task, update docs/R0_TASKS.md by ticking what's done, and commit with a clear message.

---

Tips:
- Go one task at a time; review each before saying "continue with task N".
- If Claude Code proposes changing a number from the spec, ask it to change `docs/SIMULATION_SPEC.md` first so the spec stays the source of truth.
- Use plan mode (Shift+Tab) for tasks 4 to 7; they are the largest.
