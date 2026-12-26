# Transmission Glide

- What to build: [docs/design.md](docs/design.md). Terms: [GLOSSARY.md](GLOSSARY.md). Decisions: [docs/adr/](docs/adr/).
- Layers: `domain` → `rpc` → `state` → `commands` → `ui`; import only from earlier ones.
- Every user action is a Command in `src/lib/commands/`.
- `pnpm check` runs all checks. Never run tests against a real daemon.

## Commits

- Conventional Commits (`feat:`, `fix:`, `docs:`…)
- Short messages; bullet points over long sentences
- End with `🤖 Helped by robots`; no `Co-Authored-By` line
