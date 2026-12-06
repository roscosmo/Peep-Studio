# Studio model routing and continuity

Author-approved adaptation of the OS proposal, 6 December 2026. This changes
agent workflow only, not Studio application or public runtime semantics.

## Routing

The primary is GPT-6.2 Astra at low reasoning. Classify changes briefly before
deep investigation. Delegate routine work to Sol with a bounded brief; do not
do the entire investigation first or repeat completed checks without a reason.
The user need not request delegation or switch models for each job. Perform
trivial operations directly when delegation overhead would exceed the work.

| Class | Responsibility | Model and initial effort |
| --- | --- | --- |
| A: critical | Critical design, implementation, diagnosis and approval | Astra; medium for specialist engineering/review |
| B: routine | Bounded UI implementation, tooling/docs and focused review | Sol; medium |
| C: evidence | Discovery, factual inventory, existing checks and log extraction | Luna; medium for exploration, low for execution |

Class A includes authoring ownership/publication; stable identities and reference
integrity; graph wiring, action order and execution meaning; archive/save/load
and migration rules; history transactions; asynchronous project/worker lifecycle;
preview projection, debugger execution adaptation, export validation and public
contract integration; security/data loss and difficult cross-subsystem defects.
These remain Studio responsibilities where applicable, not permission to work
in OS. Only Astra may decide, implement or approve critical changes. If Astra is
unavailable, stop that dependent work rather than substituting a routine model.

Class B includes icons, alignment, typography, spacing, labels, tooltips,
accessibility, established inspector/component reuse, selection styling and
bounded interactions retaining existing mutation/history paths. It includes
routine test-selector updates for established intended UI changes and bounded
docs/tooling work that does not redefine contracts. Visual work is not always
simple: escalate when the actual dependency requires a critical decision.

Classify the **change**, not the filename. Aligning an icon in App.tsx can be B;
changing adjacent source publication is A. Drawing a route differently can be B;
changing destination, identity, persistence or action order is A. Uncertainty gets
short Astra triage, not an indefinite critical classification of the entire
feature. Split mixed work at explicit interfaces. Luna may collect critical
evidence/run checks, but Astra must independently inspect authoritative source
before critical decisions. Sol may flag critical defects, not approve fixes.

## Assignment and integration

Specify objective, class, permitted files, relevant contracts/visual references,
forbidden changes, acceptance criteria and verification. Give a self-contained
brief with paths, not this chat's whole history. Use the named profile where
supported. If tools only allow explicit model/effort spawning, supply the matching
profile instructions in the brief and those settings; do not claim auto-discovery.
Where full-history forks prohibit model overrides, use a fresh-context worker
(`fork_turns="none"`) when selecting a different model or effort.

One implementation owner at a time is the default. Parallelise independent
read-only work only when it earns its overhead. Do not spawn every role, duplicate
searches or add an auditor to every small edit. No recursive delegation without
the primary's explicit scoped assignment. The primary can expand a worker's file
scope within user authorisation; routine implementation choices do not require
repeated user permission.

The normal UI path is Sol implementation and focused checks, then a brief Astra
integration review. No automatic second investigation or critical audit. Critical
changes receive proportionate Astra verification and an independent Astra review
when risk warrants it. Higher reasoning needs a technical reason, not a large
file count. Do not weaken required checks or substitute model confidence.

Workers report changed files/findings, exact references, checks/tested snapshot,
uncertainties and refresh/restart needs. Preserve detailed evidence under
dist-test/ where necessary; return concise excerpts. The primary owns integration
and accurate reporting of unresolved failures.

## Verification is tied to code

Identify HEAD plus relevant dirty/untracked file hashes, or an equivalent saved
fingerprint: HEAD alone does not identify a dirty tree. Record commands, exit
results, environment assumptions and evidence paths. Inputs must stay stable
during a check. If they change, mark affected evidence stale and rerun only the
affected checks after edits settle. Reviewers also identify their reviewed diff.

Tests/builds can write generated files; they are not automatically read-only.
Inspect helper targets and side effects. Isolate Studio-local output/profiles
under dist-test/. Do not overlap jobs sharing profiles, builds, fixtures or
generated outputs. Full-app tests/browser-website.cjs journeys run sequentially.
Discovery can run beside implementation; verification of edits waits for a stable
snapshot. Never change expectations or conceal failures to get green.

Cover changed UI interactions/appearance where material using existing isolated
harnesses. Separate automated evidence from author visual acceptance and hardware
qualification. Preserve restrictions on operating the user's live app. Do not
run exhaustive firmware/application suites for config-only or cosmetic changes
unless an existing rule requires them.

## Context and continuity

Use advertised model capacity and normal compaction: no forced million-token
setting or raised/disabled compaction threshold. Capacity is a ceiling, not a
target. Keep briefs small. Claim utilisation/effective capacity only if runtime
metadata exposes it. Reuse existing sources instead of creating competing
CURRENT_TASK, DECISIONS and HANDOVER files:

- NEW_AGENT_ALIGNMENT.md: accepted decisions/constraints; distinguish user
  approval from agent recommendations and unresolved proposals.
- Relevant browser/* plan: objective, acceptance, progress, known failures,
  evidence and outstanding work for that feature.
- BROWSER_RESTART_HANDOFF.md: bounded current startup checkpoint and links.
- browser/OS_REQUESTS.md: confirmed public capability dependencies, not simply
  missing Studio controls.

Update at meaningful boundaries and before context transitions where continuity
matters, not after every command. Replace the current handoff summary rather than
appending conversation transcripts. After compaction/new chats, reload relevant
current state and contracts, not every historical log. Do not interrupt critical
implementation just to meet a preferred context threshold.

## Configuration, authority and limits

.codex/config.toml and .codex/agents/*.toml are repository-local. Do not modify
global config, permissions, trust, managed policy or other repositories. Every
role inherits AGENTS.md's Studio/Codex boundary. OS reference remains the pinned
offline snapshot, never edited. Routing grants no runtime or filesystem powers.

Unclassified delegation defaults to Astra low. Classification and role/file
restrictions are instructions, not security enforcement. Custom agents inherit
parent permissions; read-only roles are read-only by instruction. Explicit chat
settings or managed policy can override project defaults. Verify actual models
through host metadata where available; self-report and TOML parsing do not prove
routing or profile discovery.

No Git mutations belong to this setup task. This is not a permanent ban: future
explicit commit/push requests authorise that scoped work. Workers leave Git to
the primary unless specifically assigned within that authorisation. An ordinary
fix does not imply permission to commit/push.

See .codex/VALIDATION.md for activation/evidence. A new Studio Codex chat may be
needed to load defaults/profiles; editing config does not prove this chat changed
model or service tier. No Studio browser refresh or app restart is needed for
these configuration-only changes.

References checked 6 December 2026: [subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents),
[config reference](https://learn.chatgpt.com/docs/config-file/config-reference),
[precedence](https://learn.chatgpt.com/docs/config-file/config-basic).
