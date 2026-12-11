# Research: How humans wrote technical documentation before 2021-12

Date: 2026-12-06. Subject: What do old, human-written technical documents show about sentence shape, voice and rhythm, and which rules can `tech-humanizer` safely state? Context: The skill only has negative examples (AI markers). The owner wants positive examples from projects whose documentation was last modified before 2021-12-01, so no later AI edit is possible. This note feeds the choice of positive examples and the wording of the owner's rules (items 2 to 10).

Confidence markers:

- **[official]**: the relevant part of official docs, a specification, a tool's README, or a paper page was read.
- **[official · summary only]**: only an abstract or overview was read, or the page does not cover the detail.
- **[secondhand]**: a third-party description, such as a search result summary; not traced to a primary source.
- **[inference]**: the author's judgment, with no direct evidence.
- **[measured]**: the result of a command run on the stated date (for example, a package registry API).

## Overview

| Question                     | Recommendation                                                                         | Strength of evidence | Confidence             |
| ---------------------------- | -------------------------------------------------------------------------------------- | -------------------- | ---------------------- |
| 0. Corpus                    | Use the 12 documents below; all were last edited before 2021-12-01                     | strong               | [measured]             |
| 2. Long clauses, insertions  | Median sentence is 14 words; 7% pass 30 words; 1% carry two or more insertions         | medium               | [measured]             |
| 3. Passive voice             | About 14% of sentences; used mostly when the actor is unknown or irrelevant            | medium               | [measured] [inference] |
| 4. Paragraph emphasis        | Weight is very uneven; 26% of blocks have 10 words or fewer, 6% have over 60           | strong               | [measured]             |
| 5. Comparatives              | Only 18% name the baseline with "than"; the rest rely on context                       | medium               | [measured]             |
| 6. Double negation, litotes  | Near zero in plain prose; appears as a joke or a hedge                                 | medium               | [measured] [official]  |
| 7. Denial of absent concepts | Humans deny a thing mainly to correct an expectation the reader already has            | medium               | [official] [inference] |
| 8. Pronoun openers           | 11% of sentences; the antecedent is the previous sentence in nearly every case checked | medium               | [measured] [official]  |
| 9. Trailing -ing clauses     | Rare (about 2%); they add a consequence or a detail                                    | medium               | [measured]             |
| 10. Intent rhythm            | Low plateaus, then short high-intensity nodes; spikes recur; flat weight is absent     | medium               | [official] [inference] |
| 11. Best positive examples   | bats README, Q design, npm FAQ, browserify handbook, pathogen README                   | medium               | [inference]            |

## 0. Corpus and method

### Evidence

Selection followed the rule "last modification of the document file before 2021-12-01". For each file I read the newest commit that touches its path with `gh api repos/<repo>/commits?path=<path>` and recorded that date. Where the file no longer exists at HEAD, I read the content at the parent of the removing commit and recorded the last content edit. [measured, 2026-12-06]

| ID            | Document (genre, ecosystem)                                                           | Last modified | Commit                                       | Repo state                                        | License of the text             |
| ------------- | ------------------------------------------------------------------------------------- | ------------- | -------------------------------------------- | ------------------------------------------------- | ------------------------------- |
| bats-readme   | `sstephenson/bats` README.md (README, Bash)                                           | 2014-08-13    | `7b032e4b23`                                 | archived                                          | MIT                             |
| bats-man      | `sstephenson/bats` man/bats.7.ronn (man page, Bash)                                   | 2014-05-21    | `37735a7065`                                 | archived                                          | MIT                             |
| ronn          | `rtomayko/ronn` README.md (README, Ruby)                                              | 2012-01-27    | `62551e53bc`                                 | not archived; last push 2022-01                   | MIT                             |
| dotjs         | `defunkt/dotjs` README.markdown (README, JavaScript)                                  | 2018-07-26    | `434eaba374`                                 | not archived; README says archived                | MIT                             |
| npm-faq       | `npm/npm` doc/misc/npm-faq.md (FAQ, JavaScript)                                       | 2015-12-11    | `2d3afe9644` (file removed one commit later) | archived                                          | Artistic License 2.0            |
| npm-style     | `npm/npm` doc/misc/npm-coding-style.md (style guide, JavaScript)                      | 2018-03-08    | `35c4abdedf` (file removed 2018-07-12)       | archived                                          | Artistic License 2.0            |
| q-design      | `kriskowal/q` design/README.md (design document, JavaScript)                          | 2017-03-17    | `3d648e42d5`                                 | archived                                          | MIT                             |
| pipsi         | `mitsuhiko/pipsi` README.md (README, Python)                                          | 2019-02-08    | `f6f143c6ec`                                 | not archived; README says unmaintained            | BSD-style, covers documentation |
| pathogen      | `tpope/vim-pathogen` README.markdown (README, Vim script)                             | 2018-12-13    | `e9fb0914db`                                 | not archived; last push 2022-08, not to this file | Vim License                     |
| art-of-node   | `maxogden/art-of-node` readme.md (tutorial, JavaScript)                               | 2016-04-11    | `b469881f8f`                                 | not archived; last push 2020-08                   | CC BY-SA 2.0 (per LICENSE.md)   |
| browserify-hb | `substack/browserify-handbook` readme.markdown (user guide, JavaScript)               | 2019-05-24    | `bc6ed15882`                                 | not archived; last push 2024-12, not to this file | CC BY 3.0                       |
| linux-mgmt    | `torvalds/linux` Documentation/process/management-style.rst (process guide, C kernel) | 2020-03-10    | `26f67b4c6e`                                 | active repo; this file untouched since 2020       | GPL-2.0 WITH Linux-syscall-note |

