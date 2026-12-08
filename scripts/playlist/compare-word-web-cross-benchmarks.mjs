import assert from 'node:assert/strict';
import fs from 'node:fs';

const [int8Path, singlePath, floatPath] = process.argv.slice(2);
const [int8, single, float] = [int8Path, singlePath, floatPath].map(path => JSON.parse(fs.readFileSync(path, 'utf8')));
for (const run of [single, float]) {
  assert.deepEqual(run.queries, int8.queries);
  assert.deepEqual(run.records, int8.records);
}
const titles = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../../_data/playlists.json', import.meta.url), 'utf8'))
  .map(row => [row.id, row.title]));
const ranked = (run, i) => run.results[i].labelsEnriched.scores.map((score, j) => ({ score, id: run.records[j] }))
  .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
const comparisons = int8.queries.map((query, i) => {
  const [quantized, oneThread, full] = [int8, single, float].map(run => ranked(run, i));
  const fullRanks = new Map(full.map((row, index) => [row.id, index]));
  const squares = quantized.reduce((sum, row, index) => sum + (index - fullRanks.get(row.id)) ** 2, 0);
  const count = quantized.length;
  const top = results => results.slice(0, 3).map(row => titles[row.id]);
  return { query, int8: top(quantized), int8OneThread: top(oneThread), fp32: top(full),
    overlap: top(quantized).filter(title => top(full).includes(title)).length,
    rankCorrelation: 1 - 6 * squares / (count * (count ** 2 - 1)) };
});
const metrics = ({ modelBytes, tokenizerBytes, modelSha256, threads, timing, coldSessionMs, peakWorkingSetBytes }) =>
  ({ modelBytes, tokenizerBytes, modelSha256, threads, timing: timing.labelsEnriched, coldSessionMs, peakWorkingSetBytes });
const output = new URL('../../playlist-review/word-web-candidate-context/quantization.json', import.meta.url);
fs.writeFileSync(output, JSON.stringify({ int8: metrics(int8), int8OneThread: metrics(single),
  fp32: metrics(float), comparisons }, null, 2) + '\n');
