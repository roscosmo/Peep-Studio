# Enemy duplication and ordered turns

API140 browser slice, using the pinned public worker. No example import or OS checkout.

1. In Map, select the Enemy. Choose **Duplicate object**, then click its new cell.
   Artwork, collision, properties and behaviour instance are copied by
   `scene.actor.duplicate`. The behaviour definition and asset sources remain shared.
   Ordinary incoming sends are not copied (`copy_connections: false`). Existing
   same-Scene gameplay groups append the new member, as shown during placement.
2. Use **+** beside **Groups** in the hierarchy. Rename the group **Enemies**.
   Add the objects, choose **Take turn**, and use the arrows to set their order.
   Eligibility optionally selects a Boolean property common to the member behaviours.
3. Select the player's existing send action after successful movement. Choose
   **Send input to ordered group**, then **Enemies**. Repeat for each authored
   successful direction. Studio does not add or replace any connections automatically.
4. Run: members receive their input in order; each member's descendant events settle
   before the next member runs. This is the public group operation, not multiple
   immediate sends or a generated controller machine.

Groups are Scene-local and limited to eight members. Group dispatch is exposed on
ordinary responses, not inside shared behaviours or callable flows. Public device
export supports the narrower tail-to-Stay subset; readiness diagnostics still apply.
Unconfigured action diamonds remain drafts. Deleted groups and broken references
remain visible errors rather than being silently dropped.

Edits use public revision-checked transactions, normal undo/redo and explicit Save.
No runtime or backend update is needed. Save and reload the browser once after
updating Studio to use the complete set of new controls.

Verification: `tests/browser-groups.test.cjs` covers lossless graph projection,
queued action order, draft ordering and input identity. `tests/browser-groups-ui.cjs`
uses an isolated Electron browser against the existing port-5174 dev server. It
constructs a disposable project through public APIs, checks ordered collision
movement, exercises Map duplication and group editing, then saves and reopens it.
