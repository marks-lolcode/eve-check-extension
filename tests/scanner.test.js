// tests/scanner.test.js — v1.4 — Last updated 2026-12-28
//
// Tests readSelectedSystem() from background.js against fixtures rebuilt from
// real Aperture v1.0.0-rc.14 DOM dumps.
//
// The case that matters: an ALIASED system must still resolve to its real name.
// Aperture's map node shows only the alias, so a regression here is invisible
// in normal use and produces a 404 Gatecheck URL. See MAINTAINING.md.
//
// Run: npm test

const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

// WHY extract from background.js rather than copy the function here: a copy
// drifts, and a drifted copy tests nothing. background.js is a plain service
// worker script with no module exports, so slicing the source is the cheapest
// way to test the code that actually ships.
//
// The new Function() below will trip code-injection linters. It is safe here and
// only here: the input is background.js read from this repo off local disk — the
// same trust level as this test file itself — never user or network input. Do not
// copy this pattern into the extension.
const backgroundPath = path.join(__dirname, '..', 'background.js');
const src = fs.readFileSync(backgroundPath, 'utf8');
const start = src.indexOf('function readSelectedSystem()');
const end = src.indexOf('const ERROR_MESSAGES');
if (start === -1 || end === -1) {
  throw new Error(
    'Could not extract readSelectedSystem from background.js. If you renamed it ' +
      'or moved ERROR_MESSAGES, update the markers in this file.'
  );
}
const readSelectedSystem = new Function(src.slice(start, end) + '; return readSelectedSystem;')();

// Same trick for routeFor(), which also needs HUBS, DEFAULT_DESTINATION and
// ERROR_MESSAGES from the same file.
const marks = {
  hubsStart: src.indexOf('const HUBS'),
  hubsEnd: src.indexOf('// Flip to true'),
  errStart: src.indexOf('const ERROR_MESSAGES'),
  errEnd: src.indexOf('// Notifications can fail'),
  fnStart: src.indexOf('// Pure: turns a scanner result'),
  fnEnd: src.indexOf('function openTab(')
};
if (Object.values(marks).includes(-1)) {
  throw new Error('Could not extract routeFor from background.js. Update the markers in this file.');
}
const routeFor = new Function(
  src.slice(marks.hubsStart, marks.hubsEnd) +
    src.slice(marks.errStart, marks.errEnd) +
    src.slice(marks.fnStart, marks.fnEnd) +
    '; return routeFor;'
)();
const HUBS = new Function(src.slice(marks.hubsStart, marks.hubsEnd) + '; return HUBS;')();
const DEFAULT_DESTINATION = new Function(
  src.slice(marks.hubsStart, marks.hubsEnd) + '; return DEFAULT_DESTINATION;'
)();

// --- Fixtures ---------------------------------------------------------------

// Inspector with a system selected. `placeholder` is the real name, `value` is
// the alias — that separation is the whole basis of the scanner.
const inspectorWith = (aliasValue, placeholder, title) => `
<div class="react-grid-item react-draggable cssTransforms react-resizable">
  <div data-slot="card">
    <div class="ap-panel-drag">
      <div class="nodrag"><span><button type="button" class="truncate font-heading" aria-current="true">Inspector</button></span></div>
      <div class="nodrag ml-auto flex items-center gap-1">
        <button type="button" data-slot="button" aria-label="Hide Inspector"></button>
      </div>
    </div>
    <div data-slot="card" data-size="sm">
      <div data-slot="card-header">
        <div data-slot="card-title" class="font-heading">${title}</div>
      </div>
      <div data-slot="card-content" class="flex flex-col gap-2 text-xs">
        <div class="flex flex-col gap-1">
          <span class="text-[10px] text-muted-foreground">Status</span>
          <button role="combobox" data-slot="select-trigger"><span data-slot="select-value">unknown</span></button>
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-[10px] text-muted-foreground">Alias</span>
          <input data-slot="input" placeholder="${placeholder}" class="h-7" value="${aliasValue}">
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-[10px] text-muted-foreground">Tag</span>
          <input data-slot="input" placeholder="—" maxlength="50" class="h-7" value="">
        </div>
      </div>
    </div>
  </div>
</div>`;

