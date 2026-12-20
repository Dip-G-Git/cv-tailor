import { describe, expect, it } from "vitest";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import * as S from "@/lib/schemas";
import { LLM_UNION_PARAM_BUDGET, stripLayoutNulls } from "@/lib/schemas";

/**
 * Every schema we send to the Anthropic API as an output format. The API rejects a request
 * with more than 16 union-typed parameters (nullable fields and anyOf/type arrays), so this
 * test counts them and keeps each schema under LLM_UNION_PARAM_BUDGET.
 */
const API_SCHEMAS: Record<string, z.ZodType> = {
  CandidateProfileSchema: S.CandidateProfileSchema,
  JDProfileSchema: S.JDProfileSchema,
  GeneratedCVSchema: S.GeneratedCVSchema,
  RefineLlmOutputSchema: S.RefineLlmOutputSchema,
  TextOptionsSuggestionSchema: S.TextOptionsSuggestionSchema,
  SkillsSuggestionSchema: S.SkillsSuggestionSchema,
  BulletsSuggestionSchema: S.BulletsSuggestionSchema,
};

type JsonNode = {
  type?: unknown;
  anyOf?: JsonNode[];
  allOf?: JsonNode[];
  oneOf?: JsonNode[];
  properties?: Record<string, JsonNode>;
  items?: JsonNode;
  $defs?: Record<string, JsonNode>;
};

/** Returns the path of every property whose schema is a union (anyOf or a type array). */
function unionParams(node: JsonNode, path = "", out: string[] = []): string[] {
  for (const [key, child] of Object.entries(node.properties ?? {})) {
    if (Array.isArray(child.type) || child.anyOf !== undefined) out.push(`${path}.${key}`);
    unionParams(child, `${path}.${key}`, out);
  }
  if (node.items) unionParams(node.items, `${path}[]`, out);
  for (const key of ["anyOf", "allOf", "oneOf"] as const) {
    node[key]?.forEach((s, i) => unionParams(s, `${path}<${key}${i}>`, out));
  }
  for (const [name, def] of Object.entries(node.$defs ?? {})) unionParams(def, `$defs.${name}`, out);
  return out;
}

/**
 * The API also rejects a strict schema whose compiled grammar is "too large". Its size grows
 * with the number of schema nodes (objects, arrays, enums, anyOf). Refine is too big for strict
 * mode, so it is sent through callJson (plain text + zod) and is not in this list.
 */
const STRICT_NODE_BUDGET = 50;
const STRICT_SCHEMAS = Object.keys(API_SCHEMAS).filter((n) => n !== "RefineLlmOutputSchema");

function nodeCount(node: JsonNode): number {
  let n = 1;
  for (const child of Object.values(node.properties ?? {})) n += nodeCount(child);
  if (node.items) n += nodeCount(node.items);
  for (const key of ["anyOf", "allOf", "oneOf"] as const) for (const s of node[key] ?? []) n += nodeCount(s);
  return n;
}

describe("strict grammar size per API schema", () => {
  for (const name of STRICT_SCHEMAS) {
    it(`${name} stays under the strict node budget`, () => {
      const json = zodOutputFormat(API_SCHEMAS[name]).schema as JsonNode;
      expect(nodeCount(json)).toBeLessThanOrEqual(STRICT_NODE_BUDGET);
    });
  }
});

describe("union-typed parameters per API schema", () => {
  for (const [name, schema] of Object.entries(API_SCHEMAS)) {
    it(`${name} stays under the union budget`, () => {
      const json = zodOutputFormat(schema).schema as JsonNode;
      const params = unionParams(json);
      expect(params.length, params.join("\n")).toBeLessThanOrEqual(LLM_UNION_PARAM_BUDGET);
    });
  }
});

describe("stripLayoutNulls", () => {
  const base = {
    reply: "ok",
    changed: true,
    changes: [],
    documents: [],
  } as const;

  function refineOutput(layout: unknown) {
    return {
      ...base,
      cv: { layout },
    } as unknown as Parameters<typeof stripLayoutNulls>[0];
  }

  it("drops nulls and empty section titles, keeping real values", () => {
    const out = stripLayoutNulls(
      refineOutput({
        pageSize: "A4",
        fontSize: null,
        sectionOrder: null,
        hiddenSections: ["certifications"],
        sectionTitles: { summary: "Profile", skills: "", experience: "", education: "", certifications: "" },
      }),
    );
    expect(out.cv?.layout).toEqual({
      pageSize: "A4",
      hiddenSections: ["certifications"],
      sectionTitles: { summary: "Profile" },
    });
  });

  it("returns no layout when the model left every field unset, so the CV keeps its own", () => {
    const out = stripLayoutNulls(
      refineOutput({
        pageSize: null,
        fontSize: null,
        sectionOrder: null,
        sectionTitles: { summary: "", skills: "", experience: "", education: "", certifications: "" },
      }),
    );
    expect(out.cv?.layout).toBeUndefined();
  });
});
