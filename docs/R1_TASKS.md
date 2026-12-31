# Release 1: Public MVP

Goal: a fresher with no AI background can learn L1 from start to finish: a short lesson, then a problem that uses it, then the next step.

Gate (from `docs/PLAN.md`): 20 testers finish 3 problems each.

Already done in Release 0: rule-based feedback, hints, guided runs, progress saved in the browser.

Work in this order. Finish each stage before starting the next. No stage needs a server or login.

## Stage A: Teach, then practise

Status: tasks 1 to 4 are built and tested on the branch `stage-a-lessons`. Open: the owner’s review of the text in lessons 2 to 5 and the three new problems.

1. **Lesson format and lesson 1**
   - Lesson page: one idea, one picture, one small thing to try, a two-question check, a button to the next step
   - Lessons are content (`content/lessons/*.json`), checked like problems; adding one needs no code
   - Lesson 1: How a question travels through an AI product
   - Done when: the owner approves the style of lesson 1; it works by keyboard, on a phone and in both themes

2. **Lessons 2 to 5**
   - 2: Where the time goes · 3: Why AI makes things up · 4: What each answer costs · 5: When everyone arrives at once
   - Done when: every lesson passes its content check and the owner has reviewed the text

3. **Three new L1 problems** (content only)
   - The bot that invents answers (Fix; vector DB)
   - The bill that doubled (Cut the cost; cache, model size, router)
   - It broke on launch day (Survive the incident; load balancer)
   - Each has hints, a guided run, reference designs with expected numbers and sample answers
   - Done when: each is solved by mouse and by keyboard only in tests, and its guided run passes

4. **One path**
   - The home page shows lessons and problems in learning order, with ticks and one "Continue" button
   - Done when: a test follows the path from lesson 1 to the last problem using only the "next" buttons

## Stage B: Learn from real learners

5. **Pilot with 5 freshers**, watched without helping
   - Note where each one stops, asks or guesses; fix the top problems found
   - A short feedback link on the site (no personal data)
   - Done when: 4 of 5 finish 3 problems without help

## Stage C: Complete L1

6. **Lessons 6 to 20**, in four groups
   - Better answers: prompts, giving context, searching your documents, checking answers
   - Speed and cost: choosing a model size, caching, routing, reading a cost breakdown
   - Staying up: traffic peaks, provider outages, limits and retries
   - Safety and care: private data, prompt injection, monitoring, testing answers before launch
7. **Four more problems** (8 in total) **and the L1 capstone**
   - The provider went down · Someone tricked the bot · Nobody noticed for a week · Fast, cheap or good?
   - Needs a small engine change: a stress test can count as a target
   - Done when: L1 can be passed as planned: 6 of 8 problems at 70+, capstone at 75+

## Stage D: Finish and launch (no login)

The course is free and has no accounts, so there is no server, database or personal data to look after.

8. **Keep your progress without an account**
   - Progress stays in the browser; "Save my progress" downloads a small file, and "Restore" loads it on another device
   - Done when: progress moves between two browsers with the file, and a damaged file is refused with a clear message
9. **Placement check and dashboard, in the browser**
   - A short check that suggests where to start; a page with progress, best scores and what to do next
10. **Know whether it works, privately**
    - Anonymous counts only (lesson opened, problem passed): no names, no cookies
    - A short privacy note that says exactly this
11. **Launch test**
    - 20 testers; done when the gate at the top holds (testers send their progress file or a screenshot)

Revisit login only if learners ask for it.

## Decisions needed

| Decision                                                  | Needed before | Suggestion                                    |
| --------------------------------------------------------- | ------------- | --------------------------------------------- |
| Approve this plan and the lesson style                    | Task 1 and 2  |                                               |
| Who reviews lesson text                                   | Task 2        | The site owner                                |
| Launch languages                                          | Task 2        | English first                                 |
| Domain                                                    | Task 11       |                                               |