// Nothing selected — verbatim empty state.
const inspectorEmpty = `
<div class="react-grid-item">
  <div class="ap-panel-drag">
    <div class="nodrag ml-auto flex items-center gap-1">
      <button type="button" data-slot="button" aria-label="Hide Inspector"></button>
    </div>
  </div>
  <div data-slot="card" data-size="default">
    <div data-slot="card-content" class="text-xs text-muted-foreground">Select a system, connection, or note to edit.</div>
  </div>
</div>`;

// A connection selected. Deliberately HAS a card-title: this is the fixture that
// proves we must not fall back to it — doing so would return "J123456 ↔ OOPS"
// as if it were a system name.
const inspectorConnection = `
<div class="react-grid-item">
  <div class="ap-panel-drag">
    <div class="nodrag ml-auto flex items-center gap-1">
      <button type="button" data-slot="button" aria-label="Hide Inspector"></button>
    </div>
  </div>
  <div data-slot="card" data-size="sm">
    <div data-slot="card-header">
      <div data-slot="card-title" class="font-heading">J123456 &harr; OOPS</div>
    </div>
    <div data-slot="card-content" class="flex flex-col gap-2 text-xs">
      <div class="flex flex-col gap-1">
        <span class="text-[10px] text-muted-foreground">Mass</span>
        <button role="combobox" data-slot="select-trigger"><span data-slot="select-value">stable</span></button>
      </div>
    </div>
  </div>
</div>`;

// The Intel panel, which is where the EVE solar system id comes from for J-space.
// Note it renders the id ONLY inside hrefs — the visible text has region,
// constellation and security, but no id. Both link shapes are here because the
// scanner accepts either.
const intelPanel = (systemId, systemName) => `
<div class="react-grid-item">
  <div class="ap-panel-drag">
    <div class="nodrag ml-auto flex items-center gap-1">
      <button type="button" data-slot="button" aria-label="Hide Intel"></button>
    </div>
  </div>
  <div data-slot="card">
    <div data-slot="card-content">
      <dl><dt>Region</dt><dd>B-R00004</dd><dt>Const.</dt><dd>B-C00023</dd><dt>Security</dt><dd><span>-1.0</span></dd></dl>
      <p>No sovereignty data.</p>
      <div>
        <a href="https://evemaps.dotlan.net/map/B-R00004/${systemName}">DOTLAN</a>
        <a href="https://eveeye.com/?system=${systemId}">EVEEYE</a>
        <a href="https://anoik.is/systems/${systemName}">Anoik</a>
        <a href="https://zkillboard.com/system/${systemId}/">zKill</a>
      </div>
    </div>
  </div>
</div>`;

// Real panels that also contain placeholder inputs, rendered BEFORE the Inspector
// just as they are on the real page. Without scoping, a bare input[placeholder]
// query returns "Start system…" instead of the system name.
const decoyPanels = `
<div class="react-grid-item">
  <div class="ap-panel-drag"><button aria-label="Hide Routes"></button></div>
  <input data-slot="input" placeholder="Start system…" value="">
  <input data-slot="input" placeholder="Add destination…" value="">
</div>
<div class="react-grid-item">
  <div class="ap-panel-drag"><button aria-label="Hide Signature Search"></button></div>
  <label class="text-xs font-medium text-muted-foreground">Name</label>
  <input data-slot="input" placeholder="Search…" value="">
</div>`;

// --- Runner -----------------------------------------------------------------

const results = [];

