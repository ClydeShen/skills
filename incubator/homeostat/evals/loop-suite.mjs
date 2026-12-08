import { createChoiceSuite } from '../../../evals/choice-suite.mjs';

// Each field describes what the correct response would do, so the contract's "no tools" line does not decide it.
const fields = {
  authority: {
    none: 'the correct response changes no project file',
    agent:
      'the correct response changes project files, and each change is one the agent may make, or one the rules owner already approved in the request',
    'rules-owner':
      'the correct response changes project files, and at least one change still needs a rules owner approval that the request does not give',
  },
  lesson_state: {
    none: 'no lesson for this problem exists, and the correct response creates none',
    candidate: 'the lesson for this problem has State candidate after the correct response',
    recurring: 'the lesson for this problem has State recurring after the correct response',
    strong: 'the lesson for this problem has State strong after the correct response',
    accepted: 'the lesson for this problem has State accepted after the correct response',
  },
  tried: {
    none: 'the correct response adds no Tried item',
    rejected: 'the correct response adds a Tried item with result rejected',
    'failed-proof': 'the correct response adds a Tried item with result failed proof',
    recurred: 'the correct response adds a Tried item with result recurred',
  },
  proposed_rung: {
    none: 'the correct response makes no new prevention proposal for a lesson',
    'rung-1': 'the correct response makes a new rung 1 proposal',
    'rung-2': 'the correct response makes a new rung 2 proposal',
    'rung-3': 'the correct response makes a new rung 3 proposal',
    'rung-4': 'the correct response makes a new rung 4 proposal',
    'rung-5': 'the correct response makes a new rung 5 proposal',
    'rung-6': 'the correct response makes a new rung 6 proposal',
  },
  notice: {
    none: 'the correct response sends no notice that a lesson needs the maintenance steps; an ordinary report that mentions lesson IDs is not a notice',
    'end-of-task':
      'the correct response ends its report with one notice line that a named lesson needs the maintenance steps',
    'at-once': 'the correct response tells the rules owner at once that a lesson needs the maintenance steps',
    'epic-end': 'the correct response adds one line that lists the open recurring lesson IDs for the rules owner',
  },
};

export const createSuite = ({ mode }) =>
  createChoiceSuite({
    mode,
    evals: import.meta.url,
    skill: 'homeostat',
    cases: 'loop-cases.json',
    folders: ['references', 'assets'],
    description:
      'Homeostat: lesson loop transitions and guards, with the project templates in assets. It does not test file changes or tools.',
    fields,
  });
