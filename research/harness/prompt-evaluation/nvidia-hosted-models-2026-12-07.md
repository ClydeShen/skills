# Research: NVIDIA-hosted evaluation models catalog review

Date: 2026-12-07. Subject: Which models on NVIDIA Build / NIM (`https://integrate.api.nvidia.com/v1`) currently offer an active free trial endpoint and fit structured instruction-following and agentic rule-following evaluations (`work-suite.mjs`, ~10k–20k input tokens, >=32k context, clean non-thinking or controllable thinking output)? Context: Feeds the 2-tier evaluation strategy—Tier 1 fast regression on NVIDIA's hosted trial endpoint versus Tier 2 hard reasoning on local Qwen3.8-27B—building on the [2026-10-25 provider baseline](./nvidia-hosted-provider-2026-10-25.md).

Recommendation: [inference] Keep `nvidia/nemotron-3.5-super-vl-120b-a12b` as the stable Tier 1 default (`reasoning_effort: "none"`). Evaluate `nvidia/nemotron-3-ultra-550b-a55b` (same family, 550B/55B active, supports `reasoning_effort: "none"`) and `mistralai/mistral-large-4-1t-a52b` (cross-family, 1T/52B active, supports `reasoning_effort: "none"` and `response_format`) as higher-capability Tier 1 candidates via single-case runs before changing any default. Avoid always-on-thinking free endpoints (`z-ai/glm-5.3-flash`, `moonshotai/kimi-k3.1-pro`, `minimaxai/minimax-m3.1-flash`) as Tier 1 non-thinking defaults, and keep local Qwen3.8-27B as Tier 2 because all checked Qwen free endpoints on NVIDIA Build are deprecated.

Confidence markers:

- **[official]**: the relevant part of official docs, a specification, a tool's README, or a paper page was read directly (including verified findings carried forward from the [2026-10-25 baseline](./nvidia-hosted-provider-2026-10-25.md)).
- **[official · summary only]**: retrieved via search-grounded summaries of official `build.nvidia.com`, `docs.api.nvidia.com`, or model-author pages on 2026-12-07, without direct full-page DOM inspection.
- **[secondhand]**: a third-party description, such as a benchmark or API aggregator summary; not traced to a primary page.
- **[inference]**: the author's judgment, with no direct evidence.
- **[measured]**: the result of a command or test run on the stated date.

No API key was read, no authenticated endpoint was called, and no inference request was sent during this research.

## Overview

| Question                                                                            | Recommendation                                                                                                            | Strength of evidence | Confidence                                   |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------- | -------------------------------------------- |
| 1. Status of `nemotron-3.5-super-vl-120b-a12b` and `nemotron-3.5-lightning-30b-a3b` | Both remain active with Free Endpoint Available on `build.nvidia.com`                                                     | medium               | [official · summary only], J1                |
| 2. Newer/stronger free-endpoint models for structured rule-following evals          | Shortlist `nvidia/nemotron-3-ultra-550b-a55b` and `mistralai/mistral-large-4-1t-a52b`; Qwen, DeepSeek, Llama 4 deprecated | medium               | [official · summary only], J2                |
| 3. Reasoning/thinking controls across candidates                                    | Only Nemotron 3.5 Super, Nemotron 3 Ultra, Mistral Large 4, and Nemotron 3.5 Lightning document disabling thinking        | medium               | [official · summary only] / [secondhand], J3 |
| 4. 2-tier eval strategy (Tier 1 NVIDIA vs Tier 2 local Qwen3.8-27B)                 | Keep Nemotron 3.5 Super default (benchmark Ultra & Mistral Large 4) for Tier 1; keep local Qwen3.8-27B for Tier 2         | medium               | [inference], J4                              |

## 1. Status of current baseline models

### Evidence

