const { test } = require("node:test");
const assert = require("node:assert/strict");
const game = require("../js/game.js");

const draft = (code = "000123") => game.updateDraft(game.newCard(game.initialState()), code);
const active = () => game.start(draft());

test("requer 6 dígitos e conserva zeros à esquerda", () => {
  for (const code of ["", "12345", "1234567", "abc123", "12 345"]) assert.equal(game.isDrawCode(code), false);
  assert.equal(game.isDrawCode("000123"), true);
  assert.equal(game.updateDraft(draft(), "A12.34567").drawCode, "123456");
  assert.equal(game.start(draft("12345")).phase, "draft");
  assert.equal(active().drawCode, "000123");
});

test("gera 24 valores únicos entre 1 e 75", () => {
  for (let i = 0; i < 1000; i++) {
    const values = game.generateNumbers();
    assert.equal(game.validNumbers(values), true);
  }
});

test("bloqueia sorteio depois de iniciar", () => {
  const s = active();
  assert.equal(game.updateDraft(s, "987654"), s);
  assert.equal(game.start(s), s);
  assert.equal(game.restore(JSON.stringify(s)).drawCode, "000123");
});

test("nova cartela apaga marcações e gera outro conjunto", () => {
  const old = game.toggle(active(), 1);
  const next = game.start(game.updateDraft(game.newCard(old), "111111"));
  assert.equal(next.drawCode, "111111");
  assert.equal(next.marked.length, 0);
  assert.notDeepEqual([...old.numbers].sort(), [...next.numbers].sort());
});

test("marcação alterna e só libera bingo com cartela cheia", () => {
  let s = active();
  const number = s.numbers[0];
  assert.equal(game.hasBingo(s), false);
  s = game.toggle(s, number);
  assert.deepEqual(s.marked, [number]);
  s = game.toggle(s, number);
  assert.equal(s.marked.length, 0);
  assert.equal(game.celebrate(s), s);
  for (const n of s.numbers.slice(0, 23)) s = game.toggle(s, n);
  assert.equal(game.hasBingo(s), false);
  s = game.toggle(s, s.numbers[23]);
  assert.equal(game.hasBingo(s), true);
  s = game.celebrate(s);
  assert.equal(s.celebrated, true);
  assert.equal(game.toggle(s, number), s);
  assert.deepEqual(game.restore(JSON.stringify(s)), s);
});

test("recupera marcações persistidas e descarta dados inválidos", () => {
  const s = active();
  const marked = game.toggle(s, s.numbers[0]);
  assert.deepEqual(game.restore(JSON.stringify(marked)), marked);
  assert.deepEqual(game.restore("{erro"), game.initialState());
  assert.deepEqual(game.restore(JSON.stringify({ ...s, numbers: Array(24).fill(1) })), game.initialState());
});
