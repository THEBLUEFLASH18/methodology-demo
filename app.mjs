import {examples, grade} from './grader.mjs';

const get = id => document.getElementById(id);
const source = get('source');
let revision = 0;
function element(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function testCase(check) {
  const section = element('div', undefined, 'check');
  section.append(element('b', (check.pass ? 'Passed' : 'Failed') + ' · ' + check.label));
  const preview = text => text.length > 90 ? text.slice(0, 88) + '…' : text;
  const lines = ['Input     ' + preview(JSON.stringify(check.input)),
    'Expected  ' + preview(check.expected),
    'Received  ' + preview(check.error || check.actual)];
  section.append(element('pre', lines.join('\n')));
  return section;
}
function costChart(probes, status) {
  const chart = element('div', undefined, status);
  const heading = element('div', undefined, 'row');
  const last = probes.at(-1);
  const ratio = (last.cost / last.reference).toFixed(1);
  heading.append(element('strong', 'Estimated work'),
    element('span', ratio + '× reference at 256 IDs', status === 'pass' ? 'meta' : 'ratio'));
  chart.append(heading);
  const max = Math.max(...probes.map(p => p.cost), 1);
  for (const {n, cost} of probes) {
    const row = element('div', undefined, 'bar');
    const track = element('div', undefined, 'track');
    const fill = element('div', undefined, 'fill');
    fill.style.width = 100 * cost / max + '%';
    track.append(fill);
    row.append(element('span', n + ' IDs'), track, element('b', cost.toLocaleString('en-US')));
    chart.append(row);
  }
  chart.append(element('small', 'Units count selected collection operations on batches of unique IDs. A scan costs the full array length. A Set lookup costs one unit.'));
  return chart;
}
function clear(title) {
  get('title').textContent = title;
  get('hint').textContent = '';
  get('count').textContent = '';
  get('detail').replaceChildren();
  get('results').replaceChildren();
  get('cases').hidden = true;
}
async function check() {
  const run = ++revision;
  get('run').disabled = true;
  clear('Checking the batch…');
  try {
    const result = await grade(source.value);
    if (run !== revision) return;
    const {status, checks, hint, probes, failed} = result;
    const titles = {slow:'Correct, but costly', revisit:'A case needs attention',
      pass:'Correct and within budget', unmeasured:'Correct, cost unknown'};
    get('title').textContent = titles[status];
    get('hint').textContent = hint;
    get('count').className = failed ? 'warn' : '';
    get('count').textContent = checks.filter(c => c.pass).length + ' / ' + checks.length + ' passed';
    if (failed) get('detail').append(testCase(failed));
    else if (status !== 'unmeasured') get('detail').append(costChart(probes, status));
    get('results').append(...checks.map(testCase));
    get('cases').hidden = false;
  } catch (error) {
    if (run === revision) {
      clear('Run stopped');
      get('hint').textContent = error.message;
    }
  } finally {
    if (run === revision) get('run').disabled = false;
  }
}
function numberLines() {
  get('lines').textContent = source.value.split('\n').map((_, i) => i + 1).join('\n');
  get('lines').scrollTop = source.scrollTop;
}
function loadExample() {
  source.value = examples[get('variant').value];
  source.scrollTop = source.scrollLeft = 0;
  numberLines();
  check();
}
source.addEventListener('input', () => {
  revision++;
  get('run').disabled = false;
  numberLines();
  clear('Run checks to see feedback');
});
source.addEventListener('scroll', () => { get('lines').scrollTop = source.scrollTop; });
get('reset').addEventListener('click', loadExample);
get('variant').addEventListener('change', loadExample);
get('run').addEventListener('click', check);
loadExample();
