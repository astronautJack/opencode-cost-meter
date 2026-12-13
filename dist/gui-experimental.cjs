Object.defineProperties(exports,{__esModule:{value:!0},[Symbol.toStringTag]:{value:`Module`}});let e=require("solid-js/web"),t=require("solid-js"),n=require("@opencode/plugin/gui"),r=require("effect"),i=require("node:fs"),a=require("node:os"),o=require("node:path"),s=require("node:sqlite");var c=r.Schema.Struct({updatedAt:r.Schema.Number,todayTokens:r.Schema.Number,todayCost:r.Schema.Number,todayCalls:r.Schema.Number,balance:r.Schema.NullOr(r.Schema.Number),currency:r.Schema.String,balanceStale:r.Schema.Boolean,peak:r.Schema.Boolean,nextChangeAt:r.Schema.Number,progress:r.Schema.Number,error:r.Schema.NullOr(r.Schema.String)}),l=n.Ipc.define({id:`opencode-cost-meter.status`,methods:{status:{output:c}}}),u={flash:{hit:.02,miss:1,out:4},pro:{hit:.15,miss:4.5,out:13.5}};function d(e){return e.trim().toLowerCase().includes(`pro`)?`pro`:`flash`}function f(e,t){let n=u[d(e)];return t?{hit:n.hit*2,miss:n.miss*2,out:n.out*2}:n}function p(e,t,n){let r=f(t,n);return(e.input*r.miss+e.cacheRead*r.hit+e.cacheWrite*r.miss+(e.output+e.reasoning)*r.out)/1e6}function m(e){return e.input+e.output+e.reasoning+e.cacheRead+e.cacheWrite}var h=288e5,g=6e4,_=11520;function v(e){let t=new Date(e+h);return{date:t.toISOString().slice(0,10),day:t.getUTCDay(),hour:t.getUTCHours(),minute:t.getUTCMinutes()}}function y(e){let t=new Date(e+h);return Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate())-h}function b(e,t){let n=v(e);if(n.day===0||n.day===6||t.has(n.date))return!1;let r=n.hour*60+n.minute;return r>=540&&r<720||r>=840&&r<1080}function x(e,t){let n=b(e,t),r=Math.floor(e/g)*g,i=r;for(let e=0;e<_&&(r+=g,b(r,t)===n);e++);for(let e=0;e<_&&b(i-g,t)===n;e++)i-=g;let a=Math.max(g,r-i);return{peak:n,progress:Math.min(1,Math.max(0,(e-i)/a)),nextChangeAt:r,nextPeak:b(r+g,t)}}var S=new Set(`2026-01-01.2026-01-02.2026-01-03.2026-02-15.2026-02-16.2026-02-17.2026-02-18.2026-02-19.2026-02-20.2026-02-21.2026-02-22.2026-04-04.2026-04-05.2026-04-06.2026-05-01.2026-05-02.2026-05-03.2026-05-04.2026-05-05.2026-06-19.2026-06-20.2026-06-21.2026-09-25.2026-09-26.2026-09-27.2026-10-01.2026-10-02.2026-10-03.2026-10-04.2026-10-05.2026-10-06.2026-10-07.2027-01-01.2027-01-02.2027-01-03.2027-02-05.2027-02-06.2027-02-07.2027-02-08.2027-02-09.2027-02-10.2027-02-11.2027-02-12.2027-04-03.2027-04-04.2027-04-05.2027-05-01.2027-05-02.2027-05-03.2027-05-04.2027-05-05.2027-06-09.2027-09-15.2027-10-01.2027-10-02.2027-10-03.2027-10-04.2027-10-05.2027-10-06.2027-10-07`.split(`.`)),C=6e4,w=`https://api.deepseek.com/user/balance`,T={at:0,value:null};function E(){return process.env.XDG_DATA_HOME||(0,o.join)((0,a.homedir)(),`.local`,`share`)}function D(){return(0,o.join)(E(),`opencode`)}function O(){return process.env.OPENCODE_DB||(0,o.join)(D(),`opencode.db`)}function k(){let e=(process.env.DEEPSEEK_HOLIDAYS??``).split(`,`).map(e=>e.trim()).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e));return new Set([...S,...e])}function A(e){try{return(0,i.existsSync)(e)?JSON.parse((0,i.readFileSync)(e,`utf8`)):void 0}catch{return}}function j(){let e=process.env.DEEPSEEK_API_KEY?.trim();if(e)return e;let t=A((0,o.join)(D(),`account.json`));if(t?.accounts)for(let e of Object.values(t.accounts)){if(!e||typeof e!=`object`)continue;let t=e;if(t.serviceID!==`deepseek`||t.credential?.type!==`api`)continue;let n=t.credential.key?.trim();if(n)return n}let n=A((0,o.join)(D(),`auth.json`))?.deepseek;if(n?.type===`api`&&n.key?.trim())return n.key.trim()}async function M(e){let t=Date.now()-T.at<C;if(!e&&t&&T.at>0)return{value:T.value,stale:!1,error:null};let n=j();if(!n)return{value:T.value,stale:T.value!==null,error:`no_key`};try{let e=await fetch(w,{headers:{Authorization:`Bearer ${n}`,Accept:`application/json`},signal:AbortSignal.timeout(1e4)});if(!e.ok)throw Error(`balance HTTP ${e.status}`);let t=await e.json();if(t.is_available===!1)throw Error(`balance unavailable`);let r=Array.isArray(t.balance_infos)?t.balance_infos:[],i=r.find(e=>e.currency===`CNY`)??r[0],a=Number(i?.total_balance);if(!Number.isFinite(a))throw Error(`balance missing`);let o={amount:a,currency:i?.currency||`CNY`};return T={at:Date.now(),value:o},{value:o,stale:!1,error:null}}catch{return{value:T.value,stale:T.value!==null,error:`balance`}}}function N(e,t,n){if(!(0,i.existsSync)(e))throw Error(`database missing`);let r=new s.DatabaseSync(e,{readOnly:!0,timeout:3e3});try{let e=[],i=i=>{try{let a=r.prepare(i);for(let r of a.all(t,n)){let t=String(r.id??``),n=Number(r.t??0),i=r.d;t&&Number.isFinite(n)&&i!=null&&e.push({id:t,time:n,data:typeof i==`string`?i:new TextDecoder().decode(i)})}}catch{}};return i(`SELECT id, time_created AS t, data AS d FROM session_message WHERE type = 'assistant' AND time_created >= ? AND time_created < ?`),i(`SELECT id, time_created AS t, data AS d FROM message WHERE time_created >= ? AND time_created < ?`),e}finally{r.close()}}function P(e){return typeof e==`number`&&Number.isFinite(e)?e:0}function F(e){if(!e||typeof e!=`object`)return{input:0,output:0,reasoning:0,cacheRead:0,cacheWrite:0};let t=e;return{input:P(t.input),output:P(t.output),reasoning:P(t.reasoning),cacheRead:P(t.cache?.read),cacheWrite:P(t.cache?.write)}}function I(){let e=Date.now(),t=y(e),n=k(),r=new Set,i=0,a=0,o=0;for(let s of N(O(),t,e+1)){if(r.has(s.id))continue;r.add(s.id);let e;try{e=JSON.parse(s.data)}catch{continue}if(e.role&&e.role!==`assistant`||(e.providerID??e.model?.providerID)!==`deepseek`)continue;let t=F(e.tokens),c=m(t);if(c<=0)continue;let l=Number(e.time?.created??s.time),u=e.modelID??e.model?.id??`deepseek-flash`;i+=c,a+=p(t,u,b(l,n)),o+=1}return{tokens:i,cost:a,calls:o}}async function L(e=!1){let t=Date.now(),n={tokens:0,cost:0,calls:0},r=null;try{n=I()}catch{r=`db`}let i=await M(e);!r&&i.error&&(r=i.error);let a=x(t,k());return{updatedAt:t,todayTokens:n.tokens,todayCost:n.cost,todayCalls:n.calls,balance:i.value?.amount??null,currency:i.value?.currency??`CNY`,balanceStale:i.stale,peak:a.peak,nextChangeAt:a.nextChangeAt,progress:a.progress,error:r}}var R=(0,e.template)(`<svg viewBox="0 0 16 16"fill=none aria-hidden=true><path d="M6.2 3.5H3.8a.8.8 0 0 0-.8.8v7.9c0 .44.36.8.8.8h7.9a.8.8 0 0 0 .8-.8v-2.4M9.5 2.5h4v4M13.1 2.9 7.6 8.4"stroke=currentColor stroke-width=1.25 stroke-linecap=round stroke-linejoin=round>`),z=(0,e.template)(`<svg class=ocm-warn viewBox="0 0 16 16"fill=none aria-hidden=true><path d="M8 2.4 14.1 13H1.9L8 2.4Z"stroke=currentColor stroke-width=1.2 stroke-linejoin=round></path><path d="M8 6.2v3.1M8 11.4v.1"stroke=currentColor stroke-width=1.3 stroke-linecap=round>`),B=(0,e.template)(`<span>`),V=(0,e.template)(`<div class=ocm-sb><div class=ocm-brand><span class=ocm-mark><svg viewBox="0 0 16 16"fill=currentColor aria-hidden=true><path d="M6 2c.31 0 .58.19.7.47L10 10.73l1.3-3.26A.75.75 0 0 1 12 7h3.25a.75.75 0 0 1 0 1.5h-2.74l-1.82 4.53a.75.75 0 0 1-1.39 0L6 4.77 4.7 8.03A.75.75 0 0 1 4 8.5H.75a.75.75 0 0 1 0-1.5h2.74l1.82-4.53A.75.75 0 0 1 6 2Z"></path></svg></span><span class=ocm-brand-text>DeepSeek</span></div><span class=ocm-sep></span><div class=ocm-seg><span class=ocm-dot></span><span class=ocm-phase-name></span><span class=ocm-countdown></span><span class=ocm-track><span class=ocm-fill></span></span><span class=ocm-next></span></div><span class=ocm-sep></span><div class=ocm-seg><span class=ocm-k></span><span class=ocm-v></span><span class=ocm-u>tokens</span><span class=ocm-cost></span></div><span class=ocm-sep></span><div class=ocm-seg><button class=ocm-link type=button></button><span class=ocm-balance><span class=ocm-v></span></span></div><span class=ocm-spacer></span><span class=ocm-live><span class=ocm-pulse>`),H=`
.ocm-sb {
  position: relative;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  height: 30px;
  padding: 0 14px;
  border-top: 1px solid var(--v2-border-border-muted, #21262d);
  background: var(--v2-background-bg-deep, #0d1117);
  color: var(--v2-text-text-muted, #8b949e);
  font-family: inherit;
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  -webkit-font-smoothing: antialiased;
  --ocm-peak: var(--v2-orange-400, #e3b341);
  --ocm-live: var(--v2-green-400, #3fb950);
}

.ocm-brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--v2-text-text-base, #c9d1d9);
  font-weight: 500;
  letter-spacing: .01em;
  flex: none;
}

.ocm-mark {
  width: 13px;
  height: 13px;
  border-radius: 4px;
  display: grid;
  place-items: center;
  background: var(--v2-text-text-accent, #58a6ff);
  color: #fff;
  flex: none;
}

.ocm-mark svg {
  width: 9px;
  height: 9px;
}

.ocm-seg {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: none;
}

.ocm-sep {
  width: 1px;
  height: 11px;
  flex: none;
  background: var(--v2-border-border-muted, rgba(255,255,255,.08));
}

.ocm-k {
  color: var(--v2-text-text-faint, #6e7681);
  flex: none;
}

.ocm-v {
  color: var(--v2-text-text-base, #c9d1d9);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.ocm-u {
  color: var(--v2-text-text-faint, #6e7681);
}

.ocm-cost {
  color: var(--v2-text-text-accent, #58a6ff);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: .01em;
}

.ocm-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex: none;
  background: var(--v2-text-text-accent, #58a6ff);
  box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--v2-text-text-accent, #58a6ff) 15%, transparent);
}

.ocm-phase-name {
  color: var(--v2-text-text-accent, #58a6ff);
  font-weight: 500;
}

.ocm-countdown {
  color: var(--v2-text-text-muted, #8b949e);
  font-variant-numeric: tabular-nums;
}

.ocm-track {
  position: relative;
  width: 46px;
  height: 3px;
  flex: none;
  margin: 0 1px;
  border-radius: 999px;
  background: var(--v2-border-border-muted, rgba(255,255,255,.09));
  overflow: hidden;
}

.ocm-fill {
  position: absolute;
  inset: 0 auto 0 0;
  min-width: 2px;
  border-radius: 999px;
  background: var(--v2-text-text-accent, #58a6ff);
  transition: width .4s ease;
}

.ocm-next {
  color: var(--v2-text-text-faint, #6e7681);
  font-variant-numeric: tabular-nums;
}

.ocm-sb.ocm-peak .ocm-dot,
.ocm-sb.ocm-peak .ocm-fill {
  background: var(--ocm-peak);
}

.ocm-sb.ocm-peak .ocm-dot {
  box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--ocm-peak) 16%, transparent);
}

.ocm-sb.ocm-peak .ocm-phase-name { color: var(--ocm-peak); }

.ocm-link {
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  font: inherit;
  line-height: 1;
  color: var(--v2-text-text-faint, #6e7681);
  cursor: pointer;
  border-radius: 3px;
}

.ocm-link:hover { color: var(--v2-text-text-base, #c9d1d9); }

.ocm-link svg {
  width: 10px;
  height: 10px;
  opacity: .7;
  vertical-align: -1px;
}

.ocm-balance {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ocm-warn {
  width: 12px;
  height: 12px;
  flex: none;
  color: var(--ocm-peak);
}

.ocm-spacer { flex: 1; }

.ocm-live {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--v2-text-text-faint, #6e7681);
  flex: none;
}

.ocm-pulse {
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: var(--ocm-live);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ocm-live) 14%, transparent);
}

.ocm-skeleton { opacity: .45; }

@media (max-width: 860px) {
  .ocm-brand-text, .ocm-u, .ocm-next { display: none; }
  .ocm-track { width: 32px; }
}

@media (max-width: 680px) {
  .ocm-k, .ocm-live { display: none; }
  .ocm-sep { display: none; }
  .ocm-sb { gap: 9px; }
}

@media (max-width: 500px) {
  .ocm-countdown { display: none; }
  .ocm-brand-text { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .ocm-fill { transition: none; }
}
`;function U(e){return e===`CNY`?`¥`:e===`USD`?`$`:e+` `}function W(e){return e.endsWith(`.0`)?e.slice(0,-2):e}function G(e){return e>=1e9?W((e/1e9).toFixed(1))+`B`:e>=1e6?W((e/1e6).toFixed(1))+`M`:e>=1e3?W((e/1e3).toFixed(1))+`K`:String(Math.round(e))}function K(e){return e<=0?`¥0.0000`:e<1?`¥`+e.toFixed(4):e<100?`¥`+e.toFixed(2):`¥`+e.toFixed(1)}function q(e,t){let n=e>=100?1:2;return U(t)+e.toFixed(n)}function J(e){return new Intl.DateTimeFormat(`en-GB`,{timeZone:`Asia/Shanghai`,hour:`2-digit`,minute:`2-digit`,hour12:!1}).format(new Date(e))}function Y(e,t){let n=Math.max(0,Math.ceil((e-t)/6e4)),r=Math.floor(n/1440),i=Math.floor(n%1440/60),a=n%60;return r>0?`${r}d ${i}h`:i>0?`${i}h ${a}m`:`${a}m`}function X(){return R()}function Z(){return z()}function Q(n){let r=()=>n.status(),i=()=>n.fallbackError()||r()?.error||null,a=()=>!r(),o=()=>r()?.peak??!1,s=()=>o()?n.zh()?`峰时`:`Peak`:n.zh()?`谷时`:`Off-peak`,c=()=>{let e=r()?.balance;return e!=null&&e<5},l=()=>c()||i()===`balance`||i()===`no_key`||r()?.balanceStale,u=()=>i()===`db`,d=()=>{switch(i()){case`no_key`:return n.zh()?`未找到 DeepSeek API Key`:`No DeepSeek API key found`;case`balance`:return n.zh()?`余额刷新失败`:`Balance refresh failed`;case`db`:return n.zh()?`无法读取 OpenCode 数据库`:`Could not read the OpenCode database`;case`offline`:return n.zh()?`主进程未就绪`:`Main process unavailable`;default:return``}},f=()=>{if(a())return n.zh()?`正在读取 DeepSeek 用量`:`Loading DeepSeek usage`;let e=[];return i()&&e.push(d()),e.push((n.zh()?`今日 `:`Today `)+r().todayTokens.toLocaleString(`en-US`)+(n.zh()?` tokens，`:` tokens, `)+r().todayCalls+(n.zh()?` 次调用`:` calls`)),r().balance!==null&&e.push((n.zh()?`余额 `:`Balance `)+q(r().balance,r().currency)),e.push(n.zh()?`费用按 DeepSeek 官方人民币价估算`:`Cost estimated with DeepSeek's official CNY prices`),e.join(` · `)};return(()=>{var i=V(),c=i.firstChild.nextSibling.nextSibling,p=c.firstChild.nextSibling,m=p.nextSibling,h=m.nextSibling,g=h.firstChild,_=h.nextSibling,v=c.nextSibling.nextSibling,y=v.firstChild,b=y.nextSibling,x=b.nextSibling.nextSibling,S=v.nextSibling.nextSibling,C=S.firstChild,w=C.nextSibling,T=w.firstChild,E=S.nextSibling.nextSibling;return E.firstChild,(0,e.insert)(p,s),(0,e.insert)(m,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?``:Y(r().nextChangeAt,r().updatedAt)})()),(0,e.insert)(_,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?``:J(r().nextChangeAt)})()),(0,e.insert)(y,()=>n.zh()?`今日`:`Today`),(0,e.insert)(b,(()=>{var t=(0,e.memo)(()=>!!(a()||u()));return()=>t()?`—`:G(r().todayTokens)})()),(0,e.insert)(x,(()=>{var t=(0,e.memo)(()=>!!(a()||u()));return()=>t()?`—`:K(r().todayCost)})()),(0,e.addEventListener)(C,`click`,n.onOpenBalance,!0),(0,e.insert)(C,()=>n.zh()?`余额`:`Balance`,null),(0,e.insert)(C,(0,e.createComponent)(X,{}),null),(0,e.insert)(T,(()=>{var t=(0,e.memo)(()=>!!(a()||r()?.balance===null||r()?.balance===void 0));return()=>t()?`—`:q(r().balance,r().currency)})()),(0,e.insert)(w,(0,e.createComponent)(t.Show,{get when(){return l()},get children(){var t=B();return(0,e.insert)(t,(0,e.createComponent)(Z,{})),(0,e.effect)(()=>(0,e.setAttribute)(t,`title`,d()||(n.zh()?`余额偏低`:`Low balance`))),t}}),null),(0,e.insert)(E,()=>n.zh()?`5 秒刷新`:`5s refresh`,null),(0,e.effect)(t=>{var s=!!o(),c=!!a(),l=f(),u=`${Math.max(2,Math.min(100,(r()?.progress??0)*100))}%`,d=n.zh()?`打开 DeepSeek 开放平台`:`Open the DeepSeek platform`;return s!==t.e&&i.classList.toggle(`ocm-peak`,t.e=s),c!==t.t&&i.classList.toggle(`ocm-skeleton`,t.t=c),l!==t.a&&(0,e.setAttribute)(i,`title`,t.a=l),u!==t.o&&(0,e.setStyleProperty)(g,`width`,t.o=u),d!==t.i&&(0,e.setAttribute)(C,`title`,t.i=d),t},{e:void 0,t:void 0,a:void 0,o:void 0,i:void 0}),i})()}var $=n.Plugin.define({setup(r){let[i,a]=(0,t.createSignal)(),[o,s]=(0,t.createSignal)(null),[c,u]=(0,t.createSignal)(!1),d=()=>r.locale.locale().toLowerCase().startsWith(`zh`),f=r.main(l),p=!1,m=async()=>{if(!(p||r.signal.aborted)){p=!0;try{let e=await f.status({signal:r.signal});if(r.signal.aborted)return;a(e),s(null)}catch{r.signal.aborted||s(`offline`)}finally{p=!1}}};m();let h=setInterval(m,5e3),g=()=>void m();window.addEventListener(`focus`,g),(0,t.onCleanup)(()=>{clearInterval(h),window.removeEventListener(`focus`,g)}),r.add(n.Style,H),r.add(n.Slot,{at:`window.bottom`,render:()=>(0,e.createComponent)(t.Show,{get when(){return(0,e.memo)(()=>!c())()&&!r.router.path().startsWith(`/settings`)},get children(){return(0,e.createComponent)(Q,{status:i,fallbackError:o,zh:d,onOpenBalance:()=>r.system.openExternal(`https://platform.deepseek.com/top_up`)})}})}),r.add(n.Command,{id:`toggle`,title:d()?`显示/隐藏 DeepSeek 状态栏`:`Show/hide the DeepSeek status bar`,description:d()?`今日 tokens、费用、余额与峰谷时段`:`Today's tokens, cost, balance and peak period`,section:`general`,run:()=>{u(e=>!e)}}),r.add(n.Command,{id:`refresh`,title:d()?`刷新 DeepSeek 状态栏`:`Refresh the DeepSeek status bar`,description:d()?`立即重新读取今日用量与余额`:`Re-read today's usage and balance now`,section:`general`,run:()=>void m()})},main(e){e.provide(l,{status:()=>L(!1)})}});(0,e.delegateEvents)([`click`]),exports.default=$;