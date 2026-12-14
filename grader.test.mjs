import test from 'node:test';
import assert from 'node:assert/strict';
import {grade, examples} from './grader.mjs';

test('a correct scan still triggers the cost threshold', async () => {
  const {status, probes, checks} = await grade(examples.scan);
  assert.equal(status, 'slow');
  assert.equal(checks.length, 10);
  assert.ok(checks.every(c => c.pass));
  for (const {n, cost, reference} of probes) {
    assert.equal(cost, 2*n + n*(n-1)/2);
    assert.equal(reference, 4*n);
  }
});
test('the reference handles retries, case differences and order', async () => {
  const {status, checks} = await grade(examples.indexed);
  assert.equal(status, 'pass');
  assert.equal(checks[3].actual, '["E7","E3","E9"]');
  assert.equal(checks[5].actual, '["E1","e1"]');
});
test('the diagnostic prioritizes incorrect output over cost', async () => {
  const result = await grade(examples.adjacent);
  assert.equal(result.status, 'revisit');
  assert.equal(result.failed.label, 'Delayed retry');
  assert.equal(result.probes, undefined);
});
test('an invalid return value gets a targeted hint', async () => {
  assert.match((await grade('function uniqueEvents() {}')).hint, /Return an array/);
});
test('a syntax error and a missing entry point both reject', async () => {
  await assert.rejects(grade('function uniqueEvents('));
  await assert.rejects(grade('const other = 2;'), /named uniqueEvents/);
});
test('mutating one input cannot affect other cases or the reference', async () => {
  const res = await grade('function uniqueEvents(ids) { ids.length = 0; return ids; }');
  assert.deepEqual(res.failed.input, ['E4']);
  assert.equal(res.failed.expected, '["E4"]');
});
test('stuck worker is terminated and the next run succeeds', async () => {
  await assert.rejects(grade('function uniqueEvents() { while (true) {} }', 100), /Time limit/);
  assert.equal((await grade(examples.indexed)).status, 'pass');
});
