# Bounded Random-Delay Timers

## Behavior

Random delay is an option on an existing relative one-shot timer, not another
timer type or a background check. A successful arm chooses one inclusive
millisecond delay between a minimum and maximum, each within 10..86400000 ms.
The timer stores the resulting deadline and waits through the existing scheduler.

- Start preserves an already armed deadline without consuming randomness.
- Restart samples a new delay from current running time.
- Cancel disarms without consuming randomness; subsequent Start samples again.
- Reading deadlines, waking, rendering and advancing time never reroll.
- Shell pause/resume preserves remaining duration and the PRNG position.
- Scene entry arms configured timers in declaration order. Action-start timers
  consume no randomness until explicitly started.
- State-scoped timers use the same sampling rule on eligible state entry;
  leaving cancels them without a draw. Scene exit discards all local deadlines.
- Delivery is one-shot. Authored Restart creates another random occurrence.
- Fixed periodic timers retain their anchored cadence. Random delay and periodic
  mode cannot be combined in this increment.
- Rejected transactions preserve committed deadline, generation and random seed.

For the pet, the daytime calendar event can Start a scene-relative timer with
5..90 minute bounds. Its handler performs the authored work and Restarts it.
Bedtime Cancels it. No special pet behavior belongs in the timer implementation.

## Deterministic Sampling

Sampling shares the existing scene xorshift32 stream with weighted routes.
Adding a random timer therefore deliberately changes later probability samples.
Declaration and action order determine the sequence; reset uses the authored
seed. No hardware entropy or hidden timing jitter is introduced.

For width `maximum - minimum + 1`, accept a nonzero xorshift32 value no greater
than `UINT32_MAX - UINT32_MAX % width`. The chosen delay is
`minimum + (value - 1) % width`. This avoids modulo bias over the nonzero PRNG
domain. At most 16 attempts are allowed; exhaustion fails admission, without a
fallback delay or automatic retry. Equal bounds behave as a fixed delay and
consume no randomness. Deadline overflow also fails before committing the draw.

## Native Implementation Status

`ps_sm_definition_t.random_delay_max_ms[i]` holds the inclusive maximum;
zero preserves existing fixed-delay behavior. The existing timer `delay_ms`
is the minimum. Entries beyond `timer_count` must be zero. No additional live
timer-bank state, RTOS object, RTC operation or polling task is required.

Native tests cover known samples, rejection sampling, both inclusive endpoints,
action-start behavior, Start/Restart/Cancel, repeated deadline inspection,
pause/resume, state exit/re-entry, single delivery, rollback, overflow and reset.

API 72 exposes optional `configuration.delay_max_ms` alongside `delay_ms` on
machine scene-relative and state-entry one-shot timers. Preview uses the same
sampler and stream as native execution. SMG1 revision 4 adds a little-endian
32-bit maximum after each existing 16-byte timer record; zero denotes a fixed
timer. Revision 4 requires at least one nonzero maximum and retains revision 3's
periodic flag for other, fixed timers. Older revisions decode with zero maxima;
projects without random bounds retain their previous encoding.

Public editing, preview and export are enabled, development-restricted, with
hardware validation pending. See `../11 Development Tools/Studio_Random_Timers_API72.md`.
Studio must use shared capability discovery and must not emulate random timers
with polling or a private scheduler.