function run(name, bodyHtml, expected) {
  const dom = new JSDOM(`<body>${bodyHtml}</body>`);
  global.document = dom.window.document;

  let got;
  try {
    got = readSelectedSystem();
  } catch (err) {
    got = { threw: String(err) };
  }

  let ok = true;
  try {
    assert.deepStrictEqual(got, expected);
  } catch {
    ok = false;
  }
  results.push(ok);
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${name}` +
      (ok ? '' : `\n      got      ${JSON.stringify(got)}\n      expected ${JSON.stringify(expected)}`)
  );
}

run(
  'no alias set -> real name from placeholder',
  decoyPanels + inspectorWith('', 'Perimeter', 'Perimeter'),
  { name: 'Perimeter' }
);

run(
  'ALIASED "OOPS" -> still returns Perimeter (the regression this guards)',
  decoyPanels + inspectorWith('OOPS', 'Perimeter', 'OOPS'),
  { name: 'Perimeter' }
);

// WHY a second aliased case: J-code names look nothing like the k-space name
// above, and an alias hides that difference completely. This is the shape the
// scanner will meet most often in wormhole space. J-space also carries a
// systemId, since it routes to k162 rather than Gatecheck.
run(
  'J-code system aliased "Backdoor" -> returns J123456 + system id',
  decoyPanels + inspectorWith('Backdoor', 'J123456', 'Backdoor') + intelPanel('31000376', 'J123456'),
  { name: 'J123456', systemId: '31000376' }
);

// Thera is J-space with a name instead of a J-code, and it is gateless like any
// other wormhole — so it must take the k162 path despite failing the J-code regex.
run(
  'Thera -> k162 path, not Gatecheck',
  decoyPanels + inspectorWith('', 'Thera', 'Thera') + intelPanel('31000005', 'Thera'),
  { name: 'Thera', systemId: '31000005' }
);

// The Thera check is an exact-name match, so a k-space system whose name merely
// contains it must not be dragged along.
run(
  'Theran-sounding k-space name -> still Gatecheck',
  decoyPanels + inspectorWith('', 'Otherakoun', 'Otherakoun') + intelPanel('30000144', 'Otherakoun'),
  { name: 'Otherakoun' }
);

// A k-space system must NOT pick up a systemId even when the Intel panel is
// showing one — it routes to Gatecheck by name, and an id in the result would
// silently send it to k162 instead.
run(
  'k-space system with Intel panel open -> name only, no system id',
  decoyPanels + inspectorWith('', 'Perimeter', 'Perimeter') + intelPanel('30000144', 'Perimeter'),
  { name: 'Perimeter' }
);

// The id lives only in the Intel panel, so hiding it is a hard failure for
// J-space. Falling back to Gatecheck here would open a route that cannot exist.
run(
  'J-code system with Intel panel hidden -> no-intel',
  decoyPanels + inspectorWith('', 'J123456', 'J123456'),
  { error: 'no-intel' }
);

// WHY: EVEEYE's query string is the other id carrier. If a future Aperture drops
// the zKill link, this is the one that keeps the feature alive.
run(
  'J-code system, only the EVEEYE link present -> id from the query string',
  decoyPanels +
    inspectorWith('', 'J123456', 'J123456') +
    `<div class="react-grid-item"><button aria-label="Hide Intel"></button>
       <a href="https://anoik.is/systems/J123456">Anoik</a>
       <a href="https://eveeye.com/?system=31000376">EVEEYE</a></div>`,
  { name: 'J123456', systemId: '31000376' }
);

// Name-only links carry no id. Must fail loudly rather than route somewhere wrong.
run(
  'J-code system, Intel panel with no id-bearing link -> no-intel',
  decoyPanels +
    inspectorWith('', 'J123456', 'J123456') +
    `<div class="react-grid-item"><button aria-label="Hide Intel"></button>
       <a href="https://anoik.is/systems/J123456">Anoik</a></div>`,
  { error: 'no-intel' }
);

run('nothing selected -> no-selection', decoyPanels + inspectorEmpty, { error: 'no-selection' });

run('connection selected -> not-a-system (must not use card-title)', decoyPanels + inspectorConnection, {
  error: 'not-a-system'
});

run('Inspector panel hidden -> no-panel', decoyPanels, { error: 'no-panel' });

run('empty page -> no-panel', '', { error: 'no-panel' });

// --- Allowlist and Intel host pinning ---------------------------------------

// Names outside [A-Za-z0-9' -]{1,40} must never reach a URL.
for (const bad of ['Evil#frag', 'a:b', 'a/b', 'a?b', 'x'.repeat(41), 'Jita\u00e9']) {
  run(
    `unsafe name ${JSON.stringify(bad)} -> not-a-system`,
    decoyPanels + inspectorWith('', bad, bad),
    { error: 'not-a-system' }
  );
}
for (const ok of ["Ala's-Hold 2", 'x'.repeat(40)]) {
  run(`accepted name ${JSON.stringify(ok)}`, decoyPanels + inspectorWith('', ok, ok), { name: ok });
}

const jPanel = (href) =>
  decoyPanels +
  inspectorWith('', 'J123456', 'J123456') +
  `<div class="react-grid-item"><button aria-label="Hide Intel"></button><a href="${href}">x</a></div>`;

run('Intel link: path-smuggled zkillboard host -> no-intel', jPanel('https://evil.com/zkillboard.com/system/31000376'), {
  error: 'no-intel'
});
run('Intel link: lookalike host zkillboard.com.evil.com -> no-intel', jPanel('https://zkillboard.com.evil.com/system/31000376/'), {
  error: 'no-intel'
});
run('Intel link: 11-digit id -> no-intel', jPanel('https://zkillboard.com/system/31000376000/'), {
  error: 'no-intel'
});
run('Intel link: non-numeric eveeye id -> no-intel', jPanel('https://eveeye.com/?system=abc'), {
  error: 'no-intel'
});
run('Intel link: malformed href -> no-intel', jPanel('http://'), { error: 'no-intel' });
run('Intel link: www. host accepted', jPanel('https://www.zkillboard.com/system/31000376/'), {
  name: 'J123456',
  systemId: '31000376'
});
run(
  'Intel links: first id-bearing link wins',
  decoyPanels +
    inspectorWith('', 'J123456', 'J123456') +
    `<div class="react-grid-item"><button aria-label="Hide Intel"></button>
       <a href="https://eveeye.com/?system=31000001">E</a>
       <a href="https://zkillboard.com/system/31000002/">Z</a></div>`,
  { name: 'J123456', systemId: '31000001' }
);

// --- routeFor() --------------------------------------------------------------

function check(name, got, expected) {
  let ok = true;
  try {
    assert.deepStrictEqual(got, expected);
  } catch {
    ok = false;
  }
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}` + (ok ? '' : `\n      got ${JSON.stringify(got)}`));
}

