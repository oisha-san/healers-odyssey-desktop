const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'questions');
const topics = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'web', 'topics.json'), 'utf8'));
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
const all = files.flatMap((f) => { const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); return d.questions.map((q) => ({ ...q, spec: d.specialty, file: f })); });

test('bank loads and is non-trivial', () => { assert.ok(files.length >= 39); assert.ok(all.length >= 780); });
test('ids are unique and stable-looking', () => { const ids = new Set(all.map((q) => q.id)); assert.strictEqual(ids.size, all.length); assert.ok(all.every((q) => /^q_[0-9a-f]{8}$/.test(q.id))); });
test('every question is well formed', () => {
  for (const q of all) {
    assert.deepStrictEqual(Object.keys(q.options).sort(), ['A', 'B', 'C', 'D'], q.id);
    assert.ok(q.options[q.correct], q.id + ' correct letter');
    assert.strictEqual(new Set(Object.values(q.options)).size, 4, q.id + ' duplicate options');
    assert.ok(q.q.length > 20 && q.explanation.length > 20, q.id);
  }
});
test('specialties and topic tags exist in topics.json', () => {
  for (const q of all) { assert.ok(topics[q.spec], q.spec); for (const t of q.topics || []) assert.ok(topics[q.spec].includes(t), q.id + ' topic ' + t); }
});
test('hand-authored questions have no positional bias', () => {
  const mine = all.filter((q) => !q.autoTagged && q.topics && q.topics.length === 1 && q.file === 'cardiology.json');
  const c = { A: 0, B: 0, C: 0, D: 0 }; mine.forEach((q) => c[q.correct]++);
  assert.ok(Math.max(...Object.values(c)) / mine.length < 0.5, JSON.stringify(c));
});
test('every topic has at least one tagged question', () => {
  const have = new Set(all.flatMap((q) => (q.topics || []).map((t) => q.spec + '|||' + t)));
  const missing = Object.entries(topics).flatMap(([s, ts]) => ts.filter((t) => !have.has(s + '|||' + t)).map((t) => s + ': ' + t));
  assert.deepStrictEqual(missing, []);
});
test('correct answers are spread across A-D (no positional bias in new questions)', () => {
  const fresh = all.filter((q) => !q.autoTagged && q.topics && q.topics.length === 1);
  const c = { A: 0, B: 0, C: 0, D: 0 }; fresh.forEach((q) => c[q.correct]++);
  for (const k of Object.keys(c)) assert.ok(c[k] / fresh.length > 0.15 && c[k] / fresh.length < 0.4, JSON.stringify(c));
});
