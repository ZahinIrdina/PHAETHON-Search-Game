const Phaethon = require('./minimax.js');
const assert = require('assert');

// 1. Paper trace state: piece at (1,1), open tiles (0,1)=3, (2,1)=4, (3,1)=2, (2,2)=5, (2,3)=2
//    Move 'U' traps MIN immediately for 3 + 3 = +6.
//    Move 'D' lets MIN reply 'D' to (3,1) and trap MAX for 4 - (2+3) = -1 -> triggers alpha >= beta (6 >= -1), skipping MIN's 'R'!
{
  const s = Phaethon.createPaperTraceState();
  const nMM = { count: 0 };
  const nAB = { count: 0 };

  const mm = Phaethon.minimax(s, 5, true, nMM);
  const ab = Phaethon.alphabeta(s, 5, -Infinity, Infinity, true, nAB);

  assert.strictEqual(ab.move, 'U');
  assert.strictEqual(ab.score, 6);
  assert.strictEqual(mm.score, ab.score);
  assert.ok(nAB.count < nMM.count);
  console.log(
    `PASS: paper trace -> move ${ab.move}, score ${ab.score} (Minimax ${nMM.count} nodes, Alpha-Beta ${nAB.count} nodes)`
  );
}

// 2. Illegal move check (off-board and already-burned tiles)
{
  const s = Phaethon.createState(); // starts at (0,0)
  assert.deepStrictEqual(Phaethon.legalMoves(s), ['D', 'R']);
  assert.throws(() => Phaethon.applyMove(s, 'U'), /Illegal move/);

  const s2 = Phaethon.applyMove(s, 'R'); // moves to (0,1), (0,0) is burned
  assert.ok(!Phaethon.legalMoves(s2).includes('L'));
  assert.throws(() => Phaethon.applyMove(s2, 'L'), /Illegal move/);
  console.log('PASS: off-board and burned-tile moves rejected');
}

// 3. Terminal state & +3 trap bonus
{
  const s = Phaethon.createPaperTraceState();
  const afterUp = Phaethon.applyMove(s, 'U'); // dead-end at (0,1) = 3
  assert.strictEqual(Phaethon.terminal(afterUp), true);
  assert.strictEqual(afterUp.scoreMAX, 6); // 3 tile pts + 3 trap bonus
  assert.strictEqual(Phaethon.utility(afterUp), 6);
  console.log('PASS: terminal state detected and +3 trap bonus awarded');
}

// 4. Cutoff state evaluation (depth = 3 on full 4x4 board)
{
  const s = Phaethon.createState();
  const n1 = { count: 0 };
  const n2 = { count: 0 };
  const mm = Phaethon.minimax(s, 3, true, n1);
  const ab = Phaethon.alphabeta(s, 3, -Infinity, Infinity, true, n2);
  assert.strictEqual(mm.score, ab.score);
  assert.strictEqual(mm.move, ab.move);
  console.log(
    `PASS: depth-3 cutoff -> move ${ab.move}, eval ${ab.score} (Minimax ${n1.count} nodes, Alpha-Beta ${n2.count} nodes)`
  );
}

// 5. Full search depth comparison (depth = 8 on default 4x4 board)
{
  const s = Phaethon.createState();
  const n1 = { count: 0 };
  const n2 = { count: 0 };
  const mm = Phaethon.minimax(s, 8, true, n1);
  const ab = Phaethon.alphabeta(s, 8, -Infinity, Infinity, true, n2);

  assert.strictEqual(mm.score, ab.score);
  assert.strictEqual(mm.move, ab.move);
  assert.ok(n2.count < n1.count);
  console.log(
    `PASS: depth-8 benchmark -> move ${ab.move}, score ${ab.score}; Minimax ${n1.count} nodes vs Alpha-Beta ${n2.count} nodes`
  );
}

console.log('All tests passed.');
