# Interview-Prepper

A personal, interactive revision book for technical and behavioural interviews, in five Sections: Tech Stack, System Design, AI, Security and Behavioural. Each **Topic** is a short run of **Steps** with animated isometric visuals or code samples, and each technical Topic ends in a multiple-choice **Question Bank**. Behavioural opens on the **Practice Room**, where an interviewer asks a question aloud and you answer and watch yourself back. The design follows the learner's own design exports in `docs/Design/` (not committed): black, white and one blue accent, in IBM Plex Sans and Mono, with a night mode. The isometric visuals were first inspired by Dilum Sanjaya's [designed-to-scale](https://designed-to-scale.vercel.app) and [Algo Lab](https://byte-sized-algorithms.vercel.app).

The spec is [#1](https://github.com/Ashish911/Interview-Prepper/issues/1). Domain terms (Section, Module, Topic, Step, Scene, Question, Question Bank, Story, Sample Story, Method, Practice Room, Source Document) are defined in [`GLOSSARY.md`](GLOSSARY.md), and the decisions behind them are in [`docs/adr/`](docs/adr).

## Running it

```sh
npm install
npm run dev          # local dev server, including the local-only Behavioural Section
npm test             # Seam 1 (the app at a route), Seam 2 (content integrity), and the deep modules' own interfaces
npm run test:build   # Seam 3: production build contains no Behavioural content
npm run typecheck
npm run lint         # oxlint; any warning fails, as in CI
npm run build        # static site in dist/
```

CI (`.github/workflows/ci.yml`) runs typecheck, lint, the tests and `test:build` on every pull request and on `main`. The site is deployed on Vercel from `main`, with a preview for every pushed branch; `vercel.json` only lets browsers cache the hashed `assets/` for good. The build keeps React in its own chunk so it stays cached across deploys; everything else is one chunk, because every page needs the whole catalogue.

The site is fully static with hash routing, so deep links work on any static host without rewrites:

| Route | Shows |
| --- | --- |
| `#/` | Section picker |
| `#/<section>` | A Section's Modules and Topics |
| `#/<section>/<module>` | A Module's page: its scene and a card per Topic |
| `#/<section>/<module>/<topic>[/<step>]` | A Step of a technical Topic (1-based; the first if left out) |
| `#/<section>/<module>/<topic>/question-bank` | A Topic's Question Bank |
| `#/<section>/<module>/question-bank` | A Module's pooled Question Bank |
| `#/behavioural` | The Practice Room's lobby (local only) |
| `#/behavioural/<question>/<step>` | One of the room's questions, in its four Steps (local only) |
| `#/behavioural/methods/<method>`, `#/behavioural/stories/<story>`, `#/behavioural/review` | The room's ways to answer, Stories, and review (local only) |
| `#/behavioural/interview` | The interview call while it runs; on its own it opens the lobby (local only) |
| `#/behavioural/<topic>/<step>` | Any other Behavioural Topic, in the Step player (local only) |

AI and Security routes have the same shape as Tech Stack's (`#/ai/<module>/<topic>/<step>`, `#/security/<module>/<topic>/<step>`).

Progress (the furthest Step reached per Topic, and the latest result per Question) is kept in `localStorage` under `interview-prepper:progress`, by the progress store, the only code that touches browser storage. The Practice Room is no exception: the design saved its settings, your Stories and your tries in the browser, but here the Steps you reach go to the progress store, and the rest (recordings included) lasts only until the tab closes. If storage is unavailable, the site still works and simply doesn't remember anything; a malformed entry is dropped on its own, and progress saved in another tab is picked up when it lands. The site opens in day mode, as the design does, and the night toggle lasts for the visit. So do the sidebar's folds: each Module folds away, and on a wide screen the whole sidebar can be hidden.

On a screen at least 1024×600, the Step player fits under the top bar without scrolling. The stage's visual scales to its box, and the Step's text sits in a fixed window that scrolls, so the panel and its Back/Next buttons stay put from Step to Step. Smaller screens stack the stage and panel, but keep the same fixed text window.

Where a Topic's Question Bank sits follows the design. In System Design Modules 02–24 and every Tech Stack, AI and Security Module it is the Topic's last stop: the Step strip ends with it, → and the last Step's button open it, the bank page shows the same strip with the bank lit, and its score leads on to the next Topic. In Scaling the last Step leads to the next Topic instead, and the last Topic to the Module's Question Bank; the Topics' own banks still open from their routes.

## Motion

Animation uses [Motion](https://motion.dev) (`motion/react`), with the shared timings in `src/views/motion.ts`: ease-out arrivals, exits about 60% as long, and one spring for things that slide into place. The Step copy slides in the direction you moved. The strip's marker slides between stops. `MotionConfig reducedMotion="user"` honours the system setting, and sideways slides are dropped under it.

The design's **Scenes** (`src/visuals/scene/` and `ScalingScene.tsx`) move as the export does, not through Motion: they run on the design's own engine (`engineLogic.ts`, generated), which eases every object, road and label on a spring, sends each request along its road at one speed, and jumps straight to the end under reduced motion or while a scene is off screen. A visual shared by several Steps stays mounted, so its picture eases from one Step's frame to the next. Tests set `MotionGlobalConfig.skipAnimations`, so leaving elements never linger.

Don't put `initial={false}` on an `AnimatePresence` that wraps a visual. Motion passes it down, and arrows drawn into the visual later would appear without drawing.

## Behavioural is local-only (ADR-0002)

Behavioural Topics and Stories are real experiences, so they must never be deployed. Only the dev server includes them, because `__BEHAVIOURAL__` in `vite.config.ts` is true only for `vite` (serve). `src/content/index.ts` imports the Behavioural content module only behind that flag, so every `vite build` leaves it out, with the Practice Room and its styles that come with it, whatever the mode or `NODE_ENV`. `npm run test:build` builds the site and fails if any fragment of Behavioural content, or the room's own words, appears in the output. Don't "fix" the build to include it.

The repo is public, so personal Behavioural content isn't committed either: `docs/source/Behavioural/` (the Behavioural interview masterclass) and `src/content/behavioural/private/` (the Topics built from it) are in `.gitignore`. The Section loads whatever `private/*.ts` this computer has, each exporting `topics` and optionally `stories`, and works without them. Keep a copy of both folders: Git can't bring them back.

The Practice Room records with your camera and microphone only when you start an interview or a 5-second test recording, and keeps the recordings in memory; each one has a Download button, since closing the tab loses it. The interviewer is the design's 3D Presence (six looks, `src/views/room/presence.ts`) and speaks in one of the browser's own text-to-speech voices: the lobby lists the most human-sounding first and picks the best one on the computer (a Mac's Premium voices, for instance) unless you choose another (`src/views/room/voices.ts`). Online voices (Edge's Natural, Chrome's Google) send every word they read, Stories included, to Microsoft or Google, so the room uses one only when you choose it, and says so. With no voice on the computer and none chosen, the interviewer stays silent and the questions show as text, rather than fall back to the browser's default voice, which may be online. "Write down what I say" uses the browser's speech recognition, which may send your voice to Google or Apple; it is off unless you switch it on.

## Adding a Topic

1. Write its **Source Document** in `docs/source/<Section>/<Module>/<Topic>.md`, using the outline What it is → Why it matters → How it works → Trade-offs → Common interview angles → Sources. Check it against its sources (ADR-0001). A Module-wide guide can instead serve as the Source Document for several of its Topics: each of the 23 System Design concern Modules (Scaling, Load Balancing, Databases, Caching, CDN, CAP Theorem, Monolith vs Microservices, Service Discovery, API Communication, Message Queues, Events and Pub/Sub, Batch and Stream Processing, Real-Time Updates, Serverless, Failover and Redundancy, Rate Limiting, Timeouts and Retries, Observability, Authentication, Authorization, Encryption and Secrets, Testing, CI/CD and Deployments) is built from its masterclass in `docs/source/System Design/<Module>/`, and each Topic's header names the sections it's built from. The AI Section is built from one masterclass, `docs/source/AI/AI interview masterclass/`, and from the design's own AI Topics: its first eight Modules keep the design's Steps and Questions, and the masterclass adds Steps and the Questions that bring each Topic to five; The AI Interview Module is the masterclass's alone. The Security Section is built from one masterclass too, `docs/source/Security/Security masterclass/`: its 15 Modules follow the masterclass's 15 Parts in order, with The Security Interview last, from its interview playbook and cheat sheet. Each Topic's header names the Part and the practice questions it's built from, and every Topic adds Questions of its own to reach five or more. Each of the 9 Tech Stack Modules (JavaScript, Node.js, React, Java, Spring Boot, Docker, Kubernetes, AWS, GCP) is built the same way from its masterclass in `docs/source/Tech Stack/<Module>/`, and has a second Source Document beside it, its **Interview Bank** (`… interview questions (N).md`), which its Topics' Questions are drawn from; each Topic's header names its masterclass part and its range of the bank. The Design Interviews Module, last in study order, follows the default instead: each of its 30 worked interviews has its own Source Document in `docs/source/System Design/Interview Questions/`.
2. Build the Topic as typed data in `src/content/<section>/<module>/` (`TechnicalTopic` or `BehaviouralTopic` from `src/catalogue/types.ts`) and add it to the Module's `topics` in that folder's `index.ts`. `src/content/index.ts` only lists the Modules, in study order. A Tech Stack Topic's id is its export's name in kebab case (`dockerNetworking` → `docker-networking`), and an AI Topic's the same without its `ai` prefix (`aiATestSuiteForAnswers` → `a-test-suite-for-answers`). A Security Topic's export starts `sec`, but its id is chosen to say what it covers without clashing with another Section's (`secSsrf` → `server-side-request-forgery`), and its Questions are `sec-<topic id>-q<n>`; ids are permanent once shipped, because progress is stored by them. Don't contradict the Source Document, and write any new fact back into it.
3. Visuals live in `src/visuals/`. The diagram factories (`cacheFlowVisual`, `cacheShelfVisual` and the rest) take one frame per Step id and are built on `designedVisual`, which hands each frame to the design's `StepScene` to draw; Steps that share a visual ease from frame to frame. `cacheFlowVisual` is the general one for request flows: a row of parties (app, cache, database, CDN…), what each holds, and numbered arrows between them, dashed when they happen later. `eventLoopVisual` takes one moment of a program per Step and StepScene draws it as the design's event loop. A Topic's card Step, its Steps' **Scenes** (Try it) and the walk through each Tech Stack and AI code sample come from the design, in `src/content/system-design/design.ts`, `src/content/tech-stack/design.ts` and `src/content/ai/design.ts`, which `scripts/design/port.mjs` writes. So does `src/content/behavioural/design.ts`, the Practice Room's questions, Sample Stories and Methods. docs/Design doesn't cover Security yet, so its Modules go through `pictured()` (`src/content/design.ts`) instead: each one is headed, on its page and its card, by its first Step that StepScene can draw, and its Steps have no Try it.
4. `npm test` runs the integrity checks: 5–10 Questions per technical Topic, exactly one correct option each, every Question's "Open the Step" link pointing at a real Step, a frame for every Step that shows a framed visual, Story references that exist, and unique ids.

## Layout

```
src/
  app/          App root (takes the catalogue as a prop) and Seam 1 tests
  catalogue/    Content types, visibility, Question Bank pooling, integrity checks
  content/      The real catalogue: Topics built from Source Documents
  progress/     The progress store: the only code that touches localStorage
  routing/      Hash routing, paths and route resolution
  views/        Section picker, sidebar, Step player, Question Bank, Stories;
                room/ holds the Practice Room, on the design's own logic
  visuals/      Isometric visuals; scene/ holds the design's scene engine
  styles/       Global styles; scene-paint.css and step-scene.css are generated
test/           Fake catalogue, render harness, and the Seam 3 build check
scripts/design/ Regenerates the parts ported verbatim from a design export
docs/source/    Source Documents
docs/adr/       Decisions (ADRs); docs/agents/ holds the agent workflow notes
```

When a new design export arrives, run `npm run design:port -- <export.html>`. It rewrites the files it owns (each names it in its header) from the export's own code and Topic data, so the diff shows exactly what the design changed: the scene engine and every scene class (found by parsing the export's script), the Practice Room's and its interviewers' classes (patched so they never touch browser storage), their styles, each Section's design data, and the order of each Question's options in the Topic files. The scene and room templates are rebuilt as JSX in the typed components beside each `*Logic.ts`; page and template changes are ported by hand. Then `src/visuals/scene/scenes.test.tsx` checks that every Step, Module and Try it **Scene** still draws.
