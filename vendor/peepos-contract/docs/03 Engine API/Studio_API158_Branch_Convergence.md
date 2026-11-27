# API158 bounded branch convergence

API158 makes the existing bounded response-graph join semantics public and
qualified for Studio. It does not introduce a new runtime action or migration.

## Authoring contract

Ordinary-machine, reusable-behavior and actor-output responses are bounded
directed acyclic graphs. Multiple edges may name the same later `node_id`.
That shared node and its following tail execute once when reached through the
selected path. A common action sequence therefore needs one authored copy.

For example, four direction branches may each perform their unique movement and
Facing actions, then all connect to one `Play SFX -> Send turn -> Stay` tail.
Studio should render this as ordinary converging graph edges. It must not clone
the tail, synthesize relay events or create a hidden State.

The public forms remain:

- `scene.response.set` / `scene.response.remove` for one ordinary handler;
- `scene.machines.set` for complete graphs, shared behaviors and actor outputs;
- each `next`, decision branch, call continuation or other typed continuation
  refers to a stable node identity in the same graph.

Discovery reports:

- `graph_shape: "bounded_acyclic_graph"`;
- `branch_convergence: true`;
- `multiple_incoming_edges: true`;
- `converged_tail: "executes_once_on_the_selected_path"`.

The same fields are published under `callable_flows`; callable decisions and
outputs may likewise converge before returning one caller-connected output.

The terminal-order contract also publishes `branch_convergence` with the same
meaning. Existing limits remain 32 nodes, 32 expanded paths, eight decisions and
eight actions per selected path, plus the existing whole-chain event budgets.
Cycles, missing edges and unreachable nodes remain execution issues.

## Execution and rollback

Checks, actions, calls and the converged tail execute in diagram order. The
terminal runs after the tail. Sends remain queued until the sender response
finishes. State changes become visible at the terminal. A failure anywhere in
the root event chain rolls back the selected branch, shared tail, terminal,
queued work and buffered output together.

The RSP1 installed program already stores one node record with multiple incoming
indexes. API158 qualification proves both branches reach that one installed
identity and that its actions run once. No package-format or firmware-version
increment is required for this contract clarification.

## Persistence and compatibility

Joins use existing node references and require no source migration. Public edits
retain normal revision checks, atomicity, undo/redo and explicit Save. Save/reopen
preserves shared node identity. Existing projects and packages are unchanged.

The actual API158 packaged browser worker is qualified for public editing,
discovery, both branch outcomes, terminal self-transition, undo/redo, ZIP
save/reopen and byte-identical browser/native egg compilation. This is not Draft
Run support: incomplete reachable edges still block Run and build.
