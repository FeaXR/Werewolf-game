// DOM helpers and the undo toast.

const $ = (id) => document.getElementById(id);
const playerList = $("playerList");

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(props).forEach(([key, value]) => {
    if (key === "dataset") Object.assign(node.dataset, value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  });
  children.forEach((child) => child && node.append(child));
  return node;
}

function sameText(a, b) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

// Hands text to the user as a file. Installed apps on iPhone ignore download
// links, so use the share sheet where the device has one for this file type.
async function saveFile(name, text) {
  const file = new File([text], name, { type: "application/json" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (err) {
      if (err.name !== "AbortError") toast("Couldn't export the file");
    }
    return;
  }
  const link = el("a", { href: URL.createObjectURL(file), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* ------------------------------
   UNDO AND THE TOAST
------------------------------ */

// Up to 10 earlier versions of the game. snapshot() is called just before
// a change that can be undone; Undo (in the toast, or Ctrl/Cmd+Z outside a
// text field) steps back through them.
const UNDO_LIMIT = 10;
const TOAST_MS = 8000;
const undoStack = [];
let undoAction = null; // for things outside the game, like setups
let toastTimer;
let pendingToast = null;

function snapshot() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
}

function undoLast() {
  const saved = undoStack.pop();
  if (!saved) return false;
  state = normalize(JSON.parse(saved));
  commit();
  return true;
}

// The toast lives in the top layer (a popover) so it shows above open
// dialogs. While a player holds the phone for pass-the-phone it waits until
// the phone is handed back, so nobody taps Undo by accident.
const toastEl = $("toast");
const toastInTopLayer = typeof toastEl.showPopover === "function";
if (toastInTopLayer) toastEl.setAttribute("popover", "manual");

function hideToast() {
  clearTimeout(toastTimer);
  if (toastInTopLayer && toastEl.matches(":popover-open")) toastEl.hidePopover();
  toastEl.hidden = true;
  undoAction = null;
}

function startToastTimer() {
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, TOAST_MS);
}

// `undo` is true to offer undoing the last snapshot() of the game, or a
// function to run instead (for things outside the game, like setups).
function toast(message, undo = false) {
  if ($("revealDialog")?.open) {
    pendingToast = [message, undo];
    return;
  }
  undoAction = typeof undo === "function" ? undo : null;
  $("toastText").textContent = message;
  $("toastUndo").hidden = !undo;
  toastEl.hidden = false;
  if (toastInTopLayer) {
    // Re-show so it lands above a dialog that opened after it.
    if (toastEl.matches(":popover-open")) toastEl.hidePopover();
    toastEl.showPopover();
  }
  startToastTimer();
}

// A message from before a dialog opened would sit on top of the dialog's
// buttons, so it goes (its change can still be undone with Ctrl/Cmd+Z).
// During pass-the-phone it waits and comes back once the phone is handed
// back. Messages raised while a dialog is open still show above it.
function raiseToast() {
  if (toastEl.hidden) return;
  if ($("revealDialog")?.open)
    pendingToast = [$("toastText").textContent, undoAction || !$("toastUndo").hidden];
  hideToast();
}

function showPendingToast() {
  if (!pendingToast) return;
  const [message, undo] = pendingToast;
  pendingToast = null;
  toast(message, undo);
}

function openModal(dialog) {
  dialog.showModal();
  raiseToast();
}

// Reading the message or reaching for Undo pauses the countdown.
toastEl.addEventListener("pointerenter", () => clearTimeout(toastTimer));
toastEl.addEventListener("pointerleave", startToastTimer);
toastEl.addEventListener("focusin", () => clearTimeout(toastTimer));
toastEl.addEventListener("focusout", startToastTimer);

$("toastUndo").addEventListener("click", () => {
  const action = undoAction;
  hideToast();
  if (action) action();
  else if (!undoLast()) toast("Nothing left to undo");
});

document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "z")
    return;
  if (e.target.closest("input, textarea, select, [contenteditable]")) return;
  if (document.querySelector("dialog[open]")) return;
  e.preventDefault();
  hideToast();
  toast(undoLast() ? "Undone" : "Nothing left to undo");
});

/* ------------------------------
   CONFIRM
------------------------------ */

// Asks before a change that wipes something. Resolves true to go ahead.
function confirmAction({ title, message, confirm, danger = true }) {
  const dialog = $("confirmDialog");
  $("confirmTitle").textContent = title;
  $("confirmMessage").textContent = message;
  $("confirmOk").textContent = confirm;
  $("confirmOk").classList.toggle("danger", danger);
  $("confirmOk").classList.toggle("primary", !danger);
  dialog.returnValue = "";
  openModal(dialog);
  $("confirmCancel").focus();
  return new Promise((resolve) => {
    dialog.addEventListener(
      "close",
      () => resolve(dialog.returnValue === "ok"),
      { once: true }
    );
  });
}

$("confirmOk").addEventListener("click", () => $("confirmDialog").close("ok"));
$("confirmCancel").addEventListener("click", () => $("confirmDialog").close());

function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}
