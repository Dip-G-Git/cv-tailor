/* eslint-disable @typescript-eslint/no-explicit-any -- the helper reads raw SDK request params whose shape varies by call */
import Anthropic from "@anthropic-ai/sdk";
import { vi } from "vitest";

/**
 * Replaces the network calls of the Anthropic SDK. Every AI call goes through messages.stream,
 * since large outputs require streaming. The SDK's error classes stay real, so the app's error
 * mapping is tested as it runs. Each test queues the replies it needs; every call is recorded
 * in `aiCalls`.
 *
 * A reply is `{ parsed }` (sent as JSON text), `{ raw }` (sent as-is) or `{ error }`.
 * `stop_reason` defaults to "end_turn".
 */
export type AiReply =
  | { parsed: unknown; stop_reason?: string }
  | { raw: string; stop_reason?: string }
  | { error: unknown };

export type AiCall = { method: "stream"; params: any };

const queue: AiReply[] = [];
export const aiCalls: AiCall[] = [];

export function queueAi(...replies: AiReply[]) {
  queue.push(...replies);
}

function next(params: unknown): AiReply {
  aiCalls.push({ method: "stream", params: params as never });
  const reply = queue.shift();
  if (!reply) throw new Error("Unexpected AI call: no reply queued.");
  return reply;
}

/** Installs the fake network layer. Call once per test file, after any vi.resetModules(). */
export async function installAiMock() {
  const { Messages } = await import("@anthropic-ai/sdk/resources/messages");

  vi.spyOn(Messages.prototype, "stream").mockImplementation(((params: unknown) => {
    const reply = next(params);
    const listeners: Array<(text: string) => void> = [];
    return {
      on(event: string, fn: (text: string) => void) {
        if (event === "text") listeners.push(fn);
        return this;
      },
      async finalMessage() {
        if ("error" in reply) throw reply.error;
        const text = "raw" in reply ? reply.raw : (JSON.stringify(reply.parsed) ?? "");
        // Send the text in pieces, the way a real stream does.
        const mid = Math.floor(text.length / 2);
        for (const piece of [text.slice(0, mid), text.slice(mid)]) {
          for (const fn of listeners) fn(piece);
        }
        return { content: [{ type: "text", text }], stop_reason: reply.stop_reason ?? "end_turn" };
      },
    };
  }) as never);
}

/** Clears queued replies and recorded calls. Keeps the fake installed. */
export function resetAi() {
  queue.length = 0;
  aiCalls.length = 0;
}

export function rateLimitError() {
  return new Anthropic.RateLimitError(429, undefined, "slow down", new Headers());
}

export function apiError(status: number, message: string) {
  return new Anthropic.APIError(status, undefined, message, new Headers());
}

/** The text of the user message in a recorded call. */
export function userText(call: AiCall): string {
  const content = call.params.messages[0].content;
  return typeof content === "string" ? content : JSON.stringify(content);
}