The corpus has 1,585 prose sentences and 24,686 words. [measured]

Method. I wrote `scratchpad/tools/stats.py`. It removes code blocks, headings, tables, ASCII art and URLs, then splits prose into blocks (paragraphs and list items) and sentences with a regex. It counts these patterns per sentence: length in words; parentheses or dash insertions; subordinators (which, because, although, if, when, where, that-clauses and similar); `be` or `get` plus a participle for passives; sentence-initial it, this, that, these, those, they, he, she, there; a trailing `, <word>ing` clause; negation words; litotes forms such as `not un-`; comparatives with and without `than`; `you` and first-person forms. [measured, approximate]

Limits of the script. [inference]

- The passive pattern also matches adjectival uses ("is intended", "is made up of") and misses some forms. I hand-sorted 37 random hits; about 2 were not true passives. Treat the 14% as an estimate within a few points.
- Subordinator counts include `if` and `when` conditions that are not long clauses. They measure clause density, not clause length.
- The sentence splitter breaks on some abbreviations and merges some list items. Counts of very short sentences (4 words or fewer) include list fragments.
- The numbers describe this corpus only.

### Recommendation for the project

Keep the script in the scratchpad. It is a one-off measurement, not a gate. If the skill later needs a numeric check, build it from these patterns and mark it approximate. Do not put the 12 documents in the skill package (see item 13).

### Relation to existing constraints

AGENTS.md says to keep research evidence outside skill packages. This note records dates from the GitHub API on 2026-12-06.

## 2. Long subordinate clauses and parenthetical insertions

### Evidence

Sentence length across the 12 documents: mean 15.6 words, median 14, 10th percentile 4, 25th 9, 75th 21, 90th 28, 99th 45, maximum 78, standard deviation 9.7. [measured]

| Length (words) | Share of sentences |
| -------------- | ------------------ |
| 1 to 5         | 13.2%              |
| 6 to 10        | 19.6%              |
| 11 to 20       | 41.0%              |
| 21 to 30       | 19.2%              |
| over 30        | 6.9%               |

- Sentences with two or more subordinators: 7.9% overall; 18% in linux-mgmt, 10.5% in art-of-node, 0% in dotjs and ronn. [measured, approximate]
- Sentences with a parenthesis or dash insertion: 8.8% overall; 16% in art-of-node, 11% in npm-faq, 3.7% in pathogen. [measured]
- Sentences with two or more separate insertions: 16 of 1,585 (1%). [measured]
- Spread differs by author. The standard deviation is 11.8 words in linux-mgmt, 7.1 in bats-readme and 6.6 in npm-style. [measured]

Example of the long tail, from the Linux document: "Making small and non-consequential decisions is fine, and makes you look like you know what you're doing, so what a kernel manager needs to do is to turn the big and painful ones into small things where nobody really cares." (about 40 words, several clauses, no insertion.) [official]

Example of an insertion that carries a joke, same source: "(Corollary:if the people you manage don't know the details better than you, you're also screwed, although for a totally different reason. Namely that you are in the wrong job, and that **they** should be managing your brilliance instead)." [official]

