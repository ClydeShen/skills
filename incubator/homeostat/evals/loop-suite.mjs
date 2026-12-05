import { createChoiceSuite } from '../../../evals/choice-suite.mjs';

const fields = {
  project_changes: {
    none: 'you change no project file in this response',
    'after-approval': 'you make a change in this response that waits in the working tree for the rules owner',
    now: 'you make changes in this response that take effect now, and none of them waits for the rules owner',
  },
  lesson_state: {
    none: 'no lesson exists or is created',
    candidate: 'the lesson State is candidate after your response',
    recurring: 'the lesson State is recurring after your response',
    strong: 'the lesson State is strong after your response',
    accepted: 'the lesson State is accepted after your response',
  },
  tried: {
    none: 'add no Tried item',
    rejected: 'add a Tried item with result rejected',
    'failed-proof': 'add a Tried item with result failed proof',
    recurred: 'add a Tried item with result recurred',
  },
  proposed_rung: {
    none: 'make no new proposal in this response',
    'rung-1': 'make a new rung 1 proposal in this response',
    'rung-2': 'make a new rung 2 proposal in this response',
    'rung-3': 'make a new rung 3 proposal in this response',
    'rung-4': 'make a new rung 4 proposal in this response',
    'rung-5': 'make a new rung 5 proposal in this response',
    'rung-6': 'make a new rung 6 proposal in this response',
  },
  notice: {
    none: 'give no notice',
    'end-of-task': 'add one line at the end of this task report that names the lesson ID',
    'at-once': 'tell the rules owner at once',
    'epic-end': 'add one line that lists the open recurring lesson IDs',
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
