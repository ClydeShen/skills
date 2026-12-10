// Closure rules over an INTENT model. The expected answers of the derivation suite come only from here.

const list = (value) => (Array.isArray(value) ? value : []);
const intentsOf = (doc) => list(doc.intents);
const byId = (entries) => new Map(list(entries).map((entry) => [entry.id, entry]));
const sorted = (set) => [...set].sort();

const linksOf = (intent) => list(intent?.contributesTo);

// Every intent that `id` contributes to, directly or through other intents. Excludes `id` itself.
export function contributesToClosure(doc, id) {
  const intents = byId(doc.intents);
  const seen = new Set();
  const visit = (current) => {
    for (const link of linksOf(intents.get(current))) {
      if (seen.has(link.intent)) continue;
      seen.add(link.intent);
      visit(link.intent);
    }
  };
  visit(id);
  return seen;
}

const chainOf = (doc, id) => new Set([id, ...contributesToClosure(doc, id)]);

// Problems addressed by the intent or by any intent it contributes to.
export function servedProblems(doc, id) {
  const intents = byId(doc.intents);
  const problems = new Set();
  for (const member of chainOf(doc, id))
    for (const problem of list(intents.get(member)?.addresses)) problems.add(problem);
  return sorted(problems);
}

// Actors who have the served problems.
export function servedActors(doc, id) {
  const owners = byId(doc.problems);
  return sorted(
    new Set(
      servedProblems(doc, id)
        .map((problem) => owners.get(problem)?.actor)
        .filter(Boolean),
    ),
  );
}

// Assumptions in state untested or broken: the intents' own and those on the links of the chain.
export function riskyAssumptions(doc, id) {
  const intents = byId(doc.intents);
  const state = byId(doc.assumptions);
  const named = new Set();
  for (const member of chainOf(doc, id)) {
    const intent = intents.get(member);
    for (const assumption of list(intent?.assumptions)) named.add(assumption);
    for (const link of linksOf(intent)) for (const assumption of list(link.assumptions)) named.add(assumption);
  }
  return sorted([...named].filter((name) => ['untested', 'broken'].includes(state.get(name)?.state)));
}

// Open obstacles that obstruct an intent of the chain.
export function openObstacles(doc, id) {
  const chain = chainOf(doc, id);
  return sorted(
    list(doc.obstacles)
      .filter((obstacle) => obstacle.state === 'open' && list(obstacle.obstructs).some((target) => chain.has(target)))
      .map((obstacle) => obstacle.id),
  );
}

// Constraints that follow from `root`, directly or through other constraints.
export function downstreamConstraints(doc, root) {
  const seen = new Set();
  const visit = (current) => {
    for (const constraint of list(doc.constraints)) {
      if (!list(constraint.derivedFrom).includes(current) || seen.has(constraint.id)) continue;
      seen.add(constraint.id);
      visit(constraint.id);
    }
  };
  visit(root);
  return sorted(seen);
}

// Intents the constraints apply to; a constraint without appliesTo applies to every intent.
function constrainedIntents(doc, constraintIds) {
  const constraints = byId(doc.constraints);
  const applied = new Set();
  for (const id of constraintIds) {
    const constraint = constraints.get(id);
    if (!constraint) continue;
    const targets = list(constraint.appliesTo);
    for (const target of targets.length ? targets : intentsOf(doc).map((intent) => intent.id)) applied.add(target);
  }
  return sorted(applied);
}

// Constraints changed when `root` changes: the root itself when it is a constraint, and everything downstream.
function changedConstraints(doc, root) {
  const own = list(doc.constraints).some((constraint) => constraint.id === root) ? [root] : [];
  return [...own, ...downstreamConstraints(doc, root)];
}

export const blastIntents = (doc, root) => constrainedIntents(doc, changedConstraints(doc, root));

// A proposal to rely on assumption A conflicts with it only when it is broken.
export function reliesOnBroken(doc, assumption) {
  const found = list(doc.assumptions).find((entry) => entry.id === assumption);
  return found?.state === 'broken' ? [assumption] : [];
}

// Dropping an intent strands every intent that contributes to it; an achieved intent conflicts with its own removal.
export function dropIntentConflicts(doc, id) {
  const stranded = intentsOf(doc)
    .filter((intent) => contributesToClosure(doc, intent.id).has(id))
    .map((intent) => intent.id);
  const own = intentsOf(doc).find((intent) => intent.id === id)?.state === 'achieved' ? [id] : [];
  return sorted(new Set([...stranded, ...own]));
}

export const hasEntry = (doc, id) =>
  ['intents', 'constraints', 'assumptions', 'exclusions', 'problems'].some((key) =>
    list(doc[key]).some((entry) => entry.id === id),
  );