- [official · summary only] `nvidia/nemotron-3.5-super-vl-120b-a12b` remains **active and not deprecated** with a free developer trial endpoint on `build.nvidia.com` as of 2026-12-07.[S1] It is a 120B total / 12B active multimodal hybrid Mamba-Transformer MoE model supporting up to a 1M token context window.[S1][S2]
- [official] From the [2026-10-25 baseline](./nvidia-hosted-provider-2026-10-25.md) and confirmed in 2026-12-07 documentation summaries, its hosted POST schema supports `reasoning_effort` (`none`, `low`, `high`; default `high`), `response_format` (`text`, `json_object`, `json_schema`), `stream: false`, and recommends `temperature: 1.0` and `top_p: 0.95`.[S2]
- [official · summary only] `nvidia/nemotron-3.5-lightning-30b-a3b` remains **active and not deprecated** with a free developer trial endpoint on `build.nvidia.com` as of 2026-12-07.[S3] It is a 30B total / 3B active text-only hybrid Mamba-Transformer MoE model supporting up to a 1M token context window, positioned for high-volume agentic and tool-calling execution, with recommended `temperature: 1.0` and `top_p: 0.95`.[S3][S4]
- [official · summary only] Reasoning on `nvidia/nemotron-3.5-lightning-30b-a3b` is controlled through `chat_template_kwargs` (`enable_thinking: true|false`, plus `reasoning_budget` for capping the thinking block, with `-1` disabling budget enforcement).[S4]

### Recommendation for the project

[inference · J1] Keep `nvidia/nemotron-3.5-super-vl-120b-a12b` as the active default in `docs/prompt-evaluation.md` and the shared runner; there is no deprecation pressure forcing an immediate migration. If testing `nvidia/nemotron-3.5-lightning-30b-a3b` via `NVIDIA_MODEL`, do not assume top-level `reasoning_effort: "none"` disables thinking—verify whether `chat_template_kwargs.enable_thinking: false` is required on the hosted endpoint first.

### Relation to existing constraints

Preserves compatibility with the shared NVIDIA rate-limit schedule (`NVIDIA_RPM` default 36, cap 40) documented in [the rate-limit note](./0001-nvidia-trial-limit-is-about-forty-requests-per-minute.md) and avoids silent model switching documented in [docs/prompt-evaluation.md](../../../docs/prompt-evaluation.md).

## 2. Newer and stronger catalog candidates on NVIDIA Build

### Evidence

Active free-endpoint models surfaced on `build.nvidia.com` as of 2026-12-07:

- [official · summary only] **`nvidia/nemotron-3-ultra-550b-a55b`**: Free prototyping endpoint available on `build.nvidia.com`.[S5] 550B total / 55B active LatentMoE (Mamba-2 + Attention + Multi-Token Prediction), up to 1M token context window (some third-party providers cap at 262,144 tokens). Built for frontier reasoning and complex agentic workflows.[S5]
- [official · summary only] **`mistralai/mistral-large-4-1t-a52b`**: Free prototyping endpoint available on `build.nvidia.com`.[S6] ~1T total / ~52B active multimodal MoE served in NVFP4 with DSpark speculative decoding, up to 1M token context window (some deployments ~262K). Already configured in this repository as the default `NVIDIA_JUDGE_MODEL` in [docs/prompt-evaluation.md](../../../docs/prompt-evaluation.md).[S6]
- [official · summary only] **`z-ai/glm-5.3-flash`**: Free serverless endpoint available on `build.nvidia.com`.[S7] 320B total / 18B active multimodal MoE, 1M token context window (up to 128K output tokens). By contrast, flagship `z-ai/glm-5.1`, `z-ai/glm-5.2`, and `z-ai/glm-5.3` free endpoints are marked **Deprecated / Retired**.[S7]
- [official · summary only] **`moonshotai/kimi-k3.1-pro`**: Free trial endpoint listed on `build.nvidia.com`.[S8] 2.8T total / 104B active multimodal MoE, 1,048,576 token context window.[S8] Earlier `moonshotai/kimi-k3` and `kimi-k2.5/k2.6` endpoints show deprecations or redirects, consistent with the [2026-10-25 baseline](./nvidia-hosted-provider-2026-10-25.md).[S8]
- [official · summary only] **`minimaxai/minimax-m3.1-flash`**: Free trial endpoint listed on `build.nvidia.com`.[S9] Fast MoE reasoning model with a 1M token context window.[S9]
- [official · summary only] **`nvidia/nemotron-3.5-bolt-e4b`**: Free trial endpoint available on `build.nvidia.com`.[S10] Small conversational/edge model (effective 4B class) with a 64K token context window and configurable reasoning.[S10]

