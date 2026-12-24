# Verification record

Date: 2026-12-24. All DSH integration checks below ran in WSL2 Ubuntu 24.04 against a clean profile built from DSH `0.3.0-rc.4`, with a separate `DSH_HOME` and a mock ModelScope service. The Windows DSH profile was not modified.

## Automated checks

| Check | Result |
|---|---|
| `node scripts/build.mjs` | Built `dist/host.js`, `dist/client.js`, `dist/sse-bridge.mjs` |
| `node scripts/check-package.mjs` | Required manifest, runtime, locale, icon, docs and screenshot files present |
| `node --test tests/core.test.mjs` | 6 passed |
| `node tests/bridge-smoke.mjs` with `TEST_MCP_TRANSPORT=http` | Listed `remote_echo`; called it with `hello`; got `remote:hello` |
| `node tests/bridge-smoke.mjs` with `TEST_MCP_TRANSPORT=sse` | Listed `remote_echo`; called it with `hello`; got `remote:hello` |
| Install packed tarball in a fresh profile | `dsh plugin add artifacts/dsh-modelscope-0.1.0.tgz` installed; composed config contains `dsh-modelscope` |

The core tests cover transport normalization, tolerant response normalization, stable namespaced skill names, normal ZIP extraction, traversal rejection, and Agent compatibility reporting.

## Real DSH checks

The plugin was installed into a clean WSL DSH profile and exercised through the real DSH Web UI at a loopback URL.

- The built-in **Plugins** page listed the plugin with its localized title and description, and displayed **MCP**, **Skills** and **Agents** tabs.
- A ModelScope key was saved through the plugin dialog. The credential file contained `refs.DSH_MODELSCOPE_API_TOKEN`; the key was not present in the plugin ledger or generated packages.
- An invalid key was rejected and did not replace the valid key. Clearing removed it, and saving a valid key restored `valid` state.
- One-click cloud sync imported both a legacy SSE endpoint and a Streamable HTTP endpoint. The DSH tool registry then contained `mcp__ms-31c4a647f1__remote_echo` and `mcp__ms-63ab914fc0__remote_echo`.
- A second sync returned `changed: 0, skipped: 2, failures: []`.
- Removing the SSE installation and syncing again returned `changed: 1, skipped: 1`; both tools were present again afterward.
- A community stdio MCP installed and was then removed.
- A skill archive was downloaded and extracted into `$DSH_HOME/skills/ms-test-skill-demo-86f2c1`; the DSH standard-preset skill scope listed that skill.
- Modifying the installed `SKILL.md` made update fail with the local-modification protection message. Restoring the exact bytes allowed update to succeed. Removing and reinstalling the skill also succeeded.
- The Agent converter produced a preset with persona, one scoped skill and one scoped stdio MCP. After fixing the generated `tool-fs-search` config, DSH listed preset `ms-c70a5c08` and its skill scope contained `ms-research-notes-d03d`.
- The converted preset appeared in the DSH new-session mode menu after reloading the page.
- Removing the Agent preset removed it from the DSH preset registry; reinstalling it restored it and its scoped skill.
- The DSH Web console showed no errors on the final plugin pages.
- Screenshots were captured at 1440×900 in light and dark themes, plus 390×844 for the narrow layout. An independent UI/UX review was performed; the resulting feedback, feedback-toast, focus-management, localized label, duplicate-heading and mobile-action issues were fixed and the affected views recaptured.

## Live ModelScope checks

Before switching the test profile to the deterministic mock, public MCP, skill and agent lists were read from the live ModelScope API, including:

- `PUT /openapi/v1/mcp/servers`
- `GET /openapi/v1/skills`
- `GET /openapi/v1/agents`
- public MCP, skill and agent detail responses

The live responses were used to validate the tolerant normalizers. Authenticated cloud MCP sync was exercised against the mock service because no real ModelScope account token was supplied for automated testing. The same HTTP contract and bridge path are covered; a real-account check remains a manual verification step.
