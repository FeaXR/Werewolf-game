// Toolbar buttons: next turn, new game, share link, hide roles, and the
// Game menu that holds the actions used once a game or less.

const gameMenu = $("gameMenu");
const menuIsPopover = typeof gameMenu.showPopover === "function";

// On wide screens the menu drops down under its button; on phones it rises
// from the bottom bar (positioned in CSS).
function placeGameMenu() {
  if (matchMedia("(max-width: 760px)").matches) {
    gameMenu.style.removeProperty("top");
    gameMenu.style.removeProperty("left");
    return;
  }
  const button = $("gameMenuBtn").getBoundingClientRect();
  const width = gameMenu.offsetWidth || 220;
  gameMenu.style.top = `${button.bottom + 6}px`;
  gameMenu.style.left = `${Math.max(
    8,
    Math.min(button.left, innerWidth - width - 8)
  )}px`;
}

if (menuIsPopover) {
  gameMenu.addEventListener("toggle", (e) => {
    const open = e.newState === "open";
    $("gameMenuBtn").setAttribute("aria-expanded", open);
    if (open) {
      placeGameMenu();
      gameMenu.querySelector(".menu-item:not([hidden])")?.focus();
    }
  });
} else {
  // Older browsers: toggle it by hand.
  $("gameMenuBtn").addEventListener("click", () => {
    const open = gameMenu.classList.toggle("open");
    $("gameMenuBtn").setAttribute("aria-expanded", open);
    if (open) placeGameMenu();
  });
}

function closeGameMenu() {
  if (menuIsPopover) gameMenu.hidePopover();
  else gameMenu.classList.remove("open");
  $("gameMenuBtn").setAttribute("aria-expanded", false);
}

// Picking anything closes the menu.
gameMenu.addEventListener("click", (e) => {
  if (e.target.closest(".menu-item")) closeGameMenu();
});

// Arrow keys move between items, like a native menu.
gameMenu.addEventListener("keydown", (e) => {
  if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
  e.preventDefault();
  const items = [...gameMenu.querySelectorAll(".menu-item:not([hidden])")];
  const at = items.indexOf(document.activeElement);
  const step = e.key === "ArrowDown" ? 1 : -1;
  items[(at + step + items.length) % items.length]?.focus();
});

// Night n → Day n → Night n+1. One-round effects clear as each new night
// starts.
$("nextTurnBtn").addEventListener("click", () => {
  snapshot();
  let cleared = 0;
  if (state.phase === "night") state.phase = "day";
  else {
    state.phase = "night";
    state.round++;
    const roundOnly = state.effects
      .filter((e) => e.duration === "turn")
      .map((e) => e.name);
    state.players.forEach((p) => {
      const kept = p.effects.filter((name) => !roundOnly.includes(name));
      cleared += p.effects.length - kept.length;
      p.effects = kept;
    });
  }
  state.players.forEach((p) => (p.seen = false));
  commit();
  toast(
    `${phaseLabel()} begins` +
      (cleared ? `: cleared ${plural(cleared, "one-round effect")}` : ""),
    true
  );
});

// Spells out what New game would throw away, or "" if there's nothing.
function newGameLosses() {
  const count = (test) => state.players.filter(test).length;
  const losses = [
    [count((p) => p.role), "role"],
    [count((p) => p.dead), "death"],
    [state.players.reduce((n, p) => n + p.effects.length, 0), "effect"],
    [count((p) => p.notes.trim()), "note"],
  ]
    .filter(([n]) => n)
    .map(([n, word]) => plural(n, word));
  if (state.round > 1 || state.phase === "day")
    losses.push(`the phase (${phaseLabel()})`);
  if (!losses.length) return "";
  return losses.length === 1
    ? losses[0]
    : `${losses.slice(0, -1).join(", ")} and ${losses.at(-1)}`;
}

$("resetBtn").addEventListener("click", async () => {
  const losses = newGameLosses();
  if (
    losses &&
    !(await confirmAction({
      title: "Start a new game?",
      message: `This clears ${losses}. Player names stay.`,
      confirm: "Clear and start over",
    }))
  )
    return;
  startNewGame();
});

// Same players, fresh game. Asked for by New game… or the end screen.
function startNewGame() {
  snapshot();
  state.players = state.players.map((p) => newPlayer(p.name));
  state.round = 1;
  state.phase = "night";
  state.ended = null;
  state.dismissedWin = "";
  revealResume = null;
  commit();
  toast("New game: roles, deaths, effects and notes cleared", true);
}

$("shareBtn").addEventListener("click", async () => {
  const url =
    location.origin +
    location.pathname +
    "?game=" +
    encodeURIComponent(JSON.stringify(state));
  try {
    await navigator.clipboard.writeText(url);
    toast("Share link copied to clipboard");
  } catch {
    window.prompt("Copy this link:", url);
  }
});

function setRolesHidden(hidden) {
  endAllPeeks();
  endTallyPeek();
  document.body.classList.toggle("roles-hidden", hidden);
  renderWinBar();
  // The label stays "Hide roles"; the lit, pressed look says it's on.
  $("hideRolesBtn").setAttribute("aria-pressed", hidden);
  $("hideRolesBtn").title = hidden
    ? "Roles are covered. Press to show them again. (H)"
    : "Cover roles so nearby players can't see them (H)";
  setPref("hidden", hidden);
}

// The role tally can be uncovered for a few seconds too.
let tallyPeekTimer;
function endTallyPeek() {
  clearTimeout(tallyPeekTimer);
  document.body.classList.remove("tally-peeking");
}
$("tallyCover").addEventListener("click", () => {
  document.body.classList.add("tally-peeking");
  clearTimeout(tallyPeekTimer);
  tallyPeekTimer = setTimeout(endTallyPeek, PEEK_MS);
});

$("helpBtn").addEventListener("click", () => openModal($("helpDialog")));
$("helpClose").addEventListener("click", () => $("helpDialog").close());

$("hideRolesBtn").addEventListener("click", () =>
  setRolesHidden(!document.body.classList.contains("roles-hidden"))
);

// Keyboard shortcuts for a moderator at a laptop: each presses the button it
// names, so undo, confirmations and everything else behave the same. Off
// while typing, while a dialog or the Game menu is open, and with
// Ctrl/⌘/Alt held, so the browser's own shortcuts still work.
const SHORTCUTS = {
  n: () => pressIfShown($("nextTurnBtn")),
  h: () => $("hideRolesBtn").click(),
  t: () => $("timerBtn").click(),
  d: () => state.players.length && !state.ended && openDealDialog(),
  "?": () => $("helpBtn").click(),
};

function pressIfShown(button) {
  if (!button.hidden && !button.disabled) button.click();
}

function menuOpen() {
  try {
    return $("gameMenu").matches(":popover-open");
  } catch {
    return false;
  }
}

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const key = e.key === "?" ? "?" : e.shiftKey ? "" : e.key.toLowerCase();
  const action = SHORTCUTS[key];
  if (!action) return;
  if (e.target.closest("input, textarea, select, [contenteditable]")) return;
  if (document.querySelector("dialog[open]") || menuOpen()) return;
  e.preventDefault();
  action();
});
