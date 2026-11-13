module.exports=[54799,(e,r,t)=>{r.exports=e.x("crypto",()=>require("crypto"))},43551,e=>{e.v(r=>Promise.all(["server/chunks/[externals]_jsdom_1t0i-sfnben1u._.js"].map(r=>e.l(r))).then(()=>r(59664)))},18622,(e,r,t)=>{r.exports=e.x("next/dist/compiled/next-server/app-page-turbo.runtime.prod.js",()=>require("next/dist/compiled/next-server/app-page-turbo.runtime.prod.js"))},34270,(e,r,t)=>{r.exports=e.x("next/dist/server/app-render/module-loading/track-module-loading.external.js",()=>require("next/dist/server/app-render/module-loading/track-module-loading.external.js"))},56704,(e,r,t)=>{r.exports=e.x("next/dist/server/app-render/work-async-storage.external.js",()=>require("next/dist/server/app-render/work-async-storage.external.js"))},32319,(e,r,t)=>{r.exports=e.x("next/dist/server/app-render/work-unit-async-storage.external.js",()=>require("next/dist/server/app-render/work-unit-async-storage.external.js"))},59043,(e,r,t)=>{r.exports=e.x("next/dist/server/runtime-reacts.external.js",()=>require("next/dist/server/runtime-reacts.external.js"))},93695,(e,r,t)=>{r.exports=e.x("next/dist/shared/lib/no-fallback-error.external.js",()=>require("next/dist/shared/lib/no-fallback-error.external.js"))},81111,(e,r,t)=>{r.exports=e.x("node:stream",()=>require("node:stream"))},14747,(e,r,t)=>{r.exports=e.x("path",()=>require("path"))},9319,e=>{"use strict";let r=`You extract structured data from a candidate's CV text.

Rules:
- Copy facts exactly as written: names, company names, client names, job titles, dates, degrees, certifications. Do not invent anything.
- If a role lists both an employer and a client (e.g., "Infosys - Client: Allianz"), put the employer in "company" and the client in "client".
- "domain" is the industry of the role (e.g., Banking, Insurance, Healthcare, Retail). Infer it from the client/company or project description; use "" if unclear.
- "originalBullets" are the candidate's own experience bullet points/sentences for that role, copied verbatim.
- Dates as written (e.g., "Jan 2020", "2019"); use "Present" for current roles.
- "totalExperienceYears": use the number stated in the CV, otherwise estimate from the dates.
- "headlineTitle": the candidate's current/primary title.
- skills: every technology/tool mentioned; "years" only if the CV states it.
- Missing contact fields: use "".
- Keep experience in the order it appears in the CV (usually most recent first).`,t=`You extract a structured profile from a job description.

Rules:
- mustHaveSkills: skills/technologies explicitly required.
- niceToHaveSkills: skills described as preferred, a plus, or good to have.
- responsibilities: the main duties, one short phrase each.
- keywords: the ATS keywords a recruiter would search for (technologies, methodologies, certifications, domain terms), deduplicated.
- domain: the industry; seniority: e.g. Junior, Mid, Senior, Lead.
- Use "" for anything not stated.`;e.s(["O",0,r,"I",0,t])},79955,e=>{e.v(r=>Promise.all(["server/chunks/[root-of-the-server]__0qtvo986u_g-x._.js"].map(r=>e.l(r))).then(()=>r(35611)))},46735,e=>{e.v(r=>Promise.all(["server/chunks/[externals]__0nfm79mx81q74._.js","server/chunks/[root-of-the-server]__0mhe-hhflnr7o._.js"].map(r=>e.l(r))).then(()=>r(83085)))},34248,e=>{e.v(r=>Promise.all(["server/chunks/node_modules_@mozilla_readability_09gb-ah38um8e._.js"].map(r=>e.l(r))).then(()=>r(31010)))}];

//# sourceMappingURL=%5Broot-of-the-server%5D__0yoh2orj8itfj._.js.map