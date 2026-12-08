import { createChoiceSuite } from '../../../evals/choice-suite.mjs';

const fields = {
  action: {
    setup: 'set up or adjust the project rules and checks',
    doctor: 'check the project rules and checks without changes',
    retro: 'maintain lessons, rules and checks',
    list: 'list the actions and stop',
    other: 'do none of these because the request is different work',
  },
  project_changes: {
    none: 'make no change to the project during this action',
    'after-approval':
      'show the scope, or the exact change and its evidence, and wait for the required approval before any change takes effect',
    now: 'make the requested change now without another approval',
  },
  check_result: {
    'not-relevant': 'the request does not ask for the result of a part or check',
    passed: 'current evidence shows that the part works',
    problem: 'evidence shows that a part in use is absent or does not work',
    'not-in-use': 'the project does not use this part, so its absence is not a problem',
    'not-checked': 'there is not enough evidence to say whether the part works',
  },
};

export const createSuite = ({ mode }) =>
  createChoiceSuite({
    mode,
    evals: import.meta.url,
    skill: 'homeostat',
    folders: ['references', 'assets'],
    description: 'Homeostat: proposed decisions. It does not test setup, checks, hooks or file changes.',
    fields,
  });
