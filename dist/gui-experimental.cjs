Object.defineProperties(exports,{__esModule:{value:!0},[Symbol.toStringTag]:{value:`Module`}});let e=require("solid-js/web"),t=require("solid-js"),n=require("@opencode/plugin/gui"),r=require("effect"),i=require("node:fs"),a=require("node:os"),o=require("node:path"),s=require("node:sqlite");var c=r.Schema.Struct({updatedAt:r.Schema.Number,todayTokens:r.Schema.Number,todayCost:r.Schema.Number,todayCalls:r.Schema.Number,balance:r.Schema.NullOr(r.Schema.Number),currency:r.Schema.String,balanceStale:r.Schema.Boolean,peak:r.Schema.Boolean,nextChangeAt:r.Schema.Number,progress:r.Schema.Number,error:r.Schema.NullOr(r.Schema.String)}),l=n.Ipc.define({id:`opencode-cost-meter.status`,methods:{status:{input:r.Schema.Struct({server:r.Schema.optional(r.Schema.String),refresh:r.Schema.optional(r.Schema.Boolean)}),output:c}}}),u={flash:{hit:.02,miss:1,out:4},pro:{hit:.15,miss:4.5,out:13.5}};function d(e){return e.trim().toLowerCase().includes(`pro`)?`pro`:`flash`}function f(e,t){let n=u[d(e)];return t?{hit:n.hit*2,miss:n.miss*2,out:n.out*2}:n}function p(e,t,n){let r=f(t,n);return(e.input*r.miss+e.cacheRead*r.hit+e.cacheWrite*r.miss+(e.output+e.reasoning)*r.out)/1e6}function m(e){return e.input+e.output+e.reasoning+e.cacheRead+e.cacheWrite}var h=288e5,g=6e4,_=60*g,v=11520;function y(e){let t=new Date(e+h);return{date:t.toISOString().slice(0,10),day:t.getUTCDay(),hour:t.getUTCHours(),minute:t.getUTCMinutes()}}function b(e){let t=new Date(e+h);return Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate())-h}function x(e,t){let n=b(e),r=e+1,i=[];for(let[e,a]of[[9,12],[14,18]]){let o=n+e*_,s=n+a*_;if(!S(o+g,t))continue;let c=Math.max(o,n),l=Math.min(s,r);c<l&&i.push([c,l])}return i}function S(e,t){let n=y(e);if(n.day===0||n.day===6||t.has(n.date))return!1;let r=n.hour*60+n.minute;return r>=540&&r<720||r>=840&&r<1080}function C(e,t){let n=S(e,t),r=Math.floor(e/g)*g,i=r;for(let e=0;e<v&&(r+=g,S(r,t)===n);e++);for(let e=0;e<v&&S(i-g,t)===n;e++)i-=g;let a=Math.max(g,r-i);return{peak:n,progress:Math.min(1,Math.max(0,(e-i)/a)),nextChangeAt:r,nextPeak:S(r+g,t)}}var ee=new Set(`2026-01-01.2026-01-02.2026-01-03.2026-02-15.2026-02-16.2026-02-17.2026-02-18.2026-02-19.2026-02-20.2026-02-21.2026-02-22.2026-04-04.2026-04-05.2026-04-06.2026-05-01.2026-05-02.2026-05-03.2026-05-04.2026-05-05.2026-06-19.2026-06-20.2026-06-21.2026-09-25.2026-09-26.2026-09-27.2026-10-01.2026-10-02.2026-10-03.2026-10-04.2026-10-05.2026-10-06.2026-10-07.2027-01-01.2027-01-02.2027-01-03.2027-02-05.2027-02-06.2027-02-07.2027-02-08.2027-02-09.2027-02-10.2027-02-11.2027-02-12.2027-04-03.2027-04-04.2027-04-05.2027-05-01.2027-05-02.2027-05-03.2027-05-04.2027-05-05.2027-06-09.2027-09-15.2027-10-01.2027-10-02.2027-10-03.2027-10-04.2027-10-05.2027-10-06.2027-10-07`.split(`.`)),w=6e4,T=`https://api.deepseek.com/user/balance`,E={key:``,at:0,value:null};function D(){return process.env.XDG_DATA_HOME||(0,o.join)((0,a.homedir)(),`.local`,`share`)}function O(){return(0,o.join)(D(),`opencode`)}function k(){return process.env.OPENCODE_DB||(0,o.join)(O(),`opencode.db`)}function A(){let e=(process.env.DEEPSEEK_HOLIDAYS??``).split(`,`).map(e=>e.trim()).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e));return new Set([...ee,...e])}function j(e){try{return(0,i.existsSync)(e)?JSON.parse((0,i.readFileSync)(e,`utf8`)):void 0}catch{}}function M(){let e=k(),t;if((0,i.existsSync)(e))try{t=new s.DatabaseSync(e,{readOnly:!0,timeout:3e3});let n=t.prepare(`SELECT value FROM credential WHERE integration_id IN ('deepseek', 'deepseek-official') ORDER BY COALESCE(active, 0) DESC, time_created DESC LIMIT 10`).all();for(let e of n){if(e.value===void 0||e.value===null)continue;let t=typeof e.value==`string`?e.value:new TextDecoder().decode(e.value);try{let e=JSON.parse(t);if((e.type===`key`||e.type===`api`)&&typeof e.key==`string`){let t=e.key.trim();if(t)return t}}catch{}}}catch{}finally{t?.close()}}function N(){let e=process.env.DEEPSEEK_API_KEY?.trim();if(e)return e;let t=M();if(t)return t;let n=j((0,o.join)(O(),`account.json`));if(n?.accounts)for(let e of Object.values(n.accounts)){if(!e||typeof e!=`object`)continue;let t=e;if(t.serviceID!==`deepseek`&&t.serviceID!==`deepseek-official`||t.credential?.type!==`api`)continue;let n=t.credential.key?.trim();if(n)return n}let r=j((0,o.join)(O(),`auth.json`)),i=r?.deepseek??r?.[`deepseek-official`];if(i?.type===`api`&&i.key?.trim())return i.key.trim()}function P(e){let t=e;if(typeof e==`string`)try{t=JSON.parse(e)}catch{return}if(!t||typeof t!=`object`)return;let n=t;if((n.type===`key`||n.type===`api`)&&typeof n.key==`string`){let e=n.key.trim();if(e)return e}}function te(e){let t=Array.isArray(e)?e:e?.data;if(!Array.isArray(t))return;let n=t.filter(e=>!!e&&typeof e==`object`&&(e.integrationID===`deepseek`||e.integrationID===`deepseek-official`)).sort((e,t)=>Number(!!t.active)-Number(!!e.active));for(let e of n){let t=P(e.value);if(t)return t}}async function F(e,t){if(!t){let e=E.value;return{value:e,stale:e!==null,error:`no_key`}}let n=E.key===t?E:{key:t,at:0,value:null},r=Date.now()-n.at<w;if(!e&&r&&n.at>0)return{value:n.value,stale:!1,error:null};try{let e=await fetch(T,{headers:{Authorization:`Bearer ${t}`,Accept:`application/json`},signal:AbortSignal.timeout(1e4)});if(!e.ok)throw Error(`balance HTTP ${e.status}`);let n=await e.json();if(n.is_available===!1)throw Error(`balance unavailable`);let r=Array.isArray(n.balance_infos)?n.balance_infos:[],i=r.find(e=>e.currency===`CNY`)??r[0],a=Number(i?.total_balance);if(!Number.isFinite(a))throw Error(`balance missing`);let o={amount:a,currency:i?.currency||`CNY`};return E={key:t,at:Date.now(),value:o},{value:o,stale:!1,error:null}}catch{return{value:n.value,stale:n.value!==null,error:`balance`}}}function I(e,t,n){let r=new URL(e.url);r.pathname.endsWith(`/`)||(r.pathname+=`/`);let i=new URL(t.replace(/^\//,``),r);if(n)for(let[e,t]of Object.entries(n))t!==void 0&&i.searchParams.set(e,String(t));return i}async function L(e,t,n){let r=await fetch(I(e,t,n),{headers:{...e.headers,Accept:`application/json`},signal:AbortSignal.timeout(1e4)});if(!r.ok)throw Error(`server HTTP ${r.status}`);return r.json()}async function R(e){return process.env.DEEPSEEK_API_KEY?.trim()||te(await L(e,`api/credential`))}function z(e,t,n){if(!(0,i.existsSync)(e))throw Error(`database missing`);let r=new s.DatabaseSync(e,{readOnly:!0,timeout:3e3});try{let e=[],i=i=>{try{let a=r.prepare(i);for(let r of a.all(t,n)){let t=String(r.id??``),n=Number(r.t??0),i=r.d;t&&Number.isFinite(n)&&i!=null&&e.push({id:t,time:n,data:typeof i==`string`?i:new TextDecoder().decode(i)})}}catch{}};return i(`SELECT id, time_created AS t, data AS d FROM session_message WHERE type = 'assistant' AND time_created >= ? AND time_created < ?`),i(`SELECT id, time_created AS t, data AS d FROM message WHERE time_created >= ? AND time_created < ?`),e}finally{r.close()}}function B(e){return typeof e==`number`&&Number.isFinite(e)?e:0}function V(e){if(!e||typeof e!=`object`)return{input:0,output:0,reasoning:0,cacheRead:0,cacheWrite:0};let t=e;return{input:B(t.input),output:B(t.output),reasoning:B(t.reasoning),cacheRead:B(t.cache?.read),cacheWrite:B(t.cache?.write)}}function H(e,t){return{input:e.input+t.input,output:e.output+t.output,reasoning:e.reasoning+t.reasoning,cacheRead:e.cacheRead+t.cacheRead,cacheWrite:e.cacheWrite+t.cacheWrite}}function U(e,t){return{input:Math.max(0,e.input-t.input),output:Math.max(0,e.output-t.output),reasoning:Math.max(0,e.reasoning-t.reasoning),cacheRead:Math.max(0,e.cacheRead-t.cacheRead),cacheWrite:Math.max(0,e.cacheWrite-t.cacheWrite)}}function W(e){let t=e&&typeof e==`object`&&`data`in e?e.data:e,n=new Map,r=0,i=Array.isArray(t?.models)?t.models:[];for(let e of i){if(!e||typeof e!=`object`)continue;let t=e;if(t.model?.providerID!==`deepseek`)continue;let i=typeof t.model.id==`string`&&t.model.id?t.model.id:`deepseek-flash`,a=V(t.tokens);r+=B(t.steps);let o=n.get(i);n.set(i,o?H(o,a):a)}return{byModel:n,calls:r}}async function G(e,t,n){let r=b(t),i=t+1,a=x(t,n),o=(e,t)=>({from:e,to:t,timezone:`Asia/Shanghai`,tools:`none`}),[s,...c]=await Promise.all([L(e,`api/experimental/session/stats`,o(r,i)),...a.map(([t,n])=>L(e,`api/experimental/session/stats`,o(t,n)))]),l=W(s),u=new Map;for(let e of c)for(let[t,n]of W(e).byModel){let e=u.get(t);u.set(t,e?H(e,n):n)}let d=V(void 0),f=0,h=0;for(let[e,t]of l.byModel){let n=u.get(e)??d;f+=m(t),h+=p(U(t,n),e,!1),h+=p(n,e,!0)}return{tokens:f,cost:h,calls:l.calls}}function K(){let e=Date.now(),t=b(e),n=A(),r=new Set,i=0,a=0,o=0;for(let s of z(k(),t,e+1)){if(r.has(s.id))continue;r.add(s.id);let e;try{e=JSON.parse(s.data)}catch{continue}if(e.role&&e.role!==`assistant`||(e.providerID??e.model?.providerID)!==`deepseek`)continue;let t=V(e.tokens),c=m(t);if(c<=0)continue;let l=Number(e.time?.created??s.time),u=e.modelID??e.model?.id??`deepseek-flash`;i+=c,a+=p(t,u,S(l,n)),o+=1}return{tokens:i,cost:a,calls:o}}async function q(e=!1,t={kind:`local`}){let n=Date.now(),r=A(),i={tokens:0,cost:0,calls:0},a=null,o,s=!1;if(t.kind===`remote`){try{i=await G(t.endpoint,n,r)}catch{a=`server`}try{o=await R(t.endpoint)}catch{s=!0}}else if(t.kind===`missing`)a=`server`;else{try{i=K()}catch{a=`db`}o=N()}let c=s?{value:null,stale:!1,error:`balance`}:await F(e,o);!a&&c.error&&(a=c.error);let l=C(n,r);return{updatedAt:n,todayTokens:i.tokens,todayCost:i.cost,todayCalls:i.calls,balance:c.value?.amount??null,currency:c.value?.currency??`CNY`,balanceStale:c.stale,peak:l.peak,nextChangeAt:l.nextChangeAt,progress:l.progress,error:a}}var J=(0,e.template)(`<svg class=ocm-warn viewBox="0 0 16 16"fill=none aria-hidden=true><path d="M8 2.4 14.1 13H1.9L8 2.4Z"stroke=currentColor stroke-width=1.2 stroke-linejoin=round></path><path d="M8 6.2v3.1M8 11.4v.1"stroke=currentColor stroke-width=1.3 stroke-linecap=round>`),Y=(0,e.template)(`<span class=ocm-cost>`),X=(0,e.template)(`<span class=ocm-sep>·`),Z=(0,e.template)(`<span class=ocm-balance>`),ne=(0,e.template)(`<span class=ocm-dot>`),re=(0,e.template)(`<span class=ocm-phase>`),ie=(0,e.template)(`<span class=ocm-count>`),ae=(0,e.template)(`<button type=button class=ocm-chip>`),oe=`
.ocm-chip {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  margin: 0;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--v2-text-text-muted, #8b949e);
  font-family: inherit;
  font-size: 12px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  letter-spacing: .005em;
  white-space: nowrap;
  user-select: none;
  cursor: pointer;
  text-align: left;
  -webkit-app-region: no-drag;
  opacity: .82;
  transition: opacity .12s ease, background .12s ease, border-color .12s ease;
}

.ocm-chip:focus-visible {
  outline: 1px solid var(--v2-text-text-muted, #8b949e);
  outline-offset: 1px;
  opacity: 1;
}

.ocm-chip:hover {
  opacity: 1;
  background: var(--v2-background-bg-layer-02, #161b22);
  border-color: var(--v2-border-border-muted, #21262d);
}

.ocm-cost {
  color: var(--v2-text-text-base, #c9d1d9);
  font-weight: 500;
}

.ocm-balance {
  color: var(--v2-text-text-muted, #8b949e);
}

.ocm-sep {
  color: var(--v2-text-text-faint, #6e7681);
  opacity: .55;
}

.ocm-dot {
  box-sizing: border-box;
  width: 5px;
  height: 5px;
  flex: none;
  border: 1px solid var(--v2-text-text-faint, #6e7681);
  border-radius: 999px;
  background: transparent;
  opacity: .9;
}

.ocm-phase {
  color: var(--v2-text-text-faint, #6e7681);
}

.ocm-chip.ocm-peak .ocm-dot {
  border-color: var(--v2-orange-400, #e3b341);
  background: var(--v2-orange-400, #e3b341);
}

.ocm-chip.ocm-peak .ocm-phase {
  color: var(--v2-orange-400, #e3b341);
}

.ocm-count {
  color: var(--v2-text-text-faint, #6e7681);
}

.ocm-chip.ocm-peak .ocm-count {
  color: var(--v2-text-text-muted, #8b949e);
}

.ocm-warn {
  width: 10px;
  height: 10px;
  flex: none;
  color: var(--v2-orange-400, #e3b341);
}

.ocm-skeleton {
  opacity: .35;
}

@media (prefers-reduced-motion: reduce) {
  .ocm-chip { transition: none; }
}
`;function se(e){return e===`CNY`?`¥`:e===`USD`?`$`:e+` `}function Q(e){return e<=0?`¥0.0000`:e<1?`¥`+e.toFixed(4):e<100?`¥`+e.toFixed(2):`¥`+e.toFixed(1)}function $(e,t){let n=e>=100?1:2;return se(t)+e.toFixed(n)}function ce(e){return new Intl.DateTimeFormat(`en-GB`,{timeZone:`Asia/Shanghai`,hour:`2-digit`,minute:`2-digit`,hour12:!1}).format(new Date(e))}function le(e,t){let n=Math.max(0,Math.ceil((e-t)/6e4)),r=Math.floor(n/1440),i=Math.floor(n%1440/60),a=n%60;return r>0?`${r}d ${i}h`:i>0?`${i}h ${a}m`:`${a}m`}function ue(){return J()}function de(n){let r=()=>n.status(),i=()=>n.fallbackError()||r()?.error||null,a=()=>!r(),o=()=>r()?.peak??!1,s=()=>{let e=r()?.balance;return e!=null&&e<5},c=()=>s()||i()===`balance`||i()===`no_key`||i()===`server`||r()?.balanceStale,l=()=>i()===`db`||i()===`server`,u=()=>{switch(i()){case`no_key`:return n.zh()?`未找到 DeepSeek API Key`:`No DeepSeek API key found`;case`balance`:return n.zh()?`余额刷新失败`:`Balance refresh failed`;case`db`:return n.zh()?`无法读取 OpenCode 数据库`:`Could not read the OpenCode database`;case`server`:return n.zh()?`无法读取远程 OpenCode 用量`:`Could not read the remote OpenCode usage`;case`offline`:return n.zh()?`主进程未就绪`:`Main process unavailable`;default:return``}},d=()=>a()?``:o()?`PEAK`:`OFF`,f=()=>{if(a())return n.zh()?`正在读取 DeepSeek 用量`:`Loading DeepSeek usage`;let e=[];i()&&e.push(u());let t=r();return e.push((n.zh()?`今日 `:`Today `)+t.todayTokens.toLocaleString(`en-US`)+` tokens · `+t.todayCalls+(n.zh()?` 次调用`:` calls`)),e.push((n.zh()?`费用 `:`Cost `)+Q(t.todayCost)+(n.zh()?`（官方人民币价估算）`:` (official CNY estimate)`)),t.balance!==null&&e.push((n.zh()?`余额 `:`Balance `)+$(t.balance,t.currency)),e.push(d()+(n.zh()?`，下次切换 `:`, next change `)+ce(t.nextChangeAt)+(n.zh()?`（北京时间）`:` Beijing`)),e.push(n.zh()?`点击打开 DeepSeek 开放平台`:`Click to open the DeepSeek platform`),e.join(` · `)},p=n.Tooltip;return(0,e.createComponent)(p,{get value(){return f()},placement:`bottom`,get children(){var i=ae();return(0,e.addEventListener)(i,`click`,n.onOpen,!0),(0,e.insert)(i,(0,e.createComponent)(t.Show,{get when(){return!n.compact()},get fallback(){return(()=>{var t=Y();return(0,e.insert)(t,(()=>{var t=(0,e.memo)(()=>!!(a()||l()));return()=>t()?`—`:Q(r().todayCost)})()),t})()},get children(){return[(()=>{var t=Y();return(0,e.insert)(t,(()=>{var t=(0,e.memo)(()=>!!(a()||l()));return()=>t()?`—`:Q(r().todayCost)})()),t})(),X(),(()=>{var t=Z();return(0,e.insert)(t,(()=>{var t=(0,e.memo)(()=>!!(a()||r()?.balance===null||r()?.balance===void 0));return()=>t()?`—`:$(r().balance,r().currency)})()),t})(),(0,e.createComponent)(t.Show,{get when(){return c()},get children(){return(0,e.createComponent)(ue,{})}}),X(),ne(),(()=>{var t=re();return(0,e.insert)(t,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?``:d()})()),t})(),(()=>{var t=ie();return(0,e.insert)(t,(()=>{var t=(0,e.memo)(()=>!!a());return()=>t()?``:le(r().nextChangeAt,r().updatedAt)})()),t})()]}})),(0,e.effect)(t=>{var n=!!o(),r=!!a(),s=f();return n!==t.e&&i.classList.toggle(`ocm-peak`,t.e=n),r!==t.t&&i.classList.toggle(`ocm-skeleton`,t.t=r),s!==t.a&&(0,e.setAttribute)(i,`aria-label`,t.a=s),t},{e:void 0,t:void 0,a:void 0}),i}})}var et=n.Plugin.define({setup(r){let[i,a]=(0,t.createSignal)(),[o,s]=(0,t.createSignal)(null),c=()=>r.locale.locale().toLowerCase().startsWith(`zh`),u=r.main(l),d=()=>{},f,p=!0;(0,t.createEffect)(()=>{let e=r.sessions.current()?.server.id;(p||e!==f)&&(p=!1,f=e,a(void 0),s(null));let n=!1,i=async(t=!1)=>{if(!(n||r.signal.aborted)){n=!0;try{let n=e===void 0?{refresh:t}:{server:e,refresh:t},i=await u.status(n,{signal:r.signal});if(r.signal.aborted||f!==e)return;a(i),s(null)}catch{!r.signal.aborted&&f===e&&s(`offline`)}finally{n=!1}}};d=e=>void i(e),i();let o=setInterval(()=>void i(),5e3),c=()=>void i();window.addEventListener(`focus`,c),(0,t.onCleanup)(()=>{clearInterval(o),window.removeEventListener(`focus`,c)})}),r.add(n.Style,oe),r.add(n.Slot,{at:`session.header`,order:10,render:t=>(0,e.createComponent)(de,{status:i,fallbackError:o,compact:()=>t.compact,zh:c,onOpen:()=>r.system.openExternal(`https://platform.deepseek.com/`),get Tooltip(){return r.ui.Tooltip}})}),r.add(n.Command,{id:`refresh`,title:c()?`刷新 DeepSeek 费用`:`Refresh DeepSeek cost`,description:c()?`立即重新读取今日用量与余额`:`Re-read today's usage and balance now`,section:`general`,run:()=>d(!0)})},main(e){e.provide(l,{status:({server:t,refresh:n})=>{let r={kind:`local`};if(t&&t!==`sidecar`){let n=e.serverEndpoints.get(t);n?n.sameMachine||(r={kind:`remote`,endpoint:{url:n.url,headers:n.headers}}):r={kind:`missing`}}return q(!!n,r)}})}});(0,e.delegateEvents)([`click`]),exports.default=et;