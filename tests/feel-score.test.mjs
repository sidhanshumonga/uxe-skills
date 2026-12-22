import test from 'node:test';
import assert from 'node:assert/strict';
import { score, verdicts } from '../plugins/ui-feel/skills/feel-audit/scripts/score.js';

const inspect = (page = {}, steps = [{ changed: true }], loops = [], width = 390) =>
  score(verdicts({ page: { controls: 1, unnamed: [], small: [], tiny: [], inputsZoom: [], overflow: 0,
    cls: 0, shifts: [], tbt: 0, ...page }, steps, loops }, width, 4));

test('complete and empty runs have different coverage', () => {
  const run = inspect();
  assert.equal(run.version, 'ui-feel/1');
  assert.equal(run.value, 100);
  assert.equal(run.measured, 7);
  assert.equal(score([]).value, null);
});

test('multiple findings in a dimension only count the worst once', () => {
  const run = inspect({ unnamed: ['icon'], small: ['Home'], tiny: ['hint'], zoomDisabled: true,
    overflow: 218 }, [{ changed: false }], ['spin']);
  assert.equal(run.earned, 3);
  assert.equal(run.value, 43);
  assert.deepEqual(run.dimensions.map(d => d.points), [0, 0, .5, 0, 1, 1, .5]);
});

test('a missing measurement cannot earn a pass', () => {
  const run = inspect({ controls: 0, cls: null, tbt: null }, []);
  assert.equal(run.measured, 2);
  assert.equal(run.earned, 2);
  assert.equal(run.dimensions.filter(d => d.points === null).length, 5);
  assert.equal(inspect({}, []).dimensions[0].level, 'fail');
  assert.equal(inspect({}, [{ changed: null }]).dimensions[0].level, 'warn');
});

test('thresholds are inclusive and operate on unrounded shift values', () => {
  for (const [cls, tbt, count, expected] of [[.00999, 199, 0, 'pass'], [.01, 200, 1, 'warn'],
    [.09999, 599, 5, 'warn'], [.1, 600, 6, 'fail']]) {
    const run = inspect({ cls, tbt, small: Array(count).fill('btn') });
    for (const i of [2, 4, 5]) assert.equal(run.dimensions[i].level, expected);
  }
});

test('mobile zoom warning and one pixel of overflow tolerance', () => {
  const page = { inputsZoom: ['input'], overflow: 1 };
  assert.equal(inspect(page).value, 93);
  assert.equal(inspect(page, undefined, [], 768).value, 100);
  assert.equal(inspect({ overflow: 2 }).value, 86);
});