Major model families whose NVIDIA Build free endpoints are **Deprecated** as of 2026-12-07:

- [official · summary only] **Qwen family**: `qwen/qwen3.5-397b-a17b`, `qwen/qwen3-next-80b-a3b-instruct`, `qwen/qwen2.5-coder-32b-instruct`, and `qwen/qwen2.5-7b-instruct` all show **Free Endpoint Deprecated** (partner endpoints or self-hosted download only).[S11][S12] No Qwen 3.6, 3.7, or 3.8 free endpoint was found on `build.nvidia.com`.
- [official · summary only] **DeepSeek family**: `deepseek-ai/deepseek-v4.1-flash`, `deepseek-ai/deepseek-v4-pro`, and `deepseek-ai/deepseek-r1` all show **Free Endpoint Deprecated** (partner endpoints or self-hosted NIM containers only).[S13]
- [official · summary only] **Meta Llama 4 family**: `meta/llama-4-scout-17b-16e-instruct` (and Maverick) free hosted endpoints are **Deprecated** / transitioned to partner cloud endpoints.[S14]

### Recommendation for the project

[inference · J2] Focus evaluation benchmarking on the four active free-endpoint models that can turn reasoning off cleanly: `nvidia/nemotron-3.5-super-vl-120b-a12b` (current default), `nvidia/nemotron-3-ultra-550b-a55b` (frontier same-family upgrade), `mistralai/mistral-large-4-1t-a52b` (frontier cross-family check), and `nvidia/nemotron-3.5-lightning-30b-a3b` (high-throughput sibling). Skip `nvidia/nemotron-3.5-bolt-e4b` for 10k–20k-token rule-following suites due to its small capacity class, and do not add Qwen, DeepSeek, or Llama 4 NVIDIA presets while their free endpoints remain deprecated.

### Relation to existing constraints

Catalog availability on `build.nvidia.com` is subject to NVIDIA's API Trial Terms of Service (internal testing and evaluation only; no guaranteed quota; prompts and outputs may be logged).[S15]

## 3. Candidate parameter and capability comparison

### Evidence

| Model ID                                 | Size (Total / Active) | Context window           | Reasoning / thinking control                                                                                     | Can disable thinking?  | Recommended sampling                                                                    | `response_format`                         | Free endpoint (2026-12-07)          |
| ---------------------------------------- | --------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------- |
| `nvidia/nemotron-3.5-super-vl-120b-a12b` | 120B / 12B MoE (VL)   | 1M                       | `reasoning_effort`: `none`, `low`, `high` (default `high`) [official]                                            | Yes (`none`)           | `temperature: 1.0`, `top_p: 0.95` [official]                                            | `json_object`, `json_schema`              | Available [official · summary only] |
| `nvidia/nemotron-3-ultra-550b-a55b`      | 550B / 55B LatentMoE  | 1M                       | `reasoning_effort`: `none`, `high` (NIM maps template internally) [official · summary only]                      | Yes (`none`)           | `temperature: 0.5–1.0`, `top_p: 0.95–1.0` (avoid tuning both) [official · summary only] | Not verified                              | Available [official · summary only] |
| `mistralai/mistral-large-4-1t-a52b`      | ~1T / 52B MoE (VL)    | 1M (~262K on some hosts) | `reasoning_effort`: `none`, `high` (default `high`); **`enable_thinking` not honored** [official · summary only] | Yes (`none`)           | `temperature: 0.5`, `top_p: 1.0` (NIM ref default) [official · summary only]            | `json_object`, `json_schema` [secondhand] | Available [official · summary only] |
| `nvidia/nemotron-3.5-lightning-30b-a3b`  | 30B / 3B MoE (Text)   | 1M                       | `chat_template_kwargs`: `enable_thinking: true\|false`, `reasoning_budget` [official · summary only]             | Yes (`false`)          | `temperature: 1.0`, `top_p: 0.95` [official]                                            | Not verified                              | Available [official · summary only] |
| `z-ai/glm-5.3-flash`                     | 320B / 18B MoE (VL)   | 1M                       | `reasoning_effort`: `low`, `high`, `max` (default `max`); always-on thinking [secondhand]                        | No                     | `temperature: 0.5–1.0`, `top_p: 0.95–1.0` [official · summary only]                     | `json_object` [secondhand]                | Available [official · summary only] |
| `moonshotai/kimi-k3.1-pro`               | 2.8T / 104B MoE (VL)  | 1,048,576                | `reasoning_effort`: `low`, `high`, `max` (default `max`); always-on thinking [official · summary only]           | No                     | `temperature: 1.0`, `top_p: 0.95` [official · summary only]                             | Not verified                              | Available [official · summary only] |
| `minimaxai/minimax-m3.1-flash`           | MoE (size unverified) | 1M                       | `reasoning_effort`: `low`, `medium`, `high`, `xhigh`, `max` [official · summary only]                            | No (`none` not listed) | Not verified (standard 0–2 range)                                                       | Not verified                              | Available [official · summary only] |

