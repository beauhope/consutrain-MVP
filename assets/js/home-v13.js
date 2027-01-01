/* CT-01.02 — registry-driven cards, desktop-only presentation, no backend changes. */
(() => {
  "use strict";
  const home = document.querySelector("[data-ct13-home]");
  const legacy = document.querySelector("[data-ct13-legacy]");
  if (!home || !legacy) return;
  const locale = home.dataset.locale === "fr" ? "fr" : "ar";
  const ar = locale === "ar";
  const desktop = window.matchMedia("(min-width:1101px)");
  const live = home.querySelector("[data-ct13-live]");
  const anchors = ["[data-home-management-flash]", "[data-latest-article]"].map(selector => {
    const node = legacy.querySelector(selector);
    if (!node) return null;
    const place = document.createComment("ct13-original-position");
    node.before(place);
    return {node, place};
  }).filter(Boolean);
  const groups = ["featured","learning","practice","knowledge"];
  const tones = ["blue","green","amber","rose","teal","violet","orange"];
  const icons = {"rocket": "M12 2c5 2 7 7 4 12l-4 4-4-4C5 9 7 4 12 2ZM8 14l-4 2v4l5-2m7-4 4 2v4l-5-2M12 20v2", "calc": "M5 2h14v20H5zM8 6h8m-8 5h1m3 0h1m3 0h1M8 15h1m3 0h1m3 0h1M8 19h1m3 0h1m3 0h1", "cap": "M2 9l10-5 10 5-10 5-10-5Zm4 3v6c4 3 8 3 12 0v-6m4-3v7", "book": "M12 5C8 2 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-6-2-10 1Zm0 0v16", "compass": "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4 6-3 5-5 3 3-5z", "people": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9v-3c0-5 14-5 14 0v3ZM4 5a3 3 0 1 0 0 6m-3 9v-4l3-3m16-8a3 3 0 1 1 0 6m3 9v-4l-3-3", "chart": "M3 3v18h18M6 16l5-5 4 3 6-8M16 6h5v5", "tool": "M14 3a6 6 0 0 0-7 8L2 16a3 3 0 0 0 4 4l6-6a6 6 0 0 0 8-7l-4 3-3-3z", "bulb": "M9 18h6m-5 3h4M8 15c0-2-4-3-4-7a8 8 0 0 1 16 0c0 4-4 5-4 7v1H8z", "radar": "M12 2a10 10 0 1 0 10 10M12 6a6 6 0 1 0 6 6m-6 0 8-8m-8 8h.01", "folder": "M2 5h8l2 3h10l-2 13H2zM2 8h18"};
  function element(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function safeLocal(value) {
    if (typeof value !== "string" || !/^\/(?!\/)[A-Za-z0-9._/-]+$/.test(value) || value.split("/").includes("..")) throw Error("invalid local path");
    return value;
  }
  function validate(data) {
    if (!data || data.schemaVersion !== 1 || !Array.isArray(data.cards) || data.cards.length > 200) throw Error("invalid registry");
    const ids = new Set();
    for (const c of data.cards) {
      if (!c || typeof c.id !== "string" || !/^[a-z0-9-]+$/.test(c.id) || ids.has(c.id) || !groups.includes(c.group) || !tones.includes(c.tone) || !Object.hasOwn(icons,c.icon) || typeof c.visible !== "boolean" || !Number.isFinite(c.order) || !["development","available"].includes(c.status) || typeof c.tag !== "string") throw Error("invalid card");
      ids.add(c.id);
      for (const lang of ["ar","fr"]) {
        if (![c.title?.[lang], c.description?.[lang]].every(s => typeof s === "string" && s.trim())) throw Error("invalid translations");
        safeLocal(c.route?.[lang]);
      }
      if (c.image) {
        safeLocal(c.image);
        if (!c.image.startsWith("/assets/images/")) throw Error("invalid image");
      }
    }
    return data.cards;
  }
  function svg(name) {
    const ns="http://www.w3.org/2000/svg";
    const n=document.createElementNS(ns,"svg"), p=document.createElementNS(ns,"path");
    for (const [k,v] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"})) n.setAttribute(k,v);
    p.setAttribute("d",icons[name]);n.append(p);return n;
  }
  function makeCard(c) {
    const featured=c.group==="featured";
    const a=element("a","ct13-"+(featured?"feature":"tile")+" ct13-tone-"+c.tone);
    a.href=safeLocal(c.route[locale]);a.dataset.ct13Card=c.id;
    const illustrated=!featured&&!!c.image;const content=featured?element("div","ct13-feature-text"):illustrated?element("div","ct13-tile-text"):a;if(illustrated)a.classList.add("ct13-illustrated");
    if(c.image) {
      const holder=element("span","ct13-art"),img=element("img");
      img.loading="lazy";img.decoding="async";img.src=safeLocal(c.image);img.alt="";img.width=367;img.height=192;holder.append(img);a.append(holder);
    }
    if(featured && !c.image){const art=element("span","ct13-art ct13-icon-art");art.append(svg(c.icon));a.append(art);}
    content.append(featured&&c.tag?element("span","ct13-tag",c.tag):svg(c.icon));
    content.append(element("h3","",c.title[locale]),element("p","",c.description[locale]));
    if(c.status==="development")content.append(element("span","ct13-status",ar?"قيد التطوير":"En développement"));
    if(featured){content.append(element("span","ct13-more",ar?"استكشف ←":"Découvrir →"));a.append(content);}
    if(illustrated)a.append(content);
    return a;
  }
  function render(cards) {
    const fragments = new Map();
    for(const group of groups) {
      const f=document.createDocumentFragment();
      cards.filter(c=>c.visible&&c.group===group).sort((a,b)=>a.order-b.order).forEach(c=>f.append(makeCard(c)));
      fragments.set(group,f);
    }
    for(const group of groups) {
      const slot=home.querySelector('[data-ct13-cards="'+group+'"]');
      if(slot)slot.replaceChildren(fragments.get(group));
    }
  }
  let initial = true;
  let loadedCards = null;
  function displayCards(cards) {
    render(cards);
  }
  function syncLayout() {
    if(desktop.matches) {
      if(live)anchors.forEach(({node})=>live.append(node));
      if(initial){legacy.open=false;initial=false;}
      openHashTarget();
    } else {
      if(live)anchors.forEach(({node})=>live.append(node));
      if(initial){legacy.open=false;initial=false;}
      openHashTarget();
    }
  }
  function openHashTarget() {
    if(!location.hash)return;
    let id;try{id=decodeURIComponent(location.hash.slice(1));}catch(_){return;}
    const target=document.getElementById(id);
    if(target&&legacy.contains(target))legacy.open=true;
  }
  window.addEventListener("hashchange",openHashTarget);
  desktop.addEventListener("change",()=>{syncLayout();if(loadedCards)displayCards(loadedCards);});
  syncLayout();
  fetch("/assets/data/home-cards-v13.json?v=ct010216",{cache:"no-cache"})
    .then(response=>{if(!response.ok)throw Error("registry unavailable");return response.json();})
    .then(validate).then(cards=>{loadedCards=cards;displayCards(cards);})
    .catch(()=>console.warn("CT-01: using built-in homepage cards"));
})();
