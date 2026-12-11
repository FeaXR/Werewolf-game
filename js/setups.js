// Saved setups: named sets of roles, status effects and deal counts, kept
// on this device (not in the game or share links). They can be exported to
// a file and imported on another device or by another moderator.

const SETUPS_KEY = "werewolf-setups";

// Built in, always listed first, can't be deleted.
const DEFAULT_SETUP = (() => {
  const { roles, teams, effects, deal } = normalize({ players: [] });
  return { name: "Default", builtIn: true, roles, teams, effects, deal };
})();

// Classic games, ready to load. `players` is the table size each suits;
// the deal fills every other seat with Villagers.
const PROTECTED = { name: "Protected", duration: "turn", secret: true };
const LOVER = { name: "Lover", duration: "game", secret: true };
const HEALED = { name: "Healed", duration: "turn", secret: true };
const POISONED = { name: "Poisoned", duration: "turn", secret: true };

const CLASSIC_SETUPS = [
  {
    name: "Starter",
    players: "5–6",
    roles: ["Werewolf", "Seer", "Villager"],
    effects: [],
    deal: { counts: { Werewolf: 1, Seer: 1 }, fill: "Villager" },
  },
  {
    name: "Classic",
    players: "7–9",
    roles: ["Werewolf", "Seer", "Doctor", "Villager"],
    effects: [PROTECTED],
    deal: { counts: { Werewolf: 2, Seer: 1, Doctor: 1 }, fill: "Villager" },
  },
  {
    name: "Witch and Cupid",
    players: "8–12",
    roles: ["Werewolf", "Seer", "Witch", "Cupid", "Hunter", "Villager"],
    effects: [LOVER, HEALED, POISONED],
    deal: {
      counts: { Werewolf: 2, Seer: 1, Witch: 1, Cupid: 1, Hunter: 1 },
      fill: "Villager",
    },
  },
  {
    name: "Classic with Hunter",
    players: "10–14",
    roles: ["Werewolf", "Seer", "Doctor", "Hunter", "Villager"],
    effects: [PROTECTED],
    deal: {
      counts: { Werewolf: 3, Seer: 1, Doctor: 1, Hunter: 1 },
      fill: "Villager",
    },
  },
  {
    name: "Big table",
    players: "15–20",
    roles: [
      "Werewolf",
      "Seer",
      "Doctor",
      "Witch",
      "Cupid",
      "Hunter",
      "Tanner",
      "Villager",
    ],
    // The Tanner wins alone, by getting voted out.
    teams: { Tanner: "own" },
    effects: [PROTECTED, LOVER, HEALED, POISONED],
    deal: {
      counts: {
        Werewolf: 4,
        Seer: 1,
        Doctor: 1,
        Witch: 1,
        Cupid: 1,
        Hunter: 1,
        Tanner: 1,
      },
      fill: "Villager",
    },
  },
].map(({ players, ...raw }) => ({
  ...normalizeSetup(raw),
  builtIn: true,
  players,
}));

const BUILT_IN_SETUPS = [DEFAULT_SETUP, ...CLASSIC_SETUPS];

function allSetups() {
  return [...BUILT_IN_SETUPS, ...loadSetups()];
}

function isBuiltInName(name) {
  return BUILT_IN_SETUPS.some((s) => sameText(s.name, name));
}

// Validates a setup from storage or an imported file; null if unusable.
function normalizeSetup(raw) {
  const name = String(raw?.name ?? "").trim().slice(0, 60);
  if (!name || !Array.isArray(raw?.roles)) return null;
  const { roles, teams, effects, deal } = normalize({
    roles: raw.roles,
    teams: raw.teams,
    effects: raw.effects,
    deal: raw.deal,
    players: [],
  });
  return { name, roles, teams, effects, deal };
}

function loadSetups() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETUPS_KEY));
    return Array.isArray(raw) ? raw.map(normalizeSetup).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function saveSetups(setups) {
  try {
    localStorage.setItem(SETUPS_KEY, JSON.stringify(setups));
  } catch {
    toast("Couldn't save setups (storage unavailable)");
  }
  renderSetups();
}

// "7–9 players · 2 × Werewolf, Seer, Doctor, rest Villager"
function describeSetup(setup) {
  if (!setup.players)
    return `${plural(setup.roles.length, "role")} · ${plural(
      setup.effects.length,
      "effect"
    )}`;
  const dealt = Object.entries(setup.deal.counts).map(([role, n]) =>
    n > 1 ? `${n} × ${role}` : role
  );
  if (setup.deal.fill) dealt.push(`rest ${setup.deal.fill}`);
  return `${setup.players} players · ${dealt.join(", ")}`;
}

