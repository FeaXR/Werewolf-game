// Deal roles: pick how many of each role to hand out, shuffle them onto the
// players, then optionally pass the phone around so each player privately
// sees their own role.

// Whether the deal leaves players who already have a role as they are.
function keepingAssigned() {
  return (
    $("dealKeep").checked && state.players.some((p) => p.role)
  );
}

// What a deal would hand out. Keeping assigned players, the roles they hold
// count toward the chosen totals and only the others are dealt to.
//   seats: the players being dealt to (indices into state.players)
//   counts: how many of each role are left to deal
//   dealt: roles chosen to deal, rest: seats left for the "everyone else" role
function dealPlan(keep = keepingAssigned()) {
  const seats = state.players
    .map((p, i) => (keep && p.role ? null : i))
    .filter((i) => i !== null);
  const held = {};
  if (keep)
    state.players.forEach((p) => {
      if (p.role) held[p.role] = (held[p.role] || 0) + 1;
    });
  const counts = {};
  state.roles.forEach((role) => {
    const left = (state.deal.counts[role] || 0) - (held[role] || 0);
    if (left > 0) counts[role] = left;
  });
  const dealt = Object.values(counts).reduce((sum, n) => sum + n, 0);
  return {
    seats,
    counts,
    dealt,
    players: seats.length,
    kept: state.players.length - seats.length,
    rest: seats.length - dealt,
  };
}

function renderDealDialog() {
  const { counts } = state.deal;

  $("dealCounts").replaceChildren(
    ...state.roles.map((role) =>
      el("li", { className: "deal-row" }, [
        el("span", { className: "deal-role", textContent: role }),
        el("button", {
          type: "button",
          className: "btn icon",
          textContent: "−",
          "aria-label": `One fewer ${role}`,
          disabled: !counts[role],
          dataset: { role, step: -1 },
        }),
        el("output", {
          className: "deal-count",
          textContent: counts[role] || 0,
          "aria-label": `${role} count`,
        }),
        el("button", {
          type: "button",
          className: "btn icon",
          textContent: "+",
          "aria-label": `One more ${role}`,
          dataset: { role, step: 1 },
        }),
      ])
    )
  );

  $("dealFill").replaceChildren(
    el("option", { value: "", textContent: "No role" }),
    ...state.roles.map((role) => el("option", { value: role, textContent: role }))
  );
  $("dealFill").value = state.deal.fill;

  const everyone = state.players.length;
  const withRoles = state.players.filter((p) => p.role).length;
  $("dealKeepRow").hidden = !withRoles;
  const keep = keepingAssigned();
  $("dealKeepHint").hidden = !keep;

  const { dealt, players, rest, kept } = dealPlan(keep);
  const fill = (n) =>
    state.deal.fill
      ? `${n} × ${state.deal.fill}`
      : `${n} without a role`;
  let summary;
  let blocked = false;
  if (!everyone) {
    summary = "Add players first.";
    blocked = true;
  } else if (keep && !players) {
    summary = "Everyone already has a role, so there is nobody left to deal to.";
    blocked = true;
  } else if (rest < 0) {
    summary = keep
      ? `${dealt} roles left to deal but only ${plural(
          players,
          "player"
        )} without a role. Remove ${-rest}.`
      : `${dealt} roles chosen but only ${everyone} players. Remove ${-rest}.`;
    blocked = true;
  } else if (keep) {
    const parts = [dealt && `${dealt} chosen`, rest && fill(rest)].filter(
      Boolean
    );
    summary = `Keeping ${plural(kept, "player")} as they are. Dealing ${parts.join(
      " + "
    )} to the other ${players}.`;
  } else if (!rest) summary = `${dealt} roles for ${everyone} players.`;
  else
    summary = state.deal.fill
      ? `${dealt} chosen + ${rest} × ${state.deal.fill} = ${everyone} players.`
      : `${dealt} chosen + ${rest} without a role = ${everyone} players.`;
  $("dealSummary").textContent = summary;
  $("dealSummary").classList.toggle("error", blocked);
  $("dealConfirm").disabled = blocked;

  // Dealing again replaces roles that are already handed out, so say so.
  $("dealWarning").hidden = !withRoles || keep;
  $("dealWarning").textContent =
    withRoles === everyone
      ? `Everyone already has a role. Re-dealing replaces all ${everyone}.`
      : `${plural(withRoles, "player")} already ${
          withRoles === 1 ? "has a role" : "have roles"
        }. Re-dealing replaces them.`;
  $("dealConfirm").textContent = keep && players
    ? `Deal to ${plural(players, "player")}`
    : withRoles
    ? "Re-deal"
    : "Deal";
  $("dealConfirm").classList.toggle("danger", !!withRoles && !keep);
  $("dealConfirm").classList.toggle("primary", !withRoles || keep);

  // Pass the phone again without dealing: from where it stopped, or from
  // the first player.
  $("dealAgain").hidden = !withRoles;
  const resume = resumeIndex();
  $("revealResumeBtn").hidden = resume === null;
  if (resume !== null) {
    const seat = revealOrder[resume];
    $("revealResumeBtn").textContent = `Continue from ${playerLabel(
      state.players[seat],
      seat
    )} (${resume + 1} of ${revealOrder.length})`;
  }
}

