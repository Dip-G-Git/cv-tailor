import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { aiCalls, apiError, installAiMock, queueAi, rateLimitError, resetAi } from "../helpers/anthropic";
import { makeCv } from "../helpers/fixtures";

type LlmModule = typeof import("@/lib/llm");
let llm: LlmModule;

const Schema = z.object({ answer: z.string() });

beforeAll(async () => {
  vi.resetModules();
  llm = await import("@/lib/llm");
  await installAiMock();
});

beforeEach(() => {
  resetAi();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

/** Re-imports the module with the given env, so the model constants are read again. */
async function loadWithEnv(env: Record<string, string>) {
  const keys = ["ANTHROPIC_MODEL", "ANTHROPIC_PARSE_MODEL", "ANTHROPIC_WRITE_MODEL", "ANTHROPIC_FREE_MODEL"];
  for (const k of keys) vi.stubEnv(k, env[k] ?? "");
  vi.resetModules();
  return (await import("@/lib/llm")) as LlmModule;
}

describe("model selection", () => {
  it("defaults to Haiku for parsing and free tier, and Sonnet for writing", async () => {
    const m = await loadWithEnv({});
    expect(m.PARSE_MODEL).toBe("claude-haiku-5-5");
    expect(m.WRITE_MODEL).toBe("claude-sonnet-5-5");
    expect(m.FREE_MODEL).toBe("claude-haiku-5-5");
  });

  it("lets each model be set by its own variable", async () => {
    const m = await loadWithEnv({ ANTHROPIC_PARSE_MODEL: "parse-x", ANTHROPIC_WRITE_MODEL: "write-y", ANTHROPIC_FREE_MODEL: "free-z" });
    expect(m.PARSE_MODEL).toBe("parse-x");
    expect(m.WRITE_MODEL).toBe("write-y");
    expect(m.FREE_MODEL).toBe("free-z");
  });

  it("uses ANTHROPIC_MODEL for both roles when the specific variables are not set", async () => {
    const m = await loadWithEnv({ ANTHROPIC_MODEL: "shared-model" });
    expect(m.PARSE_MODEL).toBe("shared-model");
    expect(m.WRITE_MODEL).toBe("shared-model");
  });

  it("gives free users the free model for both parsing and writing; paid users the split models", async () => {
    const m = await loadWithEnv({});
    expect(m.modelsForPlan("free")).toEqual({ parse: m.FREE_MODEL, write: m.FREE_MODEL });
    expect(m.modelsForPlan("paid")).toEqual({ parse: m.PARSE_MODEL, write: m.WRITE_MODEL });
  });
});

describe("callStructured", () => {
  it("returns the validated output and sends the model, cached system prompt and schema format", async () => {
    queueAi({ parsed: { answer: "yes" } });
    const result = await llm.callStructured({ system: "SYS", user: "hi", schema: Schema, model: "m-1" });
    expect(result).toEqual({ answer: "yes" });

    const params = aiCalls[0].params;
    expect(params.model).toBe("m-1");
    expect(params.max_tokens).toBe(32000);
    expect(params.system).toEqual([{ type: "text", text: "SYS", cache_control: { type: "ephemeral" } }]);
    expect(params.messages).toEqual([{ role: "user", content: "hi" }]);
    expect(params.output_config.effort).toBe("medium");
    expect(params.output_config.format).toBeDefined();
  });

  it("defaults to the write model when none is given", async () => {
    queueAi({ parsed: { answer: "ok" } });
    await llm.callStructured({ system: "S", user: "U", schema: Schema });
    expect(aiCalls[0].params.model).toBe(llm.WRITE_MODEL);
  });

  it("turns a refusal into a 422 error", async () => {
    queueAi({ parsed: null, stop_reason: "refusal" });
    await expect(llm.callStructured({ system: "S", user: "U", schema: Schema })).rejects.toMatchObject({
      status: 422,
      message: "The AI declined this request. Try rephrasing your input.",
    });
  });

  it("turns a cut-off response into a 502 error", async () => {
    queueAi({ parsed: null, stop_reason: "max_tokens" });
    await expect(llm.callStructured({ system: "S", user: "U", schema: Schema })).rejects.toMatchObject({ status: 502 });
  });

  it("reports output that does not match the schema as a 502 error", async () => {
    queueAi({ parsed: undefined });
    await expect(llm.callStructured({ system: "S", user: "U", schema: Schema })).rejects.toMatchObject({
      status: 502,
      message: "The AI returned output that didn't match the expected format.",
    });
  });

  it("maps a rate-limit error from the SDK to a 429 the user can act on", async () => {
    queueAi({ error: rateLimitError() });
    await expect(llm.callStructured({ system: "S", user: "U", schema: Schema })).rejects.toMatchObject({
      status: 429,
      message: "The AI service is rate-limited. Please wait a minute and retry.",
    });
  });

  it("maps an authentication error to a 500 that names ANTHROPIC_API_KEY", async () => {
    queueAi({ error: new (await import("@anthropic-ai/sdk")).default.AuthenticationError(401, undefined, "bad key", new Headers()) });
    await expect(llm.callStructured({ system: "S", user: "U", schema: Schema })).rejects.toMatchObject({
      status: 500,
      message: "Invalid or missing ANTHROPIC_API_KEY. Check .env.local.",
    });
  });

  it("maps other API errors to a 502 that includes the upstream status", async () => {
    queueAi({ error: apiError(529, "overloaded") });
    const err = await llm.callStructured({ system: "S", user: "U", schema: Schema }).catch((e) => e);
    expect(err).toBeInstanceOf(llm.LlmError);
    expect(err).toMatchObject({ status: 502 });
    expect(err.message).toMatch(/^AI service error \(529\): /);
  });

  it("passes unexpected errors through unchanged", async () => {
    const boom = new Error("socket hang up");
    queueAi({ error: boom });
    await expect(llm.callStructured({ system: "S", user: "U", schema: Schema })).rejects.toBe(boom);
  });
});

describe("streamStructured", () => {
  it("reports the JSON as it grows and returns the validated object at the end", async () => {
    const json = JSON.stringify({ answer: "streamed" });
    queueAi({ raw: json });
    const seen: string[] = [];
    const result = await llm.streamStructured({ system: "S", user: "U", schema: Schema, onText: (s) => seen.push(s) });
    expect(result).toEqual({ answer: "streamed" });
    expect(seen).toHaveLength(2);
    expect(seen[1]).toBe(json);
    expect(seen[0].length).toBeLessThan(seen[1].length);
  });

  it("uses a 32000-token limit by default", async () => {
    queueAi({ raw: '{"answer":"x"}' });
    await llm.streamStructured({ system: "S", user: "U", schema: Schema, onText: () => {} });
    expect(aiCalls.at(-1)?.params.max_tokens).toBe(32000);
  });

  it("rejects text that is not JSON", async () => {
    queueAi({ raw: "Sure! Here it is" });
    await expect(llm.streamStructured({ system: "S", user: "U", schema: Schema, onText: () => {} })).rejects.toMatchObject({
      status: 502,
      message: "The AI returned output that wasn't valid JSON.",
    });
  });

  it("rejects JSON that does not match the schema", async () => {
    queueAi({ raw: '{"wrong":1}' });
    await expect(llm.streamStructured({ system: "S", user: "U", schema: Schema, onText: () => {} })).rejects.toMatchObject({
      status: 502,
    });
  });
});

describe("a generated CV is accepted as the structured output", () => {
  it("passes the CV through callStructured unchanged", async () => {
    const cv = makeCv();
    queueAi({ parsed: cv });
    const { GeneratedCVSchema } = await import("@/lib/schemas");
    await expect(llm.callStructured({ system: "S", user: "U", schema: GeneratedCVSchema })).resolves.toEqual(cv);
  });
});

describe("cut-off structured replies", () => {
  it("reports a reply cut off at max_tokens as a clear 502", async () => {
    queueAi({ raw: '{"answer":"unterminated', stop_reason: "max_tokens" });
    const { GeneratedCVSchema } = await import("@/lib/schemas");
    const err = await llm.callStructured({ system: "S", user: "U", schema: GeneratedCVSchema }).catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 502 });
    expect((err as Error).message).toMatch(/cut off/);
  });

  it("gives structured calls the 32k output budget, matching streaming", async () => {
    queueAi({ parsed: { answer: "x" } });
    await llm.callStructured({ system: "S", user: "U", schema: z.object({ answer: z.string() }) });
    expect(aiCalls.at(-1)?.params.max_tokens).toBe(32000);
  });
});

describe("SDK failures while reading a reply", () => {
  it("shows a plain message, not the SDK's internal parse error", async () => {
    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    queueAi({ error: new Anthropic.AnthropicError("Failed to parse structured output: SyntaxError: Unterminated string in JSON at position 8043") });
    const { GeneratedCVSchema } = await import("@/lib/schemas");
    const err = await llm.callStructured({ system: "S", user: "U", schema: GeneratedCVSchema }).catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 502 });
    expect((err as Error).message).toMatch(/couldn't be read/);
    expect((err as Error).message).not.toMatch(/Unterminated|Failed to parse/);
  });
});
