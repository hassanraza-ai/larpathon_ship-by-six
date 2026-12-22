# OBJECTION! • The AI Code Court

[Play the trial](https://hassanraza-ai.github.io/larpathon_ship-by-six/)  ·  Larpathon, December 22, 2026

When a deadline is close, a confident AI answer can be more persuasive than a passing test. This seven-case courtroom game turns checking the edge cases into the way you win.

## Try it

Read Model 404's claim and the rule. Choose one of three proposed inputs or type a JSON value of your own. **Objection!** runs the defendant's JavaScript against a separate reference implementation. If you think the function is correct across the entire stated domain, choose **No bug**. The verdict shows the discrepancy, marks the relevant line and explains the fix.

Try three negatives in the first case. How can the biggest number be zero when zero isn't even in the list?

* 1–3 select evidence, Enter objects or continues, H asks for a hint, N votes no bug.
* Survive seven cases with three lives. An incorrect objection or a missed bug costs one life.
* Each win scores 100 plus 25 per previous consecutive win, capped at 100 bonus. A new counterexample outside the three exhibits earns another 50. Using a hint reduces the possible award by 40. Best score and sound preference stay in local storage.

## Adaptive opponent

A local multi-armed bandit uses Thompson sampling to pick the next topic. Numbers, text, ordering and boundaries each start with a Beta(1,1) estimate of the chance the player will make a mistake. A miss increments the first parameter, a win the second. The director samples each available topic and picks the highest sample among unseen cases at the required difficulty. A fixed opener and one or two randomly scheduled valid implementations keep the trial fair. The estimates reset at the start of a new trial.

The witness has scripted lines. There is no remote model, subscription, API key or user-code execution. Only the included functions run. Inputs are type-checked and bounded. The function printed in court is the same function that runs. Correctness labels come from the curated cases, not a statistical prediction.

## Run and check

Serve this directory with `python3 -m http.server 8080` and visit http://localhost:8080. Run `node --test tests/*.mjs` with Node 22 or newer to check the exhibits, allowed inputs, reference comparisons and trial generation.

The 24 hand-reviewed cases were written for this sprint with coding assistance from OpenAI Codex. Tests cover example inputs and bounded grids, not a formal proof of arbitrary JavaScript. Inputs use small integers, arrays and printable ASCII text, with extra restrictions noted on the custom input form. The art is original OpenAI-generated artwork. Interface Sounds by [Kenney](https://opengameart.org/content/interface-sounds) are CC0. Bangers, Barlow Condensed, Archivo and JetBrains Mono were sourced via Fontsource under the SIL Open Font License. License notices are in `assets/`.

Earlier experiments remain in Git history and on their own branches. The repository name reflects the first prototype.
