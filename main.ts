// Node 22 · make.fun program/v1 · deterministic two-phase Rubik solver
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './solver/cube.mjs';
import { initTables, solve } from './solver/twophase.mjs';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODE_BUDGET = 150_000_000;

initTables();
for (const id of readdirSync(INPUT_DIR).filter((x) => /^i\d{3}$/.test(x)).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(INPUT_DIR, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const result = solve(cube, { maxLength: 22, nodes: NODE_BUDGET, first: false });
  if (result.moves === null) throw new Error(`${id}: no solution found within deterministic search budget`);
  mkdirSync(join(OUTPUT_DIR, id), { recursive: true });
  writeFileSync(join(OUTPUT_DIR, id, 'solution.txt'), result.moves.map(moveName).join(' ') + '\n');
}