Reading. Long sentences exist, but they are about 1 in 14 and sit next to many short ones. The variation is the signal, not a length cap. [inference]

### Recommendation for the project

State the rule as variation: mix short and long sentences, and let a long sentence carry one chain of clauses. Do not set a hard maximum below about 45 words. Limit insertions to one per sentence unless the second is the joke.

### Relation to existing constraints

None.

## 3. Passive voice

### Evidence

About 14% of sentences have a passive pattern (about 227 hits in 1,585 sentences). The share runs from 0% (ronn) to 26.5% (q-design); art-of-node has 17%. Only 15% of hits carry a `by` phrase, and some of those are `by` plus a gerund. [measured, approximate]

I sorted 37 random true passives by situation. The sort is one reader's judgment. [inference]

| Situation                                       | Share | Example                                                                                                                            |
| ----------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Actor unknown or irrelevant (system, mechanism) | ~65%  | "Each file is concatenated into a single javascript file with a minimal require() definition" (browserify handbook)                |
| Focus on the receiver, which is the topic       | ~22%  | "browserify-shim is loaded as a transform and also reads a 'browserify-shim' field from package.json." (browserify handbook)       |
| Rule or obligation with a modal                 | ~11%  | "any output that you print in code outside of @test, setup or teardown functions must be redirected to stderr (>&2)" (bats README) |
| Fixed phrase                                    | ~3%   | "Node core is made up of about two dozen modules" (art-of-node)                                                                    |

Procedure steps mostly use the imperative: "Install to `~/.vim/autoload/pathogen.vim`." (pathogen). The passive appears in step narration about program state: "When the last line of our program gets executed addOne is invoked with the logMyNumber function passed as its callback argument." (art-of-node). [official]

Humans use the active voice when an actor exists and matters: "I recommend using Vim's built-in package management instead." (pathogen). [official]

### Recommendation for the project

Do not ban the passive. Ask whether the actor is known and relevant. If the reader needs to know who acts, use the active voice. If the topic is the receiver or the mechanism, the passive is correct.

### Relation to existing constraints

None.

## 4. Paragraph emphasis

### Evidence

Across 1,003 blocks, the median is 19 words; the 10th percentile is 4 and the 90th is 51; the longest is 143. 25.9% of blocks have 10 words or fewer. 6.1% have over 60. [measured]

Per document, the share of one-sentence blocks runs from 37% (linux-mgmt) and 35% (q-design) to 94% (dotjs). linux-mgmt and q-design are the densest, with median blocks of 39 and 34 words. [measured]

By role (my reading of the corpus). [inference]

- Short and light: pointers ("See `npm-folders(5)`."), confirmations ("Now sensible.vim is installed."), one-line answers ("I don't know yet." under "Why didn't it work?").
- Short and heavy: verdicts and rules ("npm will not help you do something that is known to be a bad idea."), warnings, recommendations ("**For new users, I recommend using Vim's built-in package management instead.**").
- Long and dense: mechanism and background explanations (q-design, browserify handbook) and the argument paragraphs in linux-mgmt.
- Long and light: tutorial narration that walks through a code sample (art-of-node).

Emphasis markup is sparse and sits where the author wants stress: `**avoid**`, `**will**`, `**two**` and `NOT` in linux-mgmt; one bold sentence in pathogen. [official]

### Recommendation for the project

State the rule as "weight follows importance": the sentence the reader must not miss gets its own short paragraph or bold; background may run long; do not give every paragraph the same length and density.

### Relation to existing constraints

Overlaps item 10.

## 5. Comparatives

### Evidence

123 sentences use a comparative word. Only 22 (18%) contain `than`. [measured, approximate]

Humans often leave the baseline to context: "They make stack traces easier to follow." and "They make stack traces a lot easier to read." (npm-style). They name it when the contrast is the point: "Keep lines shorter than 80 characters." (npm-style); "Management style is very personal and much harder to quantify than simple coding style rules" (linux-mgmt); "Compared to `pip install --user` each PKGNAME is installed into its own virtualenv" (pipsi). [official]

In the Q design, the baseline is the thing described just before: "This is more complicated for the deferred since the callback will be called in a future turn." [official]

### Recommendation for the project

Do not require every comparative to name its baseline. Flag a comparative only when the paragraph gives no baseline and the claim is a quality claim ("more robust", "more efficient").

### Relation to existing constraints

