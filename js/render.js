// Draws the summary, player list and manager lists from `state`.

// Players whose (still empty) notes box was opened. A note with text is
// always shown, so this only matters until something is typed.
const openNotes = new WeakSet();

// Players whose role is uncovered for a moment while roles are hidden.
const peeking = new WeakSet();

// The cover drawn over a role or notes while roles are hidden. Every cover
// is the same size and says the same thing, so it gives nothing away.
function roleCover(label, index) {
  return el("button", {
    type: "button",
    className: "cover",
    textContent: label,
    title: "Show for a few seconds",
    "aria-label": `${label}: show player ${index + 1}'s role for a few seconds`,
    dataset: { action: "peek" },
  });
}

// Browser and installed-app bar colours for each phase, matching --bg.
const PHASE_BAR_COLORS = {
  night: { dark: "#11131c", light: "#e8eaf1" },
  day: { dark: "#16120e", light: "#f3f1ec" },
};

// Night or day sets the board's light (see the THEME section of style.css).
function renderPhase() {
  document.body.dataset.phase = state.phase;
  const colors = PHASE_BAR_COLORS[state.phase];
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => {
      meta.content = meta.media.includes("light") ? colors.light : colors.dark;
    });
}

function render() {
  renderPhase();
  renderToolbar();
  renderSummary();
  renderPlayers();
  renderList("role", state.roles, $("roleList"), $("roleCount"));
  renderList("status", state.effects, $("statusList"), $("statusCount"));
}

// Before anyone has a role, the main button deals; after that it moves the
// game on to the next phase.
function renderToolbar() {
  const dealt = state.players.some((p) => p.role);
  $("nextTurnBtn").hidden = !dealt;
  $("dealStartBtn").hidden = dealt;
  $("dealStartBtn").disabled = !state.players.length;
  const next =
    state.phase === "night"
      ? phaseLabel(state.round, "day")
      : phaseLabel(state.round + 1, "night");
  $("nextTurnBtn").replaceChildren(
    el("span", { className: "next-verb", textContent: "Start " }),
    `${next} →`
  );
  $("nextTurnBtn").title =
    state.phase === "night"
      ? `Move on to ${next} (N)`
      : `Move on to ${next}. Effects that last one round are cleared. (N)`;
}

/* ------------------------------
   WIN CHECK
------------------------------ */
// Suggests a winner when the numbers say the game is over; the moderator
// confirms. Returns null when there's nothing to suggest.
//   Village wins: nobody alive is on the wolves' team.
//   Wolves win: living wolves are at least as many as everyone else alive.
function winCheck() {
  const withTeam = state.players.filter((p) => p.role);
  // Only once the game has wolves, and not when everyone plays alone.
  if (!withTeam.some((p) => teamOf(p.role) === "wolves")) return null;
  const alive = state.players.filter((p) => !p.dead);
  const wolves = alive.filter((p) => teamOf(p.role) === "wolves").length;
  const others = alive.length - wolves;
  const ownSide = alive
    .map((p) => ({ p, index: state.players.indexOf(p) }))
    .filter(({ p }) => teamOf(p.role) === "own");
  let winner = null;
  if (!wolves) winner = "village";
  else if (wolves >= others) winner = "wolves";
  if (!winner) return null;
  return { winner, wolves, others, ownSide, key: `${winner}:${wolves}:${others}` };
}

function renderWinBar() {
  const check = winCheck();
  const bar = $("winBar");
  const show = check && !state.ended && check.key !== state.dismissedWin;
  bar.hidden = !show;
  if (!show) return;
  // With roles hidden, onlookers shouldn't learn the balance of the game.
  let text;
  if (document.body.classList.contains("roles-hidden"))
    text = "A win condition may be met.";
  else {
    text =
      check.winner === "village"
        ? "No wolves are left alive."
        : `Wolves have reached parity: ${
            check.wolves === 1 ? "1 wolf" : `${check.wolves} wolves`
          }, ${plural(
            check.others,
            "other player"
          )} alive.`;
    if (check.ownSide.length)
      text += ` Still alive on their own side: ${check.ownSide
        .map(({ p, index }) => `${playerLabel(p, index)} (${p.role})`)
        .join(", ")}.`;
  }
  $("winBarText").textContent = `${text} End the game?`;
  $("winBarEnd").dataset.winner = check.winner;
}

function renderSummary() {
  const total = state.players.length;
  const dead = state.players.filter((p) => p.dead).length;
  $("summary").replaceChildren(
    el("span", { className: `stat phase is-${state.phase}` }, [
      state.phase === "day" ? "Day " : "Night ",
      el("strong", { textContent: state.round }),
    ]),
    el("span", { className: "stat" }, [
      el("strong", { textContent: total }),
      ` player${total === 1 ? "" : "s"}`,
    ]),
    el("span", { className: "stat alive" }, [
      el("strong", { textContent: total - dead }),
      " alive",
    ]),
    el("span", { className: "stat dead" }, [
      el("strong", { textContent: dead }),
      " dead",
    ])
  );

  // Teams, then roles, still in play among living players.
  const living = state.players.filter((p) => !p.dead);
  const teamCounts = TEAMS.map((team) => [
    team,
    living.filter((p) => p.role && teamOf(p.role) === team).length,
  ]).filter(([, n]) => n);
  const counts = new Map();
  living.forEach((p) => {
    const role = p.role || "Unassigned";
    counts.set(role, (counts.get(role) || 0) + 1);
  });
  $("tally").replaceChildren(
    ...teamCounts.map(([team, n]) =>
      el("span", {
        className: `tally-item team team-${team}`,
        textContent: `${TEAM_LABELS[team]} ${n}`,
      })
    ),
    teamCounts.length && el("span", { className: "tally-gap", "aria-hidden": "true" }),
    ...[...counts].map(([role, n]) =>
      el("span", {
        className:
          "tally-item" + (role === "Unassigned" ? " muted" : ""),
        textContent: `${role} × ${n}`,
      })
    )
  );
  renderWinBar();
  renderEffectLegend();
}

