# Authored probability checks — API138

Host-preview increment under terminal_order_v1. No implicit migration or device
export. Existing weighted outcomes and random timers retain their behavior.

A response or typed reusable flow may contain a probability node with node_id,
kind: probability, label, chance_percent (integer 0..100), and when_true / when_false
edges containing label and next. Studio labels these Success and Miss by default;
the edge identities retain the common decision grammar. The probability is a
literal, or a literal int32 flow parameter resolved before execution.

Each visited node calls the existing bounded xorshift32 sample_percent facility
once, yielding a uniform sample 0..99. Success means sample < chance_percent.
Both endpoint probabilities consume a sample. An unvisited branch consumes none.
The sampler may consume up to sixteen xorshift states for rejection sampling;
exhaustion rejects the transaction, never retries indefinitely.

Ordinary machines in a Scene share its existing machine RNG stream (including
weighted outcomes and random timer sampling). Each shared behavior instance uses
its existing independent player RNG initialized from that behavior's graph seed.
Identically seeded instances with identical histories can produce identical draws;
no implicit salt, time-based seeding or cross-instance stream is added. Scene
re-entry/reset restores the applicable authored seeds. Menu/shell suspension does
not reseed. Preview stepping/inspection/rendering does not consume random draws.

RNG changes are candidate-owned. Root rejection and debugger abort roll back draws
along with State/property/variable changes. Debugger evidence records seed_before,
seed_after, sample, chance_percent, result and selected_port at the probability
node. A breakpoint pauses before sampling. Evidence remains tentative until the
root commits. Identical seeded execution must agree across hosts; browser testing
and device transport/export for this new node remain pending.

Both branches participate in ownership, reference, event-chain and checked-move
admission, even at 0% or 100%. No recursion, waits or relaxed path budgets are
introduced. Invalid probability values fail atomic structural editing; unresolved
flow parameters and semantic errors remain authored diagnostics. Explicit Save,
undo/redo and save/reopen use the existing public authoring workflow.

## Public contract and qualification

Schema: `schemas/authoring/probability-v1.schema.json`, referenced by ordinary
and shared response schemas. Edit with `project.apply_commands` using
`scene.response.set` or `scene.machines.set`; reusable flow parameters are resolved
through the existing callable-flow operations. Discovery publishes `probability`
in `service.hello`, the effective terminal-order contract and Scene facilities.
Debugger v9 uses the existing `decision` breakpoint kind and `operation: probability`.
The terminal-response trace schema includes the optional probability evidence fields.

Host acceptance constructs empty projects through public transactions, tests seeded
sequences and endpoints, skipped nodes, reset, typed callable parameters, independent
shared instances, late receiver rejection, debugger inspection/abort, invalid edits,
undo/redo and explicit Save/reopen. Compatibility suites retain canonical pet and
dungeon source, preview and egg baselines. No browser bundle or firmware build is
part of this increment. Existing limits remain: 32 response nodes/paths, eight
path decisions and existing bounded root work/event budgets. Both branches must
remain complete and valid for Strict Run.
