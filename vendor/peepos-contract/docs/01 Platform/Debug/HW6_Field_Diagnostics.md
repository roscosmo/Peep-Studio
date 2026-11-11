# HW6 Field Diagnostics

First implementation, 2026-09-30. This records evidence for unreproduced field
resets; it does not diagnose their cause or change recovery/watchdog policy.
See [[Field_Testing_and_Remaining_Bringup]] for the broader agreed work.

## Implemented Scope

- Raw RCC reset flags captured at main entry, before time retention clears them.
- Boot stages: main, HAL, clocks, RTC backup available, peripheral initialization
  complete, then pre-ThreadX. Stage 6 does not prove runtime startup completed.
- A 64-entry current-boot event ring, controlled by
  `debug_field_event_capacity`. Entries commit last and overwrite oldest first;
  counts expose loss. No per-frame, button-success or normal sleep logging.
- Existing sparse SWO lifecycle calls, owner rejects, page changes/UI failures,
  input delivery failures, power START events, PMIC failures and sleep failures
  feed this ring even when TraceX or SWO is disabled. Their existing information
  fields retain the meanings in `ps_hw6_trace.h`. Event 0x7001 is boot stage,
  0x7002 is a three-byte lifecycle token, 0x7003 is Error_Handler phase/error.
- Battery voltage comes only from existing successful power-owner snapshots.
  Failed attempts preserve the last successful value and its sample tick while
  exposing the latest failure status. No additional peripheral reads or wakes.
- Hardware exception entries capture original SP/EXC_RETURN, stacked r0-r3,
  r12/LR/PC/xPSR, CFSR/HFSR and valid MMFAR/BFAR. A separate 512-byte emergency
  stack avoids depending on an exhausted task stack. Invalid/failed stacking
  produces an explicitly unavailable frame rather than dereferencing it.
  CFSR.STKOF also makes the frame unavailable, even when SP is inside SRAM.
  The original SP, EXC_RETURN and fault-status registers remain evidence.
- Read-only GDB printing and binary dump. No Python-enabled GDB required.

## Retention and Ownership

Time retains exclusive use of backup DR0..8. Diagnostics allocates DR9..31:
23 words containing a version cookie, boot counter, last checkpoint stage/event/
HAL tick, battery voltage, fault boot/exception/EXC_RETURN/SP, eight stacked
words, CFSR/HFSR/MMFAR/BFAR and integrity checksum. Commit cookie is written last;
an interrupted update is rejected, not treated as a valid previous record.

Boot reads the previous record after RTC access is initialized and before reset
flags are cleared. A valid record increments the retained boot count (saturating
at UINT32_MAX), preserves the latest fault across subsequent boots, and starts
fresh current-run battery validity. `previous` is a RAM copy of the immediately
preceding checkpoint, not a second persistent slot. `fault_boot` identifies which
retained boot produced a carried fault. Exception high bit marks invalid frame.

Only boot code and the power-owner snapshot checkpoint normally write backup
registers. Fatal exception context has a narrow emergency exception: bounded
direct writes to those already-enabled registers, without HAL initialization,
RTOS calls, flash, allocation or reset. Before backup access is ready, capture is
RAM-only. Fault handling still stops rather than automatically resetting.
Generated interrupt source and startup are not edited: target-local compilation
renames the generated fallback fault bodies and assembly supplies the vector
entries. Verify final vector addresses, not merely symbol presence.

RAM history is lost on reset. Backup retention requires the MCU/backup supply to
remain powered; shipment and full rail loss lose the backup checkpoint. Committed
external-flash records survive this loss (see below). A missing backup record can also mean first use, format
change or interrupted/corrupt retention, not proof of battery disconnection.
Normal backup checkpoints are snapshots, not a continuously persisted last
event. A reset before RTC initialization may leave an older checkpoint intact.

HAL ticks describe sampled awake/system tick progress, not accurate elapsed wall
time through STOP2 or debugger pauses. Last-event tick is not a fault timestamp.
Battery sample age is only meaningful within its current boot/time domain.
Fault context is evidence of a fault, not proof of the root cause.

## Field Use

### Joystick failure detail (2026-10-15; target validation pending)

