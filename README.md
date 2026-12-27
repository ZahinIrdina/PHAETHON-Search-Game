# Phaethon

SCSJ 3353 Artificial Intelligence — Class Activity 4.2 (Minimax / Alpha-Beta Pruning)

Phaethon is a two-player turn-based grid game built with plain HTML, CSS, and JavaScript. You play against an AI using Alpha-Beta Pruning on a 4x4 board of point tiles that burn out as you move across them.

## Links & How to Run

- Repository: https://github.com/ZahinIrdina/PHAETHON-Search-Game
- Live site (GitHub Pages): https://zahinirdina.github.io/PHAETHON-Search-Game/
- Source ZIP: Click **Code -> Download ZIP** on GitHub, extract the folder, and open `index.html` in any browser (works offline, no build tools or external libraries needed).
- Run engine tests:
  ```bash
  node tests.js
  ```

## Game Rules

1. **Setup:** The game uses a 4x4 grid of point values (2 to 5). A single shared sun piece (`☀`) starts at the top-left corner `(0, 0)` with both scores at `0`. You (`MAX`) move first; the AI (`MIN`) moves second.
2. **Legal moves:** On your turn, move the piece 1 step orthogonally (**Up, Down, Left, or Right**) onto an adjacent tile that has not been burned yet.
3. **Scoring & burned trail:** You gain the points on the tile you land on. Every visited tile burns out and cannot be stepped on again for the rest of the round.
4. **Trap bonus (original mechanic):** If your move leaves the opponent with no legal moves left, the round ends immediately and you get **+3 bonus points**.
5. **Winning:** Highest total score when no moves remain wins (`scoreMAX - scoreMIN`). Equal scores end in a draw.

### Edge Cases & Paper Round

- **Board edges and burned squares:** Moving off the 4x4 boundary, diagonally, more than 1 step, or onto an already burned tile is illegal.
- **Trapping while behind:** Trapping the opponent ends the round right away, so trapping when you trail by more than 3 points still results in a loss even with the +3 bonus.
- **Tied totals:** Even with the +3 trap bonus, final totals can tie (for example `14–14`), resulting in a draw.

**Paper round log (from the 5-tile endgame example at `(1, 1)`):**
- Legal move: `MAX` moves `Down` to `(2, 1)` and gains `+4` points.
- Illegal move: From `(2, 1)`, moving `Up` back to `(1, 1)` is rejected because `(1, 1)` is already burned.
- Ending: `MIN` moves `Down` to `(3, 1)` for `+2` points; since `(3, 1)` is a dead end with no open neighbors, `MIN` gets `+3` trap bonus and wins `5` to `4`.

**Additional paper round check (Rodzer, from `(0, 0)`):**
- Legal move: `MAX` moves `Down` to `(1, 0)` and gains `+3` points.
- Illegal move: From `(1, 0)`, moving `Left` off the 4x4 board is rejected.
- Ending: Moves continue until a player lands on a dead-end tile with no open neighbors, earning the `+3` trap bonus and ending the round.


## State & Search Algorithm

The search engine lives in `minimax.js` separately from the UI:
- **State:** `{ grid, burned, row, col, turn, scoreMAX, scoreMIN }`
- **Algorithm:** Depth-limited Alpha-Beta Pruning (`depth = 8` in the UI), compared directly against plain Minimax using the same depth and fixed move ordering `['U', 'D', 'L', 'R']` (ties always keep the first move in that order).
- **Stopping conditions:**
  1. Terminal states (`legalMoves(s).length === 0`) are checked first and return `scoreMAX - scoreMIN`.
  2. When `depth === 0` on a non-terminal state, `evaluate(s)` scores the board from `MAX`'s perspective as `(scoreMAX - scoreMIN) + mobility`, where `mobility` is `+legalMoves(s).length` if it is `MAX`'s turn and `-legalMoves(s).length` if it is `MIN`'s turn.

## Worked Alpha-Beta Trace

Click **Paper Example** and then **Hint** in the UI to run this exact endgame board.
Piece is at `(1, 1)`, `turn = MAX`, `scores = (0, 0)`. Open tiles left:
- `(0, 1) = 3` (Up — dead end)
- `(2, 1) = 4` (Down — connects to `(3, 1) = 2` Down, or `(2, 2) = 5 -> (2, 3) = 2` Right)

```text
               MAX at (1,1) | scores (0,0)
               best = +6, chosen move = U
                 /                     \
           U to (0,1)=3            D to (2,1)=4
           traps MIN (+3)               |
           terminal: +6        MIN at (2,1) | scores (4,0)
           (sets α = +6)       α = +6, β = -1  --> α >= β cutoff
                                  /                \
                            D to (3,1)=2       R to (2,2)=5
                            traps MAX (+3)      [SKIPPED]
                            scores (4, 5)           |
                            terminal: -1       R to (2,3)=2
                            (sets β = -1)       [SKIPPED]
```

