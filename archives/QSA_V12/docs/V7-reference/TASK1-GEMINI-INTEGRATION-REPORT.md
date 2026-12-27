# Quantum Science Academy V7 — Gemini Integration Task 1 Report

**Run date:** 2026-11-16  
**Scope:** Gemini server integration, OpenAI compatibility, the Doubt Solver API connection, configuration hygiene, and targeted regression testing. This task did not redesign unrelated pages or change Firebase rules.

## Audit findings and corrections

| ID | Area | Root cause found | Correction |
|---|---|---|---|
| AI-01 | `AI_PROVIDER=auto` | Gemini was selected first, but an upstream Gemini failure did not invoke the configured OpenAI provider. | Added exactly one OpenAI fallback attempt in auto mode when OpenAI is configured. The response identifies `provider: "openai"` and `fallbackFrom: "gemini"`; the UI shows the fallback. Explicit `gemini` and `openai` modes remain pinned. |
| AI-02 | Doubt Solver API URL | The frontend included a hard-coded localhost dependency, which breaks same-origin deployments on another host/port. | Requests now use the page origin by default. A documented `window.QSA_API_BASE_URL` override is accepted for a separately hosted API; `file://` previews do not guess a port. |
| AI-03 | Provider integration and failure states | Provider selection, request validation, error mapping, and provider response handling were not isolated behind repeatable provider contracts. | Added a small server-side provider module using the official Gemini SDK and preserved the OpenAI Responses API adapter. Added safe provider error mapping, bounded SDK timeouts, configuration states, and deterministic tests. |
| AI-04 | Reproducible QA | Provider routing, fallback, OpenAI response handling, and secret redaction lacked focused regression tests. | Added 11 Node tests covering provider selection, fallback rules, model propagation, input validation, OpenAI compatibility, and safe errors/health output. |

## Implementation details

- Gemini credentials are read only by the Express server from `GEMINI_API_KEY`; the configured `GEMINI_MODEL` is passed to `@google/genai` `models.generateContent`.
- `AI_PROVIDER` accepts `auto`, `gemini`, or `openai`. Auto prefers configured Gemini; OpenAI fallback is attempted once after a Gemini error only when OpenAI is also configured. Explicit selections never switch providers.
- OpenAI continues to use `OPENAI_API_KEY`, `OPENAI_MODEL`, and `client.responses.create`.
- `/api/doubt` retains the existing request/answer contract and validates subject, intent, message, history, and image bounds before provider calls. It remains behind the existing request-size and rate limits.
- `/api/health` returns provider names, model and configuration booleans only. Provider errors are mapped to safe client messages and route logs omit raw provider messages and request content.
- The browser uses same-origin `/api/doubt` and `/api/health` by default, has bounded request/health timeouts, keeps the existing page UI, and presents API/configuration errors and retry guidance.
- `.env.example` contains placeholders only. `server/.gitignore` excludes `.env`. No real `.env` file or key was included in the project archive.
- The official packages were already present in the lock/install: `@google/genai@3.3.0` and `openai@5.23.2`. No dependency was added and `package-lock.json` was not changed. `package.json` adds the `npm test` script.

## Files changed or added

**Modified**

- `assets/js/doubt-solver.js`
- `server/src/index.js`
- `server/.env.example`
- `server/package.json`
- `server/README.md`

**Added**

- `server/src/ai-provider.js`
- `server/test/ai-provider.test.js`
- `TASK1-GEMINI-INTEGRATION-REPORT.md`

`server/package-lock.json` was inspected and kept unchanged because both official SDK dependencies were already locked.

## Test report