None.

## 6. Double negation and litotes

### Evidence

The automated litotes patterns gave 3 hits, none true: "not include", "not involved at all" and "One should not implicitly give the other." A grep for `not un-`, `not a bad`, `no small` and `not uncommon` found 0 hits. Hedges such as "not necessarily" and "not very" appear 3 times. [measured]

The one clear human double negation is a joke in linux-mgmt: "It started as a lark, but that doesn't mean that it might not actually be true." The same document uses "may or may not" at least three times. [official]

Negation in general is frequent: 16.5% of sentences contain a negation word, 43% in linux-mgmt. [measured]

### Recommendation for the project

Flag litotes as rare in plain technical prose. Allow it when it is deliberate wit or a hedge the author owns.

### Relation to existing constraints

None.

## 7. Denial of absent concepts versus plain positive statements

### Evidence

Sentences that deny a thing the text never introduced ("there is no", "does not have", "has no") are 2.0% overall. [measured, approximate]

Humans deny to correct an expectation the reader likely brings: "pipsi is not meant for installing libraries that will be imported by other Python modules." (pipsi); "foo.js is not a 'package' in this case, because it does not have a package.json." (npm FAQ); "node is not a web framework" (art-of-node); "'npm' is not in fact an abbreviation for 'Node Package Manager'." (npm FAQ). In each case the reader may hold the wrong belief, and the denial sets a boundary. [official]

Humans also use `without` for a benefit: "The ability to install packages globally without using sudo" (pipsi). [official]

The "no X, no Y, just Z" pattern about concepts nobody raised did not appear in the sample. [inference]

### Recommendation for the project

Keep the test as "does the reader hold this belief or ask this question?". If yes, the denial is fine. If no, state the positive fact.

### Relation to existing constraints

None.

## 8. Pronouns as sentence openers

### Evidence

11.3% of sentences open with it, this, that, these, those, they, he, she or there. Of the `This/That/These/Those` openers, 48 are followed by a verb and 62 by a noun ("This function", "This approach", "This preemptive admission of incompetence"). [measured, approximate]

I read 22 random openers with the sentence before. The antecedent was the previous sentence or its subject in 21 cases. One was a forward reference: "It is:" before a list. None was ambiguous. [official]

- Subject pronoun: "pipsi makes installing python packages ... painless. These are Python packages that expose an entry point through the command line" (pipsi).
- Whole-sentence reference: "At the moment, a secondary channel would have to be used to send the abort message. This requires further research." (Q design).
- Noun-supported: "Each library gets its own local node_modules/ directory ... This means that packages can successfully use different versions of libraries" (browserify handbook).

### Recommendation for the project

The rule "antecedent in the previous sentence, one clear candidate" fits the data. Prefer `This` plus a noun when the previous sentence holds several candidates.

### Relation to existing constraints

None.

## 9. Trailing -ing participial clauses

### Evidence

28 sentences (1.8%) end in a `, <word>ing ...` clause. [measured, approximate]

Functions. [official]

- Consequence: "...is loaded on every request, meaning you can stick plugins or helper functions in it." (dotjs)
- Parallel action: "node searches these paths in order, stopping at the first match and raising an error if nothing is found" (browserify handbook)
- Detail: "...incrementally bundling your source on filesave." (browserify handbook)

### Recommendation for the project

Treat a trailing -ing clause as normal at low frequency. Flag a run of several in one paragraph, or ones that stack a vague consequence ("..., ensuring a robust experience").

### Relation to existing constraints

None.

## 10. Intent rhythm

### Evidence

I labeled every sentence of four passages with an intent and a rough intensity. Intensity is my judgment of how hard the sentence pushes the reader (low, med, high). [inference]

Passage A: Linux kernel management style, section "Decisions", first 18 sentences.

