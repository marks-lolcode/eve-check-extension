ReadMe:

EVE Gatecheck Linker — v2.9 — Last updated 2026-12-28

This extension uses Aperture to open a check for whichever system you have
selected:

- Known space: EVE Gatecheck, routed to the trade hub of your choice
  (Jita by default).
- Wormhole space (any J-code system, plus Thera): k162 for that system instead.
  Wormholes have no gates, so a gatecamp route to a trade hub does not exist for
  them.

It works by reading whichever system you have selected on your Aperture map. It
takes the real system name from the Inspector panel, so it still works correctly
on systems you have given an alias.

Installation Instructions:
1) Download this repository (Code -> Download ZIP on GitHub) and extract it
   somewhere on your computer, or clone it with git.
2) In Chrome (version 121 or newer), click on the Extensions button or select Extensions -> Manage Extensions from the kebab menu.
3) Make sure Developer Mode is turned on (toggle in upper right corner)
4) Click the button to "Load Unpacked"
5) Navigate to the folder where you extracted the files (the one containing
   manifest.json)
6) Click Select Folder
7) The extension should be installed

Firefox: the same folder works. Open about:debugging#/runtime/this-firefox,
click "Load Temporary Add-on...", and pick manifest.json. Temporary add-ons are
removed when Firefox restarts; a permanent install needs a signed build from
addons.mozilla.org.

To use the extension:
1) Open your Aperture map
2) Make sure Aperture's Inspector panel is visible. The Inspector is part of
   Aperture itself, not part of this extension — you turn it on inside Aperture
   from Panels -> Inspector. This extension reads the selected system's real
   name out of that panel, so it cannot work while the panel is hidden.
3) If you check wormhole systems, also turn on Aperture's Intel panel
   (Panels -> Intel). k162 identifies a system by its id number rather than its
   name, and the Intel panel is the only place Aperture shows it. Known-space
   systems do not need this panel.
4) Click the system you want to check
5) Click the logo for the extension

If no system is selected, if Aperture's Inspector panel is hidden, or if you pick
a wormhole system while the Intel panel is hidden, the extension will show a
notification telling you what to fix instead of opening a tab.

To change the destination hub (known space only — wormhole systems always go to
k162, which has no hub setting):
1) Right-click the extension's logo and choose Options (or open Extensions ->
   Manage Extensions -> this extension -> Extension options)
2) Pick Jita, Amarr, Dodixie, Hek or Rens from the drop-down
3) It saves as soon as you pick it — close the window

The choice is stored in your Chrome profile and syncs with it. If you never
touch it, routes go to Jita as before.

Permissions Chrome asks for, and why:
- activeTab: lets the extension read the one tab you click it on, only at the
  moment you click. It never sees your other tabs.
- scripting: runs the small scanner that reads the selected system from
  Aperture's page.
- notifications: shows the "what to fix" messages described above.
- storage: remembers your chosen hub.

Note: this version targets Aperture only. Pathfinder support was removed in
v2.0 — use v1 if you still need it.

The EVE Navigator link was removed in v2.1 (that tool is dead).

Maintainers: see MAINTAINING.md. This extension reads Aperture's HTML directly,
so an Aperture update can break it. That file records which parts of Aperture's
page it depends on and how to fix them.
