// Game data: defaults, loading from a share link or localStorage, and saving.
//
// One object holds the whole game; everything is rendered from it.
// state = { round, phase, roles, teams, effects, players, deal, ended,
//           dismissedWin }
// The game runs Night 1 → Day 1 → Night 2 → …: `round` is the number and
// `phase` is "night" or "day". teams = { role: "wolves" | "village" | "own" }.
// ended = { winner: "wolves" | "village" | "player", name, round, phase }
// once the moderator ends the game, else null. dismissedWin remembers a win
// suggestion answered with "Not yet" (see winCheck in render.js).
// player = { name, role, dead, effects: [effect names], notes, seen }
// seen: the player looked at their role in pass-the-phone since the last
// deal (shown on the board until Next turn).

const STORAGE_KEY = "werewolf-game";
const PREFS_KEY = "werewolf-prefs";

const DEFAULT_ROLES = [
  "Werewolf",
  "Villager",
  "Seer",
  "Bodyguard",
  "Chupakabra",
  "Vacuum salesman",
  "Spellcaster",
];
// duration: "game" lasts until the game ends; "turn" lasts one round (a
// night and the day after) and is cleared when the next night starts.
// secret: hidden along with roles, because it would give a role away.
const DEFAULT_EFFECTS = [
  { name: "Has Vacuum", duration: "game", secret: false },
  { name: "Protected", duration: "turn", secret: true },
  { name: "Muted", duration: "turn", secret: false },
];

const TEAMS = ["wolves", "village", "own"];
const TEAM_LABELS = { wolves: "Wolves", village: "Village", own: "Own side" };

function defaultTeam(role) {
  return role === "Werewolf" ? "wolves" : "village";
}

function normalizeTeams(raw, roles) {
  return Object.fromEntries(
    roles.map((role) => [
      role,
      TEAMS.includes(raw?.[role]) ? raw[role] : defaultTeam(role),
    ])
  );
}

function newPlayer(name = "") {
  return { name, role: "", dead: false, effects: [], notes: "", seen: false };
}

function normalize(raw) {
  const roles = Array.isArray(raw?.roles)
    ? raw.roles.map(String)
    : [...DEFAULT_ROLES];
  const effects = Array.isArray(raw?.effects)
    ? raw.effects.map((e) => ({
        name: String(e?.name ?? ""),
        duration: e?.duration === "game" ? "game" : "turn",
        secret: !!e?.secret,
      })).filter((e) => e.name)
    : DEFAULT_EFFECTS.map((e) => ({ ...e }));
  const effectNames = effects.map((e) => e.name);
  const players = Array.isArray(raw?.players)
    ? raw.players.map((p) => ({
        name: String(p?.name ?? ""),
        role: roles.includes(p?.role) ? p.role : "",
        dead: !!p?.dead,
        effects: Array.isArray(p?.effects)
          ? p.effects.filter((e) => effectNames.includes(e))
          : [],
        notes: String(p?.notes ?? ""),
        seen: !!p?.seen,
      }))
    : [newPlayer()];
  // Games saved before Night/Day phases had a turn count; it becomes the
  // night of the same number.
  const round = Math.max(1, parseInt(raw?.round ?? raw?.turn, 10) || 1);
  const phase = raw?.phase === "day" ? "day" : "night";
  const ended =
    raw?.ended && ["wolves", "village", "player"].includes(raw.ended.winner)
      ? {
          winner: raw.ended.winner,
          name: String(raw.ended.name ?? ""),
          round: Math.max(1, parseInt(raw.ended.round, 10) || round),
          phase: raw.ended.phase === "day" ? "day" : "night",
        }
      : null;
  return {
    round,
    phase,
    roles,
    teams: normalizeTeams(raw?.teams, roles),
    effects,
    players,
    deal: normalizeDeal(raw?.deal, roles),
    ended,
    dismissedWin: String(raw?.dismissedWin ?? ""),
  };
}

function phaseLabel(round = state.round, phase = state.phase) {
  return `${phase === "day" ? "Day" : "Night"} ${round}`;
}

function teamOf(role) {
  return role ? state.teams[role] ?? defaultTeam(role) : "";
}

// How many of each role Deal roles hands out; everyone else gets `fill`.
function normalizeDeal(raw, roles) {
  const counts = {};
  Object.entries(raw?.counts ?? { Werewolf: 1 }).forEach(([role, n]) => {
    n = Math.min(99, Math.max(0, parseInt(n, 10) || 0));
    if (roles.includes(role) && n) counts[role] = n;
  });
  // "" means "leave everyone else without a role".
  let fill = raw?.fill;
  if (fill !== "" && !roles.includes(fill))
    fill = roles.includes("Villager") ? "Villager" : "";
  return { counts, fill };
}

function loadState() {
  const params = new URLSearchParams(location.search);
  try {
    if (params.has("game")) {
      const fromUrl = JSON.parse(params.get("game"));
      // Drop the params so a refresh doesn't overwrite later edits.
      history.replaceState(null, "", location.pathname);
      return normalize(fromUrl);
    }
  } catch (err) {
    console.warn("Could not read game from link", err);
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return normalize(JSON.parse(stored));
  } catch (err) {
    console.warn("Could not read saved game", err);
  }

  return normalize(null);
}

let state = loadState();

// Per-device preferences (not part of the game or share links).
function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY)) || {};
  } catch {
    return {};
  }
}

function setPref(key, value) {
  try {
    localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ ...loadPrefs(), [key]: value })
    );
  } catch {}
}

// Saving is silent; only a failure is worth the moderator's attention.
function save() {
  let saved = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    saved = false;
  }
  const status = $("saveStatus");
  status.hidden = saved;
  status.textContent = saved
    ? ""
    : "Not saved: this browser won't store the game. Use Game → Export to keep it.";
}

function commit() {
  save();
  render();
}
