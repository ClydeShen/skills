# Handoff: homeostat work-suite baseline, prose audit and ablation (2026-12-07)

## Read first

- `incubator/homeostat/candidate/homeostat/assets/harness-readme.md`, sections "Approval" and "Lesson loop", and `assets/capture.md`: the only source for expected answers.
- `incubator/homeostat/evals/work-suite.mjs`, `work-grade.mjs` and `work-cases.json`: 33 realistic cases (small solo project, large team project), graded from the changed lesson and registry sections and the report.
- The last three entries under "Findings" in `incubator/homeostat/evaluation.md`.

## Owner decisions

- Three layers: the TLA+ model (`incubator/homeostat/evals/model/`) proves the loop; the eval checks that a model given the skill text makes the loop's decisions; real-project trials come only after the eval is stable.
- Expected answers come only from the text, which must equal the model. A case with two correct answers means a text defect: fix the text, never widen the expected values.
- Before changing skill text or the model, tell the owner about the text question or misalignment and agree first.
- Principle for text choices: record accurately, save tokens, interrupt people as little as possible.
- Acceptance: with and without the skill, `--repeat 3`, pass rate per case; high with the skill, clearly lower without. Classify each failure as a text defect, case defect or model limit; change the skill only for a text defect that the text itself shows, never to raise a score.
- Everyday eval model: local Qwen3.8-27B, started by the owner with `D:\llama.cpp\start-eval.bat` (64k context, port 8080). NVIDIA stays for cross-checks. `.env.evaluation` selects with `EVAL_PROVIDER=generic|nvidia`; limits are `EVAL_MAX_TOKENS` (generic, set to 32768, `EVAL_TEMPERATURE=0.6`) and `NVIDIA_MAX_TOKENS`. Model calls only through `npm run eval:*`.
- The owner wants plain-language reports in Chinese, and a cancelable timer to check long runs.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `744d99a`. Working tree clean after that commit.

## Findings

- Full read-only audit of `incubator/homeostat/` was completed before running the local model, and its defects were fixed in two clean checkpoints:
  - Commit `4fb4913` (skill package, runtime scripts, and README): fixed `effect.md`/`retro.md` missing `lessons.md` updates on approval/rejection and missing `registry.md` exception logging; moved `registry.md` format notes out of HTML comments so target projects work without this skill; split the ambiguous `candidate`/`recurring` row in `capture.md`; aligned `SKILL.md`/`doctor.md`/`harness-readme.md` on read-only doctor, lesson vs registry signals, and `Take effect`; restricted `loop-check.mjs` `Tried` to `rung [1-5]`, stripped HTML comments/fences, rejected missing `expires` in `Exceptions` and duplicate fields; hardened `context-window.mjs` (atomic writes, JSON/NaN guards, header comment) and `decision-trail.mjs` (`--root`, zero-arg stdout format); updated stale `incubator/homeostat/README.md`.
  - Current commit (eval suite & grader): passed `project.about` (rules owner identity) in `work-grade.mjs`/`work-suite.mjs`; fixed `removed-lines` dropping existing tombstones and enforced tombstone format; removed `registry_free: true` bypasses (`registry_pending` / `registry_deleted`); removed answer leakage in `strong-to-accepted` and added `cause_has: "accepted:"`; fixed `parseReply`/`notice`/`tried_added`/`registry_changed` formatting brittleness; tightened `Effective`/`Origin`/`Prevention`/`evidence_dates` assertions and disambiguated `recurring-to-proposed`, `rung-one-recurred`, `new-lesson-candidate`, and `new-lesson-near-duplicate-class`; fixed legacy `suite.mjs` (`assets` folder), `cases.json` (`combine-exact-repeats`), `loop-cases.json` (`setup-with-tombstone` and answer leaks), and `evals/README.md`.
