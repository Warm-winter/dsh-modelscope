# ModelScope Hub — details

ModelScope Hub adds one **ModelScope** tab to the built-in **Plugins** page. Inside that page, MCP, Skills and Agents are separate sections with keyboard-accessible tabs. The page talks to a Host-side service through the authenticated DSH connection; the browser never writes profile files or handles ModelScope credentials.

## MCP

### Community MCP

Search is powered by `PUT /openapi/v1/mcp/servers`. The ModelScope API caps this list at the first 100 matches, so the UI asks users to refine the search rather than pretending it has every result. Detail pages show each `server_config` entry, its transport, command or host, and required parameters. Only supported transports are installable. Required secrets are collected in the form and stored through the DSH credential service.

### Cloud MCP

The Cloud section uses `GET /openapi/v1/mcp/servers/operational` with the configured bearer token. Only resources the current account has deployed appear. Each operational URL is treated as external and sensitive: the UI shows only the host and transport, not the full URL. Imported endpoints have stable DSH server names derived from the ModelScope resource id and endpoint id.

`streamable_http` endpoints use the native DSH MCP row when the profile provides the official Connectors service. If that service is absent, the plugin writes a normal `@deepseek-ai/dsh-mcp-client` row through DSH's config editor and uses the bundled bridge for remote HTTP too. `sse` endpoints always use the bridge.

The bridge is a versioned file under the plugin data directory. Existing rows keep working after a management-plugin update because they point to the versioned bridge used when they were installed. It opens no listening socket; it reads the upstream URL and optional headers from its process environment and obtains the ModelScope token from the DSH credential file. It forwards tools, resources and prompts according to the capabilities advertised by the upstream server.

Sync is idempotent: an unchanged endpoint is skipped, a changed URL or transport updates the existing row, and a conflict with another server row stops that endpoint without overwriting it.

## Skills

The ModelScope skill detail endpoint does not expose a regular download field. The plugin derives the archive URL from the skill id, matching the path used by ModelScope's official installer:

`https://www.modelscope.cn/skills/<id>/archive/zip/master`

Archives are validated before extraction: bounded download size, at most 500 entries, 8 MiB per file, 40 MiB uncompressed, no encrypted entries, no symlinks, no absolute paths and no `..` traversal. A single top-level directory is stripped. The resulting `SKILL.md` must contain valid frontmatter and a non-empty body.

Installed skills use a deterministic namespaced name such as `ms-owner-skill-1a2b3c`. This prevents collisions with the user's own skills. The plugin records the archive digest and every file hash in `.modelscope.json`. An update refuses to overwrite a modified skill; an uninstall refuses to remove one. DSH discovers the result through its user skill root (`$DSH_HOME/skills`), so no restart is needed.

## Agents

ModelScope Agent details contain a mixture of framework configuration, Markdown instruction files, inline skills and MCP entries. The converter:

1. Builds a persona from Markdown system files, preferring `AGENTS.md` and `SOUL.md`.
2. Materializes inline skills under the generated preset bundle and mounts a scoped `@deepseek-ai/dsh-skill-filesystem`.
3. Adds supported MCP entries as scoped `@deepseek-ai/dsh-mcp-client` rows.
4. Adds a conservative set of standard DSH tools (filesystem, web, skill and one platform shell).
5. Writes a compatibility report for models, unknown files, unsupported transports and missing required configuration.

The result is a normal DSH bundle installed through the plugin manager, containing an official `@deepseek-ai/dsh-agent-preset` declaration. It therefore appears in DSH's new-session mode picker beside built-in modes. It is not executable ModelScope code. Model recommendations are not applied. Unsupported components are never silently discarded: they are listed before installation, and a partial install requires an explicit checkbox.

Each import is built in its own revision directory before the current bundle is replaced. The plugin reports a mode as installed only when the bundle is enabled and DSH's official `agentPresets` roster can resolve it. A restart-required install, update or removal is recorded as pending; files still referenced by the current process stay in place, and startup reconciliation checks DSH again before clearing the pending state or deleting a revision. A failed replacement attempts to restore the previous version and reports both failures if rollback is not possible.

## Failure and recovery

- Operations are background jobs with a step log. Closing the client does not make an operation look successful.
- A DSH restart loses the in-memory job log. The installation ledger remains, and status is re-read from DSH rather than inferred from the lost job.
- MCP installation waits for a real connected MCP view and reports a timeout or startup error instead of only reporting that config was written.
- Skill updates restore the previous directory if the replacement fails.
- An Agent import/update may cause DSH to reload itself. The operation log is in memory, so after reconnecting the page re-reads DSH's actual installation and mode status instead of treating a missing operation as a success. Existing sessions retain their old mode revision.

## Privacy

The ModelScope token is stored only in DSH's credential store under `DSH_MODELSCOPE_API_TOKEN`. It is never returned to the browser after saving, never written to the plugin ledger, never placed in a generated skill or agent bundle, and never passed on a command line. The browser receives only the account name and configured state.
