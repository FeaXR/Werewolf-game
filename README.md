# Werewolf game

A single-page moderator board for running an in-person game of
[Werewolf](https://en.wikipedia.org/wiki/Mafia_(party_game)) (also known as
Mafia). The moderator keeps track of who is playing, what role each player
has, who has died, which status effects are active, and whether it's
night or day.
You can do it all from a laptop or a phone.

**▶ Play it now: <https://feaxr.github.io/Werewolf-game/>**

There is no server, account, build step, or dependency. It's a static page:
one HTML file, one stylesheet, and a few plain JavaScript files.

## Features

- **Help on the board**: the **?** next to the title opens a short guide to
  running a game. A line above the players says when the dashed (one-round)
  effects clear. Deleting a player, role, effect or setup uses a bin icon;
  × only closes things.
- **Keyboard shortcuts**: <kbd>N</kbd> next phase, <kbd>H</kbd> hide or
  show roles, <kbd>T</kbd> timer, <kbd>D</kbd> deal roles, <kbd>?</kbd> help,
  and <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Z</kbd> undo. They do nothing while
  you type in a field or while a dialog or the Game menu is open.

- **Toolbar**: the actions used every round are always in reach: the main
  button (**Deal roles** until anyone has a role, then **Start Day 1 →**,
  **Start Night 2 →** and so on),
  **Hide roles**, and **Timer**. Everything used once a game or less is in
  the **Game** menu: *Deal roles…*, *Keep screen on*, *Copy share link*,
  *Export / Import…*, and *New game…*. On phones the toolbar is a bar along
  the bottom of the screen, within reach of your thumb, and the Game menu
  opens upward from it.
- **Player list**: add as many players as you need with **+ Add player**
  under the list, each with a name, a role, an alive/dead toggle, and any
  number of status effects. Effect chips show `+` when off and `✓` when on.
  On phones the × that removes a player sits under the player's number,
  away from **Alive**.
- **Deal roles**: choose how many of each role to hand out (for example
  2 Werewolves, 1 Seer, and Villagers for everyone else). The board shuffles
  them randomly onto the players. Then you can **pass the phone**: each
  player taps to see their own role and hides it again before passing it on.
  The big button stays in the same place on every screen, and taps right
  after a screen changes are ignored, so a hurried double tap can't skip a
  step. A player who shouldn't look yet can be skipped. Stopping (× or
  <kbd>Esc</kbd>) or finishing ends on a *Hand the phone back to the
  moderator* screen, never straight on the board. Players who have seen
  their role get a *Saw role* mark until the next phase starts. If the round was
  stopped, **Deal roles** offers *Continue from …*; *Show everyone again*
  starts over without re-dealing. If players already have roles, the dialog
  warns that dealing replaces them and the button reads **Re-deal**. Tick
  **Keep players who already have a role** to leave those players as they
  are (for example roles you picked yourself) and deal only to the rest. The
  roles they hold count toward the totals you chose, and only the players
  who were dealt a role get the phone. It is ticked for you when some, but
  not all, players have a role. The counts you chose are remembered.
- **Player notes**: tap ✎ on a player to jot down claims, votes, or
  suspicions. A dot on ✎ shows which players have notes. Notes are covered by
  *Hide roles* and cleared by *New game*.
- **Reorder players**: drag a player's number (⋮⋮ 1) to move them, using a
  mouse or touch. You can also focus the number and press <kbd>↑</kbd> /
  <kbd>↓</kbd>. This makes it easy to match the order people sit around the
  table.
- **Night and day**: the game runs Night 1 → Day 1 → Night 2 → Day 2 → …
  The main button moves on to the next phase and says which one
  (**Start Day 1 →**). Games saved before phases existed open at the night
  with their old turn number.
- **Effect durations**: each status effect lasts either **1 round** (a night
  and the day after; the default for new effects) or the **whole game**.
  One-round effects are cleared when each new night starts, so *Protected*
  set during Night 2 lasts through Day 2. Whole-game effects such as *Has
  Vacuum* stay. One-round effects have a dashed outline.
