# Dev Life · Ship by 6 PM

**[Play in the browser](https://hassanraza-ai.github.io/larpathon_ship-by-six/dev-life/)** · [Source branch](https://github.com/hassanraza-ai/larpathon_ship-by-six/tree/game/dev-life/dev-life) · Larpathon, December 22, 2026

A coding agent can finish a patch in seconds. Checking it, coordinating the other agents, and getting back on task after a dozen pings still take time. Our team felt that pressure during this sprint, so we turned a release day into a game.

Start at 9 AM. Click the monitor or **Start mission**. Open **Ship by 6 PM** to change the order. The clock advances when you finish an attempt or make a decision. Take breaks at the desk, ask Byte for a forecast, and get the release out by 6 PM. The first five missions unlock the final rollout. Finish a day to unlock the next one. The first two slots rotate across four schedules, and difficulty increases through day three. The gamepad opens all eight games for free practice. Download a scorecard from your release report to compare runs.

## Eight ways to get derailed

| Mission | How to play | Stars |
|---|---|---|
| Ping Storm | Tap mint blockers or press 1–3. Ignore pink chatter. | 3 for zero mistakes, 2 for one, 1 for two or three. Four ends the attempt. |
| Scope Creep | Fit essentials around meetings, then add extras. Tap scheduled work to undo. | 1 for essentials, 2 with an extra, 3 for the maximum bonus. |
| Merge Panic | Move bots onto separate files using open sockets. | 1 for four batches, 2 for six, 3 for all eight within four moves of total par. |
| Trust Issues | Run a counterexample against an AI claim. The app executes the included JavaScript and its reference function. | One per first-try catch. |
| Bug Hunt | Probe between the last working build and the first known failure. | One per incident solved within budget. |
| Friday Deploy | Expand the rollout in three regions. Roll back red spikes before users lose trust. | 3 at 85+ trust, 2 at 55+, 1 for any other completed release. |
| Tab Overload | Memorize the original tabs. Close only the newcomers after the shuffle. | One per clean round. |
| Dependency Hell | Rotate wires to power every package. | 3 within budget, 2 up to eight moves over, 1 for any solve. |

Use touch or mouse throughout. Press **P** or **Esc** to pause and **M** for sound. Relaxed pace adds time or assistance in selected games. Progress, settings and records stay in this browser. The game saves between missions and decisions. Refreshing during a mini-game returns to the desk.

## What carries over

Each star gives 100 XP. Consecutive perfect clears add 25 XP per previous perfect, up to 100 extra. Three, two and one star cost 60, 70 and 80 in-game minutes respectively. A failed attempt costs 20 minutes and 6 energy. Success costs 16 energy, or 20 for deployment. Starting below 20 adds 20 minutes. A one-star clear before deployment leaves a point of technical debt. Each outstanding point adds 20 minutes at release. Incidents display their costs before you choose. Shipping on time adds twice the minutes left plus remaining energy.

## Byte, the local planner

Choose **Ask Byte to forecast** during an interruption. Byte updates a four-outcome model for each mission from your shift results. It starts with Dirichlet weights of 1, 2, 4 and 3 for zero through three stars. It samples 384 possible shifts per choice using paired random draws, then recommends the option with the higher estimated chance of shipping. Rounded ties favor higher expected XP with late runs scored as zero for this comparison.

Forecasts assume the default order, no optional breaks, 20 minutes per future decision and up to five attempts per remaining game. They are estimates. The simulated coworkers have scripted dialogue. There is no hosted model, API key, runtime model fee or evaluation of player-supplied code.

## Run and verify

From the repository root, run these commands with Python 3 and Node 22 or newer.

```sh
python3 -m http.server 8080
# Open http://localhost:8080/dev-life/
# In another terminal
node --test dev-life/*.test.mjs tests/*.mjs
```

Puzzle checks cover calendar packing against an independent search, legal bot assignments, executable test cases, regression search budgets, focus-lane timing, tab recall, 1,500 dependency boards and simulated rollouts. Shift tests cover the deadline, debt, energy, all 24 incident choices and forecasts. These are bounded checks. The dependency puzzle abstracts a graph, merge conflicts are simplified to file ownership, and bug hunts assume a single regression.

Built with HTML, CSS, JavaScript modules, Canvas, SVG and Web Audio, with OpenAI Codex and GPT-6.3 Astra workers. Original room artwork generated with OpenAI image generation. Original pixel sprites, effects and music are built into the game. Pixelify Sans, Archivo and JetBrains Mono are distributed under the SIL Open Font License. See pixel-LICENSE.txt and ../assets/. The review game reuses ../cases.mjs from this sprint.

## Why these problems

* [Microsoft Research on developers’ workdays](https://www.microsoft.com/en-us/research/publication/today-was-a-good-day-the-daily-life-of-software-developers/) and [Parnin and Rugaber on interrupted programming](https://chrisparnin.me/pdf/parnin-sqj11.pdf) informed Ping Storm and Tab Overload.
* [Stack Overflow’s 2025 survey](https://survey.stackoverflow.co/2025/) describes frustration with nearly correct AI code. [ConflictBench](https://doi.org/10.1016/j.jss.2024.112084) documents conflicting edits in collaborative programming.
* [Time pressure in software engineering](https://www.sciencedirect.com/science/article/abs/pii/S0950584920300045) and [Dependency Smells in JavaScript Projects](https://ieeexplore.ieee.org/abstract/document/9519532) motivated the schedule and package puzzles.
* [Git bisect](https://git-scm.com/docs/git-bisect) and [Google’s SRE workbook on canary releases](https://sre.google/workbook/canarying-releases/) informed the regression and deployment mechanics.

The numbers for energy, XP, deadlines and event costs are game design choices.
