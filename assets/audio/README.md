# Audio Sources

Copied unchanged from `G:/PEEPSHOW-PeepStudio/assets/audio` at the user's request,
2026-09-28. These are source assets, not linked shell resources. Shell navigation
integration is deferred; copying them does not enable shell sounds.

| File | Intended use | SHA-256 |
| --- | --- | --- |
| UI_Confirm.wav | Shell confirmation; bench short cue | ead68e445318b80e4f7498cc0c130ee610c1320d76380c9c8718f72afbf68c65 |
| UI_Decline.wav | Shell decline | afbe9f8e24fb96ca10843266e59fd5767b1d6e3c62ffddf7ff1edd8b40210627 |
| UI_Denied.wav | Shell denied action | b82cdf1e4f349e68ede0dcd7dbf7476698872e3a5b81fbec9aeb4804caa059fa |
| UI_Hover.wav | Shell navigation | e1b59ad740473c77f0dd09306e8487198a85cbeaca335086dc9fe82135c34640 |
| SFX_gameover.wav | Effects/audio coexistence bench | d1ffa1ccae6d5053e2b046db4bb9e9c9c81f021362c38fcca66918d5b0040fbd |

UI sources are stereo 24-bit PCM, 44.1 kHz, 1.333 seconds each. Game Over is
stereo 16-bit PCM, 44.1 kHz, 7.542 seconds. The coexistence generator takes the
first four seconds of Game Over into a derived project WAV to fit the resident
package budget. Originals here are not trimmed, normalized or resampled.
The existing asset importer converts the derived package audio to target ADPCM.