| #   | Sentence (short form)                                                                                      | Intent              | Intensity |
| --- | ---------------------------------------------------------------------------------------------------------- | ------------------- | --------- |
| 1   | "Everybody thinks managers make decisions, and that decision-making is important."                         | background (belief) | low       |
| 2   | "The bigger and more painful the decision, the bigger the manager must be to make it."                     | background          | low       |
| 3   | "That's very deep and obvious, but it's not actually true."                                                | deflation, joke     | high      |
| 4   | "The name of the game is to **avoid** having to make a decision."                                          | decide (thesis)     | high      |
| 5   | "...if somebody tells you 'choose (a) or (b)...', you're in trouble as a manager."                         | warn                | med       |
| 6   | "The people you manage had better know the details better than you... you're screwed."                     | warn                | med-high  |
| 7   | "You're clearly not competent to make that decision for them."                                             | blunt verdict       | med       |
| 8   | "(Corollary: ... you're also screwed, although for a totally different reason."                            | aside, joke         | low-med   |
| 9   | "Namely that ... **they** should be managing your brilliance instead)."                                    | punchline           | med       |
| 10  | "So the name of the game is to **avoid** decisions, at least the big and painful ones."                    | restate thesis      | med       |
| 11  | "Making small and non-consequential decisions is fine ... turn the big and painful ones into small things" | instruct            | med       |
| 12  | "It helps to realize that the key difference ... is whether you can fix your decision afterwards."         | explain             | med       |
| 13  | "Any decision can be made small by ... (and you **will** be wrong) ... backtracking."                      | instruct, doubt     | med       |
| 14  | "Suddenly, you get to be doubly managerial for making **two** inconsequential decisions"                   | joke                | high      |
| 15  | "And people will even see that as true leadership (_cough_ bullshit _cough_)."                             | opinion, joke       | high      |
| 16  | "Thus the key to avoiding big decisions becomes to just avoiding to do things that can't be undone."       | instruct            | med       |
| 17  | "Don't get ushered into a corner from which you cannot escape."                                            | warn (imperative)   | high      |
| 18  | "A cornered rat may be dangerous - a cornered manager is just pitiful."                                    | punchline           | high      |

Shape: a low two-sentence setup, an immediate high spike (3), the thesis (4), a rising run of warnings (5 to 7), a dip into an aside (8), a medium run of instruction and explanation (9 to 13), then high sentences at 14, 15, 17 and 18. Spike sentences are short (8 to 14 words); plateau sentences run 20 to 40 words. The thesis repeats at 4 and 10 with different weight. The document opens with doubt about itself: "this document may or may not have anything to do with reality." [official]

Passage B: npm FAQ, two answers and the last answer. The question headings carry the reader's voice.

| #   | Sentence                                                                                                | Intent               | Intensity |
| --- | ------------------------------------------------------------------------------------------------------- | -------------------- | --------- |
| H   | "Why can't npm just put everything in one place, like other package managers?"                          | reader complaint     | med       |
| 1   | "Not every change is an improvement, but every improvement is a change."                                | opinion, aphorism    | high      |
| 2   | "This would be like asking git to do network IO for every commit."                                      | analogy              | med       |
| 3   | "It's not going to happen, because it's a terrible idea that causes more problems than it solves."      | refuse, decide       | high      |
| 4   | "It is much harder to avoid dependency conflicts without nesting dependencies."                         | explain              | low-med   |
| 5   | "This is fundamental to the way that npm works, and has proven to be an extremely successful approach." | justify              | med       |
| 6   | "See `npm-folders(5)` for more details."                                                                | pointer              | low       |
| 7   | "If you want a package to be installed in one place ... then use the `npm link` command."               | instruct             | med       |
| 8   | "That's what it's for."                                                                                 | terse correction     | med       |
| 9   | "Install it globally, then link it into each program that uses it."                                     | instruct (procedure) | low       |
| H   | "Whatever, I really want the old style 'everything global' style."                                      | reader frustration   | high      |
| 10  | "Write your own package manager."                                                                       | sarcastic command    | high      |
| 11  | "You could probably even wrap up `npm` in a shell script if you really wanted to."                      | concession           | low-med   |
| 12  | "npm will not help you do something that is known to be a bad idea."                                    | principle, decide    | high      |
| H   | "Why does npm hate me?"                                                                                 | joke question        | med       |
| 13  | "npm is not capable of hatred. It loves everyone, especially you."                                      | joke                 | high      |

Shape: a spike (1 to 3), a slope down through explanation (4 to 6), a small rise for the instruction (7 to 9), then a second spike pair (10, 12). Short fragments ("That's what it's for.", "Write your own package manager.") sit at the turns. Elsewhere in the same FAQ, the answer to "Why didn't it work?" is one honest line: "I don't know yet." [official]

The npm maintainers removed this FAQ on 2015-12-11 with the message "It is hostile, not helpful, and in some instances straight up incorrect." So this voice is human, and it also has a recorded cost. [official]

