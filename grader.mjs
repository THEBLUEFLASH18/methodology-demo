// All data for this exercise is generated locally.
export const examples = {
  scan: `function uniqueEvents(ids) {
  const result = [];

  for (const id of ids) {
    if (!result.includes(id)) {
      result.push(id);
    }
  }

  return result;
}`,
  adjacent: `function uniqueEvents(ids) {
  return ids.filter((id, i) =>
    i === 0 || id !== ids[i - 1]
  );
}`,
  indexed: `function uniqueEvents(ids) {
  const seen = new Set();
  const result = [];

  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }

  return result;
}`
};

const cases = [
  ['Empty batch', []],
  ['One event', ['E4']],
  ['Immediate retry', ['E2', 'E2', 'E5']],
  ['Delayed retry', ['E7', 'E3', 'E7', 'E9']],
  ['Arrival order', ['E8', 'E2', 'E1']],
  ['Case matters', ['E1', 'e1', 'E1']],
];
const sizes = [32, 64, 128, 256];
const inputs = [...cases.map(([, ids]) => ids),
  ...sizes.map(n => Array.from({length: n}, (_, i) => 'E' + i))];
const workerURL = new URL('./worker.mjs', import.meta.url);

// A timed-out evaluation cannot leak work into the next run.
async function evaluate(source, timeout) {
  const worker = globalThis.Worker
    ? new Worker(workerURL, {type: 'module'})
    : new (await import('node:worker_threads')).Worker(workerURL, {execArgv: []});
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      worker.terminate();
      reject(new Error('Time limit reached. Check your loop exit condition and try again.'));
    }, timeout);
    const finish = data => {
      clearTimeout(timer);
      worker.terminate();
      if (data.error) reject(new Error(data.error));
      else resolve(data.rows);
    };
    const fail = error => finish({error: error.message || 'The worker could not start.'});
    if (worker.addEventListener) {
      worker.addEventListener('message', event => finish(event.data));
      worker.addEventListener('error', fail);
    } else {
      worker.once('message', finish);
      worker.once('error', fail);
    }
    worker.postMessage({source, inputs});
  });
}

export async function grade(source, timeout = 4000) {
  const [expected, actual] = await Promise.all([
    evaluate(examples.indexed, 4000), evaluate(source, timeout)
  ]);
  const checks = inputs.map((input, i) => {
    if (expected[i].error) throw new Error('Reference run failed. Check the exercise.');
    const {error, result} = actual[i];
    return {
      label: cases[i]?.[0] ?? input.length + ' unique events',
      input, expected: expected[i].result, actual: result, error,
      pass: !error && result === expected[i].result
    };
  });
  const failed = checks.find(c => !c.pass);
  if (failed) {
    const hint = failed.error || (failed.label === 'Delayed retry'
      ? 'The first event appears again after a different event. Remember every ID seen so far.'
      : 'Keep only the first occurrence of each ID and preserve its position in the batch.');
    return {status: 'revisit', checks, hint, failed};
  }
  const probes = sizes.map((n, j) => ({
    n, cost: actual[cases.length + j].cost, reference: expected[cases.length + j].cost
  }));
  const {cost, reference} = probes.at(-1);
  const status = cost === 0 ? 'unmeasured' : cost > Math.max(60, 3 * reference) ? 'slow' : 'pass';
  return {status, checks, probes, hint: {
    slow: 'Each lookup scans a growing list. Try a Set to remember which IDs have already arrived.',
    pass: 'The results match and measured work stays within budget. Try a delayed retry next.',
    unmeasured: 'No tracked operations were observed. Review any hand-written loops separately.'
  }[status]};
}
