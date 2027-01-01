// A* search on a 4-connected grid, using a binary heap as the open set.

class MinHeap {
  #items = [];

  get size() {
    return this.#items.length;
  }

  push(value, priority) {
    const items = this.#items;
    let i = items.push({ value, priority }) - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent].priority <= items[i].priority) break;
      [items[parent], items[i]] = [items[i], items[parent]];
      i = parent;
    }
  }

  pop() {
    const items = this.#items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && items[left].priority < items[smallest].priority) smallest = left;
        if (right < items.length && items[right].priority < items[smallest].priority) smallest = right;
        if (smallest === i) break;
        [items[smallest], items[i]] = [items[i], items[smallest]];
        i = smallest;
      }
    }
    return top.value;
  }
}

/**
 * Find a shortest path between two cells.
 *
 * Cells are numbered row by row: index = y * cols + x.
 *
 * @param {{cols: number, rows: number, walls: Set<number>}} grid
 * @param {number} start
 * @param {number} goal
 * @returns {{path: number[] | null, checked: number}} path includes both ends;
 *   it is null when the goal can't be reached. `checked` counts expanded cells.
 */
export function findPath({ cols, rows, walls }, start, goal) {
  if (walls.has(start) || walls.has(goal)) return { path: null, checked: 0 };

  const goalX = goal % cols;
  const goalY = Math.floor(goal / cols);
  // Manhattan distance never overestimates with 4-way movement, so the first
  // time the goal is popped its path is a shortest one.
  const estimate = (cell) => Math.abs((cell % cols) - goalX) + Math.abs(Math.floor(cell / cols) - goalY);

  const cost = new Map([[start, 0]]);
  const cameFrom = new Map();
  const closed = new Set();
  const open = new MinHeap();
  open.push(start, estimate(start));

  while (open.size > 0) {
    const cell = open.pop();
    if (closed.has(cell)) continue; // a cheaper copy was already expanded
    closed.add(cell);

    if (cell === goal) {
      const path = [cell];
      while (cameFrom.has(path[0])) path.unshift(cameFrom.get(path[0]));
      return { path, checked: closed.size };
    }

    const x = cell % cols;
    const neighbors = [];
    if (x > 0) neighbors.push(cell - 1);
    if (x < cols - 1) neighbors.push(cell + 1);
    if (cell >= cols) neighbors.push(cell - cols);
    if (cell < cols * (rows - 1)) neighbors.push(cell + cols);

    for (const next of neighbors) {
      if (walls.has(next) || closed.has(next)) continue;
      const nextCost = cost.get(cell) + 1;
      if (nextCost < (cost.get(next) ?? Infinity)) {
        cost.set(next, nextCost);
        cameFrom.set(next, cell);
        open.push(next, nextCost + estimate(next));
      }
    }
  }
  return { path: null, checked: closed.size };
}
