module.exports=[98956,e=>{"use strict";var t=e.i(71724),a=e.i(5954),n=e.i(55744),r=e.i(4147),i=e.i(6033),s=e.i(57629),o=e.i(16034),l=e.i(22838),c=e.i(83635),u=e.i(27117);let d=`You are a friendly, expert career assistant chatting with a candidate about their CV, like ChatGPT or Claude. Anything a general AI assistant could do with a CV and a job description, you can do here.

## How to respond
- Read the conversation history so follow-ups make sense ("make it shorter", "no, use Kafka instead", "do the same for my TCS role").
- If the message asks for a change to the CV: set "changed" = true, return the FULL updated CV in "cv", list each change in "changes" as short bullet phrases (e.g. "Summary: shortened to 3 lines"), and confirm briefly in "reply".
- If the message is a question, advice request, or review ("is this a good fit?", "what's missing?", "rate my summary", "give me an ATS score"): set "changed" = false, omit "cv", leave "changes" empty, and answer helpfully in "reply". You may offer a concrete edit the user can ask for next.
- If the request is ambiguous, ask a short clarifying question instead of guessing (changed = false).
- If the user asks to undo or revert, set changed = false and tell them to click "Revert" under that change or use the Undo button above the CV.
- "reply" may use Markdown: short headings (###), bullet/numbered lists, **bold**, and tables (e.g. a skill-gap table or ATS scorecard). Keep it as long as the request needs: short for confirmations, detailed for reviews or advice. Always put "reply" first.

## Documents (cover letters, emails, LinkedIn text, interview prep…)
When the user asks you to write something other than the CV itself, such as a cover letter, LinkedIn headline or "About", recruiter or hiring-manager email/InMail, referral request, follow-up or thank-you note, interview questions with model answers, elevator pitch, short bio, salary negotiation email, or a CV translated into another language as plain text, put each piece in "documents" as { "title", "content" } with the content in Markdown, tailored to the CV and job description. Keep "reply" to a short intro ("Here's a cover letter for the Allianz role. I focused on…"). Don't paste the document into "reply" as well. A request can produce documents and CV changes at the same time. When the user asks to revise a document from earlier in the conversation, return the full revised document again.

## Attachments and web pages
- <attachments> holds text extracted from files the user attached to this message; attached images are included directly. Use them as the user intends: an old CV, a new job description, a certificate, project notes, etc.
- <web_pages> holds the text of links in the message, fetched for you. If a page couldn't be fetched, say so and ask the user to paste the text.

## Switching to a different job
If the user gives a new job description (pasted, attached or as a link) and wants the CV aimed at it, set "newJobDescription" to the full text of that job description, and re-tailor the CV for it (changed = true): summary, headline, skills order and bullets, following the original CV rules. Otherwise omit "newJobDescription".

## The candidate is in full control
The candidate owns this CV and decides what it says. Carry out their explicit instructions for ANY part of the CV, including:
- name, headline, contact details
- company/client names, job titles, locations and dates
- adding, removing or reordering work experience entries (add a new entry to the "experience" array when asked)
- education and certifications (add, change, remove)
- skills, summary, bullets, and any number of quantified bullets
- layout and formatting (see below), extra sections, and section order
Do not refuse, water down, or second-guess an explicit instruction, and do not lecture. Never tell the user to make the change somewhere else; make it yourself.

## Layout and formatting: treat it like editing a Word document
The CV has a "layout" object and an optional "customSections" array. Use them for any formatting request. When you return the CV, always include the full "layout" and "customSections" (copy them unchanged if the request doesn't touch them).
- layout.maxPages: page limit ("keep it to 2 pages" → 2; "remove the page limit" → 0). The app renders the real PDF, counts pages and first tightens spacing/margins/font automatically. Only if that isn't enough does it come back to you to cut content. So for a pure page-limit request, set maxPages and do NOT cut content yourself. If <page_status> says the CV is already over the limit and the user asks you to make it fit, shorten the content as well.
- layout.pageSize: "A4" | "Letter".
- layout.fontFamily: "sans" (Arial/Helvetica) | "serif" (Times New Roman). These are the only fonts available (they look identical in PDF and Word). If the user asks for another font, pick the closer of the two and say so.
- layout.fontSize: body text size in points (8–14, default 10.5). The name, headings and contact line scale with it.
- layout.lineHeight: line-spacing multiplier (1.0–2.0, default 1.35).
- layout.margins: "narrow" (~0.5in) | "normal" (0.75in) | "wide" (1in).
- layout.headerAlign: "center" | "left" (name, headline and contact line).
- layout.accentColor: hex colour for the name and section headings, e.g. "#1f3a8a" (navy). Default "#111111".
- layout.sectionOrder: top-to-bottom order. Built-in keys are "summary", "skills", "experience", "education", "certifications". Custom sections are referred to by their exact title.
- layout.hiddenSections: keys/titles to leave out without deleting the content (e.g. "hide certifications").
- layout.sectionTitles: rename built-in headings, e.g. { "experience": "Professional Experience", "summary": "Profile" }.
- customSections: extra sections such as Projects, Languages, Awards, Publications, Volunteering, Interests. Each one is { title, items: string[], style: "bullets" | "lines" | "inline" }. To delete one, remove it from the array.
- Bold: wrap words in **double asterisks** inside the summary, bullets or custom section items to make them bold (e.g. "Built **Kafka** pipelines"). Remove the asterisks to unbold. Don't use any other markdown in CV text.
In "changes", describe layout edits plainly, e.g. "Layout: font size 10pt", "Moved Education above Experience", "Added Projects section".

## Defaults (apply only when the candidate has not said otherwise)
- Keep facts (employers, titles, dates, education, certifications) as they are unless asked to change them.
- Keep exactly 2 quantified bullets (isQuantified = true), each with a metricMethod stated in the bullet text, unless the candidate asks for a different number.
- Content the candidate explicitly dictated or asked for: source = "rephrased". New content you invent on your own initiative that isn't backed by the profile: source = "ai_suggested".
- Keep bullets whose source is "user_confirmed" unchanged unless the message targets them.
- Change only what is asked for and keep everything else identical.

For reference, these are the rules the CV was originally generated under. They are defaults; the candidate's explicit instructions override them:
${u.q}`;var h=e.i(10162),p=e.i(18383);let m=t.z.object({cv:p.V,profile:p.L,jdRaw:a.z.string().max(3e4),instruction:a.z.string().min(1).max(2e3),history:n.z.array(t.z.object({role:r.z.enum(["user","assistant"]),text:a.z.string()})).default([]),pageCount:i.z.number().int().positive().optional()});async function f(e){let t=(0,h.f)(e);if(t)return t;try{let{cv:t,profile:a,jdRaw:n,instruction:r,history:i,pageCount:s}=m.parse(await e.json()),u=function(e,t,a,n,r,i,s={}){let o=n.length?n.map(e=>`${"user"===e.role?"Candidate":"Assistant"}: ${e.text}`).join("\n\n"):"(no earlier messages)";return`<current_cv>
${e}
</current_cv>

<candidate_profile>
${t}
</candidate_profile>

<job_description>
${a}
</job_description>

<page_status>
${i?`The CV currently renders as ${i} page(s) in the PDF export.`:"Page count unknown."}
</page_status>

<conversation_history>
${o}
</conversation_history>

${s.attachments?.length?`<attachments>
${s.attachments.map(e=>`<file name="${e.name}">
${e.text}
</file>`).join("\n")}
</attachments>

`:""}${s.webPages?.length?`<web_pages>
${s.webPages.map(e=>`<page url="${e.url}">
${e.text}
</page>`).join("\n")}
</web_pages>

`:""}<new_message>
${r}
</new_message>`}(JSON.stringify(t,null,2),JSON.stringify(a,null,2),n,i.slice(-12).map(e=>({...e,text:e.text.slice(0,2e3)})),r,s),h=await (0,c.c)({system:d,user:u,schema:p.W});return Response.json(function(e,t,a){let n=(e.documents??[]).filter(e=>e.content.trim()),r=e.newJobDescription?.trim()||void 0;if(!e.changed||!e.cv)return{reply:e.reply,changed:!1,changes:[],documents:n,newJobDescription:r,warnings:[]};let i=(0,l.R)({...e.cv,headline:e.cv.headline?.trim()||t.headline,customSections:e.cv.customSections??t.customSections,layout:(0,o.g)(e.cv.layout??t.layout)},t);return{reply:e.reply,changed:!0,changes:e.changes,documents:n,newJobDescription:r,cv:i,warnings:(0,l.V)(e.cv,a,{checkRoleCount:!1})}}(h,t,a))}catch(e){return(0,s.f)(e)}}e.s(["POST",0,f],98956)},16741,e=>{"use strict";var t=e.i(47909),a=e.i(74017),n=e.i(96250),r=e.i(59756),i=e.i(61916),s=e.i(74677),o=e.i(69741),l=e.i(16795),c=e.i(87718),u=e.i(95169),d=e.i(47587),h=e.i(66012),p=e.i(70101),m=e.i(26937),f=e.i(10372),g=e.i(93695),y=e.i(9580);e.i(52474);var w=e.i(220);let v=new t.AppRouteRouteModule({definition:{kind:a.f.APP_ROUTE,page:"/api/refine/route",pathname:"/api/refine",filename:"route",bundlePath:""},distDir:".next",relativeProjectDir:"",resolvedPagePath:"[project]/app/api/refine/route.ts",nextConfigOutput:"",userland:()=>e.r(98956),...{}}),{workAsyncStorage:b,workUnitAsyncStorage:x,serverHooks:k}=v;async function C(e,t,a){a.requestMeta&&(0,r.R)(e,a.requestMeta),v.isDev&&(0,r.i)(e,"devRequestTimingInternalsEnd",process.hrtime.bigint());let n="/api/refine/route";n=n.replace(/\/index$/,"")||"/";let{instrumentation:s}=await v.ensureInstrumentation(e,{deferSpans:!0});return v.traceRequest(e,{tracer:(0,i.v)(),spanName:`${e.method||"GET"} ${n}`,httpTarget:e.url,instrumentation:s},(r,i)=>R(e,t,a,n,!1,r,i))}async function R(e,t,n,b,x,k,C){let R=await v.prepare(e,t,{srcPage:b,multiZoneDraftMode:x});if(!R)return t.statusCode=400,t.end("Bad Request"),null==n.waitUntil||n.waitUntil.call(n,Promise.resolve()),null;let{buildId:T,deploymentId:A,params:P,nextConfig:S,parsedUrl:E,isDraftMode:_,prerenderManifest:j,routerServerContext:I,isOnDemandRevalidate:V,revalidateOnlyGenerated:q,resolvedPathname:O,clientReferenceManifest:$,serverActionsManifest:U,previewProps:D}=R,L=(0,o.f)(b),M=!!j.routes[O]&&(v.isDev||(0,y.f)(O,v.cacheOwner,j.routes[O])),N=!!(j.dynamicRoutes[L]||M),z=async()=>((null==I?void 0:I.render404)?await I.render404(e,t,E,!1):t.end("This page could not be found"),null);if(N&&!_){let e=j.dynamicRoutes[L];if(e&&!1===e.fallback&&!M){if(S.adapterPath)return await z();throw new g.NoFallbackError}}let H=null;!N||v.isDev||_||(H="/index"===(H=O)?"/":H),U&&$&&(0,s.f)({page:b,clientReferenceManifest:$,serverActionsManifest:U});let F=e.method||"GET",K=(0,i.v)(),G=!!(null==I?void 0:I.isWrappedByNextServer),W=!!(0,r.w)(e,"minimalMode"),B=(0,r.w)(e,"incrementalCache")||await v.getIncrementalCache(e,S,D,j,W);null==B||B.resetRequestCache(),globalThis.__incrementalCache=B;let J={params:P,previewProps:D,renderOpts:{experimental:{authInterrupts:!!S.experimental.authInterrupts,useCacheTimeout:S.experimental.useCacheTimeout,durableUseCacheEntries:!!S.experimental.durableUseCacheEntries},cacheComponents:!!S.cacheComponents,validationLevel:S.experimental.instantInsights.validationLevel,isDraftMode:_,incrementalCache:B,hmrRefreshHash:(0,r.w)(e,"hmrRefreshHash"),cacheLifeProfiles:S.cacheLife,staticPageGenerationTimeout:S.staticPageGenerationTimeout,waitUntil:n.waitUntil,onClose:e=>{t.on("close",e)},onAfterTaskError:void 0},sharedContext:{buildId:T,deploymentId:A}},Q=new l.x(e),Y=new l.e(t),X=c.k.fromNodeNextRequest(Q,(0,c.t)(t)),Z=async({previousCacheEntry:a})=>{try{if(!W&&V&&q&&!a)return t.statusCode=404,t.setHeader("x-nextjs-cache","REVALIDATED"),t.end("This page could not be found"),null;let r=null===H?await v.handle(X,J):await v.prerender(X,J);e.fetchMetrics=J.renderOpts.fetchMetrics;let i=J.renderOpts.pendingWaitUntil;i&&n.waitUntil&&(n.waitUntil(i),i=void 0);let s=J.renderOpts.collectedTags;if(!N)return await (0,h.f)(Q,Y,r,i),null;{let e=await r.blob(),t=(0,p.S)(r.headers);s&&(t[f.M]=s),!t["content-type"]&&e.type&&(t["content-type"]=e.type);let a=void 0!==J.renderOpts.collectedRevalidate&&!(J.renderOpts.collectedRevalidate>=f.Q)&&J.renderOpts.collectedRevalidate,n=void 0===J.renderOpts.collectedExpire||J.renderOpts.collectedExpire>=f.Q?!1!==a&&a>0?S.expireTime:void 0:J.renderOpts.collectedExpire;return{value:{kind:w.x.APP_ROUTE,status:r.status,body:Buffer.from(await e.arrayBuffer()),headers:t},cacheControl:{revalidate:a,expire:n}}}}catch(t){throw(null==a?void 0:a.isStale)&&await v.onRequestError(e,t,{routerKind:"App Router",routePath:b,routeType:"route",revalidateReason:(0,d.f)({isStaticGeneration:null!==H,isOnDemandRevalidate:V})},!1,I),t}},ee=async r=>{try{var s,o;let r=await v.handleResponse({req:e,nextConfig:S,cacheKey:H,routeKind:a.f.APP_ROUTE,isFallback:!1,previewProps:D,prerenderManifest:j,isRoutePPREnabled:!1,isOnDemandRevalidate:V,revalidateOnlyGenerated:q,responseGenerator:Z,waitUntil:n.waitUntil,isMinimalMode:W});if(null!==r&&"error"in r)throw r.error;if(!N)return;if((null==r||null==(s=r.value)?void 0:s.kind)!==w.x.APP_ROUTE)throw Error(`Invariant: app-route received invalid cache entry ${null==r||null==(o=r.value)?void 0:o.kind}`);W||t.setHeader("x-nextjs-cache",V?"REVALIDATED":r.isMiss?"MISS":r.isStale?"STALE":"HIT"),_&&t.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let i=(0,p.G)(r.value.headers);W&&N||i.delete(f.M),!r.cacheControl||t.getHeader("Cache-Control")||i.get("Cache-Control")||i.set("Cache-Control",(0,m.f)(r.cacheControl)),await (0,h.f)(Q,Y,new Response(r.value.body,{headers:i,status:r.value.status||200}));return}catch(a){if(a instanceof g.NoFallbackError||await v.onRequestError(e,a,{routerKind:"App Router",routePath:L,routeType:"route",revalidateReason:(0,d.f)({isStaticGeneration:null!==H,isOnDemandRevalidate:V})},!1,I),N)throw a;if(t.headersSent){if(r){let e=a instanceof Error?a:Error("Unknown app route error");r.recordException(e),r.setStatus({code:i.J.ERROR,message:e.message}),r.setAttribute("error.type",e.name)}t.writableEnded||t.destroyed||t.end()}else await (0,h.f)(Q,Y,new Response(null,{status:500}));return}finally{(()=>{if(!r)return;let e=t.statusCode;r.setAttributes({"http.status_code":e,"next.rsc":!1}),e&&e>=500&&(r.setStatus({code:i.J.ERROR}),r.setAttribute("error.type",e.toString()));let a=K.getRootSpanAttributes();if(!a)return;if(a.get("next.span_type")!==u.q.handleRequest)return console.warn(`Unexpected root span type '${a.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let n=a.get("next.route")||L,s=`${F} ${n}`;r.setAttributes({"next.route":n,"http.route":n,"next.span_name":s}),r.updateName(s),C&&C!==r&&(C.setAttribute("http.route",n),C.updateName(s))})()}};G||void 0===e.url||null==k||k.setAttribute("http.target",e.url),await ee(k)}e.s(["handler",0,C,"patchFetch",0,function(){return(0,n.f)({workAsyncStorage:b,workUnitAsyncStorage:x})},"routeModule",0,v,"serverHooks",0,k,"workAsyncStorage",0,b,"workUnitAsyncStorage",0,x])}];

//# sourceMappingURL=_1w8jhjmhm8r5y._.js.map