1. `MAX` checks `U` first: lands on `(0, 1)` worth `3`, leaving `MIN` with 0 moves (`+3` bonus). Terminal score = **`+6`**, so root sets `α = 6`.
2. `MAX` checks `D` next: lands on `(2, 1)` worth `4`. Now `MIN` evaluates from `(2, 1)` with `α = 6, β = +∞`:
   - `MIN` tries `D` to `(3, 1)` worth `2`, trapping `MAX` (`+3` bonus for `MIN`). Final scores `(4, 5)` give utility **`-1`**.
   - `MIN` updates `β = -1`. Since `α >= β` (`6 >= -1`), `MIN` skips the `R` branch (`(2, 2)` and `(2, 3)`).
3. Result: `MAX` picks **`U`** with score **`+6`**. Alpha-Beta visits **4 nodes** vs **6 nodes** with plain Minimax.

## Testing & Node Count Comparison

### Minimax vs Alpha-Beta (`node tests.js`)

| Input State | Depth | Move | Score | Minimax Nodes | Alpha-Beta Nodes |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Paper trace at `(1, 1)` (5 open tiles) | 5 | `U` | `+6` | 6 | 4 |
| Default 4x4 start at `(0, 0)` (cutoff test) | 3 | `D` | `+1` | 17 | 14 |
| Default 4x4 start at `(0, 0)` (UI depth) | 8 | `D` | `+2` | 471 | 217 |

### Manual Test Table

| Starting State | Action | Expected Result | Observed Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :---: |
| Default start at `(0, 0)`, scores `0–0` | Click highlighted right tile `(0, 1)` (`+3`) | Piece moves to `(0, 1)`, `(0, 0)` burns out, score becomes `3`, AI replies after short delay | Score updates to `3`, AI moves `Down` to `(1, 1)` (`+4`), search note shows `144` AB vs `361` MM nodes | Pass |
| Piece at `(0, 1)` after move 1 | Click burned tile `(0, 0)` or non-adjacent tile `(2, 2)` | Move is blocked and message explains why | Board does not change; warning message explains burned/1-step rule | Pass |
| Piece at `(0, 0)` | Press `Up` arrow key | Off-board move is blocked with warning | Board unchanged; message says move is blocked by the edge | Pass |
| Paper Example at `(1, 1)`, scores `0–0` | Click **Paper Example**, then click `(0, 1)` (`+3`) | Piece traps AI, adds `+3` trap bonus (`6` total), shows win message | Game ends immediately with `You win 6 to 0! (You earned +3 trap bonus.)` | Pass |
| Mid-game right after making a move | Click **New Game** (or press `N`) | Pending AI timer cancels and board resets cleanly to `(0, 0)` at `0–0` | Resets cleanly to `0–0` on `Your turn` without stray AI move | Pass |
| Mobile viewport (`360 x 740`) | Open page in narrow mobile view and play 3 turns | 4x4 grid scales inside screen without horizontal scrolling | Grid, score bar, and buttons fit cleanly and stay tappable | Pass |
| Paper Example at `(1, 1)` | Click **Paper Example**, then **Hint** | Highlights Up tile `(0, 1)` in green, reports score `+6` and `4` vs `6` nodes | Up tile highlighted green; note shows `Up (score +6) · Alpha-Beta 4 nodes vs Minimax 6` | Pass |

## Team Contributions & Verification

- **Rodzer (Rules Designer):** Designed the 4x4 Phaethon board rules, burned-tile trail and +3 trap bonus mechanic, edge cases, and the paper round / worked Alpha-Beta trace.
- **Muhammad Khairil Hakim (Search Engineer):** Implemented the state transition logic, depth-limited Alpha-Beta Pruning and Minimax search, deterministic tie-breaking, cutoff evaluation (`minimax.js`), and unit tests (`tests.js`).
- **Nurul Nasrahtul Balqis (GUI Developer):** Built the dependency-free 4x4 grid interface (`index.html`) with valid-move highlights, keyboard controls, illegal-move feedback, hint highlight, and responsive mobile layout.
- **Zahin Irdina (Tester & Release Lead):** Set up the repository and GitHub Pages deployment, ran the manual test suite across the live site and extracted ZIP, and compiled the release documentation.

**Verification steps recorded:**
1. Ran `node tests.js` locally to verify the paper trace, illegal move errors, trap bonus terminal score, depth-3 cutoff evaluation, and depth-8 node comparison (`217` vs `471` nodes).
2. Verified the live GitHub Pages deployment (`https://zahinirdina.github.io/PHAETHON-Search-Game/`) in a private browser window through a full round, restart, and the Paper Example hint check.
3. Downloaded the repository ZIP via **Code -> Download ZIP**, extracted it to a separate folder, opened `index.html` offline, and verified full gameplay, keyboard controls, and illegal-move prompts.
