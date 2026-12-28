# Simulation and scoring spec

These are the rules used by the approved prototype (`prototype/index.html`). Port them into `packages/sim-engine` exactly, with values moved into `content/`. All numbers are teaching approximations.

## Problem used for the reference: returns-policy support bot (L2, Build)

- Traffic: 5,000 users a day × 3 questions = 450,000 requests a month; peak 12 requests a second
- Targets: average response ≤ 2,000 ms; monthly cost ≤ ₹50,000; hallucination risk Low; errors < 1%
- Starting design: Users → App server → LLM (large)

## Component catalogue

| Type | Name | Monthly cost (₹) | Effect |
| --- | --- | --- | --- |
| client | Users | 0 | Start of every path; cannot be a target |
| app | App server | 1,500 | Capacity 25 req/s; base latency 60 ms |
| lb | Load balancer | 1,000 | +5 ms; autoscale app capacity ×8 |
| cache | Semantic cache | 2,000 | 35% hit rate; +15 ms lookup |
| vector | Vector DB | 4,000 | Retrieval: +150 ms, LLM tokens ×1.2, hallucination Low |
| router | Model router | 500 | +10 ms; 70% small, 30% large when wired to both sizes |
| llm (large) | LLM | 0 (per call) | ₹0.25 a call; 3,600 ms |
| llm (small) | LLM | 0 (per call) | ₹0.03 a call; 1,100 ms |
| guard | Guardrail | 1,500 | +80 ms; blocks prompt injection |
| mon | Monitoring | 1,000 | Counts for review only |

Every component on the board is counted in infrastructure cost, connected or not.

## analyze(design)

1. Build out- and in-adjacency from the edges.
2. `R` = nodes reachable from Users. `back` = nodes that can reach any LLM. `onPath = R ∩ back`.
3. Invalid when there is no LLM on the path ("Requests never reach a model") or no App server on the path ("route requests through the App server").
4. Flags:
   - `cache`: a cache is on the path
   - `routerActive`: a router on the path has direct edges to both a small and a large LLM
   - `model`: `mix` if routerActive, else `large` if any large LLM is on the path, else `small`
   - `rag`: a vector DB has an edge (either direction) to an on-path node other than Users
   - `guard`, `lb`: on the path
   - `mon`: a monitoring node has an edge to an on-path node

## model(analysis, scenario)

Scenarios: `normal`, `spike` (traffic ×10), `outage` (large-model provider down), `inject` (30% malicious inputs).

```
split    = mix → {small .7, large .3}; large → {0, 1}; small → {1, 0}
servedSplit = (outage and routerActive) ? {small 1, large 0} : split
callFrac = cache ? 0.65 : 1
llmCost  = 450000 × callFrac × (split.small × 0.03 + split.large × 0.25) × (rag ? 1.2 : 1)
infra    = sum of component costs on the board
load     = 12 × (spike ? 10 : 1);  cap = 25 × (lb ? 8 : 1);  rho = load / cap
q        = rho < 0.95 ? 1 / (1 − rho) : 20
miss     = servedSplit.small × 1100 + servedSplit.large × 3600 + (rag ? 150 : 0) + (routerActive ? 10 : 0)
avg      = 60 × q + (lb ? 5 : 0) + (guard ? 80 : 0) + (cache ? 15 + 0.65 × miss : miss)
err      = 0.002; if rho > 1: err = 1 − 1/rho
outage without routerActive: err = max(err, cache ? 0.65 : 1)
hallucination = rag ? Low : High
```

## Reference cases (must be unit tests)

| Design | Avg | Monthly cost | Hallucination | Errors |
| --- | --- | --- | --- | --- |
| Starting design | 3.7 s | ₹1,14,000 | High | 0.2% |
| + Vector DB + cache (large only) | 2.6 s | ₹95,250 | Low | 0.2% |
| + router, small and large LLM | 1.4 s | ₹41,696 | Low | 0.2% |
| Same + load balancer, spike scenario | passes | | | < 1% |
| Same without load balancer, spike | | | | about 79% |

## Stress tests

| Scenario | Survives when |
| --- | --- |
| Spike ×10 | errors < 1% (needs load balancer) |
| Outage | errors < 1% (needs router with a small-model fallback) |
| Injection | a guardrail is on the path |

## Review score

Final score = (targets met ÷ 4) × 40 + rubric × 0.6. Pass at 70.

| Dimension | Max | Points |
| --- | --- | --- |
| Requirements fit | 20 | targets met ÷ 4 × 20 |
| Architecture soundness | 20 | 12 + 4 (lb) + 4 (mon) |
| AI-specific design | 20 | 8 (rag) + 6 (routerActive) + 4 (cache); 2 reserved for evaluation |
| Scale and performance | 15 | 9 if avg met, else 4; + 6 if spike survived |
| Cost efficiency | 10 | ≤ ₹42,500 → 10; ≤ ₹50,000 → 7; else 2 |
| Safety and reliability | 10 | 5 (guard) + outage (3 if survived, 1 if errors < 50%) + 2 (mon) |
| Justification | 5 | notes ≥ 60 characters → 5; any notes → 3 |

The guided run's final design (vector DB, cache, router with both models, load balancer) scores 90.
Feedback text, hints and the follow-up question rules are in the prototype's `review()` and `HINTS`.

## Animation behaviour

- Packets follow the curved wire paths at 0.42 px/ms. Questions: filled accent dot with a short trail. Answers: green ring travelling back. Failures: red square that fades. Attacks: amber diamond.
- Dwell at the LLM: 850 ms large, 320 ms small (spinner on the node). Vector DB side trip: 160 ms.
- Spawn every 230 ms for 3.4 s (55 ms in a spike).
- Each animated answer adds a latency point to the response-time chart: base (60 ms × queue factor, + guardrail) plus, for a cache hit, 30–110 ms; otherwise retrieval (if any) plus 3,100–4,100 ms (large) or 850–1,300 ms (small), drawn from the seeded generator. A packet stops after 14 hops in a looping design.
- On arrival: soft ripple (throttled to once every 380 ms per node); floating labels: Cache hit, + policy text, Routing, Blocked, Dropped, No response, Data leaked.
- Live bar: sent, answered, cache hits, failed, plus a response-time chart with the target line.
- Metric values and the score ring count up over 0.9–1.2 s.