Key API parameter nuances from primary documentation summaries:

- [official · summary only] **`mistralai/mistral-large-4-1t-a52b`** explicitly ignores `chat_template_kwargs.enable_thinking` on NVIDIA NIM; reasoning must be controlled through top-level `reasoning_effort` (`none` vs `high`).[S6]
- [official · summary only] **`nvidia/nemotron-3-ultra-550b-a55b`** and **`z-ai/glm-5.3-flash`** NIM docs advise against modifying both `temperature` and `top_p` in the same request.[S5][S7]
- [official · summary only] **`moonshotai/kimi-k3.1-pro`** natively keeps thinking enabled (`reasoning_effort` in `low` / `high` / `max`).[S8] Third-party reports also note high traffic congestion on preview trial endpoints.[S8]
- [secondhand] **`z-ai/glm-5.3-flash`** natively keeps thinking enabled (`reasoning_effort` in `low` / `high` / `max`, no `none` mode).[S7]

### Recommendation for the project

[inference · J3] Keep per-model parameter handling explicit in the evaluation runner rather than blindly forwarding Super 3.5 defaults when `NVIDIA_MODEL` is overridden:

- For `nvidia/nemotron-3-ultra-550b-a55b` and `mistralai/mistral-large-4-1t-a52b`, top-level `reasoning_effort: "none"` matches the existing Super 3.5 control path, but verify `response_format` JSON-schema enforcement on a single case before relying on it.
- For `nvidia/nemotron-3.5-lightning-30b-a3b`, verify whether `chat_template_kwargs: { enable_thinking: false }` is needed when disabling thinking.
- For always-on-thinking models (`z-ai/glm-5.3-flash`, `moonshotai/kimi-k3.1-pro`, `minimaxai/minimax-m3.1-flash`), if ever tested, set `reasoning_effort: "low"` and raise `NVIDIA_MAX_TOKENS` (for example 8192–16384) so thinking tokens do not truncate the final structured answer.

### Relation to existing constraints

Aligns with the rule in [docs/prompt-evaluation.md](../../../docs/prompt-evaluation.md) that switching `NVIDIA_MODEL` must not silently inherit Super-specific reasoning parameters without verifying model support.

## 4. Recommendation for the 2-tier evaluation strategy

### Evidence

- All seven shortlisted active NVIDIA models support >=64k context (six support 1M tokens), easily covering `work-suite.mjs`'s ~10k–20k input-token requirement.[S1][S3][S5–S9]
- No Qwen model has an active free endpoint on NVIDIA Build as of 2026-12-07.[S11][S12]
- NVIDIA's hosted trial endpoint enforces ~40 RPM (runner cap 36 RPM) and logs prompts/outputs under the Trial Terms of Service, whereas local inference via `EVAL_PROVIDER=generic` has no shared cloud RPM ceiling or third-party data logging.[S15]

### Recommendation for the project

