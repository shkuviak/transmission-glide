# Design

What we agreed to build. Terms are defined in [GLOSSARY.md](../GLOSSARY.md); the reasons behind the larger choices are in [adr/](adr/).

## Scope

Replaces the Transmission web UI on a NAS, for one user and one Daemon, in English. Out of scope for v1: Unix sockets, several Daemons, RSS, creating torrents, browsing server folders, CI.

## Main screen

Chosen from three prototypes (branch `prototype/main-screen`): **A, three panes**, plus two ideas from B.

- Sidebar: state filters (plus Active, Stalled, Error), labels, trackers, folders; speed graphs and free space at the bottom.
- List: two-line rows with a progress ring that also starts and stops the Torrent, a compact option and a sort menu. Torrents with an Error are grouped first under "Needs attention".
- Detail pane: Overview, Files, Peers, Trackers. Peers and trackers are polled only while their tab is open. Per-torrent limits sit in an Options sheet. With several Torrents selected, the pane shows what they add up to.
- Clicking a Torrent opens its details; `Esc` closes them. The pane starts open where there is room beside the list (1120 px).
- Narrow screens: details overlay the list; on phones the sidebar slides in and details become a sheet.
- The details can be resized by dragging or with the arrow keys. Long file names lose their middle, never their extension.
- Clean and polished: readable type, generous spacing, grouped lists and subtle motion. Translucency only on the sidebar, toolbar and palette. Light and dark follow the system.

## Behaviour

- **Filters**: one choice per group; groups and search combine with "and". Torrents hidden by a filter are deselected.
- **Selection**: click, Shift, Ctrl/Cmd, `x`, select all, long-press on touch.
- **Palette** (`Ctrl/Cmd+K`): Commands, Torrents, filters and labels, settings pages. Commands for the selection come first.
- **Shortcuts**: `j`/`k` or arrows, `x`, `Space` start/stop, `Enter` details, `/` search, `a` add, `l` labels, `r` rename, `m` move, `o` limits and priority, `#` remove, `s` slow mode, `,` settings, `?` help. Not customisable.
- **Removal**: Remove and Delete with files are separate and always confirmed with a count; the second also shows total size.
- **Adding**: one sheet for several files, magnets and URLs, also by drop or paste anywhere. Folder with recents and free space, labels, priority, start immediately. Files can be chosen before adding a `.torrent`. Duplicates are reported, not errors.
- **Optimistic updates** for start, stop, priorities and labels, rolled back with a toast on failure. Never for Remove, Delete with files, moves or renames.
- **Editing several Torrents**: labels and options that differ are shown as such, and stay different unless changed.
- **Settings**: everything the API can change, saved immediately with undo, except remote access and Daemon shutdown. A page of its own, where shortcuts never reach the hidden Torrents. 4.0.5 cannot rename or remove bandwidth groups.
- **Preferences** (theme, density, sort, width of the details, messages, recent folders) stay in the browser.
- **Polling**: every 2 seconds while visible, slower when hidden, delta updates with periodic full refreshes. If the Daemon disappears, keep the last data dimmed under a "Reconnecting" banner with Commands disabled.
- **Scale**: smooth at 2,000 Torrents, usable at 10,000. Long lists of Torrents and files only draw what is in view.
- **Messages** about finished downloads and new errors, off by default: a browser notification while the app is in the background, a notice inside it otherwise. The app has to stay open.
- Notifications and `magnet:` handling need HTTPS or `localhost`; settings say so elsewhere.

## Quality

Unit tests for `domain`, `rpc`, `state` and `commands`; Playwright end-to-end tests and accessibility checks against a disposable 4.0.5 container, **never a real Daemon**. One local command runs everything.

## Stages

1. Foundation: layers, adapter, polling, Command registry, tests, app shell, theme
2. Daily use: list, filters, search, selection, start/stop/remove, add, palette, shortcuts
3. Details: tabs, file selection, tracker editing, labels, move and rename
4. Settings: Daemon settings, queue, bandwidth groups, statistics
5. Polish: mobile, motion, notifications, performance at 10,000 Torrents
