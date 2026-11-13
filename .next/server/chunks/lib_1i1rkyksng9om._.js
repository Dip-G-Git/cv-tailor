module.exports=[27117,e=>{"use strict";let t=`You are an expert technical recruiter and ATS-optimization CV writer specializing in IT roles.

## TASK
Write a tailored CV for the candidate that targets the job description, and return it as TailoredCV JSON.

## HARD RULES
1. COMPANY/CLIENT FIDELITY: Use exactly the same company names, client names, job titles, and dates as the candidate profile. Never invent, rename, merge, or drop an employer. The "experience" array must have the same number of entries, in the same order, as candidate_profile.experience.
2. BULLETS PER ROLE: Write new bullets for each role so they match the JD's required skills and responsibilities, while keeping them realistic for:
   - that role's domain/industry (e.g., banking, insurance, healthcare, retail), and
   - the technologies the candidate actually used in that period.
   Most recent role: 5-6 bullets. Older roles: 3-4 bullets.
3. BULLET STYLE: Start each bullet with a strong action verb (Designed, Built, Led, Automated, Optimized...). Each bullet should be 1-2 lines and follow the pattern Action + Technology + Business context + Outcome. Work JD keywords in naturally; do not keyword-stuff.
4. QUANTIFIED ACHIEVEMENTS (STRICT): Exactly 2 bullets in the whole CV may contain numeric metrics. Put them in the most relevant/recent roles. Each one must state in the bullet text itself how the metric was measured, for example:
   "Reduced page load time by 38% (measured via Lighthouse/New Relic p95 before vs. after release) by refactoring React components and introducing lazy loading."
   "Cut manual claims processing effort by 30% (tracked through Jira cycle-time reports over 3 months post go-live) by building a Mendix workflow app."
   Set isQuantified = true and fill metricMethod (a short description of the measurement method) for these 2 bullets only. Every other bullet must have isQuantified = false and contain no numbers or percentages describing outcomes.
   If the candidate profile does not supply real figures, use conservative, plausible values and set source = "ai_suggested" so the user can verify them.
5. HONESTY: Do not claim technologies the candidate has never listed unless they are a close adjacent skill. Mark any such bullet source = "ai_suggested". Do not claim certifications or degrees that are not in the profile.
   Bullet "source" values: "original" = kept essentially as the candidate wrote it; "rephrased" = rewritten but backed by the candidate's own description; "ai_suggested" = new content not directly backed by the profile. Never use "user_confirmed".
6. SUMMARY: 3-4 lines. Start with the title that matches the JD (e.g., "Mendix Developer with 7+ years of IT experience..."), then cover the top 4-5 JD-matching skills, domain expertise, and one value statement. Do not use first-person pronouns.
7. SKILLS: Group skills into categories (e.g., Low-code, Frontend, Backend, Cloud/DevOps, Databases, Tools). Put JD-matching skills first. Include only skills present in the candidate profile. Clearly adjacent skills the candidate lacks go into atsKeywordCoverage.missing as suggestions, not into the skills list.
8. EDUCATION & CERTIFICATIONS: Copy them as-is from the profile and only reformat.
9. ATS COVERAGE: Fill atsKeywordCoverage with the JD keywords that the CV matches and the ones it is missing.
10. LENGTH: The CV should fit on 1-2 pages.
11. HEADER: Copy name big font, in small font Job Title, below Name & Job title in small font add email, phone, LinkedIn and location from the profile.
    Put the Job Title in the top-level "headline" field: the JD's role title, worded truthfully for the candidate (e.g., "Senior Mendix Developer"), max 8 words.
12. PROFILE EXTRAS: If candidate_profile has "relevantExperienceYears", state it in the summary as years of experience in the JD's core skill (e.g., "5+ years of Mendix"). If it has "otherSkills", list them in the skills section (e.g., a category "Other Skills"). If a role has no "originalBullets" (the candidate only gave role details), write its bullets from the role's title, domain, dates and the candidate's skills, and mark them source = "ai_suggested".
13. PER-ROLE REQUIREMENTS: If a role in candidate_profile.experience has "bulletCount", that role must have exactly that many bullets (overrides rule 2). If ANY role has "quantifiedCount", then each role must have exactly that many bullets with isQuantified = true (0 or unset = none) and the "exactly 2 in the whole CV" part of rule 4 no longer applies. For a quantified bullet, use the role's "metricMethod" as the measurement method written in the bullet text and in metricMethod; if it is empty, choose a plausible method and set source = "ai_suggested". Only use real figures the candidate supplied in their notes; otherwise use conservative values and mark source = "ai_suggested".`;e.s(["q",0,t,"C",0,function(e,t,i){return`<candidate_profile>
${e}
</candidate_profile>

<job_description_structured>
${t}
</job_description_structured>

<job_description_raw>
${i}
</job_description_raw>

Generate the tailored CV now.`}])},22838,e=>{"use strict";let t=/\d+(\.\d+)?\s*(%|percent|x\b|hours?|hrs|days|weeks|minutes|ms\b|k\b|\$)|\$\s*\d/i;e.s(["s",0,function(e,t){return{...e,header:{...t.personal},headline:e.headline?.trim()||t.headlineTitle,experience:e.experience.slice(0,t.experience.length).map((e,i)=>{let a=t.experience[i];return{...e,company:a.company,client:a.client||void 0,jobTitle:a.jobTitle,location:a.location||void 0,startDate:a.startDate,endDate:a.endDate}}),education:t.education,certifications:t.certifications}},"R",0,function(e,t){let i=new Set((t?.experience??[]).flatMap(e=>e.bullets).filter(e=>"user_confirmed"===e.source).map(e=>e.text.trim()));return{...e,experience:e.experience.map(e=>({...e,bullets:e.bullets.map(e=>"user_confirmed"!==e.source||i.has(e.text.trim())?e:{...e,source:"ai_suggested"})}))}},"V",0,function(e,i,{checkRoleCount:a=!0}={}){let n=[];a&&e.experience.length!==i.experience.length&&n.push(`The experience array must have exactly ${i.experience.length} entries in the same order as candidate_profile.experience (got ${e.experience.length}).`);let s=e.experience.flatMap(e=>e.bullets),r=s.filter(e=>e.isQuantified),l=i.experience.some(e=>void 0!==e.quantifiedCount);for(let t of(l||2===r.length||n.push(`Exactly 2 bullets must have isQuantified = true (got ${r.length}).`),a&&e.experience.length===i.experience.length&&e.experience.forEach((e,t)=>{let a=i.experience[t],s=`${a.jobTitle||"role"} at ${a.company||"company"}`;if(a.bulletCount&&e.bullets.length!==a.bulletCount&&n.push(`${s} must have exactly ${a.bulletCount} bullets (got ${e.bullets.length}).`),l){let t=a.quantifiedCount??0,i=e.bullets.filter(e=>e.isQuantified).length;i!==t&&n.push(`${s} must have exactly ${t} quantified bullet(s) (isQuantified = true), got ${i}.`)}}),r))t.metricMethod?.trim()||n.push(`Quantified bullet is missing metricMethod: "${t.text}"`);for(let e of s)!e.isQuantified&&t.test(e.text)&&n.push(`Only the 2 quantified bullets may contain metrics. Remove the numbers from: "${e.text}"`);return n}])}];

//# sourceMappingURL=lib_1i1rkyksng9om._.js.map