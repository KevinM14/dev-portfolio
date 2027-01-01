import assert from "node:assert/strict";
import { test } from "node:test";
import { findPath } from "../docs/js/pathfinding.js";

const grid = (cols, rows, walls = []) => ({ cols, rows, walls: new Set(walls) });

// Breadth-first search is slower but obviously correct, so it checks A*.
function bfsLength({ cols, rows, walls }, start, goal) {
  const distance = new Map([[start, 0]]);
  const queue = [start];
  for (const cell of queue) {
    if (cell === goal) return distance.get(cell);
    const x = cell % cols;
    const y = Math.floor(cell / cols);
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      const next = ny * cols + nx;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || walls.has(next) || distance.has(next)) continue;
      distance.set(next, distance.get(cell) + 1);
      queue.push(next);
    }
  }
  return null;
}

test("walks straight across an open grid", () => {
  assert.deepEqual(findPath(grid(4, 1), 0, 3).path, [0, 1, 2, 3]);
});

test("start equal to goal is a one-cell path", () => {
  assert.deepEqual(findPath(grid(3, 3), 4, 4).path, [4]);
});

test("does not wrap around the edge of a row", () => {
  // Column 1 is solid, so cell 2 and cell 3 touch only by index.
  assert.equal(findPath(grid(3, 2, [1, 4]), 2, 3).path, null);
});

test("returns null when a wall covers the goal", () => {
  assert.equal(findPath(grid(3, 1, [2]), 0, 2).path, null);
});

test("matches breadth-first search on 300 random maps", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 300; round += 1) {
    const cells = Array.from({ length: 12 * 9 }, (_, i) => i);
    const map = grid(12, 9, cells.filter((c) => c !== 0 && c !== 107 && random() < 0.3));
    const { path } = findPath(map, 0, 107);
    assert.equal(path ? path.length - 1 : null, bfsLength(map, 0, 107));
    for (let i = 1; path && i < path.length; i += 1) {
      assert.equal(bfsLength(map, path[i - 1], path[i]), 1);
    }
  }
});