| Check | Result | Evidence / limitation |
|---|---|---|
| Node unit tests | **PASS** | `npm test`: 11 passed, 0 failed. |
| JavaScript syntax | **PASS** | `node --check` passed for 29 project JavaScript files, excluding dependencies. |
| SDK install/version | **PASS** | `npm ls @google/genai openai --depth=0`: `@google/genai@3.3.0`, `openai@5.23.2`. |
| Server startup | **PASS** | Started Express on a temporary local port with provider keys explicitly empty; startup reported AI unconfigured and did not log a key. |
| Health endpoint | **PASS** | Actual `GET /api/health` returned `status: ok`, `aiConfigured: false`, provider/model null, and no key fields. |
| Invalid `/api/doubt` body | **PASS** | Actual request returned HTTP 400 `INVALID_SUBJECT` before any provider call. |
| Missing provider key | **PASS** | Actual valid doubt request returned HTTP 503 `AI_NOT_CONFIGURED`; no fabricated answer was returned. |
| Gemini provider selection/model | **PASS (mock/config test)** | Unit tests verified auto preference, configured model propagation, explicit-provider pinning, and no fallback when OpenAI is absent. |
| Gemini provider error behavior | **PASS (mock error test)** | Unit tests verified safe 400/429/network/auth mappings and that explicit Gemini does not switch providers. A live Google API error was not induced. |
| OpenAI compatibility | **PASS (mock client)** | Unit test used a mocked `responses.create` result and verified the answer/request ID contract; no live OpenAI request was made. |
| Auto fallback | **PASS (mock clients)** | Unit test verified exactly one Gemini attempt followed by one OpenAI fallback and the returned provider metadata. |
| Secret redaction | **PASS** | Unit redaction checks plus actual health response checks found no key fields. No real `.env` was present in the package worktree; `.env.example` contains placeholders and `.env` is ignored. |
| Frontend routing source check | **PASS** | Confirmed same-origin routing, optional origin override, bounded requests, and no hard-coded `localhost:3000` dependency in `doubt-solver.js`. |
| Browser visual / interactive test | **NOT TESTED** | The in-app browser could not reach the isolated local server; subsequent computer-use control stopped because it could not verify the Windows browser URL. The UI was not marked browser-tested. |
| Live Gemini API request | **NOT TESTED** | The supplied V7 ZIP/worktree available to this run had no `server/.env`, and the process had no Gemini key. No live provider call was attempted. This does not establish whether a separate local file exists outside the accessible project. |
| Live OpenAI API request | **NOT TESTED** | No OpenAI key was available and no external provider call was attempted. |

## Backup and project preservation

The pre-edit V7 source checkpoint is the original `outputs/Quantum_Science_Academy_V7_FINAL.zip` (SHA-256 `083616D59897E7490CB5164BD9DC640F12E95B4D730F7FD0CA57C71D3C89DBCF`). A selected-file pre-edit backup with checksums is at `work/v7/backups/V7-before-Gemini-Task1`. The original V7 ZIP was not overwritten.

| Clean archive extraction | **PASS** | Final ZIP extracted to a clean directory; all 131 archived files were present and no `.env` or `node_modules` entries were present. |
| Clean `npm ci` | **PASS** | Installed 225 packages from the extracted project lockfile; npm reported 0 vulnerabilities. The environment reported two install scripts gated by its script-allowlist policy (`@firebase/util` and `protobufjs`); no manual package scripts were approved. |
| Re-tested extracted source | **PASS** | From the extracted copy: 11/11 tests passed, SDK versions resolved to the locked versions, and syntax checks passed for 29 JavaScript files. |
| Extracted server/API smoke test | **PASS** | Started the extracted app on a temporary port; health, invalid request (400), and missing-key request (503) returned expected results. |
| Final ZIP integrity | **PASS** | ZIP opened, extracted, and its 131 file entries matched the clean extraction count. |
## Known limitations

- Live Gemini and OpenAI model responses require owner-configured credentials and were not tested here. The available source copy did not contain the asserted local `server/.env`; this report does not claim otherwise about a separate local file.
- Browser layout and interactive rendering could not be verified in this run. The server routes and frontend source were checked separately; a real browser smoke test remains outstanding.
- Automatic fallback can use the configured OpenAI project and therefore consume its normal API quota. It is enabled only in `auto` mode when both keys are configured and makes at most one fallback attempt.
- API credentials, production hosting, production CORS origins, and provider/model availability must be configured by the project owner before live AI use.

## Local setup

Requirements: Node.js 20 or later and npm.

From the extracted project root in PowerShell:

```powershell
Set-Location .\server
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Keep any existing `.env` intact. Set `GEMINI_API_KEY` and `GEMINI_MODEL` in the server-side `.env`; keep `AI_PROVIDER=auto` to prefer Gemini and allow the optional OpenAI fallback. Configure `OPENAI_API_KEY` and `OPENAI_MODEL` only if the owner intends to enable that fallback or explicit OpenAI mode. Never put these values in frontend files or commit `.env`.

Start the site/API from `server/`:

```powershell
npm start
```

Open `http://localhost:3000/quantum-ai.html`. Run the deterministic provider tests from `server/` with `npm test`. Static-only hosting cannot serve the Express API routes.

