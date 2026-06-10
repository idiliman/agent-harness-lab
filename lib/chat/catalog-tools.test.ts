import { describe, expect, it } from "vitest";
import { buildCatalogToolSet } from "./catalog-tools";

describe("buildCatalogToolSet", () => {
  it("returns only enabled catalog tools", () => {
    const tools = buildCatalogToolSet({
      webSearch: false,
      httpFetch: false,
      calculator: true,
    });

    expect(Object.keys(tools)).toEqual(["calculator"]);
  });

  it("evaluates calculator expressions safely", async () => {
    const tools = buildCatalogToolSet({
      webSearch: false,
      httpFetch: false,
      calculator: true,
    });

    const result = await tools.calculator.execute!(
      { expression: "(2+3)*4" },
      { toolCallId: "1", messages: [] },
    );

    expect(result).toEqual({ result: 20 });
  });

  it("rejects unsafe calculator expressions", async () => {
    const tools = buildCatalogToolSet({
      webSearch: false,
      httpFetch: false,
      calculator: true,
    });

    const result = await tools.calculator.execute!(
      { expression: "alert(1)" },
      { toolCallId: "1", messages: [] },
    );

    expect(result).toEqual({ error: "Invalid or unsupported expression" });
  });

  it("fetches HTTP content with stubbed fetch", async () => {
    const fetchImpl = async () =>
      new Response("hello world", {
        status: 200,
        headers: { "content-type": "text/plain" },
      });

    const tools = buildCatalogToolSet(
      { webSearch: false, httpFetch: true, calculator: false },
      fetchImpl,
    );

    const result = await tools.httpFetch.execute!(
      { url: "https://example.com" },
      { toolCallId: "1", messages: [] },
    );

    expect(result).toMatchObject({
      status: 200,
      contentType: "text/plain",
      body: "hello world",
    });
  });
});
