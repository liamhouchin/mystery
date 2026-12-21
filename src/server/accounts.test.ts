import { describe, expect, it } from "vitest";
import { roomCode } from "./accounts";

describe("account return path", () => {
  it("only accepts an in-app room code", () => {
    expect(roomCode("ZSDGBD")).toBe("ZSDGBD");
    for (const bad of ["//other", "ABC123?secret", "", null, ["ABCDEF"]]) expect(roomCode(bad)).toBe("");
  });
});
