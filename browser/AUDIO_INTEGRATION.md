# Browser audio authoring (API140)

Assets → Audio imports WAV using a waveform editor, trim, mono conversion, resampling to the discovered sample rate and optional peak normalization. Conversion happens in Studio before public file transport. One revision-checked transaction adds the sampled-SFX asset and its named cue. Explicit Save persists the source WAV; undo/redo covers import, name, volume and delete.

Ordinary transition actions expose Play SFX → Sound. New actions remain unconfigured until a cue is selected. No triggers or gameplay wiring are created by audio import. Reusable behaviour presentation actions are not admitted by this contract and are not advertised in their action selector.

Asset-library audition plays the prepared source WAV. Runtime playback uses `project.audio_audition` to obtain the backend's compiled/decoded audio. These are intentionally distinct: the public audition operation currently builds a reachable preview package and reports AUDIO_CUE_NOT_FOUND for unused cues. It cannot audition an unused library asset. The library uses public `file.read` instead; no synthetic handler or private compiler entry is introduced.

The existing scoped consumer retains sequence/epoch/admission checks, held-input snapshots and real stop acknowledgements. Ordinary Scene preview returns `entry_events` and `input.audio_events` instead; these are consumed once per operation result. Preview revisions alone do not identify individual input results. An unused cue omitted by compilation is skipped during preparation; other preparation failures remain visible.

Verification: `tests/browser-audio-check.cjs` constructs a disposable project, checks trim/normalization, imports WAV, deletes and undoes, adds an A-trigger sound action, observes one actual Web Audio source start, checks no replay on subsequent updates, exercises the mounted import and volume inspector, undo/redo, source audition, explicit Save and fresh-worker reopen. It includes an unused cue to verify Run remains available. Physical speaker quality and Android audio are not verified by this automated test.

No backend bundle, firmware, vendored contracts or user project files are changed by this slice.