The overnight journal exported on 2026-10-15 contained 383 CRC-valid records,
one erased slot and no invalid records. Its latest recorded boot (180) spans
about 18 hours of reconciled elapsed health time with no subsequent boot record.
Three Joystick PROBE/I2C_ERROR reports precede sleep-recovery failures in that
same boot. This does not establish the cause of the observed high-current PPK2
episodes or prove that they coincided with these failures. The PPK2 axis lacks a
shared time reference. Existing raw evidence must be preserved before re-export.

The generic owner event collapses all non-success driver results to HAL_ERROR;
I2C_ERROR is a state-machine event name, not proof that the transport failed.
New failure-only records distinguish site 1 (stabilise suspended) from site 2
(resume continuous), before the generic owner transition. No retries, I/O,
settling delays, clock policy, recovery policy or sleep admission are changed.
The internal TMAG result API is 14; package/service APIs are unchanged.

Each incident adds three records to the existing ring/journal:

| Event | a | b | c | d |
| --- | --- | --- | --- | --- |
| `0x7012` | incident ID | site in low 16 bits, phase in high 16 | original ps_status_t | owner state before failure transition |
| `0x7013` | incident ID | last operation: kind << 8, register in low byte | last transfer ps_status_t | last transfer HAL error |
| `0x7014` | incident ID | last transfer HAL status | acquisition ThreadX status | release ps_status_t |

Phase 1=validation, 2=bus acquisition, 3=operation, 4=release. Operation kind
1=read, 2=write. UINT32_MAX means unavailable/not attempted. Last transfer is
not necessarily failed: identity/readback mismatches can follow successful I/O.
The first wake read can legitimately fail and be followed by successful work;
successful overall calls emit no detail. If operation and release both fail,
the original operation status wins while release status remains visible.
Release-only failure has phase 4. The details do not capture expected/actual
register bytes, electrical signals, other joystick operations, or clock/audio
activity, and do not independently explain a high-current interval.

Correlate by recorded boot ID and incident ID, not adjacency: other events can
interleave. The decoder flags incomplete groups. Existing ring overwrite and
128-record per-boot write cap still apply; three extra records per failure can
reduce capture duration. No new permanent buffer, flash format, wake source or
periodic sample is added. Owner context captures existing results in RAM;
Storage alone persists them under existing arbitration. Flash logging adds work
and can itself perturb the current trace; it is not a zero-overhead observer.

Native tests cover the actual driver with per-transfer failure injection, expected
wake-read failure followed by success, invalid state, acquire/release failures,
identity/verification mismatch, recorder persistence selection and decoder
partial groups. FW0 Debug builds. No target failure has yet been captured with
these new records; selective timer-wake peripheral recovery remains separate.

The 2026-10-03 poop-helper failure exposed a secondary diagnostic-path fault:
Runtime rejected a timer event submitted as an ordinary addressed event, then
UI exhausted its 1024-byte stack while recording the package failure and waking
Storage. The RAM ring preserved both errors before the overflow. UI now has a
dedicated 2048-byte knob budget. Native tests cover recorder behavior and invalid
STKOF frame rejection, but do not establish Cortex-M stack margin; verify the
error-reporting path on target before declaring that margin measured.

