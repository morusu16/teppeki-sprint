const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const context = vm.createContext({window:{}});
for (const [,script] of html.matchAll(/<script src="\.\/(examples\/[^"]+)"><\/script>/g)) {
  vm.runInContext(fs.readFileSync(path.join(root,script),'utf8'),context);
}
test('older cards can resolve bilingual sentences without an API or new fields', () => {
  const rows = context.window.sprintSentenceRows;
  assert.ok(rows.length >= 35000);
  const lookup = context.buildSprintExampleLookup(rows);
  const [english,japanese,id,author] = lookup('subtle','微妙な');
  assert.match(english,/\bsubtle\b/i);
  assert.ok(japanese && id && author);
  assert.ok(context.window.sprintUsageExamples['take a for granted'][1]);
});
test('lookup uses whole words, contiguous phrases and inflections', () => {
  const sample = [['The map shows how the village grew.','村の成長を示す地図だ。'],
    ['We took over the rehearsal.','私たちがリハーサルを引き継いだ。']];
  const lookup = context.buildSprintExampleLookup(sample);
  assert.equal(lookup('TAKE OVER'),sample[1]);
  assert.equal(lookup('grow'),sample[0]);
  assert.equal(lookup('ill'),null);
  assert.equal(lookup('take rehearsal'),null);
});
