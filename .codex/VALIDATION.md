# Studio agent configuration validation

6 December 2026. Configuration-only change after application checkpoint
`d3dbf3decbee2c905f386e2877b882863c9efcb3`. No application/runtime/contract changes,
global configuration edits, client update or permission changes. Git mutations
were excluded from implementation; the author separately requested committing
and pushing this setup on 6 December 2026.

## Configured policy

| Role | Model | Initial reasoning |
| --- | --- | --- |
| Primary and unclassified delegation fallback | gpt-6.2-astra | low |
| critical_engineer / critical_auditor | gpt-6.2-astra | medium |
| routine_implementer / routine_auditor | gpt-6.2-sol | medium |
| explorer | gpt-6-luna | medium |
| verification_runner | gpt-6-luna | low |

Agents enabled, maximum three concurrent spawned workers (primary excluded).
Project service tier is `default` (Standard). No context-window or compaction
override: advertised capacity and normal compaction apply. The inspected global
config also had no context/compaction override; no effective context capacity is
claimed for a model request that has not run.

See [routing](../STUDIO_AGENT_ROUTING.md), [config](config.toml), and
[startup checkpoint](../BROWSER_RESTART_HANDOFF.md). All existing Studio-only,
Codex-support, pinned-contract and unfinished-authoring rules remain intact.

## Completed checks

- Seven TOML files parsed with Python 3.14.3 `tomllib`. Required custom-agent
  fields, model/effort assignments and unique names checked against the policy.
- Current official documentation confirms project `.codex/config.toml`,
  standalone `.codex/agents/*.toml`, the configured agents keys and inherited
  permissions. These are documented settings, not experimental flags.
- Installed command-line executable reports `codex-cli 0.147.0`. Its stable
  generated protocol schema provides `config/read` with a `cwd` parameter.
- Strict validation with the real global config stops at its existing
  `features.remote_connections` field, unrecognised by this older CLI. That
  error predates and is outside the Studio project configuration. No global
  setting was removed or changed to accommodate the old binary.
- An isolated `CODEX_HOME` under `dist-test/codex-routing/cli-home` containing
  only a Studio trust entry allowed strict validation without that unrelated
  global mismatch. `initialize` then `config/read` with the actual Studio cwd
  succeeded. The effective model/effort/tier and all four agents settings came
  from Studio's project layer; context/compaction overrides were null. This
  verifies project-key compatibility and layering in that isolated CLI, not
  desktop session activation. The local test process was closed afterwards.
- One read-only worker requested explicitly as `gpt-6.2-sol` / `medium` with
  fresh context completed the bounded configuration-consistency task. It read
  the routine auditor profile and found no contradictions. No source changes
  or tests/builds were delegated. This verifies the explicit-spawn workflow;
  the available collaboration response/list exposes task name/status, not
  actual assigned model metadata, so requested settings are not presented as
  independently confirmed execution identity.
- Existing desktop chat metadata still reports `gpt-6-astra` / `high`. Changing
  repository defaults did not switch that existing chat. The current tool
  advertises the configured model IDs and reasoning levels, but has no named
  profile selector. Explicit spawning with profile instructions is documented
  as the fallback, rather than claiming automatic custom-profile discovery.
- CLI prompt-input inspection completed but did not expose profile identities.
  This is inconclusive for custom-agent discovery, not a passing discovery test.
- Git diff/whitespace, original instruction preservation and file-scope checks
  cover configuration/docs only. No application suite is warranted for this edit.

Local diagnostic artifacts (ignored): `dist-test/codex-routing/`, including
`effective-config.json`, `isolated-config.json` and `validation-report.json`.
The isolated server emitted a network/cache warning for the featured-plugin
catalogue; its configuration read still completed. No inference request or
new user-owned chat was started by the CLI checks.

## Activation and remaining verification

1. Start a **new Codex chat in this Studio repository**. Read AGENTS.md,
   STUDIO_AGENT_ROUTING.md and the current BROWSER_RESTART_HANDOFF.md checkpoint.
   This does not require refreshing Studio or reopening the game project.
2. Verify the new chat's model/effort is Astra 6.2 / low and speed is Standard.
   Explicit composer settings and managed policy can supersede project defaults.
   If the app retains an older selection, select these settings once; do not
   assume the config file silently changed the active chat.
3. Confirm named profile discovery if that client's spawn interface exposes it.
   Otherwise use explicit model/effort plus the matching profile instructions.
   Check assigned worker metadata if exposed; a worker's self-description is
   not proof. Do not start extra workers simply to fill the concurrency limit.
4. Verify effective context capacity and normal compaction from runtime metadata
   if available. Do not force a larger value to match the original OS proposal.

Role/write boundaries and classification are instruction-based, not independent
sandboxes or a guaranteed routing engine. All workers inherit parent permissions.
If the older standalone CLI is needed with the current global configuration,
its version mismatch needs separate user-managed resolution; this task does
not update it or alter global settings. Desktop functionality must be verified
on the actual desktop host, not inferred from that standalone CLI.

Sources checked: [subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents),
[config reference](https://learn.chatgpt.com/docs/config-file/config-reference),
[precedence](https://learn.chatgpt.com/docs/config-file/config-basic),
[app-server protocol](https://learn.chatgpt.com/docs/app-server).