function renderEffectLegend() {
  const legend = $("effectLegend");
  const roundEffects = state.effects.filter((e) => e.duration === "turn");
  legend.hidden = !roundEffects.length || !state.players.length;
  const nextNight = phaseLabel(state.round + 1, "night");
  legend.replaceChildren(
    el("span", { className: "legend-chip", textContent: "Dashed" }),
    ` effects last one round and clear when ${nextNight} starts.`
  );
}

function renderPlayers() {
  $("emptyState").hidden = state.players.length > 0;

  playerList.replaceChildren(
    ...state.players.map((player, index) => {
      const roleSelect = el(
        "select",
        {
          className: "role",
          "aria-label": `Role for player ${index + 1}`,
        },
        [
          el("option", { value: "", textContent: "Select role" }),
          ...state.roles.map((role) =>
            el("option", { value: role, textContent: role })
          ),
        ]
      );
      roleSelect.value = player.role;

      const effects = state.effects.map(({ name, duration, secret }) =>
        el("button", {
          type: "button",
          className: `chip toggle lasts-${duration}` + (secret ? " secret" : ""),
          textContent: name,
          title:
            duration === "turn"
              ? "Lasts one round: cleared when the next night starts"
              : "Lasts the whole game",
          "aria-pressed": player.effects.includes(name),
          dataset: { action: "effect", effect: name },
        })
      );

      const notesOpen = !!player.notes || openNotes.has(player);

      return el(
        "li",
        {
          className:
            "player" +
            (player.dead ? " is-dead" : "") +
            (peeking.has(player) ? " peeking" : ""),
          dataset: { index },
        },
        [
          el("button", {
            type: "button",
            className: "player-number handle",
            textContent: index + 1,
            title: "Drag to reorder, or focus and use ↑ ↓",
            "aria-label": `Move player ${index + 1}. Use arrow keys to reorder.`,
          }),
          el("input", {
            type: "text",
            className: "name",
            value: player.name,
            title: player.name,
            placeholder: "Player name",
            "aria-label": `Name of player ${index + 1}`,
            autocomplete: "off",
          }),
          el("div", { className: "role-cell" }, [
            roleSelect,
            roleCover("Role hidden", index),
          ]),
          el("div", { className: "effects" }, [
            player.seen &&
              el("span", {
                className: "seen-badge",
                textContent: "Saw role",
                title: "Looked at their role when the phone was passed round",
              }),
            ...effects,
          ]),
          el("button", {
            type: "button",
            className: "btn life",
            textContent: player.dead ? "Dead" : "Alive",
            "aria-pressed": player.dead,
            title: player.dead ? "Revive player" : "Mark as dead",
            dataset: { action: "dead" },
          }),
          el("button", {
            type: "button",
            className:
              "btn icon notes-toggle" + (player.notes ? " has-notes" : ""),
            textContent: "✎︎", // text style, not emoji
            title: player.notes ? "Edit notes" : "Add notes",
            "aria-label": `Notes for player ${index + 1}`,
            "aria-expanded": notesOpen,
            dataset: { action: "notes" },
          }),
          el("button", {
            type: "button",
            className: "btn icon remove icon-delete",
            title: "Remove player",
            "aria-label": `Remove player ${index + 1}`,
            dataset: { action: "remove" },
          }),
          notesOpen &&
            el("div", { className: "notes-cell" }, [
              el("textarea", {
                className: "notes",
                value: player.notes,
                rows: 2,
                placeholder: "Notes: claims, votes, suspicions…",
                "aria-label": `Notes for player ${index + 1}`,
              }),
              roleCover("Notes hidden", index),
            ]),
        ]
      );
    })
  );
}

function renderList(kind, items, listEl, countEl) {
  countEl.textContent = items.length;
  listEl.replaceChildren(
    ...items.map((entry, index) => {
      const item = kind === "role" ? entry : entry.name;
      return el("li", { className: "chip" }, [
        item,
        kind === "status" &&
          el("button", {
            type: "button",
            className: `chip-duration lasts-${entry.duration}`,
            textContent: entry.duration === "turn" ? "1 round" : "game",
            title: `${item} lasts ${
              entry.duration === "turn"
                ? "one round (a night and the day after)"
                : "the whole game"
            }. Click to change.`,
            dataset: { index },
          }),
        kind === "role" &&
          el("button", {
            type: "button",
            className: `chip-team team-${teamOf(item)}`,
            textContent: TEAM_LABELS[teamOf(item)].toLowerCase(),
            title: `${item} plays for ${
              { wolves: "the wolves", village: "the village", own: "their own side" }[
                teamOf(item)
              ]
            }. Click to change.`,
            dataset: { index },
          }),
        kind === "status" &&
          el("button", {
            type: "button",
            className: "chip-secret" + (entry.secret ? " is-secret" : ""),
            textContent: entry.secret ? "secret" : "shown",
            title: entry.secret
              ? `${item} is hidden along with roles. Click to always show it.`
              : `${item} stays visible when roles are hidden. Click to hide it with roles.`,
            "aria-pressed": entry.secret,
            dataset: { index },
          }),
        el("button", {
          type: "button",
          className: "chip-remove icon-delete",
          title: `Remove ${item} (also from every player)`,
          "aria-label": `Remove ${item}`,
          dataset: { kind, index },
        }),
      ]);
    })
  );
}
