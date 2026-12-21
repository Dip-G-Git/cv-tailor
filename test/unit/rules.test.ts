import { describe, expect, it } from "vitest";
import {
  applyProfileFacts,
  enforceFidelity,
  protectConfirmations,
  syncProfileFromCv,
  validateCv,
} from "@/lib/rules";
import { makeCv, makeProfile } from "../helpers/fixtures";

describe("validateCv", () => {
  it("accepts a CV that follows the rules", () => {
    expect(validateCv(makeCv(), makeProfile())).toEqual([]);
  });

  it("requires the same number of roles as the profile", () => {
    const cv = makeCv({ experience: makeCv().experience.slice(0, 1) });
    expect(validateCv(cv, makeProfile())).toContain(
      "The experience array must have exactly 2 entries in the same order as candidate_profile.experience (got 1).",
    );
  });

  it("allows at most two quantified bullets per role by default", () => {
    const cv = makeCv();
    expect(validateCv(cv, makeProfile())).toEqual([]);
    cv.experience[1].bullets.push({ ...cv.experience[1].bullets[0], text: "Led a team of 4 engineers" });
    cv.experience[1].bullets.forEach((b) => (b.isQuantified = true));
    expect(validateCv(cv, makeProfile()).some((e) => e.includes("The limit is 2 per role"))).toBe(true);
  });

  it("requires a metricMethod on every quantified bullet", () => {
    const cv = makeCv();
    cv.experience[0].bullets[0].metricMethod = "  ";
    const errors = validateCv(cv, makeProfile());
    expect(errors.some((e) => e.startsWith("Quantified bullet is missing metricMethod"))).toBe(true);
  });

  it("rejects numbers in bullets that are not quantified", () => {
    const cv = makeCv();
    cv.experience[0].bullets[1].text = "Cut support tickets by 20% across the team";
    expect(validateCv(cv, makeProfile()).some((e) => e.includes("Only quantified bullets may contain metrics"))).toBe(true);
  });

  it("checks per-role bullet counts when the profile sets them", () => {
    const profile = makeProfile();
    profile.experience[0].bulletCount = 3;
    expect(validateCv(makeCv(), profile)).toContain("Senior Engineer at Acme Bank must have exactly 3 bullets (got 2).");
  });

  it("uses per-role quantified counts instead of the default of two when the profile sets them", () => {
    const profile = makeProfile();
    profile.experience[0].quantifiedCount = 1;
    profile.experience[1].quantifiedCount = 1;
    expect(validateCv(makeCv(), profile)).toEqual([]);

    profile.experience[1].quantifiedCount = 0;
    expect(validateCv(makeCv(), profile)).toContain("Engineer at Globex must have exactly 0 quantified bullet(s) (isQuantified = true), got 1.");
  });

  it("skips the role-count checks when asked to", () => {
    const cv = makeCv({ experience: makeCv().experience.slice(0, 1) });
    cv.experience[0].bullets[1].isQuantified = true;
    cv.experience[0].bullets[1].metricMethod = "Team survey";
    expect(validateCv(cv, makeProfile(), { checkRoleCount: false })).toEqual([]);
  });
});

describe("enforceFidelity", () => {
  it("restores employer names, titles and dates from the profile", () => {
    const cv = makeCv();
    cv.experience[0] = { ...cv.experience[0], company: "Acme Bank Pvt Ltd", endDate: "2025", jobTitle: "Lead" };
    const fixed = enforceFidelity(cv, makeProfile());
    expect(fixed.experience[0]).toMatchObject({
      company: "Acme Bank",
      jobTitle: "Senior Engineer",
      startDate: "Jan 2022",
      endDate: "Present",
      client: "HSBC",
    });
  });

  it("keeps the model's bullets but drops roles beyond the profile's count", () => {
    const cv = makeCv();
    cv.experience.push({ ...cv.experience[0], company: "Invented Co" });
    const fixed = enforceFidelity(cv, makeProfile());
    expect(fixed.experience).toHaveLength(2);
    expect(fixed.experience[0].bullets).toEqual(cv.experience[0].bullets);
  });

  it("uses the profile's header, education and certifications, and clears a missing client", () => {
    const profile = makeProfile();
    const cv = makeCv({ education: [], certifications: [], header: { ...profile.personal, name: "Someone Else" } });
    const fixed = enforceFidelity(cv, profile);
    expect(fixed.header.name).toBe("Asha Rao");
    expect(fixed.education).toEqual(profile.education);
    expect(fixed.certifications).toEqual(profile.certifications);
    expect(fixed.experience[1].client).toBeUndefined();
  });

  it("falls back to the profile headline when the model leaves it blank", () => {
    const fixed = enforceFidelity(makeCv({ headline: "   " }), makeProfile());
    expect(fixed.headline).toBe("Senior Frontend Engineer");
  });
});

