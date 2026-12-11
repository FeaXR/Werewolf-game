// Start-up. Loaded last, after every other script.

const prefs = loadPrefs();
setRolesHidden(!!prefs.hidden);
if ("wakeLock" in navigator) setKeepAwake(!!prefs.awake, { quiet: true });
save();
render();
// A game that was ended (and not yet followed by a new one) opens on its
// end screen.
openEndScreen();
// Fade between night and day from now on, but not on the first paint.
requestAnimationFrame(() =>
  requestAnimationFrame(() => document.body.classList.add("phase-ready"))
);