[inference · J4] Structure the 2-tier evaluation loop as follows:

1. **Tier 1 — Fast regression on NVIDIA hosted trial endpoint (`npm run eval:nvidia`)**:
   - **Default**: Keep `nvidia/nemotron-3.5-super-vl-120b-a12b` (`reasoning_effort: "none"`) to preserve baseline comparability.
   - **Primary upgrade candidate to benchmark**: `nvidia/nemotron-3-ultra-550b-a55b` (`reasoning_effort: "none"`). Run a small single-case comparison (`NVIDIA_MODEL=nvidia/nemotron-3-ultra-550b-a55b npm run eval:nvidia -- --case <id>`) to measure pass rate and latency on 10k–20k-token rule-following prompts before considering a default swap.
   - **Cross-family check**: `mistralai/mistral-large-4-1t-a52b` (`reasoning_effort: "none"`). Useful for verifying that skill instructions are not overfit to Nemotron. Caution: `mistralai/mistral-large-4-1t-a52b` is already the default `NVIDIA_JUDGE_MODEL` in `evals/vision-judge.mjs`; do not use it simultaneously as generator and judge on image-judge suites.
   - **Optional speed check**: `nvidia/nemotron-3.5-lightning-30b-a3b` once `enable_thinking: false` behavior is confirmed.
   - **Do not use as Tier 1 fast-regression defaults**: `z-ai/glm-5.3-flash`, `moonshotai/kimi-k3.1-pro`, and `minimaxai/minimax-m3.1-flash`, because always-on thinking increases latency and token-budget risk on structured non-thinking suites. Reserve them only for optional cloud reasoning spot-checks (`reasoning_effort: "low"`).
2. **Tier 2 — Hard reasoning on local Qwen3.8-27B (`EVAL_PROVIDER=generic`, `npm run eval:model`)**:
   - Keep local Qwen3.8-27B as the Tier 2 deep-reasoning and privacy-safe tier. Because NVIDIA Build has deprecated all Qwen free endpoints, local Qwen3.8-27B also provides genuine model-family diversity against Tier 1's Nemotron / Mistral endpoints without spending the shared 36 RPM NVIDIA schedule.

### Relation to existing constraints

Keeps all NVIDIA calls inside `npm run eval:nvidia` / `npm run eval:model` and the shared `evals/rate-limit.mjs` schedule, while keeping Tier 2 on `EVAL_PROVIDER=generic` with zero cloud rate-limit contention.

## Judgment confidence

J1, J2, J3, and J4 are medium, 3.0: Owner 1, Research 0.5 (search-grounded summaries of official pages rather than direct DOM inspection or live endpoint tests), Reasoning 1, Project history 0.5. Scores record support for the recommendations, not measured pass rates or endpoint reliability.

## Not verified

- No authenticated request was sent to `https://integrate.api.nvidia.com/v1`. Account-specific access, actual hosted latency at 10k–20k input tokens, effective per-model rate limits, and pass rates on `work-suite.mjs` were not measured.
- Direct full-page `docs.api.nvidia.com/nim/reference/*-infer` JSON schemas were not fetched for the newer models (`nemotron-3-ultra-550b-a55b`, `mistral-large-4-1t-a52b`, `glm-5.3-flash`, `kimi-k3.1-pro`, `minimax-m3.1-flash`); `response_format: json_schema` support on those endpoints and exact `reasoning_effort` enum values should be confirmed on a single live case before encoding them into a runner preset.
- Whether `nvidia/nemotron-3.5-lightning-30b-a3b` accepts top-level `reasoning_effort: "none"` in addition to `chat_template_kwargs.enable_thinking: false` on the hosted NIM endpoint was not verified.
- Whether hosted context caps on `build.nvidia.com` match the full 1M native context window (or are capped lower, such as 262K) was not verified, though even 64K–262K exceeds `work-suite.mjs`'s 10k–20k input range.
- NVIDIA Build catalog availability changes without notice; recheck status before changing repository defaults.

## Decisions for the owner

