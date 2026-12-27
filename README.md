# Phaethon's Chariot: Solar Altitude Duel
**SCSJ 3353 Artificial Intelligence — Class Activity 4.2 (Minimax & Alpha-Beta Pruning)**

A deterministic, two-player, zero-sum tactical game with perfect information, powered by **Depth-Limited Alpha-Beta Pruning** with live **Plain Minimax** node-count comparison.

---

## Quick Links & Offline Launch

* **Public GitHub Repository:** https://github.com/ZahinIrdina/PHAETHON-Search-Game
* **Live GitHub Pages GUI:** https://zahinirdina.github.io/PHAETHON-Search-Game/
* **Downloadable Source ZIP:** https://github.com/ZahinIrdina/PHAETHON-Search-Game/archive/refs/heads/main.zip

### Offline Launch Instructions (From Extracted ZIP)
1. On the GitHub repository page, click **Code → Download ZIP** (or use the ZIP link above).
2. Extract `PHAETHON-Search-Game-main.zip` to any local folder.
3. Double-click **`index.html`** to open it directly in any modern browser (Chrome, Safari, Edge, Firefox). No build step, server, or external dependencies are required.

### Running Automated Engine Tests
```bash
node tests.js
```

---

## 1. Game Rules & Original Mechanic

### Theme & Setup
You (**Phaethon — MAX**) and the AI (**Helios Warden — MIN**) take turns steering Helios's sun chariot through a row of numbered **Solar Orbs**:
* **Default Starting Row:** `[4, 6, 3, 5, 2, 7, 4]` (7 orbs)
* **Initial Chariot Heat:** `4 / 10`
* **Starting Scores:** `MAX = 0`, `MIN = 0` (`MAX` moves first)

### Legal Player Actions
On your turn, harvest one Solar Orb from up to **three orbital slots** (evaluated in deterministic order `L → M → R`):
1. **`L` (Leftmost Orb — index `0`):** Legal whenever `≥ 1` orb remains.
2. **`M` (2nd-from-Left / Inner Orbit — index `1`):** Legal whenever `≥ 3` orbs remain.
3. **`R` (Rightmost Orb — index `n - 1`):** Legal whenever `≥ 2` orbs remain.

### Original Mechanic — *Solar Scorch (Heat Overload)*
The sun chariot has a shared **Heat Gauge** capped at **`10`**. When a player claims an orb of value $v$:
* **Safe Harvest ($\text{heat} + v \le 10$):** The active player **gains $+v$ points**, and Chariot Heat rises to $\text{heat} + v$.
* **Solar Scorch ($\text{heat} + v > 10$):** The chariot overheats! Instead of gaining points, the active player **loses $-v$ points**, and emergency vents reset Chariot Heat to **`3`**.

### Terminal & Win Condition
The game ends when all Solar Orbs are claimed (`orbs.length === 0`). Terminal utility from MAX's perspective is:
$$\text{utility}(s) = \text{scoreMAX} - \text{scoreMIN}$$
* $\text{utility}(s) > 0$: **You (MAX) win**
* $\text{utility}(s) < 0$: **AI (MIN) wins**
* $\text{utility}(s) = 0$: **Draw**

### Three Edge Cases
1. **Shrinking Orbit Distinctness (`2` orbs vs. `1` orb):** When `2` orbs remain, index `1` is already the rightmost orb (`R`), so `M` becomes illegal (`legalMoves = ['L', 'R']`). When `1` orb remains, only `L` is legal (`['L']`), preventing duplicate transitions to identical child states.
2. **Exact Ceiling (`heat + v === 10`):** Hitting `10` exactly is **safe** (`+v` points, `heat = 10`), leaving the opponent at `10/10` where *any* positive orb forces a Solar Scorch on the next turn.
3. **Sub-Zero Scores:** Multiple scorches can make a player's score negative; zero-sum utility `scoreMAX - scoreMIN` still ranks all outcomes accurately (e.g., `8 - (-6) = +14`).