Passage C: pipsi README, complete prose. Flatter, as READMEs are.

| #      | Sentence (short form)                                                                                                                           | Intent           | Intensity |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --------- |
| 1      | "**pipsi is no longer maintained. See pipx ...**"                                                                                               | warn, redirect   | high      |
| 2      | "pipsi = pip script installer"                                                                                                                  | define           | low       |
| 3      | "pipsi makes installing python packages with global entry points painless."                                                                     | claim            | med       |
| 4      | "These are Python packages that expose an entry point ... such as Pygments."                                                                    | explain          | low       |
| 5      | "If you are installing Python packages globally for cli access, you almost certainly want to use pipsi instead of running `sudo pip ...`"       | recommend, hedge | med       |
| 6 to 8 | three benefit bullets                                                                                                                           | list             | low       |
| 9      | "pipsi is not meant for installing libraries that will be imported by other Python modules."                                                    | limit scope      | med       |
| 10     | "pipsi is a wrapper around virtualenv and pip which installs scripts ... so they do not pollute your system's Python packages."                 | explain          | low       |
| 11     | "pipsi installs each package into `~/.local/venvs/PKGNAME` and then symlinks all new scripts into `~/.local/bin` (these can be changed by ...)" | explain, detail  | low       |
| 12     | "Here is a tree view into the directory structure ..."                                                                                          | pointer          | low       |

Shape: a high opening, a long low plateau, and one medium bump at the scope limit (9), set in its own paragraph. The intent mix changes (warn, define, recommend, limit, explain) even when intensity is flat. [official]

Passage D: pathogen README, intro and usage. The voice is personal.

| #      | Sentence (short form)                                                                                                                       | Intent                  | Intensity |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | --------- |
| 1      | "Manage your `'runtimepath'` with ease."                                                                                                    | tagline                 | med       |
| 2      | "In practical terms, pathogen.vim makes it super easy to install plugins ..."                                                               | explain                 | med       |
| 3      | "**For new users, I recommend using Vim's built-in package management instead.**"                                                           | disavow, advise         | high      |
| 4 to 6 | install steps ("Install to ...", "Or copy and paste ...", "If you're using Windows, change ...")                                            | instruct                | low       |
| 7      | "If you're brand new to Vim and lacking a vimrc ... paste in the following super-minimal example"                                           | instruct, warm          | low       |
| 8      | "Observe:"                                                                                                                                  | showman cue             | med       |
| 9      | "Now sensible.vim is installed."                                                                                                            | confirm                 | low       |
| 10     | "If you really want to get crazy, you could set it up as a submodule ..."                                                                   | option, joke            | med       |
| 11     | "I don't like to get crazy."                                                                                                                | personal opinion        | high      |
| 12     | (later) "If you really want to get crazy, you could even invoke `Helptags` in your vimrc. I don't like to get crazy."                       | callback joke           | med-high  |
| 13     | "...a rich API ... in ways most people will never need to do. If you're one of those edge cases, look at the source. It's well documented." | limit, direct, reassure | low-med   |

Shape: procedure at low intensity, broken by the author's personality. The refrain "I don't like to get crazy." appears twice, about 20 lines apart, as a callback. [official]

Irregular features found. [official]

- Asides and self-undermining: "(or made up, depending on who you ask)" and "_cough_ bullshit _cough_" (linux-mgmt).
- Humor: "npm is not capable of hatred. It loves everyone, especially you." (npm FAQ); the whole "NPM is an acronym for the National Association of Pastoral Musicians" answer.
- Terse fragments: "Observe:", "That's what it's for.", "This is a feature." (ronn), "I don't know yet."
- Direct address: `you` appears in 28% of sentences overall, 52% in linux-mgmt and 44% in pathogen; `I` or `we` in 10%. [measured]
- Opinions and refusals: "it's all somebody's smug opinion" (browserify handbook); "Whatever, I really want the old style" (npm FAQ).
- Rough edges: typos remain ("recieve", "derrived", "ammounts", "trival"), and "Corollary:if" lacks a space.
- Question headings that voice the reader's irritation.

What the data supports for the owner's model. Intensity falls and rises in every passage, and short high-intensity sentences follow longer low-intensity ones. The pattern is not periodic. That fits the owner's "arrangement" idea, with the caveat that the labels are mine and no second rater checked them. [inference]

### Recommendation for the project

