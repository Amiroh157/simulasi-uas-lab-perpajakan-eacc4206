// Jalankan: node --test belajar.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { questions, flashcards, exercises, parseRupiah } = require('./belajar-data.js');

test('cakupan enam modul dan ID unik', () => {
  assert.equal(questions.length, 24);
  assert.equal(flashcards.length, 18);
  assert.equal(exercises.length, 6);
  assert.equal(new Set(questions.map((q) => q.id)).size, 24);
  assert.equal(new Set(exercises.map((e) => e.id)).size, 6);
  for (let module = 1; module <= 6; module++) {
    assert.equal(questions.filter((q) => q.module === module).length, 4);
    assert.equal(flashcards.filter((q) => q.module === module).length, 3);
    assert.equal(exercises.filter((q) => q.module === module).length, 1);
  }
  for (const q of questions) {
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
    assert.ok(q.explanation.length > 30);
  }
});
test('parser rupiah tidak menafsirkan desimal atau teks sebagai ribuan', () => {
  for (const [input, expected] of [['2.000.000', 2000000], ['2000000', 2000000], [' 0 ', 0], ['11.000', 11000]]) assert.equal(parseRupiah(input), expected);
  for (const input of ['', ' ', '2,5', '2.5', '-1', 'Rp2000', '2.000,00', '2e6', '1 000', '<script>', '9007199254740992', 'Infinity']) assert.equal(parseRupiah(input), null);
});
test('jawaban latihan cocok dengan hitungan independen', () => {
  const expected = [
    0.05 * (0.5 * 80000000),
    0.025 * ((100000000 + 5000000 + 15000000) * 1.1),
    500000000 + 20000000 + 5000000 + (40000000 - 30000000) - 15000000,
    Math.round(0.12 * 11 / 12 * (200000000 - 100000000) - 3000000),
    0.05 * (Math.max(850000000, 900000000) - 80000000),
    110000000 * 0.02 * 5
  ];
  assert.deepEqual(exercises.map((e) => e.answer), expected.map(Math.round));
});
