import { describe, it, expect } from "vitest";
import { sniffAudio, checkAudioSize, checkAudioDuration } from "./audio";
describe("speaking media guards", () => {
  it("recognizes content signatures, not arbitrary filenames", () => {
    expect(sniffAudio(new TextEncoder().encode("RIFF0000WAVE"))).toBe("wav");
    expect(sniffAudio(new TextEncoder().encode("0000ftypM4A "))).toBe("m4a");
    expect(sniffAudio(new TextEncoder().encode("ID3"))).toBe("mp3");
    expect(sniffAudio(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]))).toBe("webm");
    expect(
      sniffAudio(new TextEncoder().encode("<script>alert(1)</script>")),
    ).toBeNull();
  });
  it("rejects zero/oversize files and short, long or non-finite durations", () => {
    expect(() => checkAudioSize(0)).toThrow();
    expect(() => checkAudioSize(10 * 1024 * 1024 + 1)).toThrow();
    expect(() => checkAudioSize(10 * 1024 * 1024)).not.toThrow();
    for (const n of [NaN, Infinity, 29.9, 60.1])
      expect(() => checkAudioDuration(n)).toThrow();
    for (const n of [30, 45, 60])
      expect(() => checkAudioDuration(n)).not.toThrow();
  });
});
