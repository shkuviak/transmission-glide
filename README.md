<div align="center">

# Transmission Glide

**A clean, polished web UI for the Transmission BitTorrent client.**<br />
Easy to read and fast to use, even with thousands of torrents.

![Transmission 4.0.5 to 4.1.5](https://img.shields.io/badge/Transmission-4.0.5_to_4.1.5-c1272d)
![Svelte 5](https://img.shields.io/badge/Svelte-5-ff3e00?logo=svelte&logoColor=white)
[![License: GPL v3 or later](https://img.shields.io/badge/License-GPL_v3+-blue)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)

[Features](#features) · [Get started](#get-started) · [Shortcuts](#keyboard-shortcuts) · [Development](#development)

<img src="docs/images/screenshot.png" alt="The torrent list with the files of one torrent beside it, half in the light theme and half in the dark theme" />

</div>

## Why

Transmission's own web interface does the job, but it is hard to read and slow to work with. Transmission Glide replaces it. It is only a web page: your daemon, your torrents and your settings stay where they are.

## Features

- **Readable at a glance.** Progress, speed and time left on every row, and problems at the top.
- **Quick to use.** Changes show at once, settings save themselves and can be undone, and nothing is deleted without asking.
- **Fast with large collections.** Tested with 10,000 torrents, and with 20,000 files in one torrent.
- **Easy to find things.** Search, sort, and filter by state, label, tracker or folder.
- **Everything about a torrent.** Choose files and priorities, see peers, edit trackers and labels, rename, move and set limits, for one torrent or many.
- **Easy to add.** Drop files, or paste magnet links and web addresses, anywhere on the page.
- **All the settings.** Speed limits and schedules, queue, network, bandwidth groups and statistics.
- **At home on a phone.** The same features, laid out for a small screen.
- **Light and dark**, usable with the keyboard alone, and checked for accessibility.

<div align="center">
	<img src="docs/images/phone-list.png" width="270" alt="The torrent list on a phone" />
	&nbsp;&nbsp;
	<img src="docs/images/phone-details.png" width="270" alt="The files of a torrent on a phone" />
</div>

## Get started

You need [Node.js](https://nodejs.org) (developed with version 26), [pnpm](https://pnpm.io) and a Transmission daemon. The tests cover 4.1.5 and 4.0.5.

> [!WARNING]
> Use Transmission 4.1.5 or later, and set a password. Versions 4.0.0 to 4.1.2 let any website you visit control a daemon that has no password ([CVE-2026-116748](https://www.vulncheck.com/advisories/transmission-4.0.0-before-4.1.3-permissive-cors-leaks-rpc-anti-csrf-token)).

### Try it from your computer

Nothing changes on the daemon's machine: a local server passes requests on to it.

```sh
pnpm install
cp .env.example .env   # then set DAEMON_URL to your daemon's address
pnpm start
```

Then open the address it prints. This controls your real torrents.

### Replace the built-in web interface

1. Run `pnpm install` and `pnpm build`.
2. Copy the contents of `build/` to a folder on the daemon's machine.
3. Set the daemon's `TRANSMISSION_WEB_HOME` environment variable to that folder.
4. Restart the daemon and open its usual web address.

With Docker, for example:

```yaml
services:
  transmission:
    image: linuxserver/transmission:4.1.5
    environment:
      TRANSMISSION_WEB_HOME: /web
    volumes:
      - ./transmission-glide:/web:ro
      # …and the volumes you already have
```

To go back, remove the variable and restart.

> [!NOTE]
> Browsers allow system notifications and opening magnet links only over HTTPS or on `localhost`. Everything else works over plain HTTP.

## Keyboard shortcuts

Press `?` in the app for the full list.

| Key                 | Action                                      |
| ------------------- | ------------------------------------------- |
| `Ctrl` / `Cmd`+`K`  | Find any torrent, action, filter or setting |
| `/`                 | Search                                      |
| `A`                 | Add torrents                                |
| `J` `K` or `↓` `↑`  | Move through the list                       |
| `X`                 | Select                                      |
| `Space`             | Start or stop                               |
| `Enter`             | Show or hide details                        |
| `S`                 | Slow mode                                   |

## Development

```sh
pnpm dev             # run with live reload, against the daemon in .env
pnpm check           # types, lint, unit and end-to-end tests
pnpm test:browsers   # end-to-end tests in Firefox and WebKit
```

The end-to-end tests need Docker and Google Chrome. They only ever use disposable daemons, never yours.

Built with [Svelte](https://svelte.dev), [SvelteKit](https://svelte.dev/docs/kit), [shadcn-svelte](https://shadcn-svelte.com) and [Tailwind CSS](https://tailwindcss.com). To find your way around:

- [Design](docs/design.md): what the app does and how it should behave
- [Glossary](GLOSSARY.md): the words used in the code
- [Decisions](docs/adr/): why it is built this way

## License

Transmission Glide is free software under the [GNU General Public License](LICENSE), version 3 or later. You may use, change and share it; if you distribute a changed version, its source has to stay available under the same license.

---

Transmission Glide is an independent project, not affiliated with the [Transmission](https://transmissionbt.com) project.
