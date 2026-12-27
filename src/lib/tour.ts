// Knight's tours on any board, used to decide the order in which squares of the screen change.

const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

const neighbours = (cols: number, rows: number) =>
  Array.from({ length: cols * rows }, (_, i) =>
    JUMPS.map(([dx, dy]) => [(i % cols) + dx, Math.floor(i / cols) + dy])
      .filter(([x, y]) => x >= 0 && x < cols && y >= 0 && y < rows)
      .map(([x, y]) => y * cols + x),
  );

/** The squares a knight on `from` can jump to. */
export const jumpsFrom = (cols: number, rows: number, from: number) => neighbours(cols, rows)[from];

/**
 * Looks for `count` tours that start at `home` and end one knight's move away from it, so the knight can hop
 * back. Each try follows Warnsdorff's rule (fewest onward moves first) with random tie-breaks. If the time
 * budget runs out, the longest path found is used and the squares it missed are added at the end.
 */
export const findTours = (cols: number, rows: number, home: number, count: number, budgetMs = 60): number[][] => {
  const next = neighbours(cols, rows);
  const size = cols * rows;
  const closed: number[][] = [];
  let best: number[] = [];
  const deadline = performance.now() + budgetMs;

  while (closed.length < count && performance.now() < deadline) {
    const seen = new Uint8Array(size);
    const path = [home];
    seen[home] = 1;
    for (;;) {
      let pick = -1;
      let score = Infinity;
      for (const s of next[path[path.length - 1]]) {
        if (seen[s]) continue;
        const exits = next[s].filter(n => !seen[n]).length + Math.random() * 0.9;
        if (exits < score) [pick, score] = [s, exits];
      }
      if (pick < 0) break;
      seen[pick] = 1;
      path.push(pick);
    }
    if (path.length > best.length) best = path;
    if (path.length === size && next[home].includes(path[size - 1])) closed.push(path);
  }

  const missed = Array.from({ length: size }, (_, i) => i).filter(i => !best.includes(i));
  const spare = [...best, ...missed];
  return Array.from({ length: count }, (_, i) => closed[i] ?? closed[0] ?? spare);
};
