# Scene artwork drag handoff — 28 November 2026

Dropping artwork must retain its visible position while the authoring edit is
being processed. Previously mouse release removed the local drag preview
immediately. Rendering then used the old source coordinates until the worker
response arrived, producing the reported snap-back for every visual form.

The canvas now retains a transient drop position until that particular edit has
been acknowledged and its document revision adopted. A newer drag starts from
the displayed position; an older response cannot overwrite its preview. This
also handles dragging back to the original source coordinates before an earlier
edit finishes. Matching coordinates alone do not count as acknowledgement.

These previews belong to the current project and Scene. They are not written to
project metadata. A rejected move clears its provisional position and uses the
existing error reporting. Switching workspace releases local previews without
undoing accepted source edits. Undo/Redo continues to operate on committed
authoring transactions, with one history step per drop.

Automated evidence:

- `node tests/run-browser-placement-drag-ui.cjs`: seven checks, with eight visual
  forms created through normal GUI authoring from New: static sprite, animated
  sprite, rectangle, circle, oval, line, system text and imported-font text.
- The test delays real coordinate-edit requests by 450 ms and samples rendered
  SVG positions each animation frame. Before the fix, all eight forms visibly
  returned to their original coordinates. After the fix, every sampled frame
  after release holds the requested position.
- Further checks cover two rapid drops, returning to old coordinates while an
  earlier move is pending, exact one-step history, a real backend refusal,
  recovery on the next drag, workspace exit during commit and Save/reopen.
- Source changes still use the public pinned worker. No continuous edit stream,
  backend workaround, polling or extra runtime capability is introduced.
- Pre-fix samples: `dist-test/browser/placement-drag/reproduced-before-fix.json`.
  Current report/capture: `dist-test/browser/placement-drag/`.

Author checks remain pending:

- [ ] Drag each artwork type and release: it stays where dropped throughout the edit.
- [ ] Move the same object twice quickly, then Undo/Redo each move.
- [ ] Save/reopen and confirm that all final positions are retained.

Snap/pixel-accuracy checks remain in [PLACEMENT_SNAP.md](PLACEMENT_SNAP.md).