// Fisher–Yates shuffle with crypto randomness, so no one can predict it.
function shuffle(list) {
  const random = new Uint32Array(list.length);
  crypto.getRandomValues(random);
  for (let i = list.length - 1; i > 0; i--) {
    const j = random[i] % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Deals to every player, or, when `keep` is set, only to those without a
// role. Returns the players dealt to, in seat order.
function dealRoles(keep = false) {
  const { seats, counts, rest } = dealPlan(keep);
  const deck = state.roles.flatMap((role) => Array(counts[role] || 0).fill(role));
  deck.push(...Array(rest).fill(state.deal.fill));
  shuffle(deck);

  snapshot();
  seats.forEach((seat, i) => {
    state.players[seat].role = deck[i];
    state.players[seat].seen = false;
  });
  revealResume = null;
  commit();
  const kept = state.players.length - seats.length;
  toast(
    kept
      ? `Dealt roles to ${plural(seats.length, "player")}; kept ${kept}`
      : `Dealt roles to ${state.players.length} players`,
    true
  );
  return seats;
}

function openDealDialog() {
  // When only some players have a role, the likely wish is to deal to the
  // rest; when everyone has one, the likely wish is a fresh deal.
  const withRoles = state.players.filter((p) => p.role).length;
  $("dealKeep").checked = withRoles > 0 && withRoles < state.players.length;
  renderDealDialog();
  openModal($("dealDialog"));
}

$("dealKeep").addEventListener("change", renderDealDialog);
$("dealBtn").addEventListener("click", openDealDialog);
$("dealStartBtn").addEventListener("click", openDealDialog);

$("dealCounts").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-step]");
  if (!button) return;
  const { role, step } = button.dataset;
  const n = Math.min(99, Math.max(0, (state.deal.counts[role] || 0) + Number(step)));
  if (n) state.deal.counts[role] = n;
  else delete state.deal.counts[role];
  save();
  renderDealDialog();
});

$("dealFill").addEventListener("change", (e) => {
  state.deal.fill = e.target.value;
  save();
  renderDealDialog();
});

$("dealConfirm").addEventListener("click", () => {
  const seats = dealRoles(keepingAssigned());
  $("dealDialog").close();
  // Only the players who were dealt a role get the phone.
  if ($("dealReveal").checked) startReveal(0, seats);
});

$("revealCurrentBtn").addEventListener("click", () => {
  $("dealDialog").close();
  startReveal(0);
});

$("revealResumeBtn").addEventListener("click", () => {
  const resume = resumeIndex();
  $("dealDialog").close();
  startReveal(resume ?? 0);
});

$("dealCancel").addEventListener("click", () => $("dealDialog").close());

/* ------------------------------
   PASS THE PHONE
------------------------------ */
// screen: "pass" (hand the phone to this player), "shown" (their role is on
// screen) or "back" (hand the phone back to the moderator).
// index is a position in revealOrder, the players the phone goes to (indices
// into state.players): everyone, or only those just dealt a role.
let reveal = { index: 0, screen: "pass", finished: false };
let revealOrder = [];
// Where an interrupted round can pick up again; null when there's nothing
// to continue.
let revealResume = null;
// Taps in the first moments after the screen changes are ignored, so a
// hurried double tap can't skip a step.
const REVEAL_TAP_GUARD_MS = 450;
let revealChangedAt = 0;

