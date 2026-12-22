/* Teste de integração do controlador com um DOM simulado; não exige navegador. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const game = require("../js/game.js");
class Element {
  constructor() {
    this.children = []; this.listeners = {}; this.attributes = {}; this.dataset = {};
    this.value = ""; this.textContent = ""; this.disabled = false; this.open = false;
    const classes = new Set();
    this.classList = {
      add: c => classes.add(c), remove: c => classes.delete(c),
      contains: c => classes.has(c),
      toggle: (c, enabled) => enabled ? classes.add(c) : classes.delete(c)
    };
  }
  append(el) { this.children.push(el); }
  replaceChildren() { this.children = []; }
  setAttribute(k,v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  removeAttribute(k) { delete this.attributes[k]; }
  addEventListener(event, fn) { this.listeners[event] = fn; }
  dispatch(event) { this.listeners[event]?.({ preventDefault() {} }); }
  click() { if (!this.disabled) this.dispatch("click"); }
  focus() {}
  showModal() { this.open = true; }
  close() { this.open = false; this.dispatch("close"); }
}
function mount(storage) {
  const base = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(base, "index.html"), "utf8");
  const elements = Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m => [m[1],new Element()]));
  const window = new Element();
  window.BingoGame = game;
  const context = {
    window, document: { getElementById: id => elements[id], createElement: () => new Element() },
    localStorage: { getItem: k => storage[k] ?? null, setItem: (k,v) => { storage[k] = v; } },
    URL, URLSearchParams
  };
  vm.runInNewContext(fs.readFileSync(path.join(base, "js/app.js"), "utf8"), context);
  return elements;
}
test("fluxo completo da interface, persistência e URL do player", () => {
  const storage = {};
  let ui = mount(storage);
  assert.equal(ui["draw-number"].disabled, true);
  assert.equal(ui.board.children.length, 25);
  ui["new-card"].click();
  assert.equal(ui["confirm-dialog"].open, true);
  ui["confirm-new"].click();
  const input = ui["draw-number"];
  input.value = "12345"; input.dispatch("input"); ui["draw-form"].dispatch("submit");
  assert.equal(input.getAttribute("aria-invalid"), "true");
  input.value = "001234"; input.dispatch("input"); ui["draw-form"].dispatch("submit");
  assert.equal(input.readOnly, true);
  assert.equal(ui.start.disabled, true);
  let cells = ui.board.children.filter(el => el.dataset.index !== undefined);
  const numbers = cells.map(c => c.textContent);
  assert.equal(new Set(numbers).size, 24);
  cells[0].click();
  assert.equal(cells[0].classList.contains("marked"), true);
  ui = mount(storage);
  cells = ui.board.children.filter(el => el.dataset.index !== undefined);
  assert.deepEqual(cells.map(c => c.textContent), numbers);
  assert.equal(ui["draw-number"].value, "001234");
  assert.equal(cells[0].classList.contains("marked"), true);
  ui["new-card"].click(); ui["cancel-new"].click();
  assert.equal(cells[0].classList.contains("marked"), true);
  cells.slice(1, 23).forEach(c => c.click());
  assert.equal(ui.bingo.disabled, true);
  cells[23].click();
  assert.equal(ui.bingo.disabled, false);
  ui.bingo.click();
  assert.equal(ui["win-dialog"].open, true);
  const url = new URL(ui["music-player"].children[0].src);
  assert.equal(url.pathname, "/embed/C4I7W2pXzHE");
  assert.equal(url.searchParams.get("start"), "0");
  assert.equal(url.searchParams.get("end"), "10");
  ui["close-win"].click();
  assert.equal(ui["music-player"].children.length, 0);
  assert.equal(cells[0].disabled, true);
  ui["new-card"].click(); ui["confirm-new"].click();
  ui["draw-number"].value = "123456"; ui["draw-number"].dispatch("input");
  ui["draw-form"].dispatch("submit");
  assert.notDeepEqual(cells.map(c => c.textContent).sort(), numbers.sort());
  assert.equal(cells.filter(c => c.classList.contains("marked")).length, 0);
});
