# Peripheral Robustness Contract

This document defines required robustness behavior for peripheral bring-up and wake/resume.

---

## Core Rules

- every peripheral path has one owner thread
- all transactions are bounded by timeout
- failures are visible through health publication
- recovery behavior is explicit, not ad hoc

---

## Per-Device FSM Requirement

Each managed device requires explicit states:
- `OFFLINE`
- `INIT`
- `ONLINE`
- `ERROR`
- `RECOVERING`
- `SUSPENDED` (if quiesced)

State transitions must be logged and testable.

---

## Boot Bring-Up Contract

For each peripheral:
1. probe identity/liveness
2. apply configuration
3. verify critical config
4. publish health state

Failure must transition to recovery/fault path with bounded retries.

### HW6 IMU Across MCU-Only Reset (2026-10-03)

NRST/reflash does not establish that the separately powered LIS2DUX12 is awake.
Startup stabilization therefore performs one address probe before identity:
an ACK proceeds directly; an expected NACK releases the I2C3 lease, waits the
existing 30 ms device wake settling interval, and reacquires the lease before
reading identity. No polling or repeated wake attempts are introduced.
Timeouts and other probe errors fail immediately. A NACK is only a reason to
settle, never evidence of device presence or successful parking. Identity,
configuration verification and the terminal deep-power-down write must all
succeed before the existing STOP2 peripheral readiness blocker can clear.

Device driver API 2 adds `startup_probe_status`, `startup_probe_hal_error` and
`startup_wake_settled` to `ps_imu_device`. These preserve the initial handshake
separately from the final identity and parking results. The Sensor owner and
normal low-rate resume path are unchanged.

Native tests exercise the real device/vendor register code with simulated I2C:
awake, retained deep sleep, absent device, probe timeout, reacquisition failure,
release failure, wrong identity and initial lease failure. Debug build passes.
Hardware NRST/reflash and cold-boot confirmation remains pending; simulated
transport does not establish electrical wake behavior or measured sleep current.

---

## Quiesce and Resume Contract

### HW6 BLE Startup and Command Reception

The Comm owner receives the complete `+STARTUP` line after releasing module
reset before sending its first AT command. It listens during the former blind
boot wait, using the existing boot-wait plus boot-drain knobs as one bounded
receive budget. Pending UART data and overrun are cleared while reset is held.
Missing readiness fails through the existing visible BLE fault/reset fallback;
it does not silently retry or bypass STOP2 peripheral readiness.

Commands require a complete `OK` or `ERROR` line within the existing command
receive budget. Quiet gaps, command echoes and unsolicited startup notifications
are not completion. Buffer exhaustion or transport failure without a terminal
reply fails. No additional thread, pixel memory or clock-policy change is made.
The separate existing wake-drain path remains unchanged.

Native simulated-UART coverage includes fragmented/delayed startup, notifications
before delayed OK, missing/partial responses, ERROR, bounded capacity, transport
failure and tick wrap. Debug build passes; cold boot and MCU-only reset parking
still require hardware validation. UART TX success alone is not module readiness.

Before deep sleep:
- stop new transactions
- drain or abort active transactions with timeout
- acknowledge quiesce

After wake:
- revalidate bus and device liveness
- reapply required configuration
- clear stale fault states only after successful verification

---

## Shared Bus Recovery (Required)

For shared buses (for example I2C), implement recovery flow:
- detect bus stuck condition
- apply bounded recovery pulses/stop condition
- reinitialize peripheral
- retry bounded times

No infinite recovery loops.

---

## Health Publication Contract

Each owner must publish:
- ready/fault flags
- last error code
- failure counters
- last success timestamp

Callers must handle dependencies not ready.

---

## Validation Cases

1. cold boot init success/failure handling
2. repeated sleep/wake recovery behavior
3. forced bus fault recovery behavior
4. dependency gating on mode entry
5. non-blocking behavior under repeated faults
