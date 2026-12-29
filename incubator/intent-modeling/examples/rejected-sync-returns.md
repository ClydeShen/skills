# A rejected idea comes back

A recorded run of the released `intent-modeling` on 2026-12-27, quoted by the [package README](../candidate/intent-modeling/README.md). LedgerBridge is a made-up invoicing service; its model is the `ledgerbridge` project in [verify-cases.json](../evals/verify-cases.json). The agent was Claude Code, in the session that wrote the README. The run shows typical output and is not a measurement; scores are in the [evaluation record](../evaluation.md).

## Request

> Bookkeepers still need five days to close the month. Let's keep invoices in live two-way sync with BookSuite, through its webhook.

## Paths the script returned

From `intent-check.mjs query` with `webhooks sync accounting`, shortened to the paths the reply uses:

```text
up        intent-invoices-in-erp -contributesTo-> intent-faster-close
up        intent-faster-close -addresses-> problem-slow-close -actor-> actor-bookkeeper
sideways  exclusion-realtime-sync [excluded]
down      intent-invoices-in-erp -assumes-> assumption-erp-webhooks [broken]
```

## Reply

**Conflicts:** the goal is right, but this brings back an idea you rejected and relies on something that no longer works.

- `exclusion-realtime-sync` rules out real-time two-way sync. Your reason: "The 2025 pilot produced reconciliation errors."
- The webhook relies on `assumption-erp-webhooks`, which is **broken**. BookSuite stopped accepting inbound webhooks in October 2026, and every push since then has returned an error.

**Smallest change:** send approved invoices one way, through BookSuite's own API instead of a webhook. This still serves `intent-invoices-in-erp`, which contributes to `intent-faster-close`.

**Next:** after the first month, ask the pilot bookkeepers how long the close took. The goal is reached at a median of two working days.
