# Interview-Prepper

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `Ashish911/Interview-Prepper`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Rules that hold everywhere

Details in `README.md`; these are the ones that are easy to break without noticing.

- **Checks**: `npm test`, `npm run test:build`, `npm run typecheck`, `npm run lint` (any warning fails), as CI runs them. `tsc -b` writes build info; use `npx tsc -p tsconfig.app.json --noEmit` for a check that writes nothing.
- **Generated files**: `scripts/design/port.mjs` writes the `*Logic.ts` files, `thumb.ts`, `src/views/room/presence.ts`, each `src/content/<section>/design.ts` (not `src/content/design.ts`, which applies them) and `src/styles/room.css`, `scene-paint.css`, `step-scene.css` from the design export, verbatim. Don't edit them by hand; change the typed component that extends them, or the script, and re-run it ("Adding a Topic", step 3).
- **Storage**: only the progress store (`src/progress/`) writes browser storage. The Practice Room keeps everything else in memory for the tab.
- **Behavioural is local-only** (ADR-0002): it never reaches a production build, and personal content in `src/content/behavioural/private/` and `docs/source/Behavioural/` is never committed. Don't "fix" the build to include it.
- **Ids are permanent**: progress is stored by Topic and Question id, so a shipped id never changes ("Adding a Topic", step 2).
