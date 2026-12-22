# Dev Life · Ship by 6 PM

**[Play Dev Life](https://hassanraza-ai.github.io/larpathon_ship-by-six/)** · [Game guide, design and tests](dev-life/README.md)

You have one workday to ship a release. Triage pings, challenge an AI patch, untangle competing edits and roll out safely across three regions. Six missions share one clock and energy bar. Click the monitor to start or open the mission log to choose your own order.

## More games from the team

[Bug Smash](https://hassanraza-ai.github.io/larpathon_ship-by-six/bug-smash.html) · [Code Trials](https://hassanraza-ai.github.io/larpathon_ship-by-six/trial.html) · [Big O](https://hassanraza-ai.github.io/larpathon_ship-by-six/big-o/) · [Git Mystery](https://hassanraza-ai.github.io/larpathon_ship-by-six/git-mystery/)

---

# OBJECTION! • Bug Smash

[Play Bug Smash](https://hassanraza-ai.github.io/larpathon_ship-by-six/bug-smash.html) · [Play Code Trials](https://hassanraza-ai.github.io/larpathon_ship-by-six/trial.html) · Larpathon, December 22, 2026

When a deadline is close, a confident AI answer can be more persuasive than a passing test. You’re Compiler City’s last reviewer. Model 404 skipped testing to meet the midnight release. Stop the bugs, repair each outage, and decide what happens to 404.

## Bug Smash

Tap an incorrect answer or press its lane key (1, 2 or 3). Leave correct answers alone. One wrong hit or missed bug costs a heart. The opening bot waits for your first tap. After three smashes, press Space or tap the snowflake to slow the belt for 4.5 seconds. Use P or Escape to pause, replay, or switch to a relaxed pace.

* Restore the grid, balance the ticket office, fix the metro signs and face a mixed final wave at City Hall. Each mission starts with four hearts. The first three end with a two-way JavaScript repair. Both alternatives are executable functions and run against four reference tests. Pick the wrong patch to see what failed and try again.
* Each smash earns 100 plus 25 per previous consecutive smash, up to 125 bonus points. A late hit in the flashing gold window adds 75. Passing a good answer earns 15. The first successful attempt at a repair earns 200. Clear a mission with zero, one or more mistakes in the lanes to earn three, two or one star respectively.
* The boss uses Thompson sampling on per-operation accuracy to target your weak spots. The estimates and cumulative score last through a continuous run. Mission unlocks, stars, best score, pace and sound settings are saved locally. Restarting from mission select begins a new run from that district.
* The bots illustrate common failure modes with generated inputs and outputs. The patches in `arcade/repairs.mjs` and the separate Code Trials run real JavaScript. No code entered by the player is evaluated.

The animated character uses a hand-built Canvas 2D rig. The music and impacts use Web Audio. Model 404’s lines were synthesized offline with [Piper’s en_US LJSpeech high voice](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/ljspeech/high) and processed with FFmpeg. Only rendered dialogue is distributed. Browser audio requires interaction. All assets load from this site.

## Code Trials
Read Model 404's claim and the rule. Choose one of three proposed inputs or type a JSON value of your own. **Objection!** runs the defendant's JavaScript against a separate reference implementation. If you think the function is correct across the entire stated domain, choose **No bug**. The verdict shows the discrepancy, marks the relevant line and explains the fix.

Try three negatives in the first case. How can the biggest number be zero when zero isn't even in the list?

* 1–3 select evidence, Enter objects or continues, H asks for a hint, N votes no bug.
* Survive seven cases with three lives. An incorrect objection or a missed bug costs one life.
* Each win scores 100 plus 25 per previous consecutive win, capped at 100 bonus. A new counterexample outside the three exhibits earns another 50. Using a hint reduces the possible award by 40. Best score and sound preference stay in local storage.

## Adaptive opponent

A local multi-armed bandit uses Thompson sampling to pick the next topic. Numbers, text, ordering and boundaries each start with a Beta(1,1) estimate of the chance the player will make a mistake. A miss increments the first parameter, a win the second. The director samples each available topic and picks the highest sample among unseen cases at the required difficulty. A fixed opener and one or two randomly scheduled valid implementations keep the trial fair. The estimates reset at the start of a new trial.

The witness has scripted lines. There is no remote model, subscription, API key or user-code execution. Only the included functions run. Inputs are type-checked and bounded. The function printed in court is the same function that runs. Correctness labels come from the curated cases, not a statistical prediction.

## Run and check

Serve this directory with `python3 -m http.server 8080` and visit http://localhost:8080. Run `node --test tests/*.mjs` with Node 22 or newer to test arcade answers, scoring, patches, the exhibits, allowed inputs, reference comparisons and trial generation.

The 24 hand-reviewed cases were written for this sprint with coding assistance from OpenAI Codex. Tests cover example inputs and bounded grids, not a formal proof of arbitrary JavaScript. Inputs use small integers, arrays and printable ASCII text, with extra restrictions noted on the custom input form. The art is original OpenAI-generated artwork. Interface Sounds by [Kenney](https://opengameart.org/content/interface-sounds) are CC0. Bangers, Barlow Condensed, Archivo and JetBrains Mono were sourced via Fontsource under the SIL Open Font License. License notices are in `assets/`.

Earlier experiments remain in Git history and on their own branches. The repository name reflects the first prototype.
