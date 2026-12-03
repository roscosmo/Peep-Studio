# Transition deletion audit

Normal wire deletion disconnects that wire. Actions on the wire become staged
actions at their displayed positions; downstream actions, nodes, destinations,
output identities and sibling/shared paths remain authored. Explicit action,
node or output deletion is a separate operation.

Corrections:
- Last State-to-flow input: retain its original visual source IDs in saved
  workspace metadata. Detached input-triggered flows remain visible on their
  original layers, and outgoing wires keep their original layout keys.
- Internal flow wire: do not remove an output simply because it lost its last input.
- Outer output: preserve the disconnected terminal node and its destination.
- Every selected outer wire carries its edge identity. Unknown wire kinds fail
  without mutation rather than falling through to whole-response deletion.
- A response selected without a specific edge cannot be deleted by the generic
  transition Delete command.

Model coverage includes multi-State inputs, main/blocked/custom outputs, shared
endings, staged Go to Scene connections, flow Entry/actions/output disconnection,
publication round trips and last-input detach/reattach. Geometry and interactive
history still require the browser regression pass; model tests alone are not
proof of mouse usability.