function playerLabel(player, index) {
  return player.name.trim() || `Player ${index + 1}`;
}

function resumeIndex() {
  const valid = revealOrder.every((seat) => seat < state.players.length);
  return valid &&
    revealResume !== null &&
    revealResume > 0 &&
    revealResume < revealOrder.length
    ? revealResume
    : null;
}

function renderReveal() {
  const { index, screen, finished } = reveal;
  const total = revealOrder.length;
  const seat = revealOrder[index];
  const player = state.players[seat];
  const name = player ? playerLabel(player, seat) : "";
  const last = index === total - 1;
  const dialog = $("revealDialog");
  dialog.dataset.screen = screen;
  revealChangedAt = performance.now();

  if (screen === "back") {
    const unseen = revealOrder
      .map((seat) =>
        state.players[seat].seen ? null : playerLabel(state.players[seat], seat)
      )
      .filter(Boolean);
    $("revealStep").textContent = finished ? "Done" : "Stopped";
    $("revealName").textContent = "Hand the phone back to the moderator";
    $("revealRole").textContent = "";
    $("revealHint").textContent = !unseen.length
      ? "Everyone has seen their role."
      : `Not seen yet: ${unseen.join(", ")}.` +
        (resumeIndex() !== null ? " Deal roles can continue the round." : "");
    $("revealNext").textContent = "Show the board";
    $("revealSkip").textContent = "";
    return;
  }

  $("revealStep").textContent = `${index + 1} of ${total}`;
  if (screen === "pass") {
    $("revealName").textContent = `Pass to ${name}`;
    $("revealRole").textContent = "";
    $("revealHint").textContent = `Only ${name} should look at the screen.`;
    $("revealNext").textContent = "Show my role";
    $("revealSkip").textContent = `Skip ${name}`;
  } else {
    $("revealName").textContent = name;
    $("revealRole").textContent = player.role || "No role";
    $("revealHint").textContent =
      "Remember your role, then hide it before passing the phone on.";
    $("revealNext").textContent = last ? "Hide and finish" : "Hide and pass on";
    $("revealSkip").textContent = "";
  }
}

function startReveal(from = 0, order = state.players.map((_, i) => i)) {
  if (!order.length) return;
  revealOrder = order;
  reveal = { index: from, screen: "pass", finished: false };
  revealResume = from;
  renderReveal();
  openModal($("revealDialog"));
}

function nextPlayer() {
  if (reveal.index < revealOrder.length - 1) {
    reveal = { index: reveal.index + 1, screen: "pass", finished: false };
    revealResume = reveal.index;
  } else {
    reveal = { ...reveal, screen: "back", finished: true };
    revealResume = null;
  }
  renderReveal();
}

// Stopping (× or Esc) never drops straight onto the board: a player may
// still be holding the phone.
function stopReveal() {
  if (reveal.screen === "back") {
    $("revealDialog").close();
    return;
  }
  revealResume =
    reveal.screen === "shown" ? reveal.index + 1 : reveal.index;
  if (revealResume >= revealOrder.length) revealResume = null;
  reveal = { ...reveal, screen: "back", finished: false };
  renderReveal();
}

function tooSoon() {
  return performance.now() - revealChangedAt < REVEAL_TAP_GUARD_MS;
}

$("revealNext").addEventListener("click", () => {
  if (tooSoon()) return;
  if (reveal.screen === "pass") {
    reveal = { ...reveal, screen: "shown" };
    state.players[revealOrder[reveal.index]].seen = true;
    save();
    renderReveal();
  } else if (reveal.screen === "shown") nextPlayer();
  else $("revealDialog").close();
});

$("revealSkip").addEventListener("click", () => {
  if (tooSoon() || reveal.screen !== "pass") return;
  nextPlayer();
});

$("revealStop").addEventListener("click", stopReveal);

$("revealDialog").addEventListener("cancel", (e) => {
  e.preventDefault();
  stopReveal();
});

$("revealDialog").addEventListener("close", () => {
  render();
  showPendingToast();
});
