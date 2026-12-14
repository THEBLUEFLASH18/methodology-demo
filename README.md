# Methodology

A JavaScript practice lab that answers two questions in order. Does the function return the right result? How much extra work does it do as the input grows?

![Methodology grading a repeated scan on ten event batches, with a chart showing its increasing cost](docs/walkthrough.png)

## Try the exercise

A delivery service retries failed messages. The same event ID can arrive more than once, even after unrelated events. Keep the first copy of each ID and preserve arrival order.

```js
uniqueEvents(["E7", "E3", "E7", "E9"]) // ["E7", "E3", "E9"]
```

From the repository root, start a static server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost on port 8000](http://127.0.0.1:8000/) in a modern browser. Serving the files over HTTP lets the browser load ES modules and workers. The page needs no build, dependencies, account or external API.

1. **Repeated scan** loads first. It passes all ten checks but repeatedly searches a growing array.
2. Choose **Adjacent check**. Inspect the first failed batch and compare the returned IDs with the expected ones.
3. Choose **Set lookup**. The result stays correct and the measured work drops.
4. Edit the function and select **Run checks**. **Reset example** restores the selected example and reruns it.

## How the grader works

| Module | Responsibility |
| --- | --- |
| [app.mjs](app.mjs) | Tracks editor revisions, discards stale replies and displays the first failure or the cost comparison. |
| [grader.mjs](grader.mjs) | Generates six edge cases and four larger batches. Runs the reference and the submission in separate workers and compares the ordered outputs. |
| [worker.mjs](worker.mjs) | Compiles a synchronous function, clones its input for each call and meters selected collection operations. |
| [grader.test.mjs](grader.test.mjs) | Exercises the same grading path through Node worker threads. |

Every run gets fresh workers. Each worker has a four-second deadline across all ten inputs. If a loop stalls, the grader terminates the worker so the next run can start cleanly. When outputs differ, the learner sees an example before any performance advice.

## What the chart measures

A scan such as `includes` costs the current length of the array. A tracked hash lookup, insertion or array push costs one unit. Starting array iteration costs the array length. On batches of distinct IDs, each successive search misses and scans the entire result so far.

| Unique IDs | Repeated scan | Set lookup |
| ---: | ---: | ---: |
| 32 | 560 | 128 |
| 64 | 2,144 | 256 |
| 128 | 8,384 | 512 |
| 256 | 33,152 | 1,024 |

For these two examples the formulas are `2n + n(n - 1)/2` and `4n`. The test suite checks both formulas. The grader flags a correct answer as costly when the largest batch exceeds the greater of 60 units or three times the reference cost.

The meter estimates work for teaching. It cannot measure every JavaScript operation, including manual indexing, or prove a complexity class. Wall-clock speed depends on the runtime and hardware.

## Run the tests

Use Node.js 22 or newer. No package installation is needed.

```sh
node --test grader.test.mjs
```

The tests cover output order and case sensitivity, delayed retries, invalid returns, syntax errors, missing entry points, input mutation, operation counts and timeout recovery.

## Scope and limits

This standalone edition adapts Methodology's worker-based grading and feedback loop to one original exercise with generated data. It omits accounts, saved progress, course libraries and external services. Refreshing clears edits.

Run only code you trust. A web worker keeps long-running code off the interface thread but still has access to browser capabilities such as networking. The local grader is unsuitable for running untrusted submissions or administering a secure exam.
