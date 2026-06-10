import { describe, expect, it } from "vitest";
import {
  getUserPrefix,
  sessionIndexKey,
  sessionKey,
} from "./keyspace";

describe("redis keyspace", () => {
  it("defaults to a user prefix for future auth", () => {
    expect(getUserPrefix({})).toBe("user:default");
  });

  it("builds session keys under the user prefix", () => {
    const prefix = "user:learner-1";

    expect(sessionIndexKey(prefix)).toBe("user:learner-1:sessions");
    expect(sessionKey(prefix, "abc")).toBe("user:learner-1:session:abc");
  });
});