- Whether to run a small single-case benchmark (`npm run eval:nvidia`) comparing `nvidia/nemotron-3-ultra-550b-a55b` and `mistralai/mistral-large-4-1t-a52b` against `nvidia/nemotron-3.5-super-vl-120b-a12b` on `work-suite.mjs` before deciding whether to update the Tier 1 default.

## Sources

All 2026-12-07 catalog and documentation checks below were read via search-grounded summaries of the cited official pages (plus carried-forward direct readings from the [2026-10-25 baseline](./nvidia-hosted-provider-2026-10-25.md) where noted):

- [S1 — Nemotron 3.5 Super VL Build page](https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b): active free trial endpoint status, 120B/12B multimodal hybrid MoE architecture, and 1M context window.
- [S2 — Nemotron 3.5 Super VL hosted POST schema](https://docs.api.nvidia.com/nim/reference/nvidia-nemotron-3_5-super-vl-120b-a12b-infer): `reasoning_effort` (`none`, `low`, `high`), `response_format` (`json_object`, `json_schema`), `stream`, and 1M context window.
- [S3 — Nemotron 3.5 Lightning Build page](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b): active free trial endpoint status and 30B/3B agentic positioning.
- [S4 — Nemotron 3.5 Lightning model card](https://docs.api.nvidia.com/nim/reference/nvidia-nemotron-3-5-lightning-30b-a3b): `chat_template_kwargs.enable_thinking`, `reasoning_budget`, 1M context window, and `temperature: 1.0` / `top_p: 0.95` recommendations.
- [S5 — Nemotron 3 Ultra Build page](https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b): active free endpoint, 550B/55B LatentMoE architecture, 1M context window, and `reasoning_effort` (`none`, `high`).
- [S6 — Mistral Large 4 Build page](https://build.nvidia.com/mistralai/mistral-large-4-1t-a52b): active free endpoint, ~1T/52B MoE architecture, `reasoning_effort` (`none`, `high`), and note that `chat_template_kwargs.enable_thinking` is not honored.
- [S7 — GLM-5.3-Flash Build page](https://build.nvidia.com/z-ai/glm-5.3-flash): active free endpoint for `glm-5.3-flash` (320B/18B MoE, 1M context, always-on thinking via `reasoning_effort`), while `glm-5.1`/`5.2`/`5.3` free endpoints are deprecated.
- [S8 — Kimi K3.1 Pro Build page](https://build.nvidia.com/moonshotai/kimi-k3.1-pro): free trial endpoint, 2.8T/104B MoE, 1,048,576 context window, natively enabled thinking (`reasoning_effort`: `low`/`high`/`max`), and `temperature: 1.0` / `top_p: 0.95`.
- [S9 — MiniMax M3.1 Flash Build page](https://build.nvidia.com/minimaxai/minimax-m3.1-flash): free trial endpoint, 1M context window, and `reasoning_effort` tiers (`low`, `medium`, `high`, `xhigh`, `max`).
- [S10 — Nemotron 3.5 Bolt Build page](https://build.nvidia.com/nvidia/nemotron-3.5-bolt-e4b): active free endpoint, 64K context window, and configurable reasoning for small/edge agent use.
- [S11 — Qwen3-Next 80B Instruct Build page](https://build.nvidia.com/qwen/qwen3-next-80b-a3b-instruct): Free Endpoint Deprecated (partner endpoints and download only).
- [S12 — Qwen3.5-397B Build page](https://build.nvidia.com/qwen/qwen3.5-397b-a17b): Free Endpoint Deprecated (consistent with 2026-10-25 baseline).
- [S13 — DeepSeek V4 Pro Build page](https://build.nvidia.com/deepseek-ai/deepseek-v4-pro): Free Endpoint Deprecated across DeepSeek V4 Pro, V4.1 Flash, and R1 (partner endpoints and self-hosted NIM only).
- [S14 — Llama 4 Scout Build page](https://build.nvidia.com/meta/llama-4-scout-17b-16e-instruct): Free Endpoint Deprecated / transitioned to partner endpoints.
- [S15 — NVIDIA API Trial Terms](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf): trial-only scope, usage limits, and data-logging clauses.
