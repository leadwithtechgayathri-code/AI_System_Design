# Release 0: Foundation (weeks 1–4, internal)

Goal: the returns-policy support bot problem runs end to end in the real stack, matching the prototype. No backend, no login; progress kept in memory.

Work in this order. Finish each task's acceptance checks before starting the next.

1. **Monorepo setup**
   - [x] pnpm workspace with `apps/web`, `packages/sim-engine`, `packages/ui`, `content/`
   - [x] Next.js (App Router, TypeScript strict, Tailwind), ESLint, Prettier, Vitest, Playwright
   - [x] GitHub Actions: lint, type-check, test on every push
   - Done when: `pnpm dev` serves a page and `pnpm test` passes in CI
     - [x] `pnpm dev` serves the page; lint, format, type-check, unit tests, build and Playwright pass locally
     - [x] `pnpm test` passes in CI (GitHub Actions run 49468379516: all steps green)

2. **Design tokens and shell**
   - [x] Tokens from `CLAUDE.md` as CSS variables, light and dark, mapped in Tailwind
   - [x] App shell: header with the 4-step progress bar, three-column workspace that stacks below 900px
   - [x] Added: Light / Dark / System theme toggle in the header, remembered on the device
   - Done when: contrast checked for both themes; layout correct at 1440, 900 and 390px
     - [x] Contrast: unit test checks every token pair in both themes (all AA); axe finds no serious issues in light or dark
     - [x] Layout: Playwright checks 1440, 1180, 900 and 390px (stacks at 900px and below, as in the prototype)

3. **Content schema**
   - [x] `content/components.json` with the catalogue from `docs/SIMULATION_SPEC.md`
   - [x] `content/problems/returns-policy-bot.json` following the 15-part template
   - [x] Zod schemas that validate both at build time (`packages/content`, run by `pnpm content:check` before every build and in CI)
   - [x] Added: `content/levels.json`; JSON Schema files in `content/schema/` for editor autocomplete; the brief panel renders from the problem file; one static page per problem file
   - Done when: invalid content fails the build with a clear message
     - [x] Checked by breaking the problem file: `pnpm build` stops and prints `file → field: reason` for every problem; 20 unit tests cover each kind of mistake

4. **Simulation engine** (`packages/sim-engine`)
   - [x] `analyze()`, `model()`, `trip()` (seeded), `score()`, `hints()`, as specified (hints as `nextHint()`; plus `targets()`, `stressTest()`, `runLog()` and `run()`)
   - [x] Added: answer latency ranges and a 14-hop limit for animated packets in `content/components.json` and the spec
   - Done when: all reference cases in the spec pass as unit tests, with 100% branch coverage of the engine
     - [x] Spec table written out by hand and the problem file's reference designs both pass (including the guided run's score of 90)
     - [x] 100% statements, branches, functions and lines; `pnpm test:coverage` fails below that, in CI too

5. **Design canvas**
   - [x] React Flow canvas with custom component nodes (icon, name, subtitle, model-size toggle), curved edges with arrows
   - [x] Palette: click or Enter adds to a free slot; drag drops at the pointer
   - [x] Connect by dragging from the port, or by keyboard (Enter on source, Enter on target); on touch, tap the port then the target
   - [x] Remove by clicking a wire, the node's × button, Delete key, or the Connections list
   - [x] Undo (60 steps) and Reset
   - [x] Added: guidance bar with the prototype's editing messages (hints and the step label come in task 7); no zoom or pan on a laptop; 75% board that scrolls sideways on a phone; `canvas.intro` message in the problem file
   - Done when: every action works by mouse, touch and keyboard alone
     - [x] Playwright suites for mouse (13), touch on a phone (7) and keyboard only (9); axe clean in both themes; layout at 1440, 900 and 390px

6. **Run simulation and animation**
   - [x] Engine runs in a Web Worker; results feed the targets panel (count-up values, bars, Met/Missed badges), the cost breakdown and the run log
   - [x] Packet animation along edge paths, node reactions, live bar with counters and the response-time chart, as in the spec
   - [x] Stress tests: spike, outage, injection
   - [x] Reduced motion: results without animation
   - [x] Added: editing locked while a run plays; component states (load, overloaded, provider down) cleared on the next edit
   - Done when: the three reference designs give the spec's numbers on screen
     - [x] Playwright builds each design through the UI and reads 3.7 s / ₹1,14,000 / High / 0.2%, 2.6 s / ₹95,250 / Low / 0.2% and 1.4 s / ₹41,696 / Low / 0.2%; stress tests, invalid design, lock and reduced motion covered

7. **Guidance, hints and review**
   - [x] Guidance bar with step label; three tiered hints chosen by the missed targets ("Take a hint" and "Submit for review" offered in the bar)
   - [x] Submit dialog with notes; review page (score ring, dimension scores, feedback, follow-up question, reference comparison, level progress)
   - [x] Guided run with the on-screen pointer, as in the prototype; its script is content (`guidedRun` in the problem file)
   - [x] Added: hints and reviews computed in the worker; level pass rule in `content/levels.json`; progress counted for the session (memory only)
   - Done when: the guided run ends with a score of 90
     - [x] Playwright plays the whole guided run and reads 90 (dimensions 20, 16, 18, 15, 7, 3, 5); submit, review, back and try-again covered; axe clean on the review page

8. **Second problem and checks**
   - [x] Add problem #3 "Why is my AI feature slow?" (L1, Fix) as content only, with no new code (`content/problems/why-is-my-ai-feature-slow.json`; its reference numbers are checked by the engine tests)
   - [x] Playwright: solve both problems by mouse and by keyboard only; axe accessibility scan with no serious issues
   - [x] Deploy to Vercel: https://ai-system-design-psi.vercel.app (every push to `main` deploys)
   - Done when: the R0 gate holds (one problem runs end to end) and the preview link works
     - [x] R0 gate: both problems run end to end (returns-policy bot scores 90, the slow-feature problem 93), in CI
     - [x] The public link works: the learner, solve and simulation tests pass against it

9. **Learner review** (added after an end-user review, before the public preview)
   - [x] Home page: what the site is for, how a problem works, a learning path in level order with "Start here", and the building blocks explained
   - [x] Guidance: a three-step checklist that marks the next step; every component explained in plain words (`explain` in `components.json`), in a guide and when it is added; a guided run for the L1 problem
   - [x] Honest progress: steps are ticked only when done; passes are saved in the browser (replaces "memory only"); counts use the problems that exist; "Next problem" after a pass; a sample answer to compare the follow-up with
   - [x] Layout: the whole design and all components visible at 1366×768; live counters replace the palette while a run plays; Brief / Design / Results tabs at 1180px and below
   - [ ] Try it with two or three real learners
