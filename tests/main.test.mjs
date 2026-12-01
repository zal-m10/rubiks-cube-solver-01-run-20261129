import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Cube, parseMoves } from '../solver/cube.mjs';

const repo = resolve(fileURLToPath(new URL('..', import.meta.url)));
const practice = '/root/.hermes/cache/scratch/rubiks-bounty-analysis/kit/rubiks-cube-solver-01-run-20261129-kit/practice';

test('solver writes ten deterministic solutions that solve every practice cube', () => {
  const scratch = join(tmpdir(), `rubiks-test-${process.pid}`);
  rmSync(scratch, { recursive: true, force: true });
  mkdirSync(scratch, { recursive: true });
  try {
    const input = join(scratch, 'input'), a = join(scratch, 'a'), b = join(scratch, 'b');
    mkdirSync(input);
    for (const id of readdirSync(join(practice, 'input'))) {
      mkdirSync(join(input, id), { recursive: true });
      copyFileSync(join(practice, 'input', id, 'cube.txt'), join(input, id, 'cube.txt'));
    }
    for (const out of [a, b]) {
      const result = spawnSync(process.execPath, [join(repo, 'main.ts')], {
        env: { ...process.env, MAKEFUN_INPUT_DIR: input, MAKEFUN_OUTPUT_DIR: out },
        encoding: 'utf8', timeout: 30000,
      });
      assert.equal(result.status, 0, result.stderr || result.stdout);
    }
    assert.deepEqual(readdirSync(a).sort(), Array.from({length: 10}, (_,i)=>`i${String(i+1).padStart(3,'0')}`));
    for (const id of readdirSync(input)) {
      const answerA = readFileSync(join(a,id,'solution.txt'));
      const answerB = readFileSync(join(b,id,'solution.txt'));
      assert.deepEqual(answerA, answerB, `${id} output must be byte-identical`);
      assert.ok(answerA.length <= 1024);
      const cube = Cube.fromFacelets(readFileSync(join(input,id,'cube.txt'),'utf8').trim());
      assert.ok(cube, `${id} facelets parse`);
      const moves = parseMoves(answerA.toString('utf8'));
      assert.ok(moves, `${id} solution notation`);
      assert.ok(cube.apply(moves).isSolved(), `${id} solution must solve`);
    }
  } finally { rmSync(scratch, { recursive: true, force: true }); }
});
