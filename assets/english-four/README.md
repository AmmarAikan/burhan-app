# Listening v2 — generated speech

This is synthetic TTS, not a human recording. The canonical requested text is preserved verbatim in `listening-source.txt` and in the server-only listening module. The generator verbalizes the identifier `RW-2048` as `R W two zero four eight` without changing its meaning. No candidate recording or external service was used.

- Engine: local **Piper TTS 1.8.0** (GPL-3.0-or-later; engine not shipped in the application).
- Voice: `en_US-ljspeech-medium`, female US English, trained from scratch on **LJ Speech public-domain recordings**, per the pinned model card. No lessac-derived model is used.
- Voice repository revision: `a2a2ad2739cb8a08e4fca97d6d08cd635d8333b7`.
- Model SHA-256: `6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22`.
- Generation: `scripts/generate-english-listening.py`; phoneme length scale 1.25, sentence silence 0.35 seconds, FFmpeg loudness target -16 LUFS / -1.5 dBTP, mono MP3 44,100 Hz / 96 kbit/s.
- Current asset: **18.176327 seconds**, **218,846 bytes**. SHA-256 `36d9602895287551bec1d5b769f5e946ced38b7c86b08a0fa5e88a9bd80e62f8`.
- FFprobe verified MP3 decoding metadata. FFmpeg measured mean -18.1 dB and maximum -1.5 dB: the asset is not silent. Desktop Chrome tests loaded the gated MP3 and started playback. Human listening review of pronunciation/naturalness and Mobile playback remain pending at this checkpoint.

Sources:

- [Pinned model card](https://huggingface.co/rhasspy/piper-voices/blob/a2a2ad2739cb8a08e4fca97d6d08cd635d8333b7/en/en_US/ljspeech/medium/MODEL_CARD)
- [Original LJ Speech dataset and public-domain statement](https://keithito.com/LJ-Speech-Dataset/)
- [Piper voice licensing](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md)
- [Piper training-chain commercial-use list](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md) lists ljspeech-medium as trained from scratch on public-domain data.

The model weights and TTS environment live outside Git under the local Codex tools directory; only the generated MP3, canonical text and generator are shipped. The MP3 is outside `public/` and is served only by the phase-validated POST endpoint. A technically capable candidate can forge an unmonitored local attempt prefix or read this public source repository; this is not a protected exam or an authenticity guarantee.
