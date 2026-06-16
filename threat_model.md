# Threat Model

## Project Overview

Hand Talk is a browser-first ASL/NASL interpretation app built as a pnpm monorepo with a React + Vite frontend and an Express 5 API backed by PostgreSQL via Drizzle ORM. Users can browse a sign library, create anonymous interpretation sessions, translate typed text into sign tokens, and record caption events generated during a live signing session. Video processing stays in the browser, but the production API persists session metadata and captions and proxies third-party sign images.

Production scope for this scan is `artifacts/hand-talk/`, `artifacts/api-server/`, and shared libraries under `lib/`. `artifacts/mockup-sandbox/` is development-only and should be ignored unless a production entry point is shown to reach it.

## Assets

- **Session and caption data** — session IDs, language/role selections, consent state, and caption text. Although the app is anonymous, live captions can still contain sensitive conversation content and their integrity matters to users.
- **Sign library data** — sign metadata, language tags, contributor attribution, and image URLs. Integrity matters because incorrect sign mappings mislead users.
- **Service availability** — the API fronts every sign lookup, translation request, stats query, session creation, caption write, and image proxy request. Availability is critical because the app is real-time.
- **Database resources** — the PostgreSQL database stores sessions, captions, and sign records. Abuse of public write paths can exhaust storage or connections.
- **Server network position** — the image proxy can make outbound requests to allowlisted third-party hosts and therefore crosses a trust boundary that can expose server memory, bandwidth, and same-origin behavior.

## Trust Boundaries

- **Browser to API** — all `/api/*` requests originate from an untrusted client. Every request body, path param, and query param must be treated as attacker-controlled.
- **API to PostgreSQL** — Express route handlers issue direct database reads and writes. Query volume and write amplification matter even when SQL injection is prevented by the ORM.
- **API to third-party image hosts** — `/api/images/proxy` fetches remote content from allowlisted external domains. The remote host, redirect chain, protocol, size, and content type are outside the app's control.
- **Public to anonymous-session boundary** — there is no user authentication layer. Session IDs are the only linkage between a client and later caption writes, so the API must not assume session possession alone is a strong authorization factor.
- **Production to dev-only boundary** — mockup sandbox code is not deployed to production and should not drive findings unless production reachability is demonstrated.

## Scan Anchors

- Production entry points: `artifacts/api-server/src/app.ts`, `artifacts/api-server/src/routes/*.ts`, `artifacts/hand-talk/src/App.tsx`
- Highest-risk code areas: `artifacts/api-server/src/routes/sessions.ts`, `artifacts/api-server/src/routes/signs.ts`, `artifacts/api-server/src/routes/images.ts`
- Public surfaces: all current API routes are public and anonymous (`/api/healthz`, `/api/signs`, `/api/signs/translate`, `/api/signs/:word`, `/api/sessions`, `/api/sessions/:id/captions`, `/api/stats`, `/api/images/proxy`)
- Dev-only area to ignore by default: `artifacts/mockup-sandbox/`

## Threat Categories

### Spoofing

The application is intentionally anonymous, so there is no account authentication to spoof. The relevant guarantee is that the API must not treat client-controlled session identifiers or client-declared consent state as proof of identity or authority beyond the narrow workflow they are meant to support.

### Tampering

Public clients can create sessions, submit captions, and drive translations. The system must ensure that public write endpoints cannot be abused to alter shared business data, poison aggregate metrics, or modify another user's session-derived data merely by sending crafted requests.

### Information Disclosure

The main disclosure risk is not webcam data, which stays local, but server-returned session/caption data, contributor metadata, and proxied remote content. API responses and proxy behavior must avoid exposing data outside the intended record scope, and logs must not capture cookies or authorization data.

### Denial of Service

This project has several anonymous API routes that can trigger database work or outbound fetches. Public endpoints must enforce practical request-size, token-count, rate, and response-size bounds so one client cannot exhaust database capacity, memory, or outbound bandwidth.

### Elevation of Privilege

There is no formal admin surface, but privilege boundaries still exist between a random internet client and the server's database/network capabilities. The application must ensure user input cannot turn the server into a write-amplification target, a same-origin content reflector, or an unrestricted fetch primitive to external hosts.
