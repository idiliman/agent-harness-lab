import { describe, expect, it } from "vitest";
import { parseStoredJson } from "./parse-stored-json";

describe("parseStoredJson", () => {
  it("parses JSON strings from the in-memory Redis client", () => {
    const value = { id: "session-1", name: "Research bots" };

    expect(parseStoredJson<typeof value>(JSON.stringify(value))).toEqual(value);
  });

  it("returns already-parsed objects from Upstash Redis", () => {
    const value = { id: "session-1", name: "Research bots" };

    expect(parseStoredJson<typeof value>(value)).toEqual(value);
  });
});
