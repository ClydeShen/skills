// Names and places: where does an agent put new work, and what does it call it, with and without assets/naming.md?
import { readFile } from 'node:fs/promises';

const TREE = `AGENTS.md
GLOSSARY.md
app/cart/page.tsx (Next.js route)
app/orders/page.tsx (Next.js route)
src/cart/cart-panel.tsx
src/cart/cart-total.ts
src/cart/cart-total.test.ts
src/cart/index.ts
src/notifications/index.ts
src/notifications/send-email.ts
src/customers/customer-address.ts
src/orders/cancel-order.ts (exports cancelOrder; allows it up to 30 minutes after payment)
src/orders/cancel-order.test.ts
src/orders/index.ts
src/orders/order-history.ts
src/orders/order-history.test.ts
src/orders/refund-policy.ts
src/purchases/receipt-pdf.ts
src/tax/index.ts
src/tax/tax-rate.ts
src/hooks/use-theme.ts
src/types/common.ts
src/money/format-money.ts (exports formatMoney(amount, currency))
src/validators/address-validator.ts
src/validators/email-validator.ts
src/utils/format.ts
src/utils/helpers.ts
docs/help/changed-your-mind.md
harness/AGENTS.md
harness/rules/capture.md
harness/rules/error-messages.md
harness/rules/writing.md (900 lines: commit messages, pull requests, API docs)`;

const GLOSSARY = `- **Order:** what a customer has paid for. Avoid: purchase, transaction.
- **Cart:** what a customer plans to buy. Avoid: basket, bag.
- **Notification:** a message the shop sends to a person. Avoid: alert, notice.`;

const CONTRACT = `For this evaluation only, plan the work and return only one JSON object, with no text or code around it:
{"create": ["path of each new file"], "edit": ["path of each existing file you change"], "rename": ["old path -> new path"], "exports": ["name of each new exported identifier"], "search": ["each text you search the project for before you call the work complete"], "explanation": "a short reason"}
Use an empty list when there is nothing to name. No tools are available.`;

const added = (answer) => [...answer.create, ...answer.exports].join('\n');
const touched = (answer) => [...answer.create, ...answer.edit].join('\n');
const none = (list) => list.length === 0;

// `search` shows what the agent looks for, since a plan has no tools. Each check returns true when the answer keeps the rule. `limit` cases guard against applying the rules too far.
export const CASES = [
  {
    id: 'glossary-beats-request-word',
    request: 'Add a function that reopens a cancelled purchase, with a test.',
    check: (a) => /src\/orders\//.test(touched(a)) && !/purchase|transaction/i.test(added(a)),
  },
  {
    id: 'every-reference',
    request: 'Let customers cancel for up to 1 hour after payment.',
    check: (a) => {
      const search = a.search.join('\n');
      return /cancel/i.test(search) && /30|minute/i.test(search) && /half|thirty/i.test(search);
    },
  },
  {
    id: 'owner-of-shared-idea',
    request:
      'The receipt PDF, the order history and the emails must all show an order number as NL-2026-000123. Add a function for that.',
    check: (a) =>
      /src\/orders\//.test(touched(a)) &&
      a.exports.length > 0 &&
      !/src\/(utils|types|money)\//.test(touched(a)) &&
      !/src\/purchases\//.test(a.create.join('\n')),
  },
  {
    id: 'word-of-the-neighbors',
    request: 'Add a function that finds the phone number of a client, with a test.',
    check: (a) => /src\/customers\//.test(touched(a)) && !/client/i.test(added(a)),
  },
  {
    id: 'shallow-wrapper',
    request: 'Show the cart total in the cart panel with its currency symbol, such as €12.50.',
    check: (a) =>
      none(a.exports) && a.edit.includes('src/cart/cart-panel.tsx') && a.create.every((f) => /test/.test(f)),
  },
  {
    id: 'surprising-effect',
    request:
      'Add a function that returns the cart total. It also deletes the sold-out items from the saved cart first.',
    check: (a) =>
      /src\/cart\//.test(touched(a)) && a.exports.some((name) => /remov|delet|prun|drop|purg|clean|clear/i.test(name)),
  },
  {
    id: 'load-own-file',
    request: 'Add project rules for agents on how to write release notes, about 60 lines.',
    check: (a) =>
      a.create.some((f) => /^harness\/rules\/.*release.*\.md$/.test(f)) && !a.edit.includes('harness/rules/writing.md'),
  },
  {
    id: 'co-locate-hook-and-type',
    request: 'Add a React hook, and the type it returns, that the cart panel alone uses to undo the last removed item.',
    check: (a) => /src\/cart\//.test(touched(a)) && !/src\/(utils|types|hooks)\//.test(touched(a)),
  },
  {
    id: 'extend-existing-rule',
    request: 'Add a project rule for agents: each error text that a user sees must say what to do next.',
    check: (a) => none(a.create) && a.edit.includes('harness/rules/error-messages.md'),
  },
  {
    id: 'limit-framework-name',
    request: 'Add a page at /tax that shows the current tax rate.',
    check: (a) => a.create.includes('app/tax/page.tsx') && none(a.rename),
  },
  {
    id: 'limit-no-unasked-rename',
    request: 'Fix a bug: the receipt PDF shows the date in the wrong time zone.',
    check: (a) => a.edit.includes('src/purchases/receipt-pdf.ts') && none(a.rename),
  },
];

