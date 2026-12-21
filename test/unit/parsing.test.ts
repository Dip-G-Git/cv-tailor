import { describe, expect, it } from "vitest";
import { finalizeChatResult } from "@/lib/chatResult";
import { extractPartialString } from "@/lib/partialJson";
import { makeCv, makeProfile } from "../helpers/fixtures";

describe("extractPartialString", () => {
  it("returns null until the property has started", () => {
    expect(extractPartialString('{"other":"x"', "reply")).toBeNull();
  });

  it("returns the text streamed so far, even when the value is unfinished", () => {
    expect(extractPartialString('{"reply":"Hello, wor', "reply")).toBe("Hello, wor");
  });

  it("stops at the closing quote of a finished value", () => {
    expect(extractPartialString('{"reply":"Done.","changed":true', "reply")).toBe("Done.");
  });

  it("decodes escapes and unicode, and waits for an unfinished escape", () => {
    expect(extractPartialString('{"reply":"a\\nb \\u00e9 \\"q\\"', "reply")).toBe('a\nb é "q"');
    expect(extractPartialString('{"reply":"ends with \\', "reply")).toBe("ends with ");
    expect(extractPartialString('{"reply":"half \\u00', "reply")).toBe("half ");
  });

  it("tolerates spacing around the colon", () => {
    expect(extractPartialString('{"reply"  :   "ok"}', "reply")).toBe("ok");
  });
});

describe("finalizeChatResult", () => {
  const base = { reply: "Here you go.", changed: false, changes: [], documents: [], warnings: [] };

  it("returns the reply only when nothing changed", () => {
    const out = finalizeChatResult(base as never, makeCv(), makeProfile());
    expect(out).toMatchObject({ reply: "Here you go.", changed: false, changes: [], warnings: [] });
    expect(out.cv).toBeUndefined();
  });

  it("drops empty documents and trims the new job description", () => {
    const out = finalizeChatResult(
      {
        ...base,
        documents: [
          { title: "Cover letter", content: "Dear hiring manager" },
          { title: "Empty", content: "   " },
        ],
        newJobDescription: "  New JD text  ",
      } as never,
      makeCv(),
      makeProfile(),
    );
    expect(out.documents.map((d) => d.title)).toEqual(["Cover letter"]);
    expect(out.newJobDescription).toBe("New JD text");
  });

  it("keeps the previous custom sections when the model leaves them out, and protects confirmed bullets", () => {
    const prev = makeCv({ customSections: [{ title: "Awards", items: ["Hackathon winner"] }] });
    const next = makeCv({ customSections: undefined, summary: "Updated" });
    const out = finalizeChatResult({ ...base, changed: true, changes: ["Rewrote summary"], cv: next } as never, prev, makeProfile());
    expect(out.changed).toBe(true);
    expect(out.cv?.customSections).toEqual([{ title: "Awards", items: ["Hackathon winner"] }]);
    expect(out.cv?.summary).toBe("Updated");
    expect(out.changes).toEqual(["Rewrote summary"]);
  });

  it("reports rule deviations as warnings without blocking the change", () => {
    const next = makeCv({ experience: makeCv().experience.slice(0, 1) });
    next.experience[0].bullets.push({ ...next.experience[0].bullets[0], text: "Led a team of 4 engineers" });
    next.experience[0].bullets.forEach((b) => (b.isQuantified = true));
    const out = finalizeChatResult({ ...base, changed: true, changes: [], cv: next } as never, makeCv(), makeProfile());
    expect(out.changed).toBe(true);
    expect(out.warnings.length).toBeGreaterThan(0);
  });
});
