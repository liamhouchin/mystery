import { afterEach, expect, it, vi } from "vitest";
import { getCardToken, getEventToken, setCardToken, setEventToken, takeLinkToken } from "./events";

afterEach(() => { vi.unstubAllGlobals(); });

it("keeps host and card access separate when a mobile browser blocks storage", () => {
  vi.stubGlobal("window", {
    get localStorage() { throw new Error("Storage unavailable"); },
    location: { hash: "", pathname: "/e/ABCDEFGH", search: "" },
  });
  setEventToken("ABCDEFGH", "host");
  expect(takeLinkToken("ABCDEFGH")).toBe("host");
  setCardToken("ABCDEFGH", "card");
  expect(getCardToken("ABCDEFGH")).toBe("card");
  expect(getEventToken("ABCDEFGH")).toBe("host");
  expect(getEventToken("OTHER")).toBeNull();
});