### Recorded Paper Round (Step 1 Checkpoint)
Starting from paper state `orbs = [6, 3, 5], heat = 5, turn = MAX, scores = (0, 0)`:
* **Legal Move:** MAX chooses **`M`** (orb `3`). Since $5 + 3 = 8 \le 10$, MAX safely gains `+3` (`scoreMAX = 3, heat = 8, orbs = [6, 5], turn = MIN`).
* **Illegal Move:** From `orbs = [6, 5], heat = 8`, MIN attempts **`M`** (2nd-Left). Rejected because fewer than 3 orbs remain (`legalMoves` allows only `['L', 'R']`).
* **Ending:** MIN is forced to take `L` (orb `6`) → $8 + 6 = 14 > 10$ (**Scorch!** `scoreMIN = -6, heat = 3, orbs = [5]`). MAX takes final orb `L` (`5`) → $3 + 5 = 8 \le 10$ (`scoreMAX = 8, heat = 8, orbs = []`). Game ends **`8` to `-6` (MAX wins, utility `+14`)**.

---

## 2. State Representation, Algorithm & Cutoff Evaluation

### State & Engine Interface (`minimax.js`)
* **State Object:** `{ orbs: number[], heat: number, turn: 'MAX' | 'MIN', scoreMAX: number, scoreMIN: number }`
* **Engine Functions:** `createInitialState`, `legalMoves`, `applyMove`, `terminal`, `utility`, `evaluate`, `minimax`, `alphabeta` (completely independent of the DOM/GUI and testable in Node.js).

### Why Alpha-Beta Pruning Fits
Phaethon's Chariot is **deterministic, turn-based, two-player, zero-sum, and fully observable**. Plain Minimax guarantees optimal play, and **Alpha-Beta Pruning** returns the **exact same minimax score and optimal move** while pruning subtrees whenever $\alpha \ge \beta$.

### Stopping Condition & Cutoff Heuristic (MAX's Perspective)
Search terminates when **either**:
1. **Terminal State (`terminal(s)` checked first):** `s.orbs.length === 0` → returns exact `utility(s) = scoreMAX - scoreMIN`.
2. **Cutoff Depth (`depth === 0`, GUI default `depth = 6`):** returns `evaluate(s)` from MAX's perspective:
   $$\text{evaluate}(s) = (\text{scoreMAX} - \text{scoreMIN}) + \text{heatTerm}(s)$$
   where `heatTerm(s)` checks the minimum orb value $v_{\min}$ among currently legal moves:
   * If $\text{heat} + v_{\min} > 10$, the player to move cannot avoid a Solar Scorch of at least $v_{\min}$ points (`+v_min` if `turn === 'MIN'`, `-v_min` if `turn === 'MAX'`).
   * Else if $\text{heat} \ge 8$, applies high-heat danger pressure (`+1` if `turn === 'MIN'`, `-1` if `turn === 'MAX'`).
* **Deterministic Tie-Breaking:** Moves are always expanded in `['L', 'M', 'R']` order and updated only on strict improvement (`score > best` for MAX, `score < best` for MIN).

---

## 3. Worked Alpha-Beta Search Trace (Step 2 Checkpoint)

**Initial Trace State ($S_0$):** `orbs = [6, 3, 5]`, `heat = 5`, `turn = MAX`, `scoreMAX = 0`, `scoreMIN = 0`
*(Click **"Load Paper Trace [6,3,5] (D)"** then **"AI Hint (H)"** in the GUI to verify live!)*

```text
                        [S0: MAX | orbs=[6,3,5], heat=5, (0,0)]
                         backed-up = +14 | best move = 'M'
                   /                     |                       \
         'L' (orb 6)                'M' (orb 3)               'R' (orb 5)
       5+6=11 SCORCH!               5+3=8 SAFE                5+5=10 SAFE
             /                           |                         \
  [A: MIN | [3,5], h=3, (-6,0)]  [B: MIN | [6,5], h=8, (3,0)]  [C: MIN | [6,3], h=10, (5,0)]
       backed-up = -14                backed-up = +14           α=+14, β=+14 -> α >= β CUTOFF!
         /         \                    /         \                   /              \
   'L'(3)         'R'(5)          'L'(6)         'R'(5)         'L'(6)             'R'(3)
   3+3=6          3+5=8          8+6=14!        8+5=13!        10+6=16!        [PRUNED / SKIPPED]
     |              |            SCORCH         SCORCH         SCORCH           (saves 2 nodes!)
  [MAX:[5],h=6] [MAX:[3],h=8]  [MAX:[5],h=3]  [MAX:[6],h=3]  [MAX:[3],h=3]            x
   'L'(5)->11!    'L'(3)->11!    'L'(5)->8      'L'(6)->9      'L'(3)->6              x
   (-11, 3)       (-9, 5)        (8, -6)        (9, -5)        (8, -6)
   util = -14     util = -14     util = +14     util = +14     util = +14
```

