# Transmission UI

A modern web interface for a Transmission 4.0.5 daemon. See [docs/design.md](docs/design.md) for what it does and [GLOSSARY.md](GLOSSARY.md) for the terms used in the code.

## Run it locally

Nothing changes on the daemon's machine; a local server forwards API calls to it.

```sh
pnpm install
cp .env.example .env   # then set DAEMON_URL
pnpm start             # or `pnpm dev` while developing
```

This controls your real torrents.

## Let the daemon serve it

Run `pnpm build`, copy the contents of `build/` to the daemon's machine, point the daemon's `TRANSMISSION_WEB_HOME` environment variable at that folder and restart it.

## Test it

`pnpm check` runs everything. The end-to-end tests need Docker and Google Chrome, and only ever use disposable containers. `pnpm test:browsers` repeats them in Firefox and WebKit, which it downloads first.
