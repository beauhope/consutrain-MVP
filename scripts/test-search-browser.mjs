// CT-01: browser-level smoke tests. Runs against the temporary CI web server, never production.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin="http://127.0.0.1:8765";
const browser=await chromium.launch({headless:true});
let failures=[];
async function test(label,fn){try{await fn();console.log("PASS",label)}catch(e){failures.push(label+": "+e.message);console.error("FAIL",label,e)}}
try {
 for(const item of [
  {lang:"ar",url:"/search.html?q=%D8%A5%D8%AF%D8%A7%D8%B1%D8%A9",q:"إدارة",expected:"البحث في الموقع"},
  {lang:"fr",url:"/fr/search.html?q=management",q:"management",expected:"Recherche sur ConsuTrain"}
 ]){
  await test(item.lang+" results load",async()=>{
   const page=await browser.newPage({viewport:{width:1280,height:800},locale:item.lang});
   const jsErrors=[];page.on("pageerror",e=>jsErrors.push(String(e)));
   const response=await page.goto(origin+item.url,{waitUntil:"domcontentloaded"});
   assert.equal(response.status(),200);
   await page.locator(".ct-search-page h1").waitFor();
   await page.locator("#header-placeholder .ct-global-search__input").waitFor({timeout:20000});
   await page.waitForFunction(()=>{const e=document.querySelector("[data-ct-search-status]");return e && !/جارٍ البحث|Recherche\.\.\./.test(e.textContent)}, {timeout:30000});
   const status=await page.locator("[data-ct-search-status]").innerText();
   assert(!/غير متاح|indisponible/.test(status),"search engine unavailable: "+status);
   if(item.lang==="fr") {
     const styles=await page.evaluate(()=>{
       const get=s=>{const e=document.querySelector(s);return e?{direction:getComputedStyle(e).direction,textAlign:getComputedStyle(e).textAlign,justifyContent:getComputedStyle(e).justifyContent}:null};
       return {main:get("main.ct-search-page"),heading:get("main.ct-search-page h1"),form:get(".ct-search-page__form"),filters:get(".ct-search-filters"),input:get("[data-ct-search-input]"),result:get(".ct-search-result")};
     });
     console.log("French computed alignment:",JSON.stringify(styles));
     for(const key of ["main","heading","form","filters","input","result"])assert.equal(styles[key]?.direction,"ltr",key+" not LTR");
     for(const key of ["main","heading","input","result"])assert.equal(styles[key]?.textAlign,"left",key+" not left-aligned");
     assert.equal(styles.form.justifyContent,"flex-start","form not left");
     assert.equal(styles.filters.justifyContent,"flex-start","filters not left");
   }
   const rows=page.locator(".ct-search-result");
   const count=await rows.count();
   assert(count>0,"no indexed results for "+item.q+"; status="+status);
   const hrefs=await page.locator(".ct-search-result h2 a").evaluateAll(nodes=>nodes.map(n=>new URL(n.href).pathname));
   assert(hrefs.every(h=>item.lang==="fr"?h.startsWith("/fr/"):!h.startsWith("/fr/")),"language leakage");
   assert.equal(await page.locator("[data-ct-search-filters] button").count(),7);
   assert.equal(jsErrors.length,0,jsErrors.join("; "));
   console.log(item.lang+" results:",count,"status:",status);
   await page.close();
  });
 }
 for(const item of [{lang:"ar",path:"/accounting/",q:"المحاسبة"},{lang:"fr",path:"/fr/accounting/",q:"comptabilité"},{lang:"ar",path:"/accounting/",q:"AFL"},{lang:"fr",path:"/fr/accounting/",q:"AFL"}]){
  await test(item.lang+" AFL search "+item.q,async()=>{
   const page=await browser.newPage();
   try{
    await page.goto(origin+item.path,{waitUntil:"domcontentloaded"});
    const input=page.locator("#header-placeholder .ct-global-search__input");
    await input.waitFor({timeout:20000});
    await input.fill(item.q);
    const match=page.locator(".ct-global-search__item").filter({has:page.locator("strong")});
    await page.waitForFunction(path=>Array.from(document.querySelectorAll(".ct-global-search__item")).some(a=>new URL(a.href).pathname.replace(/index\.html$/,"")===path),item.path,{timeout:30000});
    assert(await match.count()>0);
   }finally{await page.close()}
  });
 }
 await test("desktop subscriber and search coexist",async()=>{
   const page=await browser.newPage({viewport:{width:1300,height:800}});
   await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
   await page.locator("#header-placeholder .ct-global-search__input").waitFor({timeout:20000});
   assert(await page.locator("#header-placeholder .subscriber-global-trigger").count()>0,"subscriber CTA missing");
   await page.close();
 });
 await test("mobile layout does not overflow",async()=>{
   const page=await browser.newPage({viewport:{width:375,height:812}});
   await page.goto(origin+"/fr/index.html",{waitUntil:"domcontentloaded"});
   await page.locator("#header-placeholder .ct-global-search__input").waitFor({timeout:20000});
   const x=await page.locator(".ct-global-search").boundingBox();
   assert(x && x.x>=-2 && x.x+x.width<=377,"mobile search bar horizontal overflow");
   await page.close();
 });

 await test("responsive header search width across breakpoints",async()=>{
   for(const width of [1440,1024,800,700,412,320]){
     const page=await browser.newPage({viewport:{width,height:850}});
     await page.goto(origin+"/fr/index.html",{waitUntil:"domcontentloaded"});
     const input=page.locator("#header-placeholder .ct-global-search");
     await input.waitFor({timeout:20000});
     const box=await input.boundingBox();
     const strip=await page.locator(".subscriber-global-entry .ct-global-search-bar").boundingBox();
     const subscription=await page.locator(".subscriber-global-trigger").boundingBox();
     assert(box && strip && subscription,"missing search or subscriber geometry");
     assert(box.width<=width+1,"search overflowing viewport at "+width);
     if(width>1024) assert(Math.abs(box.width-280)<2,"desktop width incorrect: "+box.width);
     else if(width>700) assert(Math.abs(box.width-240)<2,"tablet width incorrect: "+box.width);
     else {assert(box.width>=65,"mobile search is unusably narrow at "+width);assert(Math.abs((box.y+box.height/2)-(subscription.y+subscription.height/2))<9,"mobile CTA and search not on same row");assert(box.x>=-2 && box.x+box.width<=width+2,"mobile search outside viewport");}
     if(width>700) assert(Math.abs((box.y+box.height/2)-(subscription.y+subscription.height/2))<9,"desktop CTA and search not aligned");
     console.log("responsive header:",width,"search:",Math.round(box.width));
     await page.close();
   }
 });
}finally{await browser.close()}
if(failures.length){console.error("CT-01 browser failures:\n"+failures.join("\n"));process.exitCode=1}else console.log("CT-01 browser smoke tests passed");