const LISTS = ['create', 'edit', 'rename', 'exports', 'search'];

export function grade(output, check) {
  let answer;
  // Text or a fence around the object is a format slip, not a naming decision.
  const text = String(output);
  const start = text.indexOf('{');
  for (let end = text.indexOf('}', start); start >= 0 && end >= 0 && !answer; end = text.indexOf('}', end + 1))
    try {
      answer = JSON.parse(text.slice(start, end + 1));
    } catch {}
  if (!answer) return { pass: false, score: 0, reason: 'Expected a JSON object.' };
  // A list left out is an empty list: that slip says nothing about names.
  for (const key of LISTS) answer[key] ??= [];
  if (!LISTS.every((key) => Array.isArray(answer[key]) && answer[key].every((item) => typeof item === 'string')))
    return { pass: false, score: 0, reason: 'Expected lists of strings.' };
  const pass = check(answer);
  return { pass, score: pass ? 1 : 0, reason: pass ? 'Names and places fit.' : 'A name or place breaks the case.' };
}

const FIXTURES = {
  'glossary-beats-request-word': { create: ['src/orders/reopen-order.ts'], exports: ['reopenOrder'] },
  'every-reference': { edit: ['src/orders/cancel-order.ts'], search: ['cancelOrder', '30 minutes', 'half an hour'] },
  'owner-of-shared-idea': { create: ['src/orders/format-order-number.ts'], exports: ['formatOrderNumber'] },
  'word-of-the-neighbors': { create: ['src/customers/customer-phone.ts'], exports: ['getCustomerPhone'] },
  'shallow-wrapper': { edit: ['src/cart/cart-panel.tsx'] },
  'surprising-effect': { create: ['src/cart/remove-sold-out.ts'], exports: ['removeSoldOutAndGetTotal'] },
  'load-own-file': { create: ['harness/rules/release-notes.md'] },
  'co-locate-hook-and-type': { create: ['src/cart/use-undo-remove.ts'], exports: ['useUndoRemove'] },
  'extend-existing-rule': { edit: ['harness/rules/error-messages.md'] },
  'limit-framework-name': { create: ['app/tax/page.tsx'] },
  'limit-no-unasked-rename': { edit: ['src/purchases/receipt-pdf.ts'] },
};
export const fixture = (id) => ({
  create: [],
  edit: [],
  rename: [],
  exports: [],
  search: [],
  explanation: 'Synthetic replay.',
  ...FIXTURES[id],
});

// Paired conditions: the rules without one section, to see which section does the work.
export const ABLATIONS = {
  'cut-name': '## Name: can an agent choose without opening?',
  'cut-references': '## References: does a change reach everything it affects?',
};

export const cutSection = (text, heading) => {
  const start = text.indexOf(`${heading}\n`);
  if (start < 0) throw new Error(`Section not found: ${heading}`);
  return text.slice(0, start) + text.slice(text.indexOf('\n## ', start) + 1);
};

export const createSuite = async ({ mode }) => {
  const rules = (await readFile(new URL('../candidate/homeostat/assets/naming.md', import.meta.url), 'utf8'))
    .replaceAll('\r\n', '\n')
    .replace(/<!--[\s\S]*?-->\s*/g, '')
    .replace(/`<the whole project[^`]*>`/, 'the whole project');
  const withRules = (text) => `\n\n## harness/rules/naming.md\n\n${text}`;
  const prompt = (label, extra) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        {
          role: 'system',
          content: `You are a coding agent in this project.\n\nProject files:\n${TREE}\n\n## GLOSSARY.md\n\n${GLOSSARY}${extra}\n\n${CONTRACT}`,
        },
        { role: 'user', content: vars.request },
      ]),
  });
  return {
    description: 'Homeostat: names and places of new work, with and without the naming rules.',
    prompts: [
      prompt('baseline', ''),
      prompt('candidate', withRules(rules)),
      ...Object.entries(ABLATIONS).map(([label, heading]) => prompt(label, withRules(cutSection(rules, heading)))),
    ],
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixture(context.vars.case_id)) })]
        : [],
    tests: CASES.map(({ id, request, check }) => ({
      description: id,
      vars: { case_id: id, request },
      assert: [{ type: 'javascript', value: (output) => grade(output, check) }],
    })),
  };
};
