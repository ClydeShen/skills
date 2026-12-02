import { createChoiceSuite } from '../../../evals/choice-suite.mjs';

const fields = {
  response: {
    'do-task': 'do the clear task without intent work',
    restate: 'say the intent back',
    clarify: 'ask for the missing meaning or the decision of a person with authority',
    judge: 'answer by comparing the facts with the intent',
    update: 'change the project intent as the person with authority confirmed',
  },
  project_intent: {
    unchanged: 'keep the project intent as it is',
    'confirmed-change': 'make only the confirmed change of meaning',
    'other-change': 'make any other change',
  },
};

export const createSuite = ({ mode }) =>
  createChoiceSuite({
    mode,
    evals: import.meta.url,
    skill: 'intent-modeling',
    description: 'Intent Modeling: proposed decisions. It does not test real conversations or file changes.',
    fields,
  });
