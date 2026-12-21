import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

/**
 * Two models: parsing (extracting fields from a CV or JD) is simple, so it uses a cheap model;
 * writing (generate, refine, suggest) is where quality shows. Each can be set by env var.
 * ANTHROPIC_MODEL is the fallback for both when the specific variable is not set.
 */
export const PARSE_MODEL = process.env.ANTHROPIC_PARSE_MODEL || process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
export const WRITE_MODEL = process.env.ANTHROPIC_WRITE_MODEL || process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
/** Free-tier users run every AI call on this model. */
export const FREE_MODEL = process.env.ANTHROPIC_FREE_MODEL || "claude-haiku-5-5";

export function modelsForPlan(plan: "free" | "paid"): { parse: string; write: string } {
  return plan === "free" ? { parse: FREE_MODEL, write: FREE_MODEL } : { parse: PARSE_MODEL, write: WRITE_MODEL };
}

const client = new Anthropic();

/**
 * Output budget per call. Structured replies (a whole CV, or a refine with its CV and
 * documents) can be long, and the 16k limit cut some of them off. Matches the streaming default.
 */
export const MAX_OUTPUT_TOKENS = 32000;

export class LlmError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

type UserContent = string | Anthropic.ContentBlockParam[];

function toLlmError(err: unknown): unknown {
  if (err instanceof Anthropic.AuthenticationError) {
    return new LlmError("Invalid or missing ANTHROPIC_API_KEY. Check .env.local.", 500);
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new LlmError("The AI service is rate-limited. Please wait a minute and retry.", 429);
  }
  if (err instanceof Anthropic.APIError) {
    return new LlmError(`AI service error (${err.status ?? "network"}): ${err.message}`);
  }
  // Any other SDK failure while reading a reply (for example, a reply that is not valid JSON)
  // has an internal message. Log it and show the user a plain one.
  if (err instanceof Anthropic.AnthropicError) {
    console.error("[llm] could not read the AI reply:", err.message);
    return new LlmError("The AI's reply couldn't be read. Try again.", 502);
  }
  if (err instanceof Error && /authentication method/i.test(err.message)) {
    return new LlmError("ANTHROPIC_API_KEY is not set. Add it to .env.local and restart the server.", 500);
  }
  return err;
}

function checkStopReason(stopReason: Anthropic.Message["stop_reason"]) {
  if (stopReason === "refusal") {
    throw new LlmError("The AI declined this request. Try rephrasing your input.", 422);
  }
  if (stopReason === "max_tokens") {
    throw new LlmError("The AI response was cut off (too long). Try asking for less at once.", 502);
  }
}

/** One streamed call; returns the reply's text. Checks stop_reason so a cut-off reply is reported as such. */
async function streamText(params: Parameters<typeof client.messages.stream>[0]): Promise<string> {
  const stream = client.messages.stream(params);
  let message;
  try {
    message = await stream.finalMessage();
  } catch (err) {
    // A reply cut off at max_tokens can fail inside the SDK before stop_reason is returned.
    // The partial message still carries it.
    if (stream.currentMessage?.stop_reason === "max_tokens") {
      throw new LlmError("The AI response was cut off (too long). Try asking for less at once.", 502);
    }
    throw toLlmError(err);
  }
  checkStopReason(message.stop_reason);
  return message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
}

function requestParams<T extends z.ZodType>(opts: { system: string; user: UserContent; schema: T; maxTokens?: number; model?: string }) {
  return {
    model: opts.model ?? WRITE_MODEL,
    max_tokens: opts.maxTokens ?? MAX_OUTPUT_TOKENS,
    // The system prompt is identical across requests, so cache it.
    system: [{ type: "text" as const, text: opts.system, cache_control: { type: "ephemeral" as const } }],
    messages: [{ role: "user" as const, content: opts.user }],
    output_config: { format: zodOutputFormat(opts.schema), effort: "medium" as const },
  };
}

/** One Claude call whose response is validated against `schema`. */
export async function callStructured<T extends z.ZodType>(opts: {
  system: string;
  user: UserContent;
  schema: T;
  maxTokens?: number;
  model?: string;
}): Promise<z.infer<T>> {
  const text = await streamText(requestParams(opts));
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new LlmError("The AI returned output that didn't match the expected format.", 502);
  }
  const parsed = opts.schema.safeParse(json);
  if (!parsed.success) {
    throw new LlmError("The AI returned output that didn't match the expected format.", 502);
  }
  return parsed.data as z.infer<T>;
}

/** Finds the JSON object in a model's text reply, allowing a code fence or stray prose around it. */
function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("no JSON object");
  return JSON.parse(text.slice(start, end + 1));
}

/**
 * For schemas too large for the API's strict structured-output grammar ("compiled grammar
 * is too large"). The schema goes in the prompt as JSON Schema, the reply is plain text,
 * and it is validated with zod. A failed check gets one retry, with the problem described.
 */
export async function callJson<T extends z.ZodType>(opts: {
  system: string;
  user: UserContent;
  schema: T;
  maxTokens?: number;
  model?: string;
}): Promise<z.infer<T>> {
  const jsonSchema = JSON.stringify(zodOutputFormat(opts.schema).schema);
  const system = `${opts.system}\n\nReply with one JSON object and nothing else: no prose, no code fence. It must match this JSON Schema:\n${jsonSchema}`;
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: opts.user }];
  let lastProblem = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) {
      messages.push({ role: "user", content: `That reply did not match the schema: ${lastProblem}. Reply with the corrected JSON object only.` });
    }
    const text = await streamText({
      model: opts.model ?? WRITE_MODEL,
      max_tokens: opts.maxTokens ?? MAX_OUTPUT_TOKENS,
      system: [{ type: "text" as const, text: system, cache_control: { type: "ephemeral" as const } }],
      messages,
    });
    messages.push({ role: "assistant", content: text });
    let json: unknown;
    try {
      json = extractJson(text);
    } catch {
      lastProblem = "it was not a JSON object";
      continue;
    }
    const parsed = opts.schema.safeParse(json);
    if (parsed.success) return parsed.data as z.infer<T>;
    lastProblem = parsed.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("; ");
  }
  throw new LlmError("The AI returned output that didn't match the expected format.", 502);
}

/**
 * Streaming version of callStructured: `onText` receives the raw JSON
 * generated so far (for showing a field while it's being written), and the
 * validated object is returned at the end.
 */
export async function streamStructured<T extends z.ZodType>(opts: {
  system: string;
  user: UserContent;
  schema: T;
  maxTokens?: number;
  model?: string;
  signal?: AbortSignal;
  onText: (jsonSoFar: string) => void;
}): Promise<z.infer<T>> {
  let message;
  try {
    const stream = client.messages.stream(requestParams({ ...opts, maxTokens: opts.maxTokens ?? MAX_OUTPUT_TOKENS }), {
      signal: opts.signal,
    });
    let buffer = "";
    stream.on("text", (delta) => {
      buffer += delta;
      opts.onText(buffer);
    });
    message = await stream.finalMessage();
  } catch (err) {
    throw toLlmError(err);
  }
  checkStopReason(message.stop_reason);

  const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new LlmError("The AI returned output that wasn't valid JSON.", 502);
  }
  const parsed = opts.schema.safeParse(json);
  if (!parsed.success) {
    throw new LlmError("The AI returned output that didn't match the expected format.", 502);
  }
  return parsed.data as z.infer<T>;
}