Flash this firmware, then use the device normally without an attached debugger.
Do not deliberately inject a fault during normal package/audio/storage work.
If it misbehaves, attach without resetting or reflashing when possible, halt and:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_field_diagnostics_dump.gdb
```

This prints readable records and writes
`TraceFiles/__fw0_field_diagnostics.bin`. Archive the binary, debugger output and
exact flashed ELF together before another build/dump; the fixed output filename
is overwritten. Neither helper clears history or resumes the target. Normal
GDB attachment can disturb low-power timing; these are failure records, not power
measurements. A ROM-booted unit or mismatched ELF cannot be interpreted as this
firmware's record.

Initial non-destructive hardware check: inspect once after boot, press NRST,
inspect again. Require previous_valid=1, backup_failures=0 and incremented boots.
This validates retention, not exception capture. Exception entry/stack handling
still requires a separately controlled hardware test before claiming proven
fault capture. No spontaneous reset has been reproduced or explained yet.

## Persistent Flash Journal

Added 2026-10-01. `thStorage` exclusively owns raw access to the already reserved,
host-inaccessible fault-log region `0x00FC0000..0x00FEFFFF` (192 KiB). No FileX,
partition relocation, internal-flash reservation or gameplay asset buffer is used.
The existing storage clock lease, flash resume and deep-power-down paths surround
each bounded service batch. Logging defers while storage is quiesced, a power
barrier or package workflow is active, or USB/installer owns storage. Producers
only signal a coalesced nonblocking queue command; they never access flash.

One boot record contains raw reset flags plus current and valid previous backup
checkpoints. Selected critical RAM-ring events are appended with both checkpoints
and battery snapshot metadata. Ordinary page changes and successful lifecycle,
input, rendering and sleep activity are not written. Event timestamps belong to
the event; attached checkpoints/battery data are sampled at batch collection,
not necessarily at that event. RAM ring overwrites can lose unwritten events.

There is no periodic journal timer or extra battery measurement. Deferred work is
offered again on a later critical event or an existing normal post-STOP recovery,
not by a retry loop. Initialization/flash I/O failure disables automatic writes
until reboot. `debug_field_journal_max_records_per_boot` defaults to 32 including
the boot record; reaching it disables further automatic writes without reporting
an I/O fault. Explicit read requests remain possible. This bounds a fault storm's
write load; it is not an unlimited history.

The region holds 384 fixed 512-byte records in 48 erase sectors. Sequence and
recorded-boot identity are unsigned 64-bit, non-wrapping values. Boot identity
counts successfully recorded boots; resets before storage becomes available can
be absent. The former full startup scan measured 2352 HAL ms on the test unit
under SWO debugging. The indexed path below still requires target timing.

### Append-Position Index

The first 8 KiB of the protected reserved tail (`0x00FF0000..0x00FF1FFF`)
contains two 4 KiB index sectors. It is not internal flash or additional RAM.
Each has 64 little-endian 64-byte checkpoint slots:

| Offset | Content |
| --- | --- |
| 0, 4 | Magic `0x31584650`, format 1 |
| 8 | Nonzero, non-wrapping 64-bit checkpoint generation |
| 16, 24 | 64-bit anchor record sequence and recorded boot ID |
| 32 | Anchor journal slot, or `UINT32_MAX` for an empty journal |
| 36 | Active journal sector, relative to the fault-log region |
| 40, 44, 48 | Journal start, length, and 512-byte record size |
| 52 | Reserved zero |
| 56 | IEEE CRC32 of bytes 0..55 |
| 60 | Commit marker `0x54494D43` |

Before entering a different journal sector, Storage records the last committed
record as the anchor and the intended new sector. It programs/verifies the index
body, then programs/verifies the commit marker, **before** erasing or programming
that journal sector. Normal records within the same sector do not update the
index. Index rotation erases the other sector, never the sector containing the
latest checkpoint. The previous journal record is not erased by the transition.
Any required checkpoint failure stops that append; it does not proceed unindexed.

Normal open reads the 8 KiB index using the existing 512-byte buffer, validates
the newest checkpoint and its anchor, then examines eight active-sector slots.
One additional next-sector record detects ordinary progress by older firmware
that did not maintain the index. Thus it reads at most 10 journal records and
13 KiB overall, versus reading all 192 KiB. This is not a complete historical
integrity check or proof against arbitrary corruption/downgrade histories.

An absent index triggers a one-time full migration scan, preserving every journal
byte. A damaged index, invalid anchor/tail, or detected stale checkpoint triggers
full-scan recovery. Recovery commits a replacement checkpoint; damaged index
sectors are cleaned only after the replacement is verified. Power loss before
completion leaves the old checkpoint or full-scan recovery available. Read I/O
errors and recognized committed unknown versions fail closed, not as permission
to erase data. Empty journals use a zero-sequence/zero-boot anchor. Export still
contains only the original 384 record slots, with unchanged record format.

`g_ps_field_journal_index` is an independent API-1 probe; the existing journal
probe/export remains API 2. `open_mode` is 0 not run, 1 indexed, 2 migration,
3 recovery. Check `initialized` and journal status as well: mode alone is not
success. `records_checked` counts journal-slot reads during open, including
anchor/next-sector checks and any fallback; index reads are not included.
`writes` and `erases` count index operations separately from journal operations.
Under indexed open, `valid_records/invalid_records` are scoped to the examined
tail, not the complete history. Full export plus the offline CRC decoder remains
the historical inspection path. Index state and probes are fixed-size; no new
sector buffer, heap allocation, timer, or polling source is introduced.

Record format 1 is little-endian:

| Offset | Content |
| --- | --- |
| 0, 4 | Magic `0x314A4650`, format 1 |
| 8, 16 | 64-bit record sequence and recorded boot ID |
| 24, 28 | Payload length 240, reserved zero |
| 32 | `ps_field_journal_payload_t`, 60 explicit 32-bit words |
| 272..503 | Erased padding |
| 504 | IEEE CRC32 of bytes 0..503 |
| 508 | Commit marker `0x54494D43` |

The body is programmed and read back before writing the commit marker separately.
The complete record is then read back and checked. Torn/uncommitted/bad-checksum
records are ignored at scan. Rotation never erases the sector containing the
newest committed record. An interrupted tail advances to another sector rather
than overwriting partially programmed bytes. Prior committed evidence therefore
remains available after interrupted appends/rotation, subject to physical flash
integrity. This is not a promise that the latest event survives sudden power loss.

Fatal exception context still never touches flash. Its backup checkpoint can be
archived at the next successful boot **if backup power survived**. An immediate
total power loss before archival can lose that fault. A subsequent boot record
can show power-related reset flags; it cannot distinguish a loose terminal from
other causes of supply loss. Intentional shipment is also a power loss.

### GDB Inspection

After normal boot and storage service, halt and run:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_field_journal_dump.gdb
```