- **Teams**: every role plays for the **wolves**, the **village**, or its
  **own side**. Werewolf starts on the wolves and every other role on the
  village; click a role's team tag in the *Roles* panel to change it. Teams
  are kept in saved setups.
- **Live summary**: the header shows the phase (*Night 2*) and counts
  players, living players, and dead players. Below the toolbar, a tally
  shows how many living players are on each team (`Wolves 2 · Village 4`),
  then how many of each role (`Werewolf × 2`).
- **End of the game**: when nobody alive is on the wolves' team, or living
  wolves are at least as many as everyone else alive, a bar above the
  players suggests ending the game. **Not yet** hides it until the numbers
  change; while roles are hidden it only says a win condition may be met.
  **Game → Game over…** ends the game any time; pick the wolves, the
  village, or a player on their own side. The end screen shows the winner,
  the phase it ended on, and every player's role, team, and alive/dead.
  From there, **New game with these players** or **Back to the board** if
  the game isn't over after all.
- **Custom roles and status effects**: add or remove them in the *Roles* and
  *Status effects* panels at the bottom of the page. To switch an effect
  between one round and the whole game, click its duration tag (`1 round` /
  `game`). If you remove a role or effect, it is also cleared from every
  player who had it.
- **Saved setups**: save the current roles, status effects, and deal counts
  under a name (such as *Chaos night* or *Small group*) and load them later.
  A built-in *Default* setup brings back the original lists, and five
  classic games are ready to load, each with its table size and deal:
  *Starter* (5–6 players), *Classic* (7–9), *Witch and Cupid* (8–12),
  *Classic with Hunter* (10–14) and *Big table* (15–20, with a Tanner on its
  own side). Built-in setups can't be deleted. Use **Export…**
  and **Import…** to move setups to another device or share them with other
  moderators as a `.json` file.
- **Autosave**: every change is saved in your browser, so refreshing or
  closing the tab doesn't lose the game.
- **Share links**: *Copy share link* copies a URL that contains the whole
  game. Open it on another device to pick up where you left off.
- **Export / Import**: saves the whole game to a `.json` file and loads it
  back from a file or a pasted share link. Use this in the installed app,
  where share links open in the browser instead of the app.
- **Hide roles**: covers every role, note, and secret status effect (and the
  role tally) so players looking over your shoulder can't see them. All
  covers look the same, so not even the length of a role's name shows. Tap
  *Role hidden* on a player to see and change their role for a few seconds;
  it covers itself again afterwards. Hovering or tapping anything else on
  the row never uncovers it. In the *Status effects* panel, click an
  effect's `shown` / `secret` tag to choose whether Hide roles covers it too
  (*Protected* is secret by default, since it gives away who the Bodyguard
  chose).
- **Day timer**: **Timer** opens a countdown for discussion, with 1, 2, 3,
  5, 10, and 15 minute presets, any other length you type in, +30s, pause,
  and reset. When time runs out it plays an alarm (turn it off with the
  **Sound** button), vibrates (on phones that support it), and flashes. While
  it runs, the time left is shown on the toolbar button. It stays accurate
  even if you switch apps.
- **Keep screen on**: stops your phone from dimming or locking mid-game. It
  uses the browser's Screen Wake Lock, and the button only appears in browsers
  that support it. The setting is remembered on that device.
- **New game**: keeps everyone's name but clears roles, deaths, effects, and
  notes and goes back to Night 1, so the same group can play again. It
  asks first and lists what would be cleared. Loading a saved setup that
  would clear roles or effects from players asks first too.
- **Undo**: removing a player, role, or effect, dealing, moving to the next
  phase, ending the game,
  loading a setup, or starting a new game shows a message with an *Undo*
  button for 8 seconds (it waits while you point at it). The last 10 of
  these can be undone, one after another; on a keyboard, press
  <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Z</kbd> outside a text field. During
  pass-the-phone the message waits until the phone is handed back.
