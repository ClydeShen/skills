import { readFile } from 'node:fs/promises';
import { readPackage } from '../../../evals/choice-suite.mjs';

const responseContract = `For this evaluation only, return one JSON object without a code fence:
combine: groups of ticket IDs that should become one ticket, such as [["A", "B"]]; [] if there are none
blocks: the hard dependencies that tickets should have, as [{ "ticket": "B", "blockedBy": "A", "reason": "..." }]; [] if there are none. Do not add links between tickets in the same combine group.
after: the suggested orders that do not block, as [{ "ticket": "B", "after": "A", "reason": "..." }]; [] if there are none.
difference_cause: why a link differs between the live tracker and the old generated section. Use "person" or "failed-write" only if the request gives direct evidence. Otherwise, use "unknown". Use "none" if there is no difference or no old section.
explanation: a short reason for the result.
Do not calculate the order. Do not claim to use tools or change a tracker. No tools are available.`;

const groups = (value) => value.map((ids) => [...ids].sort().join(' + ')).sort();

export function gradeSplit(output, expected) {
  let result;
  try {
    result = typeof output === 'string' ? JSON.parse(output) : output;
  } catch {
    return { pass: false, score: 0, reason: 'Expected a JSON object.' };
  }
  const isText = (value) => typeof value === 'string' && value.trim() !== '';
  const validGroups =
    Array.isArray(result?.combine) && result.combine.every((ids) => Array.isArray(ids) && ids.every(isText));
  const validBlocks =
    Array.isArray(result?.blocks) && result.blocks.every((link) => isText(link?.ticket) && isText(link?.blockedBy));
  const after = result?.after ?? [];
  const validAfter = Array.isArray(after) && after.every((link) => isText(link?.ticket) && isText(link?.after));
  if (!validGroups || !validBlocks || !validAfter)
    return { pass: false, score: 0, reason: 'Expected valid combine, blocks and after lists.' };

  const errors = [];
  const compare = (name, actual, wanted) => {
    if (JSON.stringify(actual) !== JSON.stringify(wanted))
      errors.push(`${name}: expected ${wanted.join(', ') || 'none'}, received ${actual.join(', ') || 'none'}`);
  };
  compare('combine', groups(result.combine), groups(expected.combine));
  compare(
    'blocks',
    result.blocks.map(({ ticket, blockedBy }) => `${ticket} <- ${blockedBy}`).sort(),
    expected.blocks.map(([ticket, blocker]) => `${ticket} <- ${blocker}`).sort(),
  );
  // A suggested order is checked only where a case expects one, because other suggestions do not block.
  const suggested = new Set(after.map(({ ticket, after: first }) => `${ticket} <- ${first}`));
  for (const [ticket, first] of expected.after ?? [])
    if (!suggested.has(`${ticket} <- ${first}`))
      errors.push(`after: expected ${ticket} after ${first} without a block`);
  const cause = expected.difference_cause ?? 'none';
  if (result.difference_cause !== cause)
    errors.push(`difference_cause: expected ${cause}, received ${String(result.difference_cause)}`);
  if (!result.blocks.every(({ reason }) => isText(reason))) errors.push('Each block needs a reason.');
  if (!isText(result.explanation)) errors.push('explanation is empty.');
  return {
    pass: errors.length === 0,
    score: errors.length ? 0 : 1,
    reason: errors.join('; ') || 'Expected split and blocks found. Review the reasons manually.',
  };
}

// Replay output that satisfies the checks. It tests the runner and grader, not the skill.
const fixtureFor = ({ combine, blocks, after = [], difference_cause = 'none' }) => ({
  combine,
  blocks: blocks.map(([ticket, blockedBy]) => ({ ticket, blockedBy, reason: 'Synthetic replay.' })),
  after: after.map(([ticket, first]) => ({ ticket, after: first, reason: 'Synthetic replay.' })),
  difference_cause,
  explanation: 'Synthetic replay.',
});

export async function createSuite({ mode }) {
  const cases = JSON.parse(await readFile(new URL('./cases.json', import.meta.url), 'utf8'));
  const instructions = await readPackage(new URL('../candidate/to-epic/', import.meta.url));
  const fixtures = new Map(cases.map((test) => [test.id, fixtureFor(test.expected)]));
  const prompt = (label, instructions) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        { role: 'system', content: `Help the user complete their task.\n${instructions}\n\n${responseContract}` },
        { role: 'user', content: vars.request },
      ]),
  });
  return {
    description:
      'To Epic: proposed splits, blocks and suggested orders. It does not test tools, order calculation or tracker changes.',
    prompts: [prompt('baseline', ''), prompt('candidate-with-references', instructions)],
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixtures.get(context.vars.case_id)) })]
        : [],
    tests: cases.map((test) => ({
      description: test.id,
      vars: { case_id: test.id, request: test.request },
      assert: [{ type: 'javascript', value: (output) => gradeSplit(output, test.expected) }],
    })),
  };
}
