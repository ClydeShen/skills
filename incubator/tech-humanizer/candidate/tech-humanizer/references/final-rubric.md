# Final rewrite check

Check each applicable criterion before returning the result. Revise any failed criterion.

| Criterion      | Pass condition                                                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Output         | Return only the rewritten text, or the input verbatim when SKILL.md step 4 stops. Include no preamble, change list, offer, question, or quoted AI phrase.                                                                      |
| Meaning        | Keep every non-duplicate claim, request, warning, decision, responsibility, uncertainty, modifier, denial, and vague claim in plain words.                                                                                     |
| Force          | Keep every force marker listed in [Compare force and fidelity](structure-and-weight.md#compare-force-and-fidelity), including adverbs like `usually` and `almost certainly`. Add no actor, cause, action item, or claim.       |
| Protected text | Copy safety instructions, legal scope, technical identifiers, status tokens (`In-Progress`, `Todo`, `Blocked by #2`), numbers, commands, and citations per [Verbatim Preservation](rewrite-playbook.md#verbatim-preservation). |
| Terminology    | Keep technical terms and spellings; apply project term preferences. Keep plain human verbs and phrasing (`is able to`, `makes use of`, `in this way`) when no marker applies.                                                  |
| AI patterns    | Remove residue, announcement openers, empty closings, meta-framing, cost pleonasms, decorative bold, repeated row labels, and `=`-chained equations. Keep useful contextual exceptions.                                        |
| Evidence       | Ground every specific detail in the source or supplied evidence. Keep unresolved source problems visible.                                                                                                                      |
| Voice          | Apply profile rules to surface features only; fill gaps from [channel-style.md](channel-style.md). Leave profiles unchanged when the request gives only a passage or one-off instruction.                                      |
| Occasion       | Match audience and format; keep a specific offer of a call when present in the source, and drop empty offers.                                                                                                                  |
| Structure      | Put retirement, deprecation, or breaking-change notices first under the title or greeting; put the main point first in prose; put breaking changes first in release notes; keep pronoun antecedents adjacent or repeated.      |
| ASD-STE100     | When selected, follow [asd-ste100.md](asd-ste100.md) and include the `ASD-STE100-inspired` label above the text when required.                                                                                                 |
| Convergence    | Verify that passing this output back into SKILL.md step 4 would stop immediately and return the same text unchanged.                                                                                                           |

For a review, verify the accuracy of each diagnosis and suggested edit. Apply these rewrite criteria to every suggested edit.
