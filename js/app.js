/* Interface e persistência local. A música é reproduzida pelo player oficial. */
(function () {
  "use strict";
  const game = window.BingoGame;
  const $ = id => document.getElementById(id);
  const ui = {
    form: $("draw-form"), input: $("draw-number"), start: $("start"), newCard: $("new-card"),
    help: $("draw-help"), board: $("board"), progress: $("progress"), bingo: $("bingo"),
    bingoHelp: $("bingo-help"), warning: $("storage-warning"), confirm: $("confirm-dialog"),
    confirmText: $("confirm-text"), cancelNew: $("cancel-new"), confirmNew: $("confirm-new"),
    win: $("win-dialog"), winDraw: $("win-draw"), player: $("music-player"), closeWin: $("close-win")
  };
  let state = game.initialState();
  try { state = game.restore(localStorage.getItem(game.STORAGE_KEY)); }
  catch (_) { ui.warning.hidden = false; }

  function save() {
    try { localStorage.setItem(game.STORAGE_KEY, JSON.stringify(state)); ui.warning.hidden = true; }
    catch (_) { ui.warning.hidden = false; }
  }
  const cells = [];
  for (let i = 0; i < 25; i++) {
    if (i === 12) {
      const center = document.createElement("div");
      center.className = "cell free";
      center.setAttribute("aria-label", "Casa central livre");
      const img = document.createElement("img");
      img.src = "./assets/logo.webp";
      img.alt = "";
      img.width = 1536;
      img.height = 1024;
      center.append(img);
      ui.board.append(center);
      continue;
    }
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.dataset.index = String(cells.length);
    cell.disabled = true;
    cell.setAttribute("aria-label", "Casa vazia");
    cell.addEventListener("click", () => {
      const number = state.numbers[Number(cell.dataset.index)];
      const next = game.toggle(state, number);
      if (next !== state) { state = next; save(); render(); }
    });
    cells.push(cell);
    ui.board.append(cell);
  }
  function render() {
    const active = state.phase === "active";
    const draft = state.phase === "draft";
    const complete = game.hasBingo(state);
    ui.input.disabled = !draft && !active;
    ui.input.readOnly = active;
    ui.input.value = state.drawCode;
    ui.input.removeAttribute("aria-invalid");
    ui.start.disabled = !draft;
    ui.help.classList.remove("error");
    ui.help.textContent = active ? "🔒 Número do sorteio bloqueado." :
      draft ? "Informe exatamente 6 algarismos." : "Clique em Nova cartela para começar.";

    cells.forEach((cell, i) => {
      const number = active ? state.numbers[i] : undefined;
      const marked = active && state.marked.includes(number);
      cell.disabled = !active || state.celebrated;
      cell.textContent = number ?? "";
      cell.classList.toggle("marked", marked);
      cell.setAttribute("aria-pressed", String(marked));
      cell.setAttribute("aria-label", active ? `Número ${number}${marked ? ", marcado" : ", não marcado"}` : "Casa vazia");
    });
    ui.progress.textContent = `${state.marked.length} de ${game.SIZE} marcados`;
    ui.bingo.disabled = !complete;
    ui.bingo.classList.toggle("ready", complete && !state.celebrated);
    ui.bingoHelp.textContent = state.celebrated ? "Cartela completa! Parabéns!" :
      complete ? "Cartela completa! Você já pode gritar bingo!" :
      active ? "Toque nos números sorteados. Toque novamente se precisar desmarcar." :
      "Marque todos os 24 números para liberar o bingo.";
  }
  ui.newCard.addEventListener("click", () => {
    ui.confirmText.textContent = state.phase === "idle" ?
      "Deseja gerar uma nova cartela e informar o número do sorteio?" :
      "A cartela atual, o número do sorteio e as marcações serão substituídos. Deseja continuar?";
    ui.confirm.showModal();
    ui.cancelNew.focus();
  });
  ui.cancelNew.addEventListener("click", () => ui.confirm.close());
  ui.confirmNew.addEventListener("click", () => {
    state = game.newCard(state);
    save();
    ui.confirm.close();
    render();
    ui.input.focus();
  });
  ui.input.addEventListener("input", () => {
    state = game.updateDraft(state, ui.input.value);
    ui.input.value = state.drawCode;
    ui.input.removeAttribute("aria-invalid");
    ui.help.classList.remove("error");
    ui.help.textContent = "Informe exatamente 6 algarismos.";
    save();
  });
  ui.form.addEventListener("submit", event => {
    event.preventDefault();
    if (state.phase !== "draft") return;
    if (!game.isDrawCode(state.drawCode)) {
      ui.help.textContent = "Digite um número com exatamente 6 algarismos.";
      ui.help.classList.add("error");
      ui.input.setAttribute("aria-invalid", "true");
      ui.input.focus();
      return;
    }
    state = game.start(state);
    save();
    render();
    cells[0].focus({ preventScroll: true });
  });

  function stopMusic() { ui.player.replaceChildren(); }
  function playMusic() {
    stopMusic();
    const frame = document.createElement("iframe");
    const url = new URL("https://www.youtube.com/embed/C4I7W2pXzHE");
    url.search = new URLSearchParams({ autoplay: "1", start: "0", end: "10", playsinline: "1", rel: "0" }).toString();
    frame.src = url.href;
    frame.title = "Música de comemoração do Bingo da Virada";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;
    ui.player.append(frame);
  }
  ui.bingo.addEventListener("click", () => {
    if (!game.hasBingo(state)) return;
    state = game.celebrate(state);
    save();
    render();
    ui.winDraw.textContent = `Sorteio nº ${state.drawCode} • 24 de 24 números`;
    ui.win.showModal();
    playMusic();
  });
  ui.closeWin.addEventListener("click", () => ui.win.close());
  ui.win.addEventListener("close", stopMusic);
  ui.win.addEventListener("cancel", stopMusic);
  // Sincroniza mudanças vindas de outras abas da mesma origem.
  window.addEventListener("storage", event => {
    if (event.key !== game.STORAGE_KEY && event.key !== null) return;
    if (ui.win.open) ui.win.close();
    if (ui.confirm.open) ui.confirm.close();
    state = game.restore(event.newValue);
    render();
  });
  render();
})();
