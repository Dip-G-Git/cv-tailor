import type { CandidateProfile, JDProfile, ScoreReport, TailoredCV } from "@/lib/schemas";

/** A candidate with two roles: a current one with a client, and an older one without. */
export function makeProfile(overrides: Partial<CandidateProfile> = {}): CandidateProfile {
  return {
    personal: {
      name: "Asha Rao",
      email: "asha@example.com",
      phone: "+91 555 0100",
      linkedin: "linkedin.com/in/asha",
      location: "Bengaluru",
    },
    totalExperienceYears: 6,
    headlineTitle: "Senior Frontend Engineer",
    skills: [{ name: "React" }, { name: "TypeScript" }, { name: "Node.js" }, { name: "Cobol" }],
    otherSkills: ["Mentoring"],
    experience: [
      {
        company: "Acme Bank",
        client: "HSBC",
        jobTitle: "Senior Engineer",
        domain: "banking",
        location: "Pune",
        startDate: "Jan 2022",
        endDate: "Present",
        originalBullets: ["Built a payments dashboard in React", "Led the move of forms to TypeScript"],
      },
      {
        company: "Globex",
        jobTitle: "Engineer",
        domain: "retail",
        startDate: "Jun 2019",
        endDate: "Dec 2021",
        originalBullets: ["Maintained COBOL batch jobs", "Built the checkout UI"],
      },
    ],
    education: [{ degree: "B.Tech Computer Science", institution: "NIT Trichy", year: "2018" }],
    certifications: [{ name: "AWS Cloud Practitioner", issuer: "AWS", year: "2021" }],
    ...overrides,
  };
}

/** A job description whose must-have, nice-to-have and keyword terms are easy to predict. */
export function makeJd(overrides: Partial<JDProfile> = {}): JDProfile {
  return {
    jobTitle: "Frontend Engineer",
    company: "Initech",
    mustHaveSkills: ["React", "TypeScript"],
    niceToHaveSkills: ["GraphQL"],
    responsibilities: ["Build accessible user interfaces"],
    domain: "fintech",
    seniority: "senior",
    keywords: ["design systems"],
    ...overrides,
  };
}

export const JD_RAW = `Frontend Engineer at Initech. Must have React and TypeScript.
Nice to have GraphQL. You will build accessible user interfaces.`;

/**
 * A tailored CV that passes validateCv for makeProfile(): two roles in profile order,
 * exactly two quantified bullets (each with a metricMethod), and no other numbers.
 */
export function makeCv(overrides: Partial<TailoredCV> = {}): TailoredCV {
  return {
    header: makeProfile().personal,
    headline: "Frontend Engineer with React and TypeScript",
    summary: "Frontend engineer who builds accessible banking interfaces in React and TypeScript.",
    skills: [{ category: "Languages", items: ["TypeScript", "React", "Node.js"] }],
    experience: [
      {
        company: "Acme Bank",
        client: "HSBC",
        jobTitle: "Senior Engineer",
        location: "Pune",
        startDate: "Jan 2022",
        endDate: "Present",
        bullets: [
          {
            text: "Reduced payment dashboard load time by 38% (measured via Lighthouse p95) by lazy loading React panels",
            isQuantified: true,
            metricMethod: "Lighthouse p95 before and after release",
            source: "ai_suggested",
          },
          {
            text: "Designed a reusable form system in TypeScript shared across three product teams",
            isQuantified: false,
            source: "ai_suggested",
          },
        ],
      },
      {
        company: "Globex",
        jobTitle: "Engineer",
        startDate: "Jun 2019",
        endDate: "Dec 2021",
        bullets: [
          {
            text: "Cut manual checkout effort by 30% (tracked via Jira cycle-time reports) by automating batch jobs",
            isQuantified: true,
            metricMethod: "Jira cycle-time reports over three months",
            source: "ai_suggested",
          },
          {
            text: "Built the checkout UI with accessible keyboard navigation",
            isQuantified: false,
            source: "ai_suggested",
          },
        ],
      },
    ],
    education: [{ degree: "B.Tech Computer Science", institution: "NIT Trichy", year: "2018" }],
    certifications: [{ name: "AWS Cloud Practitioner", issuer: "AWS", year: "2021" }],
    atsKeywordCoverage: { matched: [], missing: [] },
    ...overrides,
  };
}

/** A score report shaped like buildRuleScore's output, for component tests. */
export function makeReport(overrides: Partial<ScoreReport> = {}): ScoreReport {
  return {
    overall: 72,
    jdMatch: 50,
    jdMatched: ["React", "TypeScript"],
    jdMissing: ["GraphQL", "design systems"],
    verdict: "CV score 72/100. JD match 50%. 9 of 14 checks pass.",
    categories: [
      { name: "ATS keywords", score: 60, note: "Needs work: all must-have skills appear" },
      { name: "Skills fit", score: 80, note: "All checks pass" },
    ],
    gaps: [
      { requirement: "React", status: "met", evidence: "Found in CV", suggestion: "Already covered." },
      {
        requirement: "GraphQL",
        status: "missing",
        evidence: "Not found",
        suggestion: "Add only if you have this experience. Otherwise leave it out.",
      },
    ],
    topFixes: ["Complete contact details: Missing: linkedin"],
    checks: [],
    ...overrides,
  } as ScoreReport;
}
