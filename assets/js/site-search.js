/* CT-01 Global Search — Pagefind client; never queries a paid endpoint */
(function(){
"use strict";
const root=()=>new URL((document.body.dataset.root||".")+"/",document.baseURI);
const french=()=>document.documentElement.lang.toLowerCase().startsWith("fr");
const labels=()=>french()?{placeholder:"Rechercher sur le site...",all:"Voir tous les résultats",none:"Aucun résultat trouvé",loading:"Recherche...",error:"Recherche momentanément indisponible",search:"Rechercher"}:{placeholder:"ابحث في الموقع...",all:"عرض جميع النتائج",none:"لا توجد نتائج مطابقة",loading:"جارٍ البحث...",error:"البحث غير متاح حاليًا",search:"بحث"};
const resultUrl=()=>new URL((french()?"fr/search.html":"search.html"),root()).href;
const category=(url)=>{let p=new URL(url,location.origin).pathname;if(p.startsWith("/fr/"))p=p.slice(3);if(p==="/accounting/"||p==="/accounting/index.html")return "accounting";if(p==="/services.html"||p.startsWith("/services/"))return "services";if(p.startsWith("/courses/"))return "courses";if(p==="/tools.html"||p.startsWith("/tools/"))return "tools";if(p.startsWith("/resources/")||p.startsWith("/templates/"))return "resources";return "learn"};
const catLabel=(key)=>({ar:{accounting:"المختبر المحاسبي",learn:"التعلم",courses:"الدورات",tools:"الأدوات المجانية",resources:"القوالب المجانية",services:"الخدمات"},fr:{accounting:"Laboratoire AFL",learn:"Apprendre",courses:"Formations",tools:"Outils gratuits",resources:"Modèles gratuits",services:"Services"}}[french()?"fr":"ar"][key]||key);
let enginePromise;
function engine(){return enginePromise||(enginePromise=import(new URL("pagefind/pagefind.js",root()).href).then(async m=>{await m.init();return m}).catch(e=>{enginePromise=null;throw e}))}
// Expand exact accounting aliases using indexed public results only.
const accountingAlias=q=>/^(?:المحاسبة|محاسبة|المختبر المحاسبي|comptabilit[eé]|comptable|laboratoire comptable|afl)$/iu.test(q.normalize("NFC").trim());
async function search(q){
 if(q.trim().length<2)return [];
 const api=await engine();
 const load=async term=>{const data=await api.search(term);const detail=await Promise.all((data?.results||[]).slice(0,400).map(x=>x.data()));return detail.filter(x=>{const p=new URL(x.url,location.origin).pathname;return french()?p.startsWith("/fr/"):!p.startsWith("/fr/")})};
 const original=await load(q);
 if(!accountingAlias(q))return original;
 const expected=french()?"/fr/accounting/":"/accounting/";
 const isOverview=x=>new URL(x.url,location.origin).pathname.replace(/index\.html$/,"")===expected;
 const overview=original.find(isOverview)||(await load("AFL")).find(isOverview);
 return overview?[overview,...original.filter(x=>!isOverview(x))]:original;
}
function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function safeHref(path){try{const u=new URL(path,location.origin);return u.origin===location.origin?u.href:null}catch{return null}}
function formatResult(x){const url=safeHref(x.url);if(!url)return null;const cat=category(url);const item=node("a","ct-global-search__item");item.href=url;item.append(node("small","",catLabel(cat)),node("strong","",x.meta?.title||x.title||url));return item}
function setupHeader(){const entry=document.querySelector("#header-placeholder .subscriber-global-entry");if(!entry||entry.dataset.ctSearchInit)return;entry.dataset.ctSearchInit="1";const wrap=entry.querySelector(".container");if(!wrap)return;wrap.classList.add("ct-global-search-bar");const form=node("form","ct-global-search ct-global-search__formhost");form.className="ct-global-search";form.dir=french()?"ltr":"rtl";form.setAttribute("role","search");const inner=node("div","ct-global-search__form");const input=node("input","ct-global-search__input");input.type="search";input.name="q";input.autocomplete="off";input.placeholder=labels().placeholder;input.setAttribute("aria-label",labels().placeholder);input.setAttribute("aria-autocomplete","list");input.setAttribute("aria-expanded","false");const submit=node("button","ct-global-search__submit","⌕");submit.type="submit";submit.setAttribute("aria-label",labels().search);const dropdown=node("div","ct-global-search__dropdown");dropdown.hidden=true;dropdown.setAttribute("role","status");inner.append(input,submit);form.append(inner,dropdown);wrap.append(form);
let serial=0,items=[],active=-1;
function hide(){dropdown.hidden=true;input.setAttribute("aria-expanded","false");items=[];active=-1}
function activate(i){if(!items.length)return;active=(i+items.length)%items.length;items.forEach((x,j)=>{x.style.background=j===active?"#f5f7fa":""});items[active].scrollIntoView({block:"nearest"})}
async function suggest(){const n=++serial,q=input.value.trim();if(q.length<2){hide();return}dropdown.hidden=false;input.setAttribute("aria-expanded","true");dropdown.replaceChildren(node("div","ct-global-search__empty",labels().loading));try{const rows=(await search(q)).slice(0,6);if(n!==serial)return;dropdown.replaceChildren();if(!rows.length)dropdown.append(node("div","ct-global-search__empty",labels().none));else{rows.forEach(x=>{const a=formatResult(x);if(a)dropdown.append(a)});const all=node("a","ct-global-search__all",labels().all);all.href=resultUrl()+"?q="+encodeURIComponent(q);dropdown.append(all)}items=[...dropdown.querySelectorAll("a")];active=-1}catch(e){if(n===serial)dropdown.replaceChildren(node("div","ct-global-search__empty",labels().error))}}
let debounce;input.addEventListener("input",()=>{clearTimeout(debounce);debounce=setTimeout(suggest,220)});
input.addEventListener("keydown",e=>{if(e.key==="Escape"){hide();return}if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(items.length){e.preventDefault();activate(active+(e.key==="ArrowDown"?1:-1))}}if(e.key==="Enter"&&active>=0){e.preventDefault();items[active].click()}});
form.addEventListener("submit",e=>{e.preventDefault();const q=input.value.trim();if(q)location.href=resultUrl()+"?q="+encodeURIComponent(q)});
document.addEventListener("click",e=>{if(!form.contains(e.target))hide()});
}
async function setupResults(){const page=document.querySelector("[data-ct-search-page]");if(!page||page.dataset.ctSearchInit)return;page.dataset.ctSearchInit="1";const lang=labels();const params=new URLSearchParams(location.search);const input=page.querySelector("[data-ct-search-input]");const list=page.querySelector("[data-ct-search-results]");const status=page.querySelector("[data-ct-search-status]");const filters=page.querySelector("[data-ct-search-filters]");const q=(params.get("q")||"").trim().slice(0,180);input.value=q;let active="all";if(q.length<2){status.textContent=lang.placeholder;return}status.textContent=lang.loading;let rows;try{rows=await search(q)}catch{status.textContent=lang.error;return}
const types=["all","learn","courses","tools","resources","services","accounting"];const label=k=>k==="all"?(french()?"Tous":"الكل"):catLabel(k);
const render=()=>{list.replaceChildren();const shown=rows.filter(x=>active==="all"||category(x.url)===active).slice(0,100);status.textContent=shown.length?String(shown.length)+" "+(french()?"résultat(s)":"نتيجة"):lang.none;shown.forEach(x=>{const u=safeHref(x.url);if(!u)return;const article=node("article","ct-search-result");article.append(node("small","",catLabel(category(u))));const h=node("h2");const a=node("a","",x.meta?.title||x.title||u);a.href=u;h.append(a);const desc=node("p","",x.meta?.description||x.excerpt?.replace(/<[^>]+>/g,"")||"");article.append(h,desc);list.append(article)})};
types.forEach(type=>{const b=node("button","",label(type));b.type="button";b.setAttribute("aria-pressed",type===active?"true":"false");b.onclick=()=>{active=type;filters.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));render()};filters.append(b)});render();
}
function mount(){window.ConsuTrainSiteSearchReady=true;setupHeader();setupResults()}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
document.addEventListener("ct:header-ready",setupHeader);
})();
