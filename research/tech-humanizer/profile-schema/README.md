# Profile Schema Research

Notes on evolving `tech-humanizer`'s personal and project writing profiles from surface-rule storage (`v2`) to a `concept + fact` schema (`v3` user / `v2` project) that separates transferable reasoning and intent from context-locked surface habits.

## Notes

- [0001-concept-fact-profile-schema-design.md](0001-concept-fact-profile-schema-design.md) — `concept + fact` data model, synthesis of voice/profile designs from `humanizer-skill`, `sepia`, and `avoid-ai-writing`, precedence and promotion rules, and deterministic `v2` -> `v3` migration mapping.
- [0002-concept-fact-ablation-eval-findings.md](0002-concept-fact-ablation-eval-findings.md) — Live NVIDIA ablation findings (`v3-concept-fact` `3/14` vs. `v2-current` `10/14`, `signTestP = 0.01563`), decomposition of schema-template vs. deterministic-check causes, and contract simplification recommendations.

## Related Artifacts

- [user-profile-v3.schema.json](../../../incubator/tech-humanizer/evals/schemas/user-profile-v3.schema.json) — Draft 2020-12 JSON Schema for the `v3` user profile.
- [project-profile-v3.schema.json](../../../incubator/tech-humanizer/evals/schemas/project-profile-v3.schema.json) — Draft 2020-12 JSON Schema for the `v2` project profile.
- [profile-schema.mjs](../../../incubator/tech-humanizer/evals/profile-schema.mjs) — `Ajv2020` validator, `v2` -> `v3` migration helpers, prompt summary builder, and ablation grader.
- [profile-ablation-suite.mjs](../../../incubator/tech-humanizer/evals/profile-ablation-suite.mjs) — Prompt-isolated 14-case ablation suite comparing `v3-concept-fact`, `v2-current`, and `no-profile`.
