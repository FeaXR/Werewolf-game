// Player list: adding, editing, toggling effects, notes, removing.

function addPlayer({ focus = true } = {}) {
  state.players.push(newPlayer());
  commit();
  if (focus) focusName(state.players.length - 1);
}

function focusName(index) {
  playerList
    .querySelector(`li[data-index="${index}"] .name`)
    ?.focus();
}

function playerIndex(target) {
  return Number(target.closest("li.player")?.dataset.index);
}

// While roles are hidden, tapping a cover shows that one player's role,
// notes and secret effects for a few seconds. Nothing is shown on hover
// or on taps elsewhere in the row.
const PEEK_MS = 4000;
const peekTimers = new WeakMap();

function rolesHidden() {
  return document.body.classList.contains("roles-hidden");
}

function rowOf(player) {
  return playerList.querySelector(
    `li[data-index="${state.players.indexOf(player)}"]`
  );
}

function peek(player) {
  clearTimeout(peekTimers.get(player));
  peeking.add(player);
  rowOf(player)?.classList.add("peeking");
  peekTimers.set(
    player,
    setTimeout(function hide() {
      const row = rowOf(player);
      // Keep it open while the moderator is still choosing a role or typing.
      if (row?.contains(document.activeElement) && document.hasFocus()) {
        peekTimers.set(player, setTimeout(hide, 1500));
        return;
      }
      peeking.delete(player);
      row?.classList.remove("peeking");
    }, PEEK_MS)
  );
}

function endAllPeeks() {
  state.players.forEach((p) => {
    clearTimeout(peekTimers.get(p));
    peeking.delete(p);
  });
  playerList
    .querySelectorAll(".peeking")
    .forEach((row) => row.classList.remove("peeking"));
}

function isCovered(player) {
  return rolesHidden() && !peeking.has(player);
}

// Typing updates the data without re-rendering so focus is kept.
playerList.addEventListener("input", (e) => {
  const player = state.players[playerIndex(e.target)];
  if (e.target.matches(".name")) player.name = e.target.value;
  else if (e.target.matches(".notes")) {
    if (peeking.has(player)) peek(player); // still typing: stay open
    player.notes = e.target.value;
    const toggle = e.target.closest("li").querySelector(".notes-toggle");
    toggle.classList.toggle("has-notes", !!player.notes);
  } else return;
  save();
});

playerList.addEventListener("change", (e) => {
  if (!e.target.matches(".role")) return;
  const player = state.players[playerIndex(e.target)];
  player.role = e.target.value;
  if (peeking.has(player)) peek(player);
  save();
  renderSummary();
});

// Enter in a name field jumps to the next player (or adds one).
playerList.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || !e.target.matches(".name")) return;
  e.preventDefault();
  const index = playerIndex(e.target);
  if (index === state.players.length - 1) addPlayer();
  else focusName(index + 1);
});

playerList.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action]");
  if (!button) return;
  const index = playerIndex(button);
  const player = state.players[index];

  switch (button.dataset.action) {
    case "peek": {
      peek(player);
      // Hand focus to what was uncovered, so the role can be changed by hand.
      const target = button.closest(".role-cell, .notes-cell");
      target?.querySelector("select, textarea")?.focus({ preventScroll: true });
      return;
    }
    case "dead":
      player.dead = !player.dead;
      break;
    case "effect": {
      const effect = button.dataset.effect;
      // A covered secret effect can't be read, so tapping it uncovers the
      // row first instead of changing it blind.
      if (button.classList.contains("secret") && isCovered(player)) {
        peek(player);
        return;
      }
      if (button.classList.contains("secret")) peek(player);
      player.effects = player.effects.includes(effect)
        ? player.effects.filter((x) => x !== effect)
        : [...player.effects, effect];
      break;
    }
    case "notes":
      // Close an empty box; a box with text stays open and gets focus.
      if (openNotes.has(player) && !player.notes) openNotes.delete(player);
      else openNotes.add(player);
      commit();
      playerList
        .querySelector(`li[data-index="${index}"] .notes`)
        ?.focus();
      return;
    case "remove":
      snapshot();
      state.players.splice(index, 1);
      toast(`Removed ${player.name || `player ${index + 1}`}`, true);
      break;
  }
  commit();
});

$("addPlayerBtn").addEventListener("click", () => addPlayer());