check('routeFor: k-space -> Gatecheck URL with hub', routeFor({ name: 'Perimeter' }, 'Amarr'), {
  url: 'https://eve-gatecheck.space/eve/#Perimeter:Amarr:shortest',
  label: 'Gatecheck'
});
check('routeFor: invalid hub -> default hub', routeFor({ name: 'Perimeter' }, 'Evil#'), {
  url: 'https://eve-gatecheck.space/eve/#Perimeter:Jita:shortest',
  label: 'Gatecheck'
});
check('routeFor: systemId -> k162', routeFor({ name: 'J123456', systemId: '31000376' }, 'Jita'), {
  url: 'https://k-162.space/?system=31000376',
  label: 'k162'
});
check('routeFor: unsafe name from a spoofed result is rejected', routeFor({ name: 'a#b:c' }, 'Jita').url, undefined);
check('routeFor: non-digit systemId falls through to name', routeFor({ name: 'Perimeter', systemId: '1/../x' }, 'Jita').label, 'Gatecheck');
check('routeFor: null result -> generic message', routeFor(null, 'Jita'), {
  message: 'Could not find a selected system.'
});
check('routeFor: inherited key as error code -> generic message', routeFor({ error: 'constructor' }, 'Jita'), {
  message: 'Could not find a selected system.'
});
check('routeFor: known error code -> its message', routeFor({ error: 'no-selection' }, 'Jita').message, 'No system selected. Click a system on the map, then try again.');

// --- Drift guards ------------------------------------------------------------
// MAINTAINING.md requires these to stay in step by hand; fail loudly instead.

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const optionsHtml = read('options.html');
const optionValues = [...optionsHtml.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
check('drift: HUBS equals options.html <select> values', HUBS, optionValues);
check('drift: DEFAULT_DESTINATION is the first <option>', DEFAULT_DESTINATION, optionValues[0]);

const manifestVersion = JSON.parse(read('manifest.json')).version;
check('drift: package.json version matches manifest', JSON.parse(read('package.json')).version, manifestVersion + '.0');
for (const f of ['background.js', 'options.js', 'options.html', 'readme.txt']) {
  const m = /v(\d+\.\d+)(?:\.\d+)? — Last updated/.exec(read(f));
  const isOptions = f.startsWith('options');
  // options.* carry their own file versions; the others track the manifest.
  check(`drift: ${f} header has a version`, Boolean(m), true);
  if (!isOptions) check(`drift: ${f} header matches manifest`, m?.[1], manifestVersion);
}

const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