This prints journal counters and the buffered latest/read record, then dumps that
512-byte record to `TraceFiles/__fw0_field_journal_record.bin`. It does not read
flash while halted and does not dump the whole journal. Keep the matching ELF.
Decode and CRC-check with ordinary host Python (not GDB Python):

```powershell
python tools/field_journal_decode.py firmware/peepshow_hw6_fw0/TraceFiles/__fw0_field_journal_record.bin
```

To inspect an older slot, set `$field_slot` to 0..383 and source
`__fw0_field_journal_read_enable.gdb`. Resume and wake normally, then halt and use
the dump helper. `request=complete` and `read_status=0` establish a completed read,
not a valid record; the decoder checks CRC/commit. Do not clear pending requests
manually. USB ownership or a power barrier can defer a read until normal recovery.
After an explicit read, the buffer remains on that slot until another read, even
if new records are appended. Read `latest_slot` explicitly to refresh it.
`valid_records/invalid_records` are startup scan counts, not live occupancy.

Hardware check: note `boot_id` and `sequence`, enter shipment/full power-off,
restart normally, then inspect again. Require initialized=1, status=0, advanced
boot ID/sequence and preserved older slots. No voltage manipulation or deliberate
fault is required. Host NOR tests cover torn body/commit writes, interrupted erase,
checksum rejection, rotation, write caps and disabling after an I/O failure;
physical power-loss retention and sleep behavior remain hardware checks.

## 2026-10-17 unattended package-error evidence

Evidence is preserved under FW0
`TraceFiles/pkg_error_20261017_recovery_77828b0/`: raw main RAM, SRAM4,
internal flash, comparison output, and the reconstructed `77828b0` ELF.
Although live GDB `compare-sections` reported mismatches, offline comparison
matched all 847856 file-backed ROM LOAD bytes, including initialized RAM data.
The internal-flash SHA256 is
`a5815007b4397cdcc334be348d9185cbcb2ff2012b1d28deeca72d4ab401f8e6`.
The derived memory-only core has no register notes: use it for data, not a backtrace.

The retained ring records repeated sleep-recovery errors followed by Runtime
failure `0x7010`, source `0x100`, host FAULT, activation 1, status 5 (`PS_SM_STALE`).
Successful recovery subsequently zeroed the host; its empty live state cannot
identify the original failing identity check. The first flash-quiesce failure
has PLL2 selected for OCTOSPI, but PLL2 off and Storage/aggregate capabilities
zero. The deep-power-down command timed out. This establishes a clockless flash
command and failed sleep admission, **not** a proven cause of the later STALE
failure. Journal deferral also means its last written record need not cover the
package error. Do not equate successful cleanup or later journal health with
successful earlier playback.