function renderSetups() {
  const setups = allSetups();
  $("setupCount").textContent = setups.length;
  $("setupList").replaceChildren(
    ...setups.map((setup, index) =>
      el("li", { className: "setup" }, [
        el("div", { className: "setup-info" }, [
          el("strong", { textContent: setup.name }),
          el("span", { className: "setup-meta", textContent: describeSetup(setup) }),
        ]),
        el("button", {
          type: "button",
          className: "btn small",
          textContent: "Load",
          title: `Use the roles, effects and deal counts from "${setup.name}"`,
          dataset: { action: "load", index },
        }),
        !setup.builtIn &&
          el("button", {
            type: "button",
            className: "chip-remove icon-delete",
            title: `Delete "${setup.name}"`,
            "aria-label": `Delete ${setup.name}`,
            dataset: { action: "delete", index },
          }),
      ])
    )
  );
}

function currentSetup(name) {
  return {
    name,
    roles: [...state.roles],
    teams: { ...state.teams },
    effects: state.effects.map((e) => ({ ...e })),
    deal: JSON.parse(JSON.stringify(state.deal)),
  };
}

async function loadSetup(setup) {
  // normalize() clears player roles/effects that the setup doesn't have.
  const next = normalize({
    ...state,
    roles: setup.roles,
    teams: setup.teams,
    effects: setup.effects,
    deal: setup.deal,
  });
  const lostRoles = state.players.filter(
    (p, i) => p.role && !next.players[i].role
  ).length;
  const lostEffects = state.players.reduce(
    (n, p, i) => n + p.effects.length - next.players[i].effects.length,
    0
  );
  if (lostRoles || lostEffects) {
    const losses = [
      lostRoles &&
        (lostRoles === 1 ? "1 player's role" : `${lostRoles} players' roles`),
      lostEffects && `${plural(lostEffects, "effect")} on players`,
    ].filter(Boolean);
    const ok = await confirmAction({
      title: `Load "${setup.name}"?`,
      message: `It doesn't have every role and effect in use. Loading it clears ${losses.join(
        " and "
      )}.`,
      confirm: "Load and clear",
    });
    if (!ok) return;
  }
  snapshot();
  state = next;
  commit();
  toast(`Loaded "${setup.name}"`, true);
}

$("setupForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const setups = loadSetups();
  const name =
    $("setupName").value.trim().slice(0, 60) || `Setup ${setups.length + 1}`;
  if (isBuiltInName(name)) {
    toast(`"${name}" is built in; pick another name`);
    return;
  }
  const existing = setups.findIndex((s) => sameText(s.name, name));
  if (existing >= 0) setups[existing] = currentSetup(name);
  else setups.push(currentSetup(name));
  saveSetups(setups);
  $("setupName").value = "";
  toast(existing >= 0 ? `Updated "${name}"` : `Saved "${name}"`);
});

$("setupList").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action]");
  if (!button) return;
  const index = Number(button.dataset.index);
  const setup = allSetups()[index];

  if (button.dataset.action === "load") loadSetup(setup);
  else {
    const before = loadSetups();
    saveSetups(before.filter((s) => s.name !== setup.name));
    toast(`Deleted "${setup.name}"`, () => saveSetups(before));
  }
});

$("exportSetups").addEventListener("click", () => {
  const setups = loadSetups();
  if (!setups.length) {
    toast("Save a setup first; there's nothing to export yet");
    return;
  }
  saveFile(
    "werewolf-setups.json",
    JSON.stringify({ app: "werewolf", version: 1, setups }, null, 2)
  );
});

$("importSetups").addEventListener("click", () => $("importFile").click());

$("importFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = ""; // allow importing the same file again
  if (!file) return;
  let incoming;
  let isGame = false;
  try {
    const data = JSON.parse(await file.text());
    isGame = Array.isArray((data?.game ?? data)?.players);
    // Accept an export file, a plain list, or a single setup.
    const list = Array.isArray(data) ? data : data?.setups ?? [data];
    incoming = list
      .map(normalizeSetup)
      .filter((s) => s && !isBuiltInName(s.name));
  } catch {
    incoming = [];
  }
  if (!incoming.length) {
    toast(
      isGame
        ? "That's a whole game, not setups. Load it with Game → Export / Import…"
        : "No setups found in that file. Choose a werewolf-setups.json exported from Saved setups."
    );
    return;
  }
  const before = loadSetups();
  // Same name replaces the existing setup.
  const merged = before.filter(
    (s) => !incoming.some((n) => sameText(n.name, s.name))
  );
  saveSetups([...merged, ...incoming]);
  toast(
    `Imported ${incoming.length} setup${incoming.length === 1 ? "" : "s"}`,
    () => saveSetups(before)
  );
});

renderSetups();