Give the skill the shape, not a formula: build from a low plateau, place one or two short high-intensity nodes where the point matters (warning, verdict, joke, doubt), and vary the intent mix. Let the humanizer remove uniform weight, not add jokes. Put attitude only where the source already carries it. Use passages A to D as worked examples of intent plus intensity.

### Relation to existing constraints

Item 10 belongs to the owner's model. The evidence supports it as a description. A second rater is needed before it becomes a check.

### Second rater, 2026-12-06

A second annotator labeled passages A to D blind, with roles and three weight levels (background, working, peak). For A and B, the orchestrator aligned the two label sets by hand and mapped the first rater's low, medium and high to background, working and peak. [measured, approximate]

| Passage              | Weight agreement | Peaks shared                                                         |
| -------------------- | ---------------- | -------------------------------------------------------------------- |
| A, Linux "Decisions" | 7 of 18 (39%)    | 1: rater 1 marked 3, 4, 14, 15, 17, 18; rater 2 marked 4, 10, 13, 16 |
| B, npm FAQ           | 11 of 16 (69%)   | the refusals and the closing joke                                    |

The raters measured different things. Rater 1 weighted by expressive force: jokes, sarcasm and blunt verdicts were peaks. Rater 2 weighted by importance to the reader: the thesis and the key instruction were peaks, and jokes were releases. Where force and importance coincide, as in the npm refusals, they agree. Both describe the same overall shape: not flat, a thesis that returns like a refrain, jokes that release tension, and long plateaus on reference pages. [inference]

Consequence for the skill: weight is split into importance, which the skill may adjust, and force, which it keeps from the source and never adds. The skill states this as a principle, not as a labeling scheme.

## 11. Shortlist of best positive examples

### Evidence and recommendation

Choose these five. [inference]

1. **bats README** (MIT, 2014-08-13). Plain, procedural register with a mid-range rhythm; 1,278 words; no marketing language. The most common technical register. The license allows reuse with notice.
2. **Q design document** (MIT, 2017-03-17). Long explanations in a first-person plural voice ("we"), clause chains, passives about mechanisms, and `This` openers that trace back cleanly. Good for the design-document style.
3. **npm FAQ** (Artistic-2.0, 2015-12-11). The strongest rhythm and voice: question headings in the reader's voice, terse verdicts, humor. Use it as the high-variance end, with the removal note as a caution.
4. **browserify handbook** (CC BY 3.0, 2019-05-24). 8,362 words of tutorial with direct address, opinions and honest limits. CC BY allows quoting with attribution.
5. **pathogen README** (Vim License, 2018-12-13). Short. Shows the personal voice, the refrain and self-limiting advice. The license needs care (item 13).

Also useful for analysis only: **Linux management style** (GPL-2.0). It is the richest source of irregular features, but its license carries share-alike duties if copied into a package. Use it by paraphrase, or one or two short attributed quotes at most.

### Relation to existing constraints

Skill package files must be relocatable and carry their own runtime material (AGENTS.md). Excerpts used at runtime need an attributed copy inside the package, so the licenses above matter.

## 12. Human patterns that break the owner's rules

### Evidence

- Passive voice is normal when the actor is irrelevant (about two thirds of hits). A ban would damage reference prose.
- Long sentences exist: 7% pass 30 words and the maximum is 78. A length cap would flatten the rhythm.
- Pronoun openers are common (11%) and clear. The rule should test the antecedent, not the pronoun.
- Comparatives without "than" are the majority (82%) and read fine in context.
- Litotes and double negation are rare, but the best joke in the corpus uses one ("that doesn't mean that it might not actually be true").
- Denial of an absent concept is fine when it answers a belief the reader holds.
- Humans repeat themselves on purpose: the thesis in linux-mgmt and the refrain in pathogen.
- Humans break the plain-register rule with profanity ("friggin' clue", "bullshit"), sarcasm and refusals. Some readers accept this; the npm maintainers judged it hostile.
- Some documents are flat on purpose (pipsi, bats-man). A reference page should not be forced into a dramatic rhythm.
- All counts come from technical English. Rules for another language need their own evidence.

### Recommendation for the project

Write each rule as a conditional smell test with the allowed exception stated, not as a prohibition.

### Relation to existing constraints

None.

## 13. Practical limits

### Evidence

