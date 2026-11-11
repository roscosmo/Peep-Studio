# Animation resource admission — API85 / machine profile22

The public machine exporter and strict package parser share resource-based
admission. There is no maximum number of static visual combinations. No firmware,
package wire format, clock, power or runtime capability changes in this increment.

## What counts

- Static sprite alternatives collapse into one no-loop case per object. Their
  pixels still contribute to composition, overlap, initial publication and RAM.
  They are constant inside one autonomous playback program, so their frame IDs
  do not multiply recurring animation workloads.
- Distinct loop selections are checked for duration validity, per-clip capacity,
  simultaneously animated objects, combined timing steps, panel-band payloads
  and bytes. Hidden loops and all allowed horizontal positions remain included.
- Within each fixed program, pixel AND mask variants of overlapping animations
  still contribute to the same band's payload bound. No occlusion exemption is
  assumed. Fixed static content cannot increase the number of distinct outputs
  beyond the number of animated input tuples.
- Existing completed settled-state proofs can identify live-only clip work;
  incomplete proofs do not waive autonomous resource failures. Timing and
  per-clip limits are never waived by a live-only classification.
- Graphics/text RAM remains a separate working-set report. Exact on-device
  admission remains required; host bounds are not target measurements.

The target limits remain 12 combined steps, 18 chunks and 10,512 payload bytes.
Static contents in transmitted rows are preserved; removing static alternatives
from enumeration does not remove their pixels from those rows.

## Bounded host analysis, without a package-count restriction

Small animation families use individual profiles. Larger families use a
conservative per-object envelope instead of failing an enumeration ceiling.
The envelope takes LCM/GCD timing bounds across alternatives and maxima of each
object's frame/band requirements. Alternatives of the same object are not counted
as simultaneously animated objects. Position uncertainty retains the broader
frame/band bound. This can overestimate costs; any rejection still identifies
the actual resource bound exceeded. It never reports incomplete analysis as zero
cost or grants a live-only exemption without proof.

## Studio report changes

Discover `package_export.machine_profile`:

- `profile_revision`: 22; `budget_method`: `animation_profiles_with_resource_envelope`.
- `static_appearance_combinations`: false.
- `analysis_work_fallback`: `conservative_per_object_animation_envelope`.
- Removed `maximum_visual_combinations`; do not reproduce the old 256 gate.

Each Scene budget keeps `choices`, per-resource `used/limit/unit/status`,
contributors, `working_set` when applicable, and `exact_device_admission_required`.
New `analysis_strategy` identifies `individual_animation_profiles` or
`per_object_animation_envelope`. `profiles_evaluated` describes analysis work,
not a target limit. `animation_profile_count_upper_bound` is diagnostic only.
`live_only_profiles` replaces `live_only_combinations`; `animation_choices`
replaces `visual_choices`. Removed `visual_combinations` and its limit/reason.
Studio should display resource usage and warnings, not a profile-count warning.

## Canonical Status evidence

The two five-reading heart meters previously caused 700 appearance combinations
and an arbitrary rejection. They now add no recurring animation alternatives.
The canonical pet has four checked animation profiles; two are proved live-only.
The autonomous bounds are 12 and 10 chunks, both below 18. Conservative graphics
storage is 11,330 bytes against 43,986 available after descriptor/text storage.
The 94,664-byte public Status artifact received on-device acceptance on
2026-10-14: correct appearance, naturally accumulated poop/care mistakes,
changed heart readings, feeding response and return to STOP2 were reported.
See [[Canonical_Virtual_Pet_Slice]] for the evidence and its measurement limits.