describe("protectConfirmations", () => {
  it("lets the model keep a bullet the user confirmed earlier", () => {
    const prev = makeCv();
    prev.experience[0].bullets[1] = { ...prev.experience[0].bullets[1], source: "user_confirmed" };
    const next = makeCv();
    next.experience[0].bullets[1] = { ...next.experience[0].bullets[1], source: "user_confirmed" };
    const result = protectConfirmations(next, prev);
    expect(result.experience[0].bullets[1].source).toBe("user_confirmed");
  });

  it("downgrades a new bullet the model marked as user-confirmed to ai_suggested", () => {
    const next = makeCv();
    next.experience[0].bullets[1] = { ...next.experience[0].bullets[1], source: "user_confirmed" };
    const result = protectConfirmations(next, null);
    expect(result.experience[0].bullets[1].source).toBe("ai_suggested");
  });
});

describe("syncProfileFromCv", () => {
  it("adds skills from the CV that the profile does not have, ignoring case-insensitive duplicates", () => {
    const cv = makeCv({ skills: [{ category: "Tools", items: ["react", "Docker", "docker", "Kubernetes"] }] });
    const synced = syncProfileFromCv(makeProfile(), cv);
    expect(synced.skills.map((s) => s.name)).toEqual(["React", "TypeScript", "Node.js", "Cobol", "Docker", "Kubernetes"]);
  });

  it("matches roles by company and start date, keeping the profile's domain and notes", () => {
    const synced = syncProfileFromCv(makeProfile(), makeCv());
    expect(synced.experience[0]).toMatchObject({ domain: "banking", company: "Acme Bank", client: "HSBC" });
    expect(synced.experience[0].originalBullets).toEqual(makeProfile().experience[0].originalBullets);
  });

  it("gives a role added after generation its CV bullets as the record", () => {
    const cv = makeCv();
    cv.experience.push({
      company: "NewCo",
      jobTitle: "Consultant",
      startDate: "Jan 2024",
      endDate: "Present",
      bullets: [{ text: "Advised on UI architecture", isQuantified: false, source: "ai_suggested" }],
    });
    const synced = syncProfileFromCv(makeProfile(), cv);
    expect(synced.experience).toHaveLength(3);
    expect(synced.experience[2]).toMatchObject({ domain: "", company: "NewCo", originalBullets: ["Advised on UI architecture"] });
  });

  it("copies the CV header, education and certifications back to the profile", () => {
    const cv = makeCv({ header: { ...makeProfile().personal, phone: "+91 999" }, education: [], certifications: [] });
    const synced = syncProfileFromCv(makeProfile(), cv);
    expect(synced.personal.phone).toBe("+91 999");
    expect(synced.education).toEqual([]);
    expect(synced.certifications).toEqual([]);
  });
});

describe("applyProfileFacts", () => {
  it("copies role facts from the profile when the role count still matches", () => {
    const profile = makeProfile();
    profile.experience[0].jobTitle = "Staff Engineer";
    const applied = applyProfileFacts(makeCv(), profile);
    expect(applied.experience[0].jobTitle).toBe("Staff Engineer");
  });

  it("leaves roles alone when a role was added or removed, until the CV is regenerated", () => {
    const profile = makeProfile();
    profile.experience.push({ ...profile.experience[1], company: "Third Co" });
    const cv = makeCv();
    expect(applyProfileFacts(cv, profile).experience).toEqual(cv.experience);
  });
});
