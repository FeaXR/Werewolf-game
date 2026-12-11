// Deal roles: pick how many of each role to hand out, shuffle them onto the
// players, then optionally pass the phone around so each player privately
// sees their own role.

function dealPlan() {
  const counts = state.deal.counts;
  const dealt = state.roles.reduce((sum, role) => sum + (counts[role] || 0), 0);
  const players = state.players.length;
  return { dealt, players, rest: players - dealt };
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

  const { dealt, players, rest } = dealPlan();
  let summary;
  if (!players) summary = "Add players first.";
  else if (rest < 0)
    summary = `${dealt} roles chosen but only ${players} players. Remove ${-rest}.`;
  else if (!rest) summary = `${dealt} roles for ${players} players.`;
  else
    summary = state.deal.fill
      ? `${dealt} chosen + ${rest} × ${state.deal.fill} = ${players} players.`
      : `${dealt} chosen + ${rest} without a role = ${players} players.`;
  $("dealSummary").textContent = summary;
  $("dealSummary").classList.toggle("error", rest < 0 || !players);
  $("dealConfirm").disabled = rest < 0 || !players;

  // Dealing again replaces roles that are already handed out, so say so.
  const withRoles = state.players.filter((p) => p.role).length;
  $("dealWarning").hidden = !withRoles;
  $("dealWarning").textContent =
    withRoles === players
      ? `Everyone already has a role. Re-dealing replaces all ${players}.`
      : `${plural(withRoles, "player")} already ${
          withRoles === 1 ? "has a role" : "have roles"
        }. Re-dealing replaces them.`;
  $("dealConfirm").textContent = withRoles ? "Re-deal" : "Deal";
  $("dealConfirm").classList.toggle("danger", !!withRoles);
  $("dealConfirm").classList.toggle("primary", !withRoles);

  // Pass the phone again without dealing: from where it stopped, or from
  // the first player.
  $("dealAgain").hidden = !withRoles;
  const resume = resumeIndex();
  $("revealResumeBtn").hidden = resume === null;
  if (resume !== null)
    $("revealResumeBtn").textContent = `Continue from ${playerLabel(
      state.players[resume],
      resume
    )} (${resume + 1} of ${players})`;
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

function dealRoles() {
  const { rest } = dealPlan();
  const deck = state.roles.flatMap((role) =>
    Array(state.deal.counts[role] || 0).fill(role)
  );
  deck.push(...Array(rest).fill(state.deal.fill));
  shuffle(deck);

  snapshot();
  state.players.forEach((p, i) => {
    p.role = deck[i];
    p.seen = false;
  });
  revealResume = null;
  commit();
  toast(`Dealt roles to ${state.players.length} players`, true);
}

function openDealDialog() {
  renderDealDialog();
  openModal($("dealDialog"));
}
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
  dealRoles();
  $("dealDialog").close();
  if ($("dealReveal").checked) startReveal();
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
let reveal = { index: 0, screen: "pass", finished: false };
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
  return revealResume !== null &&
    revealResume > 0 &&
    revealResume < state.players.length
    ? revealResume
    : null;
}

function renderReveal() {
  const { index, screen, finished } = reveal;
  const total = state.players.length;
  const player = state.players[index];
  const name = player ? playerLabel(player, index) : "";
  const last = index === total - 1;
  const dialog = $("revealDialog");
  dialog.dataset.screen = screen;
  revealChangedAt = performance.now();

  if (screen === "back") {
    const unseen = state.players
      .map((p, i) => (p.seen ? null : playerLabel(p, i)))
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

function startReveal(from = 0) {
  if (!state.players.length) return;
  reveal = { index: from, screen: "pass", finished: false };
  revealResume = from;
  renderReveal();
  openModal($("revealDialog"));
}

function nextPlayer() {
  if (reveal.index < state.players.length - 1) {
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
  if (revealResume >= state.players.length) revealResume = null;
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
    state.players[reveal.index].seen = true;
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
