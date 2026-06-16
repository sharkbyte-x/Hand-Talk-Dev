# Hand Talk

A real-time ASL/NASL (American Sign Language / Native American Sign Language) interpretation and translation web app. Uses TensorFlow.js hand pose detection to track signing via webcam, translates signing to live text captions, and converts spoken/typed text into illustrated sign image sequences — all processing locally in the browser with no video data leaving the device.

## Run & Operate

- `pnpm --filter @workspace/hand-talk run dev` — run the frontend (port auto-assigned)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, wouter (routing), TensorFlow.js + MediaPipe Hands
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle schema: `sessions.ts`, `signs.ts`
- `artifacts/api-server/src/routes/` — Express routes: `signs.ts`, `sessions.ts`, `health.ts`, `images.ts` (proxy)
- `artifacts/hand-talk/src/pages/` — React pages: `home`, `consent`, `setup`, `session`, `library`
- `artifacts/hand-talk/src/context/session-context.tsx` — global session state
- `artifacts/hand-talk/src/lib/utils.ts` — `proxyImageUrl()` helper

## Architecture decisions

- All video/ML processing is local (TensorFlow.js WebGL backend) — no video data sent to server
- Sign images served via a server-side proxy (`/api/images/proxy`) to bypass hotlink protection on external image sources; allowlisted to signasl.org + signingsavvy.com
- NASL treated as a distinct language with its own DB rows — not derived from ASL
- Session consent is gated server-side (consentGiven required to create session) and client-side (camera blocked until consent page confirmed)
- Fingerspelling fallback: if no sign found in DB, API returns letters array and frontend shows them

## Product

- **Home** (`/`) — landing with live stats (sessions, captions, sign counts)
- **Consent** (`/consent`) — privacy gate with NASL cultural sensitivity acknowledgment; camera blocked until confirmed
- **Setup** (`/setup`) — role (Signer / Hearing) + language (ASL / NASL) selection; creates server session
- **Session** (`/session`) — core screen: Signer gets webcam + hand tracking overlay + live captions + presentation mode; Hearing gets text input + illustrated sign sequence
- **Library** (`/library`) — searchable sign dictionary with ASL/NASL toggle, NASL contributor attribution

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any OpenAPI spec change, always re-run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Post-merge script: `pnpm install` (not `--frozen-lockfile`) then `pnpm --filter @workspace/db run push`
- TF.js `MediaPipeHands` model requires both `@mediapipe/hands` and `@tensorflow/tfjs-backend-webgl` to be installed
- The "Error processing frame" console error is non-fatal — it fires when the detector runs before the video element has frames ready; caught and ignored

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
