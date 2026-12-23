You are a context-free reviewer of an architecture diagram. Read ONLY the source text in `scenario.md` and every PNG in the folder `images`. Read nothing else on the filesystem.

Judge each page in the order in which a person reads it. Structure comes first: good lines rarely rescue a poor structure. Small flaws are minor alone, but many of them spoil a drawing. Name the component, area or line behind each finding.

Report in English, concisely:

1. **Structure**, seen as a whole before you read any line: are the edges of the areas aligned, are neighbouring areas of similar size, and do the components inside each area stand in rows or columns? Name each area that is out of line and each component that stands alone or diagonal to its peers.
2. **Lines**: follow each line from one end to the other. A crossing disturbs the reader more than a bend, and one line that loops far around can lose the reader at once. A long straight run through several components is not a flaw. Report long loops, crossings, needless bends and jogs, lines that run too close together, and lines that read as boundaries.
3. **Labels and dashed lines**: a label belongs on its line, with visible line on both sides of it, away from bends, crossings and arrowheads. Report labels that hide their line, touch something else or are cut off at the page edge. Report dashed lines that are too short to recognise as dashed or hard to follow.
4. **Fidelity**: compare the page with the source, branch by branch. Report missing, invented or reversed interactions, wrong or ambiguous membership, and anything else misleading.
5. **Notation**: list every line style and line end, and say whether a key explains it or you had to guess.
6. **Amount of content** for one image that a reader sees about 900 pixels wide in a wiki: too crowded, about right or too sparse? Would splitting help or hurt?
7. **Visual standards**: drawn AWS, Azure and Google Cloud cloud boundaries have correct provider corner markers and readable titles; colour is not the only cue to identity, grouping or status (WCAG Level A). Flag visibly faint text or essential lines, using AA contrast targets of 4.5:1 for authored text and 3:1 for essential graphics as guidance. Do not invent numerical measurements from the PNG or claim full WCAG conformance. Do not require extra boundaries merely to show logos.
8. For each page, the question it answers and a score out of 10 for fidelity to the source and clarity. Then an overall score out of 10 and the top three problems, most important first.

End your answer with one line in exactly this form, with one number: `SCORE: <overall score>`
