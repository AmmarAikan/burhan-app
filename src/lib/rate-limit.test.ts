import { it, expect } from "vitest";
import { createLimiter } from "./rate-limit";
it("يحد الاستدعاءات لكل عميل ويستعيد النافذة دون حظر دائم", () => {
  const allow = createLimiter({
    perClient: 2,
    windowMs: 100,
    globalLimit: 5,
    globalWindowMs: 500,
  });
  expect(allow("a", 0)).toBe(true);
  expect(allow("a", 1)).toBe(true);
  expect(allow("a", 2)).toBe(false);
  expect(allow("a", 101)).toBe(true);
  expect(allow("b", 102)).toBe(true);
  expect(allow("b", 103)).toBe(true);
  expect(allow("c", 104)).toBe(false);
  expect(allow("c", 501)).toBe(true);
});
