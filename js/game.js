/* Motor do bingo: regras puras, sem dependências de HTML ou de servidor. */
(function (root) {
  "use strict";
  const SIZE = 24;
  const MAX = 75;
  const VERSION = 1;
  const STORAGE_KEY = "bingo-da-virada:v1";
  const isDrawCode = value => typeof value === "string" && /^[0-9]{6}$/.test(value);
  const validNumbers = numbers => Array.isArray(numbers) && numbers.length === SIZE &&
    new Set(numbers).size === SIZE && numbers.every(n => Number.isInteger(n) && n >= 1 && n <= MAX);
  const signature = numbers => [...numbers].sort((a, b) => a - b).join(",");
  function randomBelow(max) {
    // Amostragem sem viés de módulo com Web Crypto, quando disponível.
    if (root.crypto && typeof root.crypto.getRandomValues === "function") {
      const buffer = new Uint32Array(1);
      const limit = Math.floor(4294967296 / max) * max;
      do { root.crypto.getRandomValues(buffer); } while (buffer[0] >= limit);
      return buffer[0] % max;
    }
    return Math.floor(Math.random() * max);
  }
  function generateNumbers(previous = []) {
    const pool = Array.from({ length: MAX }, (_, i) => i + 1);
    for (let i = 0; i < SIZE; i++) {
      const j = i + randomBelow(MAX - i);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const result = pool.slice(0, SIZE);
    // Garante que uma nova cartela não repita exatamente o conjunto anterior.
    if (validNumbers(previous) && signature(result) === signature(previous)) {
      result[SIZE - 1] = pool[SIZE];
    }
    return result;
  }
  function initialState() {
    return { version: VERSION, phase: "idle", drawCode: "", numbers: [], marked: [], previous: [], celebrated: false };
  }
  function newCard(state) {
    return { ...initialState(), phase: "draft", previous: validNumbers(state.numbers) ? [...state.numbers] : [...state.previous] };
  }
  function updateDraft(state, value) {
    if (state.phase !== "draft") return state;
    return { ...state, drawCode: String(value).replace(/[^0-9]/g, "").slice(0, 6) };
  }
  function start(state) {
    if (state.phase !== "draft" || !isDrawCode(state.drawCode)) return state;
    return { ...state, phase: "active", numbers: generateNumbers(state.previous), previous: [], marked: [], celebrated: false };
  }
  function toggle(state, number) {
    if (state.phase !== "active" || state.celebrated || !state.numbers.includes(number)) return state;
    const marked = state.marked.includes(number) ? state.marked.filter(n => n !== number) : [...state.marked, number];
    return { ...state, marked };
  }
  function hasBingo(state) {
    return state.phase === "active" && validNumbers(state.numbers) && state.numbers.every(n => state.marked.includes(n));
  }
  function celebrate(state) {
    return hasBingo(state) ? { ...state, celebrated: true } : state;
  }
  function restore(raw) {
    if (typeof raw !== "string") return initialState();
    try {
      const s = JSON.parse(raw);
      if (!s || s.version !== VERSION) return initialState();
      if (s.phase === "draft" && typeof s.drawCode === "string" && /^[0-9]{0,6}$/.test(s.drawCode)) {
        return { ...initialState(), phase: "draft", drawCode: s.drawCode, previous: validNumbers(s.previous) ? [...s.previous] : [] };
      }
      if (s.phase === "active" && isDrawCode(s.drawCode) && validNumbers(s.numbers) && Array.isArray(s.marked)) {
        const marked = [...new Set(s.marked.filter(n => s.numbers.includes(n)))];
        return { ...initialState(), phase: "active", drawCode: s.drawCode, numbers: [...s.numbers],
          marked, celebrated: s.celebrated === true && marked.length === SIZE };
      }
    } catch (_) { /* Estado inválido: inicia sem cartela. */ }
    return initialState();
  }
  const api = Object.freeze({ SIZE, MAX, STORAGE_KEY, isDrawCode, validNumbers, generateNumbers, initialState, newCard, updateDraft, start, toggle, hasBingo, celebrate, restore });
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.BingoGame = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