- Survivorship bias. These documents survived on GitHub, and most come from well-known developers with large communities. Poor, rushed or never-read documentation is missing. The corpus shows good human writing, not typical human writing. [inference]
- Selection bias. The corpus covers JavaScript, Ruby, Python, Bash, Vim script and C documents from the 2010s. It has nothing from Go, Rust, Java, C++, scientific computing or non-web ecosystems. [measured]
- Provenance. The documents predate public generative text tools, which makes AI authorship very unlikely. I cannot prove that no editor, translation or autocomplete tool touched them. [inference]
- Non-native writers. I did not verify any author's first language and found no confirmed non-native corpus. The typos ("recieve", "ammounts") suggest uneven proofreading, not language level. [inference]
- Genre mix. Several documents are conversational (READMEs, FAQs). Formal specifications, RFCs and man pages are underrepresented; there is one man page (bats-man). [measured]
- License constraints for the skill package. MIT (bats, ronn, dotjs, Q) and CC BY 3.0 (browserify handbook) allow short excerpts with attribution. Artistic-2.0 (npm) allows redistribution under its terms with notice. The Vim License allows distribution of unmodified copies; modified excerpts need checking. GPL-2.0 (Linux kernel) and CC BY-SA 2.0 (art-of-node) carry share-alike terms. I read only the opening lines of each license file. This is not legal advice; the owner decides before copying text into a package. [official] [inference]
- The sample is small. One reader labeled intent, and the counts come from an approximate script. [measured]

### Recommendation for the project

If the skill needs excerpts at runtime, take MIT and CC BY text only, keep each to a few sentences, add attribution in the package's own README, and keep the full list and dates here in `research/`. Otherwise describe the patterns and cite this note.

### Relation to existing constraints

AGENTS.md: shared knowledge stays independent of one skill; files required at skill runtime stay inside the package.

## Not verified

- Whether any document received an undocumented edit outside Git history (for example a mirrored copy or rewritten history). Dates come from the GitHub commit API on 2026-12-06 only.
- Full license texts: only the opening lines were read. I did not confirm which part of the pipsi BSD-style text covers documentation, or the full Vim License terms.
- The authors' first languages; no non-native corpus was identified.
- Intent labels: one rater, no inter-rater check.
- Script accuracy: passive precision was checked on 37 hits only; recall was not measured; the subordinator and sentence-splitter heuristics were not validated.
- No model or evaluation was run. Nothing here shows that the skill's output improves.
- Whether an excerpt under CC BY-SA or GPL would force the skill package to adopt that license.

## Decisions for the owner

- Whether the skill may quote excerpts at runtime (needs a license decision) or only describe patterns.
- Whether tone that maintainers once judged "hostile" (npm FAQ) belongs in the positive examples at all.

## Sources

All pages were opened through `gh api` (repository metadata, commit history and raw file content) on 2026-12-06.

- https://github.com/sstephenson/bats/blob/7b032e4b23/README.md: bats README, last edit 2014-08-13.
- https://github.com/sstephenson/bats/blob/37735a7065/man/bats.7.ronn: bats man page source, last edit 2014-05-21.
- https://github.com/rtomayko/ronn/blob/62551e53bc/README.md: ronn README, last edit 2012-01-27.
- https://github.com/defunkt/dotjs/blob/434eaba374/README.markdown: dotjs README, last edit 2018-07-26.
- https://github.com/npm/npm/blob/2d3afe9644/doc/misc/npm-faq.md: npm FAQ, last content edit 2015-12-11; removed by commit `b88c37c1cc` ("It is hostile, not helpful").
- https://github.com/npm/npm/blob/35c4abdedf/doc/misc/npm-coding-style.md: npm coding style, last content edit 2018-03-08.
- https://github.com/kriskowal/q/blob/3d648e42d5/design/README.md: Q design document, last edit 2017-03-17.
- https://github.com/mitsuhiko/pipsi/blob/f6f143c6ec/README.md: pipsi README, last edit 2019-02-08.
- https://github.com/tpope/vim-pathogen/blob/e9fb0914db/README.markdown: pathogen README, last edit 2018-12-13.
- https://github.com/maxogden/art-of-node/blob/b469881f8f/readme.md: The Art of Node tutorial, last edit 2016-04-11.
- https://github.com/substack/browserify-handbook/blob/bc6ed15882/readme.markdown: browserify handbook, last edit 2019-05-24.
- https://github.com/torvalds/linux/blob/26f67b4c6e/Documentation/process/management-style.rst: Linux kernel management style, last edit 2020-03-10.
