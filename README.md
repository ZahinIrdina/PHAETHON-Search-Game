# PHAETHON-Search-Game
# Relay Split — SCSJ 3353 Class Activity 4.2
Deterministic two-player zero-sum game. Take an end tile; you cannot repeat the
end your opponent just took (unless forced). Highest score wins.

## Rules
1. Row of numbered tiles. MAX moves first.
2. Take leftmost or rightmost tile; add to your score.
3. Relay constraint: cannot take the same end opponent just used.
4. Empty row ends game; higher score wins, equal = draw.

## Algorithm
Alpha-Beta Pruning, depth-limited, deterministic tie-break ('L' before 'R'),
node counter. Compared with plain Minimax at identical depth/move order.

## Offline launch
Open `index.html` directly in any modern browser. No dependencies.

## Live site
https://<your-account>.github.io/<repo>/

## Download
Code → Download ZIP; extract; open `index.html`.

## Tests
Run `node tests.js` (see tests.js) or use the manual table in TESTING.md.
