// The end of the game: the win suggestion bar, Game over… (choose the
// winner by hand), and the end screen that shows everyone's role.

const WINNER_TITLES = {
  wolves: "The wolves win",
  village: "The village wins",
};

function endTitle(ended) {
  return ended.winner === "player"
    ? `${ended.name} wins`
    : WINNER_TITLES[ended.winner];
}

function endGame(winner, name = "") {
  snapshot();
  state.ended = { winner, name, round: state.round, phase: state.phase };
  commit();
  openEndScreen();
}

function openEndScreen() {
  const ended = state.ended;
  if (!ended) return;
  $("endDialog").dataset.winner = ended.winner;
  $("endWhen").textContent = `Ended on ${phaseLabel(ended.round, ended.phase)}`;
  $("endTitle").textContent = endTitle(ended);
  $("endList").replaceChildren(
    ...state.players.map((p, index) => {
      const team = teamOf(p.role);
      return el(
        "li",
        { className: "end-player" + (p.dead ? " is-dead" : "") },
        [
          el("span", { className: "end-name", textContent: playerLabel(p, index) }),
          el("span", { className: "end-role", textContent: p.role || "No role" }),
          team &&
            el("span", {
              className: `end-team team-${team}`,
              textContent: TEAM_LABELS[team],
            }),
          el("span", {
            className: "end-life",
            textContent: p.dead ? "Dead" : "Alive",
          }),
        ]
      );
    })
  );
  $("endDialog").returnValue = "";
  openModal($("endDialog"));
}

// The suggestion bar above the player list.
$("winBarDismiss").addEventListener("click", () => {
  state.dismissedWin = winCheck()?.key ?? "";
  save();
  renderWinBar();
});

$("winBarEnd").addEventListener("click", (e) => {
  endGame(e.currentTarget.dataset.winner);
});

// Game over…: pick the winner, including a player on their own side.
$("gameOverBtn").addEventListener("click", () => {
  const ownSide = state.players
    .map((p, index) => ({ p, index }))
    .filter(({ p }) => teamOf(p.role) === "own");
  const option = (label, winner, name = "") =>
    el("button", {
      type: "button",
      className: `btn winner-option team-${winner === "player" ? "own" : winner}`,
      textContent: label,
      dataset: { winner, name },
    });
  $("winnerOptions").replaceChildren(
    option("The wolves win", "wolves"),
    option("The village wins", "village"),
    ...ownSide.map(({ p, index }) => {
      const name = playerLabel(p, index);
      return option(`${name} wins (${p.role})`, "player", name);
    })
  );
  openModal($("winnerDialog"));
});

$("winnerOptions").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-winner]");
  if (!button) return;
  $("winnerDialog").close();
  endGame(button.dataset.winner, button.dataset.name);
});

$("winnerCancel").addEventListener("click", () => $("winnerDialog").close());

// Leaving the end screen either starts the next game or goes back to the
// board (the game wasn't over after all, or the moderator wants to look).
$("endNewGame").addEventListener("click", () => $("endDialog").close("new"));
$("endBack").addEventListener("click", () => $("endDialog").close("back"));

$("endDialog").addEventListener("close", () => {
  if ($("endDialog").returnValue === "new") {
    startNewGame();
    return;
  }
  // Back to the board, also by Esc: the game goes on, and the same
  // suggestion doesn't come straight back.
  state.ended = null;
  state.dismissedWin = winCheck()?.key ?? "";
  commit();
});
