module.exports=[54799,(e,t,r)=>{t.exports=e.x("crypto",()=>require("crypto"))},17979,e=>{e.v(t=>Promise.all(["server/chunks/[externals]_mammoth_02r7j0o54q06c._.js"].map(t=>e.l(t))).then(()=>t(80930)))},18622,(e,t,r)=>{t.exports=e.x("next/dist/compiled/next-server/app-page-turbo.runtime.prod.js",()=>require("next/dist/compiled/next-server/app-page-turbo.runtime.prod.js"))},34270,(e,t,r)=>{t.exports=e.x("next/dist/server/app-render/module-loading/track-module-loading.external.js",()=>require("next/dist/server/app-render/module-loading/track-module-loading.external.js"))},56704,(e,t,r)=>{t.exports=e.x("next/dist/server/app-render/work-async-storage.external.js",()=>require("next/dist/server/app-render/work-async-storage.external.js"))},32319,(e,t,r)=>{t.exports=e.x("next/dist/server/app-render/work-unit-async-storage.external.js",()=>require("next/dist/server/app-render/work-unit-async-storage.external.js"))},59043,(e,t,r)=>{t.exports=e.x("next/dist/server/runtime-reacts.external.js",()=>require("next/dist/server/runtime-reacts.external.js"))},93695,(e,t,r)=>{t.exports=e.x("next/dist/shared/lib/no-fallback-error.external.js",()=>require("next/dist/shared/lib/no-fallback-error.external.js"))},81111,(e,t,r)=>{t.exports=e.x("node:stream",()=>require("node:stream"))},14747,(e,t,r)=>{t.exports=e.x("path",()=>require("path"))},90911,e=>{e.v(t=>Promise.all(["server/chunks/[externals]_unpdf_0jdtwufovcm4g._.js"].map(t=>e.l(t))).then(()=>t(48353)))},64997,e=>{"use strict";var t=e.i(32507);async function r(r){let s=r.name.toLowerCase(),a=Buffer.from(await r.arrayBuffer());if(s.endsWith(".pdf")||"application/pdf"===r.type){let{extractText:r,getDocumentProxy:s}=await (0,t.trackDynamicImport)(e.A(90911)),n=await s(new Uint8Array(a)),{text:i}=await r(n,{mergePages:!0});return i}if(s.endsWith(".docx")){let r=await (0,t.trackDynamicImport)(e.A(17979)),{value:s}=await r.extractRawText({buffer:a});return s}if(s.endsWith(".txt")||s.endsWith(".md")||r.type.startsWith("text/"))return a.toString("utf8");throw Error("Unsupported file type. Please use a PDF, DOCX, TXT or MD file (or an image).")}e.s(["H",0,5242880,"W",0,r])},9319,e=>{"use strict";let t=`You extract structured data from a candidate's CV text.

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
- Keep experience in the order it appears in the CV (usually most recent first).`,r=`You extract a structured profile from a job description.

Rules:
- mustHaveSkills: skills/technologies explicitly required.
- niceToHaveSkills: skills described as preferred, a plus, or good to have.
- responsibilities: the main duties, one short phrase each.
- keywords: the ATS keywords a recruiter would search for (technologies, methodologies, certifications, domain terms), deduplicated.
- domain: the industry; seniority: e.g. Junior, Mid, Senior, Lead.
- Use "" for anything not stated.`;e.s(["O",0,t,"I",0,r])},79955,e=>{e.v(t=>Promise.all(["server/chunks/[root-of-the-server]__0qtvo986u_g-x._.js"].map(t=>e.l(t))).then(()=>t(35611)))},46735,e=>{e.v(t=>Promise.all(["server/chunks/[externals]__0nfm79mx81q74._.js","server/chunks/[root-of-the-server]__0mhe-hhflnr7o._.js"].map(t=>e.l(t))).then(()=>t(83085)))}];

//# sourceMappingURL=%5Broot-of-the-server%5D__1t01le_d4sx0q._.js.map