FW0 now preserves `g_ps_machine_failure_probe` before effect cancellation,
runtime invalidation or host retirement. It is a fixed RAM record, first fault
per boot, outside `s_host`; `valid` commits last. It includes original host,
dispatch, frame-load/binding, source and verifier state. It survives successful
cleanup and later package launches, **not** reset or power loss. No flash writes,
new wakeups, heap allocation, clock changes or persistent format changes are
introduced by this observation.

`identity_faults` bits 0..16 are documented in
`Core/Inc/ps_scene_runtime_machine.h`. Host additions: bit 28 = machines inactive,
29 = published scene activation differs from host, 30 = logic activation differs
from host, 31 = invalid host bank. These checks are sampled at failure handling;
they do not prove which check first changed or that an identity failure caused
every package error. The unchanged fast-path identity predicate remains authoritative.

`g_ps_flash_quiesce_probe` API 2 adds `command_attempted`: zero means the owner
refused IO because the grant/gate/source was not ready; one means the driver was
called. `frozen=1` retains the first error; unfrozen data is the latest attempt.
The new read-only helper is:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_pkg_failure_snapshot.gdb
```

Use only with the matching new firmware and ELF, not the paused historical target.
It prints retained failure evidence separately from live recovery/clock fields.
Native tests cover failure preservation across host erasure, precise detached
identity failures, refusal of clockless commands, normal and battery clock
handoffs, late Storage readiness, failed grants, and delayed completion/release.
FW0 builds. On 2026-10-17 the user reported no anomalous behavior in the requested
animation/input and STOP2-return checks. Overnight recurrence testing remains
outstanding; the original STALE failure is not proven fixed.

## Remaining Work

The initial STATUS shell page is implemented; see below. A bulk host transfer of the whole journal remains
future work; current GDB inspection is slot-based. No flash layout is changed by
this increment. Neither a final
write during brownout nor survival of every sudden power loss can be guaranteed.
Expand critical owner/package failure hooks based on concrete missing evidence.
No boot-speed, charging, watchdog, clock or sleep policy changes accompany this.

## STATUS Shell Page

SYSTEM now contains TIME, CALIB, PACKAGES and STATUS in a scrolling three-row
viewport. L/R or joystick up/down selects Power, Boot or Fault. B returns to the
STATUS menu item. A redraws currently published data, not a new hardware sample.
There is no periodic repaint, new PMIC read, journal scan or flash write caused
by this page. Existing power measurements and journal service publish compact
RAM snapshots; Display copies them under a short interrupt guard before drawing.
No settings, diagnostic history or package state are changed by visiting it.

- Power: last completed full power snapshot, battery mV, PMIC USB-power presence
  and charger mode. Unsampled/failed snapshots are explicitly unavailable rather
  than displaying zero or stale values as valid. The screen labels this cached,
  not live; it does not claim charge current, capacity percentage or sample age.
- Boot: raw current reset flags in hexadecimal, persistent recorded boot/record
  numbers, log readiness/error/write-limit state and backup restoration status.
  These are journal summary values, not an on-device flash history browser.
- Fault: latest retained exception, retained boot number, PC/LR and CFSR, with an
  explicit unavailable-frame indication. No retained fault does not exclude an
  older flash record or a hardware power interruption. Full dumps remain in GDB.

Host checks cover navigation with failed/absent package runtime, menu scrolling,
display command admission, actual-font raster output for all views and unavailable
data/frame states, and full-width identifiers. Firmware builds successfully.
On-device page readability, navigation and sleep are pending user verification.

### Power-Cycle Evidence

User shipment/full-power-cycle test recovered one valid prior flash record with
zero invalid records, advanced recorded boot ID/sequence from 1/1 to 2/2, and
reported status=0, disabled=0, deferred=0 and queue failures=0. Backup validity
returned to zero as expected. This establishes committed flash retention for that
test, not the cause of earlier spontaneous resets or hardware exception capture.