### Step-by-Step Alpha-Beta Execution
1. **Branch `L` (Node A — MIN):** Greedy orb `6` scorches MAX (`5+6=11 > 10` → `MAX = -6, heat = 3`). Both MIN replies (`L` taking `3`, `R` taking `5`) leave MAX scorching again on the final orb, returning `-14` and `-14`. Node A returns **`-14`**. Root MAX sets $v = -14, \alpha = -14$.
2. **Branch `M` (Node B — MIN):** Orb `3` raises heat to `8` (`MAX = +3`). Now MIN faces `[6, 5]` at `heat = 8` — **both legal moves scorch MIN!**
   * `MIN → L (6)`: scorches MIN to `-6`, resets `heat = 3`; MAX takes `5` safely (`MAX = 8`) → utility **`+14`**.
   * `MIN → R (5)`: scorches MIN to `-5`, resets `heat = 3`; MAX takes `6` safely (`MAX = 9`) → utility **`+14`**.
   * Node B returns **`+14`**. Root MAX updates $v = +14, \alpha = +14$, best move = **`M`**.
3. **Branch `R` (Node C — MIN, entered with $\alpha = +14, \beta = +\infty$):** Orb `5` brings heat to `10` (`MAX = +5`).
   * `MIN → L (6)` is evaluated first: scorches MIN (`-6, heat = 3`), MAX takes `3` (`MAX = 8`) → utility **`+14`**.
   * Node C updates $v = +14$ and $\beta = \min(+\infty, +14) = +14$.
   * **Pruning Condition Triggered:** $\alpha \ge \beta \implies 14 \ge 14$ is **TRUE**!
   * Node C **prunes `MIN → R (3)`** and its child `MAX → L (6)`.
4. **Result:** Optimal move = **`M`** (tie-broken deterministically before `R`), score = **`+14`**, **Alpha-Beta visited `14` nodes vs. Plain Minimax `16` nodes** (`2` nodes pruned).

---

## 4. Verification & Manual Test Table (Step 5 Checkpoint)

### Reproducible Search Effort Comparison (`node tests.js`)

| Input State | Search Depth | Plain Minimax Score & Move | Alpha-Beta Score & Move | Minimax Nodes | Alpha-Beta Nodes | Nodes Pruned |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Paper Trace: `orbs=[6,3,5], heat=5` | `4` (Full) | `+14` (`M`) | `+14` (`M`) | `16` | `14` | **`2` (12.5%)** |
| Cutoff Test: `orbs=[4,6,3,5,2,7,4], heat=4` | `2` (Cutoff) | `+9` (`M`) | `+9` (`M`) | `13` | `11` | **`2` (15.4%)** |
| Default Start: `orbs=[4,6,3,5,2,7,4], heat=4` | `6` (GUI Default) | `+19` (`R`) | `+19` (`R`) | `850` | `276` | **`574` (67.5%)** |

### Manual GUI & Engine Test Table

