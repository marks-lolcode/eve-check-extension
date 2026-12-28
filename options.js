/* ========================================================================
   File: options.js — v1.2 — Last updated 2026-12-28
   Purpose:
     Read/write the route destination hub in chrome.storage.sync under the key
     "destination". background.js reads the same key when building the Gatecheck
     URL, and falls back to Jita if it is unset or unrecognised.
   Notes:
     - The hub list is duplicated in background.js (HUBS) and in the <select>
       in options.html. A service worker cannot share a plain const with a page
       script without a build step or ES modules, and the list rarely changes.
       If you add a hub, update HUBS in background.js and the <select> in
       options.html.
     - Saving is immediate on change; there is no Save button. No debounce: a
       debounced save is lost if the page closes right after a pick.
   ======================================================================== */

const select = document.getElementById('destination');
const status = document.getElementById('status');

// The first <option> is the default. background.js keeps its own copy of the
// same value; keep the two in step.
const DEFAULT_DESTINATION = select.options[0].value;

let savedValue;

function showStatus(message) {
  // Stays until the next change: a timed clear is too short for screen-reader
  // and low-vision users (WCAG 2.2.1).
  // Clear first: a live region does not re-announce identical text.
  status.textContent = '';
  setTimeout(() => {
    status.textContent = message;
  }, 50);
}

// WHY validate against the <select>'s own options: storage is shared across
// versions and profiles. A value written by a future build (or hand-edited)
// would otherwise leave the dropdown blank while the extension kept routing
// somewhere the user cannot see.
function isKnownHub(value) {
  return Array.prototype.some.call(select.options, (option) => option.value === value);
}

async function restore() {
  try {
    const { destination } = await chrome.storage.sync.get('destination');
    savedValue = isKnownHub(destination) ? destination : DEFAULT_DESTINATION;
    select.value = savedValue;
  } catch (err) {
    console.error('[options] storage.sync.get failed:', err);
    select.value = DEFAULT_DESTINATION;
    showStatus('Could not read your setting. Showing the default.');
  }
}

async function commit() {
  const destination = select.value;
  if (destination === savedValue) return;

  try {
    await chrome.storage.sync.set({ destination });
    savedValue = destination;
    showStatus(`Saved — routing to ${destination}.`);
  } catch (err) {
    console.error('[options] storage.sync.set failed:', err);
    showStatus('Could not save. Try again.');
  }
}

// sync allows ~120 writes a minute; one write per dropdown change is well
// inside that, and commit() skips unchanged values.
select.addEventListener('change', commit);

// Follow edits made elsewhere (a second options page, another synced device) so
// this page never shows a stale hub.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync' || !changes.destination) return;
  const next = changes.destination.newValue;
  if (isKnownHub(next)) {
    savedValue = next;
    select.value = next;
  }
});

// The script tag sits at the end of <body>, so the elements above already exist
// and there is nothing to wait for.
restore();

/* ============================== End of file: options.js ============================== */
