import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { aiCalls, installAiMock, queueAi, resetAi, userText } from "../helpers/anthropic";

type LlmModule = typeof import("@/lib/llm");
let llm: LlmModule;

const Schema = z.object({ reply: z.string(), changed: z.boolean() });

beforeAll(async () => {
  vi.resetModules();
  llm = await import("@/lib/llm");
  await installAiMock();
});

beforeEach(() => resetAi());

describe("callJson", () => {
  it("asks for plain JSON with the schema in the prompt, and returns the parsed object", async () => {
    queueAi({ raw: '{"reply":"done","changed":true}' });
    const out = await llm.callJson({ system: "SYS", user: "make it shorter", schema: Schema });
    expect(out).toEqual({ reply: "done", changed: true });

    const call = aiCalls[0];
    expect(call.method).toBe("stream");
    expect(call.params.output_config).toBeUndefined();
    expect(JSON.stringify(call.params.system)).toContain("JSON Schema");
    expect(userText(call)).toContain("make it shorter");
  });

  it("accepts JSON wrapped in a code fence or prose", async () => {
    queueAi({ raw: 'Here you go:\n```json\n{"reply":"ok","changed":false}\n```' });
    expect(await llm.callJson({ system: "SYS", user: "x", schema: Schema })).toEqual({ reply: "ok", changed: false });
  });

  it("retries once with the problem when the first reply does not match, then succeeds", async () => {
    queueAi({ raw: '{"reply":"done"}' }, { raw: '{"reply":"done","changed":true}' });
    const out = await llm.callJson({ system: "SYS", user: "x", schema: Schema });
    expect(out.changed).toBe(true);
    expect(aiCalls).toHaveLength(2);
    const retryText = JSON.stringify(aiCalls[1].params.messages);
    expect(retryText).toContain("changed");
  });

  it("throws a 502 LlmError when both attempts fail validation", async () => {
    queueAi({ raw: "not json" }, { raw: '{"reply":1}' });
    await expect(llm.callJson({ system: "SYS", user: "x", schema: Schema })).rejects.toMatchObject({ status: 502 });
    expect(aiCalls).toHaveLength(2);
  });
});
