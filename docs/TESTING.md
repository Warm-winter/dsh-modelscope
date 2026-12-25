# Verification record

Date: 2026-12-25. DSH integration tests ran in WSL2 Ubuntu 24.04 with isolated `DSH_HOME`, separate profiles, a mock ModelScope service, a local npm-protocol registry and a Discover format-1 index. The Windows Desktop profile and the DSH process serving this conversation were not modified.

## Automated checks

| Check | Result |
|---|---|
| `pnpm run build` | Built `dist/host.js`, `dist/client.js`, `dist/sse-bridge.mjs`; client module id matches `dsh-modelscope-hub` |
| `npm test` | 12 passed: normalization, archive safety, Agent compatibility, isolated Agent revisions, mode health, restart reconciliation, update rollback, removal cleanup, ledger reload |
| `pnpm run check` | Manifest, Loader row, browser module id, locales, icon, detail docs, screenshot list and absence of consumer install hooks passed |
| `node tests/bridge-smoke.mjs` (HTTP and SSE) | Listed `remote_echo` and called it with `hello`; both returned `remote:hello` |
| `npm pack` | Produced `dsh-modelscope-hub-0.2.0.tgz`; `dist/`, locales, docs, assets and screenshots are present; no consumer install script is required |
| Local npm registry, `pnpm view dsh-modelscope-hub@0.2.0` | Metadata resolved from the packed artifact |
| Local npm registry, fresh DSH rc.5 profile, `dsh plugin add dsh-modelscope-hub@0.2.0 --registry ...` | Package installed as a registry dependency and selected in `dsh.profile.bundles`; `--dump-config` contained the `dsh-modelscope-hub` row |

## Real DSH Web checks

Two real DSH versions were tested from WSL: `0.3.0-rc.4` (npm latest) and `0.3.0-rc.5` (current Desktop runtime). Both used Node 24.24.0 and real Chromium automation against the running DSH Web UI.

- Official **Plugins** page showed exactly one plugin-contributed top-level tab, **魔搭社区**. The older MCP / Skills / Agents top-level tabs were absent. With the official Discover bundle enabled, the tabs were 已安装 / 发现 / 魔搭社区.
- Inside 魔搭社区 there were exactly three tabs: MCP, Skills, Agents. ArrowLeft/ArrowRight/Home/End moved both selection and keyboard focus; focus remained on the tab after asynchronous search results loaded.
- Mock Skill and Agent search results rendered in the correct sections. `aria-busy`, status announcements and tabpanel relationships were added during the accessibility pass.
- Agent import used the real DSH plugin manager and generated a bundle declaring `@deepseek-ai/dsh-agent-preset`. After DSH reported success, the plugin verified the official `agentPresets` roster before showing **已安装**.
- **新建会话 → 标准模式** showed **Test research agent** beside built-in modes. Selecting it changed the composer mode button to the imported Agent name. See `docs/screenshots/07-agent-mode.png`.
- Updating and removing the imported Agent both completed (`operation done`), left the correct ledger and profile state, and removing it cleared the mode from DSH. The final rc.4 and rc.5 runs reported `installOutcome: done`, `removalOutcome: done`, no page errors and no console errors.
- Real rc.5 testing caught two lifecycle defects that unit mocks could not: a replaced Host instance kept a stale ledger snapshot, and calling the official plugin manager from the HMR async context produced `HMR transactions cannot be nested`. Ledger reads now refresh from disk, and profile-mutating official calls run through the module-level async-context channel. Both versions passed after the fixes.
- Desktop 1440×900, dark theme and 390×844 layouts were checked. The final mobile page had no horizontal overflow, and the hub container remained within the viewport.

## Screenshots

All screenshots in `docs/screenshots/` were captured from real DSH 0.3.0-rc.5 served by WSL, not from mock HTML:

1. `01-mcp.png` — one plugin tab and the MCP section.
2. `02-skills.png` — Skills section with loaded mock result.
3. `03-agents.png` — Agents section after import, showing official mode readiness.
4. `04-agent-import.png` — preflight dialog with explicit “导入为 DSH 模式”.
5. `05-mcp-dark.png` — dark theme.
6. `06-mcp-mobile.png` — 390×844 layout.
7. `07-agent-mode.png` — imported mode in DSH's official new-session picker.
8. `08-market-discover.png` — local format-1 index loaded by official Discover; the card shows localized metadata and installed state.

## UI/UX review

An independent review of the real screenshots found no blocking issues. The following substantiated findings were fixed and rechecked:

- Escape now closes only the topmost modal, so clearing a key no longer closes the parent credential dialog. A real rc.5 browser check confirmed the confirmation closed, the credential dialog stayed open, and a second Escape closed it.
- MCP transport and dynamic parameter inputs now have associated labels.
- Status badges use primary-label text on a tinted surface for readable contrast instead of low-contrast green text.
- The repeated large hero was replaced by a compact brand/intro strip, moving the actual content higher on mobile.
- Agent rows now expose **查看并导入** instead of a generic **详情** button.
- Spinners and notices have polite status semantics; loading regions expose `aria-busy`.

## Marketplace and publication limits

- The local `tests/e2e/market-index.json` was accepted by DSH rc.5's official `parseMarketIndex`. Official Discover loaded it and displayed the localized 魔搭社区 entry, version 0.2.0, author and summary; in a clean profile the card exposed **安装**, and in an installed profile it showed **已安装**.
- A complete install click from Discover was not completed against the static test registry: DSH's installer also resolves the test profile's other direct dependencies, and the static registry intentionally serves only this plugin. Official Discover listing and installation-state detection were verified with the fixture; a third-party marketplace submission was not made.
- **Public npm publication (2026-12-25):** `dsh-modelscope-hub@0.2.0` is published on `https://registry.npmjs.org/`, `latest` = `0.2.0`, maintainer `warm-winter`. The public tarball's integrity is `sha512-I/30DspwlvgWrZQfsxfPlSyvYCVyf63+IHUWBGElAs6W9+B4nO8MadZGv/n1oAA1nQ5THsXDrBlv7VBOEHvaVg==`, matching the local verified artifact. `npm view` showed both the published 0.2.0 and a separate older `0.0.0-stage` staging placeholder (not `latest`). The existing public `dsh-modelscope` package belongs to another maintainer and was never used. No GitHub Release or third-party marketplace PR was created.
- **Public-package real UI regression:** a fresh WSL `DSH_HOME` rc.5 profile installed `dsh-modelscope-hub@0.2.0` from the public registry; its `node_modules/dsh-modelscope-hub` was a registry copy, not a symlink. Against the deterministic mock ModelScope it showed one 魔搭社区 tab with MCP / Skills / Agents, imported the test Agent into the official mode picker, and removed it. Final output: `installOutcome: done`, `removalOutcome: done`, no console or page errors; the test ledger was empty afterward. Only test credentials and the mock were used. The isolated WSL test services were stopped after verification, and temporary npm authentication configuration was removed.
- Authenticated ModelScope cloud sync and private details were covered by the deterministic mock contract, not by a real account token.

## Reproduce

With the isolated profile running, the browser regression can be run from the repository root:

```bash
node tests/e2e/verify-ui.mjs --url='http://127.0.0.1:<port>/?token=<token>' --out=artifacts/check --remove --quiet
```

It requires `playwright-core` and a Chromium executable available to it. `tests/e2e/npm-registry.mjs` serves the packed tarball plus the local Discover index; `tests/e2e/market-index.json` is a format-1 test fixture and is not a public marketplace listing.