- Automated checks after fixes: `npm run check:repo`, `npm run check:static`, `npm run skill:check -- homeostat`, `git diff --check`, all 76 tests in `incubator/homeostat/evals/*.test.mjs`, and fixture replays (`work-suite`: 66/66, `loop-suite`: 56/56, `suite`: 20/20) passed. `agnix` was unavailable; `Homeostat.tla` was untouched (Java 27 is installed on the host, though JVM hung inside the Windows sandbox).
- Earlier NVIDIA run (`evals/.local/model-2026-12-05T22-35-04-682Z.json`, reasoning low, 16,384 tokens): 49/99 with the skill, 26/99 without; it predates both the `1715898` text fixes and the audit fixes above, so compare per case with care.
- Shared eval runner (`evals/manifest.mjs`, `evals/run.mjs`, `evals/status.mjs`, `evals/lib.mjs`, `evals/manifest.test.mjs`, `docs/prompt-evaluation.md`): added provider-agnostic live manifest (`evals/.local/runs/<run-id>/manifest.json` + append-only `results.jsonl`), lifecycle states (`starting` / `in_progress` / `completed` / `cancelled` / `failed`), dead-PID crash detection (`npm run eval:status`), resumable checkpoints (`--resume`), and `--retry-errors` for `timeout`/`error` units. Verified with `npm run check:repo`, `npm run check:static`, 49/49 `evals/*.test.mjs`, `npm run eval`, and `npm run eval:status`.
- First full local `Qwen3.8-27B` `work-suite.mjs --repeat 3` baseline (`evals/.local/model-2026-12-06T17-28-24-552Z.json`, 15h 11m): **80/99 (80.8%)** with skill (**80/90 = 88.9%** answered; 8 HTTP 5-min timeouts + 1 empty) vs **28/99 (28.3%)** without. Recorded in `incubator/homeostat/evaluation.md`. Two text defects identified (`proved-to-recurring-rejected` 0/3: tombstones for rejected `Effective: pending` proposals; `accept-no-higher-rung` 1/3: "higher" read as `5 > 1` instead of stronger/smaller number); main latency/timeout driver is `work-suite.mjs` stuffing ~20k tokens of all `references/` + `assets/` into every prompt.
- Wave 1 (Anchor B1) applied in `1068a21`: scoped `work-suite.mjs` to the 7 work-relevant Markdown files (cutting 6,184 words / 44.3% setup-only noise) and applied the 2 owner-approved text fixes (tombstones limited to entries that had taken effect; `strictly stronger (smaller rung number)` replacing `higher` and removing the separate `"Higher"` footnote).
- Wave 1 eval (`model-2026-12-06T19-10-45-859Z-9cbcfa`) paused cleanly at owner request via the new manifest runner: **121/198 (61%)** completed (`baseline` 29/99, avg 151s; Wave 1 `candidate-with-references` 21/22 = **95.5%**, avg 155s vs 393s previously, 0 timeouts, 0 errors, 77 pending). Checkpoint saved at `evals/.local/runs/model-2026-12-06T19-10-45-859Z-9cbcfa/manifest.json`.
- NVIDIA catalog research (`research/harness/prompt-evaluation/nvidia-hosted-models-2026-12-07.md`): `nemotron-3.5-super-vl-120b-a12b` and `lightning-30b-a3b` remain active; stronger new free endpoints are `nvidia/nemotron-3-ultra-550b-a55b` (`none|high`), `mistralai/mistral-large-4-1t-a52b` (`none|high`), and always-on-thinking `moonshotai/kimi-k3.1-pro`, `z-ai/glm-5.3-flash`, `minimaxai/minimax-m3.1-flash` (`low|high|max`). All Qwen, DeepSeek, and Llama 4 free endpoints are deprecated.
- NVIDIA model probing + full 33-case `work-suite.mjs --repeat 1` on `z-ai/glm-5.3-flash` (`low`, `16384`, `evals/.local/model-2026-12-07T09-34-47-624Z.json`, 22m 57s, 0 errors, 0 timeouts): **22/33 (66.7%)** with skill vs **6/33 (18.2%)** without (`proved-to-recurring-rejected` passed). Other new free models probed on hard cases: `nemotron-3-ultra-550b` (0/3), `mistral-large-4-1t` (timed out >7.5m), `kimi-k3.1-pro` (75% cloud error rate), `minimax-m3.1-flash` (1/2, ~141s/call).
- Added `--tier <name>` support to `evals/lib.mjs`, `evals/manifest.mjs`, `evals/run.mjs`, `evals/status.mjs`, and `work-suite.mjs`, tagged all 33 `work-cases.json` entries into **22 `light`** (fast NVIDIA `z-ai/glm-5.3-flash`) and **11 `hard`** (local `Qwen3.8-27B`), and added ready-to-toggle NVIDIA model presets to `.env.evaluation.example` and local `.env.evaluation` (defaulting NVIDIA to `z-ai/glm-5.3-flash`, `low`, `16384`).

## Next steps

1. Wave 2a (mechanical prune, verified with two-tier workflow — fast NVIDIA `--tier light` first, then local Qwen `--tier hard`): delete redundant `references/loop.md` and move 6 mechanical format checks into `assets/loop-check.mjs` while deleting restated prose. Keep only if pass rate holds against the pre-registered prune rule.
2. Wave 2b (cross-file dedup, verified with the same two-tier workflow): deduplicate repeated blocks across `SKILL.md`, `assets/harness-readme.md`, `references/retro.md`, `references/doctor.md`, and `references/setup.md`.
3. Final milestone verification: run full 33-case `--repeat 3` on local `Qwen3.8-27B` (target ~95%) and record in `incubator/homeostat/evaluation.md`.
4. (Optional host check) Run `node incubator/homeostat/evals/model/check.mjs` outside the sandbox to confirm all 9 TLA+ configs still pass with host Java 27.

## Working mode

Act as orchestrator and verifier. Use standard `flash` subagents for simple/light tasks and `pro` subagents for complex logic or text alignment; advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Give each executor a separate write scope and verify every result yourself. Reply in Chinese; repository content in English. Decide what best practice settles; ask only real owner decisions. Commit and push are allowed.
