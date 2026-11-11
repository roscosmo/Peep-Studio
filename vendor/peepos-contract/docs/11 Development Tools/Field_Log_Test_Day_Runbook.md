# Field Log Test-Day Workflow

Field logs describe reliability and reported failures. PPK2 measures current.
No new sensor reads, polling timer or wake source are introduced by logging.

## Capture

The existing protected flash journal keeps boot/reset and retained exception
records, existing critical trace events, and two new event types:

- `0x7010`: shared owner action failure. a=state-machine ID, b=source state,
  c=event, d=status. IDs 0..9: Power, PMIC, Display, Audio, Speaker, Joystick,
  IMU, Storage, Flash, BLE. Source 256 is MachineRuntime: c=scene activation.
  Capture precedes retirement. Successful transitions with failed actions are
  now recorded, not just rejected transitions.
  Source 257 is PackageWorkflow: b=source UI page, c=validation/install/launch
  error event. A zero d here means the error-page transition succeeded, not
  that package work succeeded.
- `0x7011`: existing battery observation. a packs mV in bits 0..15, valid in
  bit 16, VBUS in bit 17 and charger mode in bits 24..31. b=reconciled elapsed
  seconds, c=cumulative STOP2 entry attempts, d=latest automatic blocker mask.

Health is recorded on the first existing sample, then the next sample at least
30 minutes later (`debug_field_health_period_ms`). If startup voltage is invalid,
that observation is retained and the first subsequent valid, nonzero sample is
recorded immediately. The normal interval starts again from that valid sample;
later validity changes do not bypass rate limiting. This is not a wake timer.
Elapsed seconds combine ThreadX ticks and existing LPBAM missing-time accounting.
They are not a new RTC measurement; debugger halts and tick wrap invalidate
precise wall-time comparisons. Ordinary event timestamps remain HAL ticks,
excluding sleep. A voltage drop alone does not establish excessive drain.

Consecutive identical shared failure reports are coalesced; a successful
transition from that source rearms capture. Interleaved sources can still
produce repeated records. Only Storage writes flash. The per-boot cap is 128
records including boot, with the final quarter reserved against health traffic.
The rotating 192 KiB region contains 384 records; old erase blocks are reused.
Busy storage, ring overwrite, write-budget exhaustion and flash failure can lose
evidence. Existing deferred/overwrite/disabled probes expose those limitations.

Generic payload battery fields describe the Storage-service snapshot, not
necessarily the instant of failure. Health event fields retain their own sample.
Compare valid samples with charging/load context, within one boot/timebase.

## Export

Pause the game in shell. Attach WITHOUT reset using the matching ELF, then halt.
Archive the old export first: the first saved batch replaces its output file.
Remove any breakpoint left by the obsolete automatic exporter using the
debugger Breakpoints panel. The new helpers create no breakpoints and never
issue `continue`; all run control stays with Cortex-Debug's Resume/Pause buttons.

Start once:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_field_journal_export_enable.gdb
```

Use the debugger Resume button, wait about a second, then Pause and run:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_field_journal_export.gdb
```

Repeat Resume / Pause / export until `Export complete`. The current 384-slot
journal takes six 64-record batches. Each successful export saves the completed
batch and queues the next one without resuming. If incomplete, use Resume/Pause
again; no bytes are saved until the matching request succeeds. No GDB Python or
target function calls are required. This validates data export, not Cortex-Debug
run control; the latter remains user-controlled.

The Storage owner reads at most 32 KiB per request into a dedicated static
buffer. TraceX memory is untouched. This costs 32 KiB RAM plus two probe words;
the Debug link leaves 12,928 bytes unallocated in main SRAM (not a stack
high-water measurement). Single-slot reads set `read_count=0` and remain
available. The probe API is now 2; the on-flash record format remains version 1.

Reading does not erase history. Export perturbs timing and must not be used for
power measurements. Do not clear an outstanding request manually. Read failures
stop without appending stale contents; a partial file is not a complete export.
After reconnecting, restart with the enable helper once any pending read has
completed. Export is not atomic: records can arrive during the scan, so use a
quiet shell session. Resume normally afterward.

```powershell
python tools/field_journal_decode.py firmware/peepshow_hw6_fw0/TraceFiles/__fw0_field_journal_full.bin --timeline
```

Omit `--timeline` for complete JSON fields. CRC and commit markers are checked;
the timeline sorts valid records by persistent sequence, not physical slot.

## Limits And Verification

This captures reported failures, not every silent fault. Hangs before capture,
errors bypassing shared reporting and journal-storage failures cannot be
guaranteed to leave records. Exceptions keep the existing halt policy: the next
successful boot journals the retained summary. Uncommitted RAM may be lost.

STOP2 attempts do not prove residency. Blockers can describe legitimate work.
This revision does not classify prolonged awake periods as faults automatically;
that requires explicit eligibility/duration semantics to exclude audio, effects,
USB and other intended work. Health history provides evidence without polling.

Native tests cover coalescing, sample-driven cadence, CRC/torn-record rejection,
bounded writes, batch bounds/read failures, decoder output and the actual GDB
helpers against a halted native fake target with simulated read completion.
They reject run-control commands in either helper. Hardware export, day-long collection and sleep
regression verification remain pending.