| # | Starting State | Action | Expected Result | Observed Result | Pass/Fail |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 1 | Default start: `orbs=[4,6,3,5,2,7,4]`, `heat=4`, `MAX=0, MIN=0` | Click **Take Left [L] (4)** | MAX gains `+4` (`scoreMAX=4`), Heat updates to `8/10`, AI responds after 260 ms and updates telemetry | `scoreMAX=4`, Heat `8/10`; AI takes `L (6)`, scorches `-6` (`Heat → 3`), score `+5` (`121` AB vs `445` MM nodes) | **PASS** |
| 2 | Paper Trace: `orbs=[6,3,5]`, `heat=5`, `MAX=0, MIN=0` | Click **Take Left [L] (6)** (Scorch move) | `5+6=11 > 10` triggers Solar Scorch: `scoreMAX` becomes `-6`, Heat resets to `3/10`, log records `SCORCH -6` | `scoreMAX = -6`, Heat bar resets to `3/10` green, Flight Log shows `SCORCH -6 (Heat 5+6→3)` | **PASS** |
| 3 | 2 orbs left (`orbs=[6,5]`, `heat=8`) or locked middle orb on 7-orb row | Press keyboard **`M`** on 2-orb state; click locked orb `#3` on 7-orb state | `Take 2nd-Left [M]` button is disabled; keyboard `M` and locked-orb click are blocked with red error explanation | Move rejected without state change; status banner turns red and explains legal orbital slots (`L`, `M`, `R`) | **PASS** |
| 4 | 1 orb left (`orbs=[5]`, `heat=3`, `MAX=3, MIN=-6`, `turn=MAX`) | Click **Take Left [L] (5)** | Final orb harvested (`MAX=8`), `orbs=[]` terminal detected, controls disabled, Victory banner shown (`8` vs `-6`) | Banner displays `Game Over — Victory! You out-flew Helios Warden by +14 (You: 8 \| AI: -6)` | **PASS** |
| 5 | Mid-game right after human clicks a move (during 260 ms AI timer) | Immediately click **Restart Full Game (N)** | Pending AI timeout is cancelled; board resets cleanly to `[4,6,3,5,2,7,4]`, `heat=4`, `MAX=0, MIN=0`, `turn=MAX` | Pending AI move cancelled cleanly; fresh 7-orb board stays on `Your Turn (MAX)` with `0–0` scores | **PASS** |
| 6 | Default start in narrow mobile viewport (`360 × 740 px`) | Resize browser / open DevTools mobile view and play 2 turns | Orbs wrap cleanly without horizontal overflow; buttons stack full-width and remain keyboard/touch accessible | All 7 orbs, Heat Gauge, full-width action buttons, and telemetry cards fit cleanly without horizontal scroll | **PASS** |
| 7 | Paper Trace preset: `orbs=[6,3,5]`, `heat=5`, `turn=MAX` | Click **Load Paper Trace [6,3,5] (D)** then **AI Hint (H)** | Recommends **`2nd-Left (M)` [orb 3]**, projected score **`+14`**, Alpha-Beta **`14` nodes** vs. Minimax **`16` nodes** (`2` pruned) | Status & Telemetry display `Hint (MAX) → 2nd-Left (M)`, Score `+14`, Alpha-Beta `14 nodes`, Minimax `16 nodes`, `2 saved (12.5%)` | **PASS** |

---

## 5. Team Contributions & Release Verification

### Team Member Contributions
* **Zahin Irdina:** Repository setup, GitHub Pages configuration, initial game prototype upload, and baseline documentation scaffold (`README.md`).
* **Khairil Hakim:** Designed **Phaethon's Chariot** rules & Solar Scorch mechanic, implemented depth-limited Alpha-Beta & Minimax engine (`minimax.js`) and automated test suite (`tests.js`), built the responsive telemetry GUI (`index.html`), and authored the worked $\alpha$-$\beta$ trace and manual test verification.

### Release & Fresh-ZIP Verification Steps Recorded
1. **Automated Engine Verification:** Executed `node tests.js` locally and confirmed all 6 assertions pass (paper trace `14` vs `16` nodes, illegal move exceptions, exact `heat=10` boundary, terminal priority, cutoff heuristic at `depth=2`, and `67.5%` node pruning at `depth=6`).
2. **Published GitHub Pages Verification:** Pushed `index.html`, `minimax.js`, `tests.js`, and `README.md` to `main` (deployed from `/ (root)` via GitHub Pages), opened `https://zahinirdina.github.io/PHAETHON-Search-Game/` in a private/incognito browser window, verified the Paper Trace (`D` → `H`) outputs `+14` (`14` vs `16` nodes), and played a full game to terminal victory.
3. **Freshly Downloaded ZIP Verification:** Downloaded the repository archive via **Code → Download ZIP**, extracted it into a separate clean directory, opened `index.html` offline via `file://`, verified illegal input rejection, restart cancellation, narrow-screen layout, and completed a full round offline.
