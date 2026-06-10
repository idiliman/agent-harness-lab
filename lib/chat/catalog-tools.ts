import { tool } from "ai";
import { z } from "zod";
import type { ToolToggles } from "@/lib/graph/types";

export type FetchImpl = typeof fetch;

function safeEvaluate(expression: string): number | null {
  const sanitized = expression.replace(/\s+/g, "");
  if (!/^[0-9+\-*/().]+$/.test(sanitized)) {
    return null;
  }

  try {
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${sanitized})`)();
    return typeof result === "number" && Number.isFinite(result) ? result : null;
  } catch {
    return null;
  }
}

export function buildCatalogToolSet(
  toggles: ToolToggles,
  fetchImpl: FetchImpl = fetch,
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tools: Record<string, any> = {};

  if (toggles.calculator) {
    tools.calculator = tool({
      description: "Evaluate a basic arithmetic expression",
      inputSchema: z.object({
        expression: z.string().min(1),
      }),
      execute: async ({ expression }) => {
        const result = safeEvaluate(expression);
        if (result === null) {
          return { error: "Invalid or unsupported expression" };
        }
        return { result };
      },
    });
  }

  if (toggles.httpFetch) {
    tools.httpFetch = tool({
      description: "Fetch content from an HTTP or HTTPS URL",
      inputSchema: z.object({
        url: z.string().url(),
      }),
      execute: async ({ url }) => {
        const parsed = new URL(url);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          return { error: "Only http and https URLs are supported" };
        }

        const response = await fetchImpl(url, {
          signal: AbortSignal.timeout(5_000),
        });
        const body = (await response.text()).slice(0, 8_192);

        return {
          status: response.status,
          contentType: response.headers.get("content-type"),
          body,
        };
      },
    });
  }

  if (toggles.webSearch) {
    tools.webSearch = tool({
      description: "Search the web for information",
      inputSchema: z.object({
        query: z.string().min(1),
      }),
      execute: async ({ query }) => {
        const endpoint = new URL("https://api.duckduckgo.com/");
        endpoint.searchParams.set("q", query);
        endpoint.searchParams.set("format", "json");
        endpoint.searchParams.set("no_redirect", "1");
        endpoint.searchParams.set("no_html", "1");

        const response = await fetchImpl(endpoint.toString(), {
          signal: AbortSignal.timeout(5_000),
        });
        const data = (await response.json()) as {
          AbstractText?: string;
          AbstractURL?: string;
          Heading?: string;
          RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
        };

        const results = [];
        if (data.AbstractText) {
          results.push({
            title: data.Heading ?? query,
            snippet: data.AbstractText,
            url: data.AbstractURL ?? null,
          });
        }

        for (const topic of data.RelatedTopics ?? []) {
          if (topic.Text) {
            results.push({
              title: topic.Text.slice(0, 80),
              snippet: topic.Text,
              url: topic.FirstURL ?? null,
            });
          }
        }

        return { query, results: results.slice(0, 5) };
      },
    });
  }

  return tools;
}
