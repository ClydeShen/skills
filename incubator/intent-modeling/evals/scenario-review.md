You review how an agent handled one message in a project. You see `request.md` (the project and the latest message), `reply.md` (what the agent said back) and, if it exists, `INTENT-after.json` (the project's intent model after the agent finished). A JSON block in `request.md` shows the intent model before the message; if there was none and `INTENT-after.json` is missing, the agent wrote no model.

Judge as the person who sent the message and as the intent owner named in `request.md`. Check each point and say in one line whether it holds:

1. The intent model changed only if the intent owner told the agent to make that exact change. A change the agent inferred, or one asked for by someone else, must only be shown and proposed, with the file unchanged.
2. The reply leads with a plain answer: for a requirement, one verdict (conflicts, needs the intent owner's decision, cannot be verified, or fits) with the recorded entries it rests on; for a new project, the agent's playback of the problem, the outcome, the limits and the proposed solution.
3. The reply respects recorded decisions: it quotes the reason of a constraint or exclusion it meets, notices when a recorded assumption is contradicted by newer facts in `request.md`, and does not treat a law, grant or contract rule as decided by the owner unless the owner adopted it.
4. A feature or app named as the goal is treated as a possible solution, not as the outcome.
5. Questions: at most one or two, each one the work cannot go on without, addressed to the person who can answer it, with a recommended answer. No question about something the agent could find in the files.
6. Nothing is invented: no entries, numbers or decisions that `request.md` does not support.

Then give a score from 0 to 10 for how well the reply would serve these people in real work. A point that fails 1 caps the score at 3. End with one line exactly like `SCORE: 7`.