- **Keyboard friendly**: press <kbd>Enter</kbd> in a name field to move to the
  next player. On the last player, it adds a new player.
- **Installable and offline**: add it to your home screen to use it like an
  app. After the first visit it works without a connection (see
  [Install it as an app](#install-it-as-an-app-optional)).
- **Responsive, light and dark**: on narrow screens each player becomes a
  card. The page follows your system's light or dark setting.
- **Night and day look**: the board takes on the light of the phase:
  moonlit blues with a ☾ by night, warm firelight with a ☼ by day (in both
  light and dark mode), fading from one to the other when the phase
  changes. The title, the phase, a revealed role, and the winner are set in
  a book-style serif from your system, so nothing is downloaded. A dead
  player's card fades to a dashed outline with a † on its button.
- **Quiet autosave**: there's no "Saved" notice; a warning appears under
  the header only if the browser refuses to save.

## Getting started

### Use the hosted version

The board is published with GitHub Pages at
<https://feaxr.github.io/Werewolf-game/>. Open it on whichever device you're
moderating from. Nothing needs to be installed.

### Install it as an app (optional)

Installing puts an icon on your home screen. The board then opens
full-screen and works without a connection.

- **iPhone / iPad:** open the site in Safari (or Chrome, Edge, or Firefox on
  iOS 16.4+), tap **Share**, then **Add to Home Screen**. iOS doesn't let
  websites prompt for this, so the page shows these steps as a hint
  instead.
- **Android, and Chrome / Edge on desktop:** use the **Install** button in
  the banner at the top of the page, or *Install app* in the browser menu.

On iPhone, the installed app keeps its own saved data, separate from Safari.
A share link always opens in the browser, so to get a game into the installed
app, use **Export / Import**: paste the link there or import an exported file.

### Run it locally

Download or clone the repository and open `index.html` in any modern browser:

```bash
git clone https://github.com/FeaXR/Werewolf-game.git
```

### Run a local server (optional)

Some browsers limit storage and clipboard access for pages opened as
`file://`. If autosave or *Copy share link* doesn't work, serve the folder
instead:

```bash
python -m http.server 8123
```

Then visit <http://localhost:8123>.

### Hosting

The [hosted version](https://feaxr.github.io/Werewolf-game/) is deployed by
GitHub Pages from the `main` branch, so changes go live a minute or two
after they're merged. If you fork the repository, enable **Settings → Pages**
on the `main` branch to get your own copy at
`https://<user>.github.io/Werewolf-game/`. Because it's a static site, any
other static host (Netlify, a plain web server, and so on) works too.

## How to run a game

1. Add a player for each person at the table (**+ Add player** under the
   list) and type in their names. Drag them into seating order if that
   helps you.
2. Open **Roles** and **Status effects** to set the lists for this game, or
   load one from **Saved setups**. Defaults are provided.
3. Press **Deal roles** to hand out roles randomly and pass the phone
   around, or pick each player's role yourself. Turn on **Hide roles** if
   people can see your screen.
4. During each night and day, tap **Alive** to mark a player as dead, and
   toggle effect chips (such as *Protected* or *Has Vacuum*) as they come
   up.
5. Press the main button (**Start Day 1 →**, **Start Night 2 →**, …) to
   move on. One-round effects are cleared when a new night starts, and
   whole-game effects stay.
6. Keep an eye on the team tally. When the board suggests the game is over,
   press **End game** (or choose **Game → Game over…** yourself) to show
   everyone's role.
7. From the end screen, press **New game with these players** to deal again
   with the same group.

### Default roles and effects

| Roles | Status effects |
| --- | --- |
| Werewolf, Villager, Seer, Bodyguard, Chupakabra, Vacuum salesman, Spellcaster | Has Vacuum *(whole game)*, Protected *(1 round, secret)*, Muted *(1 round)* |

You can change both lists in the page itself. To change the defaults for
every new game, edit `DEFAULT_ROLES` and `DEFAULT_EFFECTS` at the top of
`js/state.js`. The defaults only apply when there is no saved game, and
**New game** keeps your current lists. To switch to the defaults, load the
built-in **Default** setup under **Saved setups**.

## How data is stored

- The current game is saved in your browser's `localStorage` under the key
  `werewolf-game`. Per-device settings (*Hide roles*, *Keep screen on*, the
  timer length and sound) are saved under `werewolf-prefs`, and saved setups under
  `werewolf-setups`. Nothing is sent anywhere.
- Saved setups aren't part of the game, so they aren't included in share
  links. Use **Export…** / **Import…** to move them.
- A share link holds the game as JSON in a `?game=` parameter. When you open
  it, the game loads, is saved locally, and the parameter is removed from the
  address bar, so refreshing the page won't undo later changes.
- Links from the very first version of the page (with `playerData`,
  `roleData`, and `statusData` parameters) are no longer supported.

> **Note:** a share link or exported game contains every role and note. Only send it
> to people who are allowed to know them.

## Project structure

```
index.html       Page markup; loads the stylesheet and scripts
style.css        Theme, layout, and responsive styles
manifest.webmanifest   App name, icons, and colours used when installed
sw.js            Service worker: offline support (network first, cache as fallback)
icons/           App icons, Apple touch icon, and favicon
js/
  state.js       Defaults, the game state, loading (share link / localStorage) and saving
  ui.js          DOM helpers and the undo toast
  render.js      Draws the summary, tally, player list, and manager lists from state
  players.js     Adding, editing, and removing players; effects and notes
  reorder.js     Drag-and-drop and arrow-key reordering of players
  toolbar.js     Game menu, Next turn, New game, Copy share link, Hide roles
  wakelock.js    Keep screen on (Screen Wake Lock)
  install.js     Registers the service worker; shows the install hint
  timer.js       Day timer: countdown, presets, custom length, sound and vibration
  deal.js        Deal roles (shuffle) and pass-the-phone reveal
  managers.js    The Roles and Status effects panels
  setups.js      Saved setups: save, load, delete, export, import
  transfer.js    Export / Import of the whole game (file or pasted share link)
  endgame.js     Win suggestion, Game over, and the end-of-game screen
  main.js        Start-up
LICENSE          MIT license
```

### How the code fits together

- The whole game lives in one `state` object:
  `{ round, phase, roles, teams, effects, players, deal, ended, dismissedWin }`.
  `phase` is `"night"` or `"day"`; `teams` maps each role to `"wolves"`,
  `"village"`, or `"own"`; `ended` records the winner once the game is
  over. Each effect is `{ name, duration, secret }`, where `duration` is
  `"turn"` (one round) or `"game"`. Each player is
  `{ name, role, dead, effects, notes, seen }`, where `effects` holds effect
  names.
  `deal` is `{ counts: { role: n }, fill }`: how many of each role Deal roles
  hands out, and the role everyone else gets.
- After every change, `commit()` saves `state` and redraws the page from it.
  Name fields are the exception: they update `state` as you type and don't
  redraw, so the text cursor stays where it is.
- The scripts are plain `<script defer>` files, not ES modules, because
  browsers block modules on pages opened from `file://`. They share global
  variables and run in the order `index.html` lists them, so a new script
  must go after any script it depends on. Keep `main.js` last.
- **When you add a file**, also add it to `FILES` in `sw.js` and increase the
  `CACHE` version (for example `werewolf-v2` → `werewolf-v3`). Otherwise the new file
  won't be available offline. Edits to existing files don't need this, since
  the service worker always tries the network first.

## Contributing

Issues and pull requests are welcome. Please keep the project dependency-free
and build-free, so it still runs on GitHub Pages and by opening `index.html`
directly.

## License

[MIT](LICENSE) © 2025 FeaXR
