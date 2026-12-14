// A teaching model. Charge full array length for a scan even if it stops early.
let work = 0;
function meter(type, methods, weight) {
  for (const name of methods) {
    const original = type.prototype[name];
    type.prototype[name] = function (...args) {
      work += weight(this);
      return original.apply(this, args);
    };
  }
}

function run({source, inputs}) {
  const fn = new Function('"use strict";\n' + source +
    '\nreturn typeof uniqueEvents === "function" ? uniqueEvents : null;')();
  if (typeof fn !== 'function') throw new Error('Define a function named uniqueEvents.');
  meter(Array, ['includes', 'indexOf', 'find', 'findIndex', 'some', 'filter', 'map',
    'forEach', 'reduce', Symbol.iterator], array => array.length);
  meter(Array, ['push', 'pop'], () => 1);
  meter(Set, ['has', 'add', 'delete'], () => 1);
  meter(Map, ['has', 'get', 'set', 'delete'], () => 1);
  return inputs.map(input => {
    const copy = structuredClone(input);
    work = 0;
    try {
      const output = fn(copy);
      const cost = work;
      if (!Array.isArray(output)) throw new Error('Return an array of event IDs on every path.');
      if (output.length > input.length) throw new Error('The result contains more IDs than the input.');
      for (let i = 0; i < output.length; i++) {
        if (typeof output[i] !== 'string' || output[i].length > 64)
          throw new Error('Use the original string IDs without changing their type or length.');
      }
      return {cost, result: JSON.stringify(output)};
    } catch (error) {
      return {error: String(error?.message || error).slice(0, 200)};
    }
  });
}

const port = typeof self !== 'undefined' ? self : (await import('node:worker_threads')).parentPort;
function receive(payload) {
  try {
    port.postMessage({rows: run(payload)});
  } catch (error) {
    port.postMessage({error: String(error?.message || error).slice(0, 200)});
  }
}
if (port === globalThis) port.onmessage = event => receive(event.data);
else port.once('message', receive);
