Object.defineProperties(exports,{__esModule:{value:!0},[Symbol.toStringTag]:{value:`Module`}});let e=require("solid-js/web"),t=require("solid-js"),n=require("@opencode/plugin/gui"),r=require("effect"),i=require("node:fs"),a=require("node:os"),o=require("node:path"),s=require("node:sqlite");var c=r.Schema.Struct({updatedAt:r.Schema.Number,todayTokens:r.Schema.Number,todayCost:r.Schema.Number,todayCalls:r.Schema.Number,balance:r.Schema.NullOr(r.Schema.Number),currency:r.Schema.String,balanceStale:r.Schema.Boolean,peak:r.Schema.Boolean,nextChangeAt:r.Schema.Number,progress:r.Schema.Number,error:r.Schema.NullOr(r.Schema.String)}),l=n.Ipc.define({id:`opencode-cost-meter.status`,methods:{status:{output:c}}}),u={flash:{hit:.02,miss:1,out:4},pro:{hit:.15,miss:4.5,out:13.5}};function d(e){return e.trim().toLowerCase().includes(`pro`)?`pro`:`flash`}function f(e,t){let n=u[d(e)];return t?{hit:n.hit*2,miss:n.miss*2,out:n.out*2}:n}function p(e,t,n){let r=f(t,n);return(e.input*r.miss+e.cacheRead*r.hit+e.cacheWrite*r.miss+(e.output+e.reasoning)*r.out)/1e6}function m(e){return e.input+e.output+e.reasoning+e.cacheRead+e.cacheWrite}var h=288e5,g=6e4,_=11520;function v(e){let t=new Date(e+h);return{date:t.toISOString().slice(0,10),day:t.getUTCDay(),hour:t.getUTCHours(),minute:t.getUTCMinutes()}}function y(e){let t=new Date(e+h);return Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate())-h}function b(e,t){let n=v(e);if(n.day===0||n.day===6||t.has(n.date))return!1;let r=n.hour*60+n.minute;return r>=540&&r<720||r>=840&&r<1080}function x(e,t){let n=b(e,t),r=Math.floor(e/g)*g,i=r;for(let e=0;e<_&&(r+=g,b(r,t)===n);e++);for(let e=0;e<_&&b(i-g,t)===n;e++)i-=g;let a=Math.max(g,r-i);return{peak:n,progress:Math.min(1,Math.max(0,(e-i)/a)),nextChangeAt:r,nextPeak:b(r+g,t)}}var S=new Set(`2026-01-01.2026-01-02.2026-01-03.2026-02-15.2026-02-16.2026-02-17.2026-02-18.2026-02-19.2026-02-20.2026-02-21.2026-02-22.2026-04-04.2026-04-05.2026-04-06.2026-05-01.2026-05-02.2026-05-03.2026-05-04.2026-05-05.2026-06-19.2026-06-20.2026-06-21.2026-09-25.2026-09-26.2026-09-27.2026-10-01.2026-10-02.2026-10-03.2026-10-04.2026-10-05.2026-10-06.2026-10-07.2027-01-01.2027-01-02.2027-01-03.2027-02-05.2027-02-06.2027-02-07.2027-02-08.2027-02-09.2027-02-10.2027-02-11.2027-02-12.2027-04-03.2027-04-04.2027-04-05.2027-05-01.2027-05-02.2027-05-03.2027-05-04.2027-05-05.2027-06-09.2027-09-15.2027-10-01.2027-10-02.2027-10-03.2027-10-04.2027-10-05.2027-10-06.2027-10-07`.split(`.`)),C=6e4,w=`https://api.deepseek.com/user/balance`,T={at:0,value:null};function E(){return process.env.XDG_DATA_HOME||(0,o.join)((0,a.homedir)(),`.local`,`share`)}function D(){return(0,o.join)(E(),`opencode`)}function O(){return process.env.OPENCODE_DB||(0,o.join)(D(),`opencode.db`)}function k(){let e=(process.env.DEEPSEEK_HOLIDAYS??``).split(`,`).map(e=>e.trim()).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e));return new Set([...S,...e])}function A(e){try{return(0,i.existsSync)(e)?JSON.parse((0,i.readFileSync)(e,`utf8`)):void 0}catch{return}}function j(){let e=process.env.DEEPSEEK_API_KEY?.trim();if(e)return e;let t=A((0,o.join)(D(),`account.json`));if(t?.accounts)for(let e of Object.values(t.accounts)){if(!e||typeof e!=`object`)continue;let t=e;if(t.serviceID!==`deepseek`||t.credential?.type!==`api`)continue;let n=t.credential.key?.trim();if(n)return n}let n=A((0,o.join)(D(),`auth.json`))?.deepseek;if(n?.type===`api`&&n.key?.trim())return n.key.trim()}async function M(e){let t=Date.now()-T.at<C;if(!e&&t&&T.at>0)return{value:T.value,stale:!1,error:null};let n=j();if(!n)return{value:T.value,stale:T.value!==null,error:`no_key`};try{let e=await fetch(w,{headers:{Authorization:`Bearer ${n}`,Accept:`application/json`},signal:AbortSignal.timeout(1e4)});if(!e.ok)throw Error(`balance HTTP ${e.status}`);let t=await e.json();if(t.is_available===!1)throw Error(`balance unavailable`);let r=Array.isArray(t.balance_infos)?t.balance_infos:[],i=r.find(e=>e.currency===`CNY`)??r[0],a=Number(i?.total_balance);if(!Number.isFinite(a))throw Error(`balance missing`);let o={amount:a,currency:i?.currency||`CNY`};return T={at:Date.now(),value:o},{value:o,stale:!1,error:null}}catch{return{value:T.value,stale:T.value!==null,error:`balance`}}}function N(e,t,n){if(!(0,i.existsSync)(e))throw Error(`database missing`);let r=new s.DatabaseSync(e,{readOnly:!0,timeout:3e3});try{let e=[],i=i=>{try{let a=r.prepare(i);for(let r of a.all(t,n)){let t=String(r.id??``),n=Number(r.t??0),i=r.d;t&&Number.isFinite(n)&&i!=null&&e.push({id:t,time:n,data:typeof i==`string`?i:new TextDecoder().decode(i)})}}catch{}};return i(`SELECT id, time_created AS t, data AS d FROM session_message WHERE type = 'assistant' AND time_created >= ? AND time_created < ?`),i(`SELECT id, time_created AS t, data AS d FROM message WHERE time_created >= ? AND time_created < ?`),e}finally{r.close()}}function P(e){return typeof e==`number`&&Number.isFinite(e)?e:0}function F(e){if(!e||typeof e!=`object`)return{input:0,output:0,reasoning:0,cacheRead:0,cacheWrite:0};let t=e;return{input:P(t.input),output:P(t.output),reasoning:P(t.reasoning),cacheRead:P(t.cache?.read),cacheWrite:P(t.cache?.write)}}function I(){let e=Date.now(),t=y(e),n=k(),r=new Set,i=0,a=0,o=0;for(let s of N(O(),t,e+1)){if(r.has(s.id))continue;r.add(s.id);let e;try{e=JSON.parse(s.data)}catch{continue}if(e.role&&e.role!==`assistant`||(e.providerID??e.model?.providerID)!==`deepseek`)continue;let t=F(e.tokens),c=m(t);if(c<=0)continue;let l=Number(e.time?.created??s.time),u=e.modelID??e.model?.id??`deepseek-flash`;i+=c,a+=p(t,u,b(l,n)),o+=1}return{tokens:i,cost:a,calls:o}}async function L(e=!1){let t=Date.now(),n={tokens:0,cost:0,calls:0},r=null;try{n=I()}catch{r=`db`}let i=await M(e);!r&&i.error&&(r=i.error);let a=x(t,k());return{updatedAt:t,todayTokens:n.tokens,todayCost:n.cost,todayCalls:n.calls,balance:i.value?.amount??null,currency:i.value?.currency??`CNY`,balanceStale:i.stale,peak:a.peak,nextChangeAt:a.nextChangeAt,progress:a.progress,error:r}}var R=(0,e.template)(`<svg viewBox="0 0 16 16"fill=none aria-hidden=true><path d="M6.2 3.5H3.8a.8.8 0 0 0-.8.8v7.9c0 .44.36.8.8.8h7.9a.8.8 0 0 0 .8-.8v-2.4M9.5 2.5h4v4M13.1 2.9 7.6 8.4"stroke=currentColor stroke-width=1.25 stroke-linecap=round stroke-linejoin=round>`),z=(0,e.template)(`<svg class=ocm-warn viewBox="0 0 16 16"fill=none aria-hidden=true><path d="M8 2.4 14.1 13H1.9L8 2.4Z"stroke=currentColor stroke-width=1.2 stroke-linejoin=round></path><path d="M8 6.2v3.1M8 11.4v.1"stroke=currentColor stroke-width=1.3 stroke-linecap=round>`),B=(0,e.template)(`<svg viewBox="0 0 16 16"fill=none aria-hidden=true><path d="m4 6 4 4 4-4"stroke=currentColor stroke-width=1.4 stroke-linecap=round stroke-linejoin=round>`),V=(0,e.template)(`<span>`),H=(0,e.template)(`<div class=ocm-card><button class=ocm-toggle type=button></button><div class=ocm-row><span class=ocm-label><span class=ocm-strong></span></span><span class=ocm-cost></span></div><div class=ocm-row><button class=ocm-link type=button></button><span class=ocm-balance></span></div><div class=ocm-phase><div class=ocm-phase-line><span class=ocm-phase-left><span class=ocm-dot></span><span class=ocm-phase-name></span><span class=ocm-countdown></span></span><span class=ocm-next></span></div><div class=ocm-bar><div class=ocm-fill>`),U=(0,e.template)(`<div class=ocm-root>`),W=(0,e.template)(`<span>·`),G=(0,e.template)(`<button class=ocm-pill type=button><span class=ocm-dot></span><span class=ocm-strong></span><span>`),K=`
.ocm-root {
  position: fixed;
  left: 12px;
  bottom: 64px;
  z-index: 40;
  width: 300px;
  max-width: calc(100vw - 24px);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.4;
  color: var(--v2-text-text-base, #e6e6e6);
  pointer-events: none;
  -webkit-font-smoothing: antialiased;
}

.ocm-card {
  pointer-events: auto;
  box-sizing: border-box;
  padding: 12px 14px 11px;
  border: 1px solid var(--v2-border-border-muted, rgba(255,255,255,.08));
  border-radius: 10px;
  background: var(--v2-background-bg-layer-02, #242424);
  box-shadow: var(--v2-elevation-floating, 0 10px 30px rgba(0,0,0,.35));
  animation: ocm-in .16s ease-out;
}

@keyframes ocm-in {
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
}

.ocm-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 20px;
}

.ocm-row + .ocm-row { margin-top: 9px; }

.ocm-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  color: var(--v2-text-text-muted, #9a9a9a);
  white-space: nowrap;
}

.ocm-strong {
  color: var(--v2-text-text-base, #e6e6e6);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.ocm-cost {
  color: var(--v2-text-text-accent, #74a7ff);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: .01em;
}

.ocm-balance {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--v2-text-text-base, #e6e6e6);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ocm-link {
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  font: inherit;
  color: var(--v2-text-text-muted, #9a9a9a);
  cursor: pointer;
  border-radius: 4px;
}

.ocm-link:hover { color: var(--v2-text-text-base, #e6e6e6); }

.ocm-link svg {
  width: 11px;
  height: 11px;
  opacity: .65;
}

.ocm-warn {
  width: 13px;
  height: 13px;
  color: var(--v2-text-text-muted, #9a9a9a);
  flex: none;
}

.ocm-phase { margin-top: 11px; }

.ocm-phase-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ocm-phase-left {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  white-space: nowrap;
}

.ocm-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--v2-text-text-accent, #74a7ff);
  flex: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--v2-text-text-accent, #74a7ff) 14%, transparent);
}

.ocm-peak .ocm-dot,
.ocm-dot.ocm-peak {
  background: #e8a33d;
  box-shadow: 0 0 0 3px rgba(232,163,61,.14);
}

.ocm-phase-name {
  color: var(--v2-text-text-accent, #74a7ff);
  font-weight: 500;
}

.ocm-peak .ocm-phase-name { color: #e8a33d; }

.ocm-countdown {
  color: var(--v2-text-text-muted, #9a9a9a);
  margin-left: 2px;
}

.ocm-next {
  color: var(--v2-text-text-faint, #777);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ocm-bar {
  position: relative;
  height: 4px;
  margin-top: 8px;
  border-radius: 999px;
  background: var(--v2-border-border-muted, rgba(255,255,255,.1));
}

.ocm-fill {
  position: absolute;
  inset: 0 auto 0 0;
  min-width: 4px;
  border-radius: 999px;
  background: var(--v2-text-text-accent, #74a7ff);
  transition: width .45s ease;
}

.ocm-fill::after {
  content: "";
  position: absolute;
  right: -2px;
  top: 50%;
  width: 5px;
  height: 5px;
  margin-top: -2.5px;
  border-radius: 999px;
  background: var(--v2-text-text-contrast, #fff);
  box-shadow: 0 0 0 1px var(--v2-text-text-accent, #74a7ff);
}

.ocm-peak .ocm-fill { background: #e8a33d; }
.ocm-peak .ocm-fill::after { box-shadow: 0 0 0 1px #e8a33d; }

.ocm-toggle {
  position: absolute;
  top: 4px;
  right: 6px;
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 5px;
  padding: 0;
  background: transparent;
  color: var(--v2-text-text-faint, #777);
  opacity: 0;
  cursor: pointer;
  transition: opacity .12s ease, color .12s ease;
}

.ocm-card:hover .ocm-toggle,
.ocm-toggle:focus-visible { opacity: 1; }
.ocm-toggle:hover { color: var(--v2-text-text-base, #e6e6e6); }
.ocm-toggle svg { width: 12px; height: 12px; }

.ocm-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  padding: 6px 10px;
  border: 1px solid var(--v2-border-border-muted, rgba(255,255,255,.08));
  border-radius: 999px;
  background: var(--v2-background-bg-layer-02, #242424);
  box-shadow: var(--v2-elevation-floating, 0 10px 30px rgba(0,0,0,.35));
  color: var(--v2-text-text-muted, #9a9a9a);
  font: inherit;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  white-space: nowrap;
}

.ocm-pill .ocm-strong { color: var(--v2-text-text-base, #e6e6e6); }
.ocm-pill:hover { border-color: var(--v2-border-border-strong, rgba(255,255,255,.18)); }

.ocm-skeleton { opacity: .45; }

@media (prefers-reduced-motion: reduce) {
  .ocm-card, .ocm-fill, .ocm-toggle { animation: none; transition: none; }
}
`;function q(e){return e===`CNY`?`¥`:e===`USD`?`$`:e+` `}function J(e){return e>=1e9?Y((e/1e9).toFixed(1))+`B`:e>=1e6?Y((e/1e6).toFixed(1))+`M`:e>=1e3?Y((e/1e3).toFixed(1))+`K`:String(Math.round(e))}function Y(e){return e.endsWith(`.0`)?e.slice(0,-2):e}function X(e){return e<=0?`¥0.0000`:e<1?`¥`+e.toFixed(4):e<100?`¥`+e.toFixed(2):`¥`+e.toFixed(1)}function Z(e,t){let n=e>=100?1:2;return q(t)+e.toFixed(n)}function Q(e){return new Intl.DateTimeFormat(`en-GB`,{timeZone:`Asia/Shanghai`,hour:`2-digit`,minute:`2-digit`,hour12:!1}).format(new Date(e))}function $(e,t){let n=Math.max(0,Math.ceil((e-t)/6e4)),r=Math.floor(n/1440),i=Math.floor(n%1440/60),a=n%60;return r>0?`${r}d ${i}h`:i>0?`${i}h ${a}m`:`${a}m`}function ee(){return R()}function te(){return z()}function ne(t){return(()=>{var n=B();return(0,e.effect)(r=>(0,e.setStyleProperty)(n,`transform`,t.up?`rotate(180deg)`:void 0)),n})()}function re(n){let r=()=>n.status(),i=()=>n.fallbackError()||r()?.error||null,a=()=>!r(),o=()=>r()?.peak??!1,s=()=>o()?n.zh()?`峰时`:`Peak`:n.zh()?`谷时`:`Off-peak`,c=()=>o()?n.zh()?`谷时`:`Off-peak`:n.zh()?`峰时`:`Peak`,l=()=>{let e=r()?.balance;return e!=null&&e<5},u=()=>l()||i()===`balance`||i()===`no_key`||r()?.balanceStale,d=()=>{switch(i()){case`no_key`:return n.zh()?`未找到 DeepSeek API Key`:`No DeepSeek API key found`;case`balance`:return n.zh()?`余额刷新失败`:`Balance refresh failed`;case`db`:return n.zh()?`无法读取 OpenCode 数据库`:`Could not read the OpenCode database`;case`offline`:return n.zh()?`主进程未就绪`:`Main process unavailable`;default:return``}},f=()=>{if(a())return``;let e=r()?.todayCalls??0;return n.zh()?`今日 ${e} 次调用，按 DeepSeek 官方人民币价估算`:`${e} calls today, estimated with DeepSeek's official CNY prices`};return(()=>{var i=U();return(0,e.insert)(i,(0,e.createComponent)(t.Show,{get when(){return!n.collapsed()},get fallback(){return(()=>{var i=G(),s=i.firstChild,c=s.nextSibling,l=c.nextSibling;return(0,e.addEventListener)(i,`click`,n.onToggle,!0),(0,e.insert)(c,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?`—`:X(r().todayCost)})()),(0,e.insert)(l,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?``:J(r().todayTokens)})()),(0,e.insert)(i,(0,e.createComponent)(t.Show,{get when(){return(0,e.memo)(()=>r()?.balance!==null)()&&r()?.balance!==void 0},get children(){return[W(),(()=>{var t=V();return(0,e.insert)(t,()=>Z(r().balance,r().currency)),t})()]}}),null),(0,e.effect)(t=>{var r=n.zh()?`展开费用面板`:`Expand cost meter`,a=!!o();return r!==t.e&&(0,e.setAttribute)(i,`title`,t.e=r),a!==t.t&&s.classList.toggle(`ocm-peak`,t.t=a),t},{e:void 0,t:void 0}),i})()},get children(){var i=H(),l=i.firstChild,p=l.nextSibling,m=p.firstChild,h=m.firstChild,g=m.nextSibling,_=p.nextSibling,v=_.firstChild,y=v.nextSibling,b=_.nextSibling,x=b.firstChild,S=x.firstChild,C=S.firstChild.nextSibling,w=C.nextSibling,T=S.nextSibling,E=x.nextSibling.firstChild;return(0,e.addEventListener)(l,`click`,n.onToggle,!0),(0,e.insert)(l,(0,e.createComponent)(ne,{})),(0,e.insert)(m,()=>n.zh()?`今日`:`Today`,h),(0,e.insert)(h,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?`—`:J(r().todayTokens)})()),(0,e.insert)(m,()=>(n.zh(),`tokens`),null),(0,e.insert)(g,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?`—`:X(r().todayCost)})()),(0,e.addEventListener)(v,`click`,n.onOpenBalance,!0),(0,e.insert)(v,()=>n.zh()?`余额`:`Balance`,null),(0,e.insert)(v,(0,e.createComponent)(ee,{}),null),(0,e.insert)(y,(()=>{var t=(0,e.memo)(()=>!!(a()||r()?.balance===null||r()?.balance===void 0));return()=>t()?`—`:Z(r().balance,r().currency)})(),null),(0,e.insert)(y,(0,e.createComponent)(t.Show,{get when(){return u()},get children(){var t=V();return(0,e.insert)(t,(0,e.createComponent)(te,{})),(0,e.effect)(()=>(0,e.setAttribute)(t,`title`,d()||(n.zh()?`余额偏低`:`Low balance`))),t}}),null),(0,e.insert)(C,s),(0,e.insert)(w,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?``:(n.zh()?`还有 `:`In `)+$(r().nextChangeAt,r().updatedAt)})()),(0,e.insert)(T,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?``:Q(r().nextChangeAt)+` · `+c()})()),(0,e.effect)(t=>{var s=!!a(),c=n.zh()?`DeepSeek 费用`:`DeepSeek cost`,u=n.zh()?`收起`:`Collapse`,d=n.zh()?`收起费用面板`:`Collapse cost meter`,p=f(),m=n.zh()?`打开 DeepSeek 开放平台`:`Open the DeepSeek platform`,h=!!o(),_=`${Math.max(2,Math.min(100,(r()?.progress??0)*100))}%`;return s!==t.e&&i.classList.toggle(`ocm-skeleton`,t.e=s),c!==t.t&&(0,e.setAttribute)(i,`aria-label`,t.t=c),u!==t.a&&(0,e.setAttribute)(l,`title`,t.a=u),d!==t.o&&(0,e.setAttribute)(l,`aria-label`,t.o=d),p!==t.i&&(0,e.setAttribute)(g,`title`,t.i=p),m!==t.n&&(0,e.setAttribute)(v,`title`,t.n=m),h!==t.s&&b.classList.toggle(`ocm-peak`,t.s=h),_!==t.h&&(0,e.setStyleProperty)(E,`width`,t.h=_),t},{e:void 0,t:void 0,a:void 0,o:void 0,i:void 0,n:void 0,s:void 0,h:void 0}),i}})),i})()}var ie=n.Plugin.define({setup(r){let[i,a]=(0,t.createSignal)(),[o,s]=(0,t.createSignal)(null),[c,u]=(0,t.createSignal)(!1),d=()=>r.locale.locale().toLowerCase().startsWith(`zh`),f=r.main(l),p=!1,m=async()=>{if(!(p||r.signal.aborted)){p=!0;try{let e=await f.status({signal:r.signal});if(r.signal.aborted)return;a(e),s(null)}catch{r.signal.aborted||s(`offline`)}finally{p=!1}}};m();let h=setInterval(m,5e3),g=()=>void m();window.addEventListener(`focus`,g),(0,t.onCleanup)(()=>{clearInterval(h),window.removeEventListener(`focus`,g)}),r.add(n.Style,K),r.add(n.Slot,{at:`window.bottom`,render:()=>(0,e.createComponent)(t.Show,{get when(){return!r.router.path().startsWith(`/settings`)},get children(){return(0,e.createComponent)(e.Portal,{get mount(){return document.body},get children(){return(0,e.createComponent)(re,{status:i,fallbackError:o,collapsed:c,onToggle:()=>u(e=>!e),zh:d,onOpenBalance:()=>r.system.openExternal(`https://platform.deepseek.com/top_up`)})}})}})}),r.add(n.Command,{id:`toggle`,title:d()?`显示/隐藏 DeepSeek 费用`:`Toggle DeepSeek cost meter`,description:d()?`今日 tokens、费用、余额与峰谷时段`:`Today's tokens, cost, balance and peak period`,section:`general`,run:()=>{u(e=>!e)}}),r.add(n.Command,{id:`refresh`,title:d()?`刷新 DeepSeek 费用`:`Refresh DeepSeek cost meter`,description:d()?`立即重新读取今日用量与余额`:`Re-read today's usage and balance now`,section:`general`,run:()=>void m()})},main(e){e.provide(l,{status:()=>L(!1)})}});(0,e.delegateEvents)([`click`]),exports.default=ie;