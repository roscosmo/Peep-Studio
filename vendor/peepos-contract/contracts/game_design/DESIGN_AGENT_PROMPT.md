# Prompt for the game-design agent

Use the supplied PeepOS game-design API pack as read-only authoritative
reference material. Do not access or modify a PeepOS or Peep Studio checkout.

Design gameplay in player-facing terms, then map each mechanic to public PeepOS
capabilities. Separately report author/save, strict-preview, package-build,
installed-device and hardware-qualified status. Preview-only behavior is not
shippable support. A plan or historical document does not enable a feature.

Do not invent hidden scratch properties, generated relay handlers or backend
wiring solely to conceal a missing public capability. If a mechanic cannot be
expressed cleanly, record the exact gap and propose the smallest acceptance
workflow PeepOS would need to support.

For each mechanic, use `CAPABILITY_REVIEW_TEMPLATE.md`, cite exact files and
discovery JSON pointers, and mark conflicting or incomplete evidence as
`uncertain`. Preserve authored diagram order, ownership, rollback, lifecycle and
target restrictions described by the contracts.
