// Export / Import: moves the whole game between devices as a file or pasted
// text. An installed app can't open share links (they open in the browser,
// which has its own saved data), so it needs a way in that isn't a URL.

const IMPORT_ERRORS = {
  empty: "Paste a share link first, or choose a file.",
  setups:
    "That's a saved-setups file, not a game. Import it under Saved setups at the bottom of the page.",
  other:
    "That isn't a Werewolf game. Paste a share link (it contains ?game=) or choose a werewolf-game.json file exported from this board.",
};

// Reads an exported file, a share link, or plain game JSON. Returns
// { game } or { error } (a key of IMPORT_ERRORS), so a wrong file can't wipe
// the board and the moderator learns what to do instead.
function parseGame(text) {
  text = text.trim();
  if (!text) return { error: "empty" };
  try {
    const link = text.match(/[?&]game=([^&\s]+)/);
    const data = JSON.parse(
      link && !text.startsWith("{") ? decodeURIComponent(link[1]) : text
    );
    const game = data?.game ?? data;
    if (Array.isArray(game?.players)) return { game: normalize(game) };
    if (Array.isArray(data?.setups) || Array.isArray(data)) return { error: "setups" };
    return { error: "other" };
  } catch {
    return { error: "other" };
  }
}

function importGame({ game, error }) {
  if (error) {
    // Shown in the dialog, next to what was pasted or chosen.
    $("transferError").textContent = IMPORT_ERRORS[error];
    $("transferError").hidden = false;
    return;
  }
  snapshot();
  state = game;
  commit();
  $("transferDialog").close();
  const players = state.players.length;
  toast(
    `Imported game: ${phaseLabel()}, ${plural(players, "player")}`,
    true
  );
}

$("transferBtn").addEventListener("click", () => {
  $("transferPaste").value = "";
  $("transferError").hidden = true;
  openModal($("transferDialog"));
});

$("transferClose").addEventListener("click", () =>
  $("transferDialog").close()
);

$("exportGame").addEventListener("click", () => {
  $("transferDialog").close();
  saveFile(
    "werewolf-game.json",
    JSON.stringify({ app: "werewolf", version: 1, game: state }, null, 2)
  );
});

$("importGame").addEventListener("click", () => $("importGameFile").click());

$("importGameFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = ""; // allow importing the same file again
  if (file) importGame(parseGame(await file.text()));
});

$("importPasted").addEventListener("click", () =>
  importGame(parseGame($("transferPaste").value))
);
