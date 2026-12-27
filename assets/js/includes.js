/*
  =========================================================
  FILE: assets/js/includes.js
  PURPOSE:
  - تحميل الهيدر والفوتر المشتركين
  - استبدال __ROOT__ بمسار الجذر المناسب
  - تفعيل القائمة الرئيسية في الشاشات الصغيرة
  - تفعيل القوائم الفرعية داخل الهيدر على الجوال

  IMPORTANT:
  هذا الملف يدعم الصفحات الموجودة:
  - في الجذر
  - داخل مجلدات فرعية مثل learn/ و tools/

  لذلك نعتمد على:
  1) data-root على body
  2) بناء مسار partials بناءً على root
  =========================================================
*/


/*
  ---------------------------------------------------------
  GLOBAL SCROLL FIX
  PURPOSE:
  منع المتصفح من فتح الصفحات الداخلية من منتصفها عند التنقل
  من القوائم أو عند الرجوع من الكاش.
  ---------------------------------------------------------
*/
if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

function forceTopOnFreshNavigation() {
  if (window.location.hash) return;

  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  if (document.body) {
    document.body.scrollTop = 0;
  }
}

forceTopOnFreshNavigation();
window.addEventListener("DOMContentLoaded", forceTopOnFreshNavigation);
window.addEventListener("load", () => {
  forceTopOnFreshNavigation();
  setTimeout(forceTopOnFreshNavigation, 120);
  setTimeout(forceTopOnFreshNavigation, 400);
});
window.addEventListener("pageshow", () => {
  forceTopOnFreshNavigation();
  setTimeout(forceTopOnFreshNavigation, 80);
  setTimeout(forceTopOnFreshNavigation, 250);
});

/*
  ---------------------------------------------------------
  FUNCTION: getRootPath
  PURPOSE:
  قراءة قيمة data-root من body.
  إذا لم تكن موجودة، يتم اعتماد "." كقيمة افتراضية.
  ---------------------------------------------------------
*/
function getRootPath() {
  return document.body.dataset.root || ".";
}

/*
  ---------------------------------------------------------
  FUNCTION: getPartialsBasePath
  PURPOSE:
  تحديد المسار الصحيح لمجلد partials حسب موقع الصفحة.

  EXAMPLES:
  - إذا كانت الصفحة في الجذر:
    data-root="."
    الناتج: ./partials

  - إذا كانت الصفحة داخل learn/:
    data-root=".."
    الناتج: ../partials
  ---------------------------------------------------------
*/
function getPartialsBasePath() {
  const root = getRootPath();
  return `${root}/partials`;
}

function isFrenchPage() {
  const lang = (document.documentElement.lang || "").toLowerCase();
  const path = window.location.pathname.toLowerCase();
  return lang === "fr" || path.includes("/fr/");
}

function getLocalizedPartialFileName(baseName) {
  return isFrenchPage() ? `fr-${baseName}` : baseName;
}

function getLocalizedHomeHref(root) {
  return isFrenchPage() ? `${root}/fr/index.html` : `${root}/index.html`;
}

function getLocalizedServiceHref(root) {
  return isFrenchPage() ? `${root}/fr/services.html` : `${root}/services.html`;
}

function syncLocalizedLanguageLink() {
  if (isFrenchPage()) {
    const targetHref = document.body.dataset.arLink || document.body.dataset.languageSwitchAr;
    if (!targetHref) return;

    document.querySelectorAll(".fr-language-link, .language-badge, a[lang=\"ar\"], a[hreflang=\"ar\"]").forEach((languageLink) => {
      languageLink.setAttribute("href", targetHref);
    });
    return;
  }

  // Arabic pages may declare an exact French equivalent; otherwise the header fallback remains unchanged.
  const documentTargetHref = document.documentElement.dataset.frLink;
  const targetHref = documentTargetHref?.trim() ? documentTargetHref : document.body.dataset.frLink;
  if (!targetHref?.trim()) return;

  const languageLink = document.querySelector("#header-placeholder a.language-badge[lang=\"fr\"]");
  if (languageLink) {
    languageLink.setAttribute("href", targetHref);
  }
}

/*
  ---------------------------------------------------------
  FUNCTION: applyRootPath
  PURPOSE:
  استبدال __ROOT__ داخل محتوى الهيدر أو الفوتر
  بالمسار الصحيح المناسب للصفحة الحالية.
  ---------------------------------------------------------
*/
function applyRootPath(htmlText) {
  const root = getRootPath();
  return htmlText.replaceAll("__ROOT__", root);
}

function initCloudflareAnalytics() {
  if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return;
  if (document.body?.dataset.disableAnalytics === "true") return;
  if (document.getElementById("cloudflare-web-analytics")) return;

  const script = document.createElement("script");
  script.id = "cloudflare-web-analytics";
  script.defer = true;
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.setAttribute("data-cf-beacon", '{"token":"f26620d1e6a1405da300ec65f33439dc"}');
  document.body.appendChild(script);
}


function ensureSubscriberCaptureRuntime() {
  if (document.body?.dataset.disableSubscriberCapture === "true") return;
  if (document.querySelector('script[data-consutrain-subscriber-runtime]')) return;

  const script = document.createElement("script");
  script.src = new URL(`${getRootPath()}/assets/js/subscriber-capture.js?v=20260924_resubscribe_v1`, document.baseURI).href;
  script.dataset.consutrainSubscriberRuntime = "true";
  document.body.appendChild(script);
}

/*
  ---------------------------------------------------------
  FUNCTION: loadPartial
  PURPOSE:
  تحميل ملف HTML جزئي ووضعه داخل العنصر المطلوب.

  PARAMETERS:
  - selector: مكان إدراج الجزء
  - filePath: المسار الكامل للملف الجزئي
  ---------------------------------------------------------
*/
async function loadPartial(selector, filePath) {
  const target = document.querySelector(selector);
  if (!target) return;

  try {
    const version = "v=20261224_responsive04";
    const separator = filePath.includes("?") ? "&" : "?";
    const cacheSafePath = `${filePath}${separator}${version}`;

    const res = await fetch(cacheSafePath, {
      cache: "no-cache"
    });

    if (!res.ok) {
      throw new Error(`Failed to load ${filePath}`);
    }

    let html = await res.text();
    html = applyRootPath(html);

    target.innerHTML = html;

    if (selector === "#header-placeholder") {
      syncBreadcrumbHeaderOffset();
      syncLocalizedLanguageLink();
      initHeaderNavigation();
      setActiveNavLink();
      restoreHomeHashScroll();
      ensureSubscriberCaptureRuntime();
      // CT-01 Global Search: load independent assets only after header injection.
      if (!document.querySelector('link[data-ct-global-search-css]')) {
        const searchCss = document.createElement("link");
        searchCss.rel = "stylesheet";
        searchCss.dataset.ctGlobalSearchCss = "true";
        searchCss.href = new URL(`${getRootPath()}/assets/css/site-search.css?v=ct08-account-v2`, document.baseURI).href;
        document.head.appendChild(searchCss);
      }
      if (window.ConsuTrainSiteSearchReady) {
        document.dispatchEvent(new Event("ct:header-ready"));
      } else if (!document.querySelector('script[data-ct-global-search-js]') && !document.querySelector('script[src*="site-search.js"]')) {
        const searchScript = document.createElement("script");
        searchScript.dataset.ctGlobalSearchJs = "true";
        searchScript.src = new URL(`${getRootPath()}/assets/js/site-search.js?v=ct01-v1`, document.baseURI).href;
        document.head.appendChild(searchScript);
      }
    }

    if (selector === "#footer-placeholder") {
      initQuickContact();
      initBackToTop();
      initGlobalShareButton();
      initCloudflareAnalytics();
    }

  } catch (error) {
    console.error("Partial loading error:", error);
  }
}

/*
  ---------------------------------------------------------
  FUNCTION: initHeaderNavigation
  PURPOSE:
  تشغيل عناصر الهيدر بعد تحميله:
  - زر فتح/إغلاق القائمة الرئيسية على الجوال
  - فتح/إغلاق القوائم الفرعية كـ accordion على الجوال
  - إغلاق القوائم عند الضغط خارج الهيدر
  - إعادة ضبط الحالة عند تغيير حجم الشاشة
  ---------------------------------------------------------
*/
function initHeaderNavigation() {
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("mainNav");
  const header = document.querySelector(".site-header");

  if (!toggle || !nav || !header) return;

  const MOBILE_BREAKPOINT = 900;
  // Restore the original mobile DOM order without cloning links or listeners.
  const rows = Array.from(nav.querySelectorAll(":scope > .header-nav-row"));
  const cluster = header.querySelector(".brand-cluster");
  const account = cluster && cluster.querySelector(".header-account-link");
  const desktopGroups = rows.map(row => Array.from(row.children));
  const mobileOrder = {"ar": ["/index.html", "/start-here.html", "/accounting/", "/career/", "/learn/startup-engineering/", "/learn.html", "/courses/index.html", "/tools.html", "/resources/index.html", "/services.html", "/about.html", "/contact.html", "https://identity.consutrain.com/account/"], "fr": ["/fr/index.html", "/fr/start-here.html", "/fr/accounting/", "/fr/career/", "/fr/learn/startup-engineering/", "/fr/services.html", "/fr/resources/index.html", "/fr/tools.html", "/fr/courses/index.html", "/fr/learn.html", "/fr/about.html", "/fr/contact.html", "/fr/quote-request.html?type=quote&item=professional-service&source=main-navigation#quote-request-form", "https://identity.consutrain.com/fr/account/"]};
  let mobileLayout = null;
  function syncHeaderLayout() {
    if (!rows.length || !account) return;
    const mobile = window.innerWidth <= MOBILE_BREAKPOINT;
    if (mobile === mobileLayout) return;
    mobileLayout = mobile;
    if (mobile) {
      const nodes = desktopGroups.flat().concat(account);
      const key = node => new URL((node.matches("a") ? node : node.querySelector("a")).href, location.href).pathname;
      const order = mobileOrder[isFrenchPage() ? "fr" : "ar"].map(x => new URL(x, location.origin).pathname);
      nodes.sort((a,b) => order.indexOf(key(a)) - order.indexOf(key(b)));
      rows.forEach(row => row.remove());
      account.classList.remove("header-account-link");
      account.classList.add("nav-link", "nav-link--single");
      nodes.forEach(node => nav.appendChild(node));
      header.classList.remove("site-header--dual");
    } else {
      account.classList.remove("nav-link", "nav-link--single");
      account.classList.add("header-account-link");
      cluster.appendChild(account);
      rows.forEach((row,i) => { desktopGroups[i].forEach(node => row.appendChild(node)); nav.appendChild(row); });
      header.classList.add("site-header--dual");
    }
  }
  syncHeaderLayout();

  const submenuToggles = document.querySelectorAll(".submenu-toggle");
  const submenuParents = document.querySelectorAll(".has-submenu");
  const navLinks = Array.from(nav.querySelectorAll("a"));
  if (account && !navLinks.includes(account)) navLinks.push(account);
  const menuLabels = isFrenchPage()
    ? { open: "Ouvrir le menu", close: "Fermer le menu" }
    : { open: "فتح القائمة", close: "إغلاق القائمة" };

  let backdrop = document.querySelector(".nav-backdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.className = "nav-backdrop";
    backdrop.setAttribute("hidden", "");
    document.body.appendChild(backdrop);
  } else if (backdrop.parentElement !== document.body) {
    document.body.appendChild(backdrop);
  }

  // لا نضيف زر إغلاق نصي داخل القائمة حتى لا يظهر بجانب العناوين.
  // يتم الإغلاق من زر القائمة نفسه أو بالضغط خارج القائمة.
  const closeButton = null;

  function isMobileView() {
    return window.innerWidth <= MOBILE_BREAKPOINT;
  }

  function closeSubmenus() {
    submenuParents.forEach((item) => {
      item.classList.remove("submenu-open");

      const button = item.querySelector(".submenu-toggle");
      if (button) {
        button.setAttribute("aria-expanded", "false");
      }
    });
  }

  function closeMobileNav() {
    nav.classList.remove("open");
    document.body.classList.remove("nav-is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", menuLabels.open);
    toggle.textContent = "☰";
    backdrop.setAttribute("hidden", "");
    closeSubmenus();
  }

  function openMobileNav() {
    nav.classList.add("open");
    document.body.classList.add("nav-is-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", menuLabels.close);
    toggle.textContent = "×";
    backdrop.removeAttribute("hidden");
  }

  // Reset any stale state after partial injection.
  closeMobileNav();

  toggle.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isMobileView()) return;

    const isOpen = nav.classList.contains("open");
    isOpen ? closeMobileNav() : openMobileNav();
  });

  if (closeButton) {
    closeButton.addEventListener("click", (event) => {
      event.preventDefault();
      closeMobileNav();
    });
  }

  backdrop.addEventListener("click", closeMobileNav);

  function toggleSubmenu(parentItem) {
    const button = parentItem.querySelector(".submenu-toggle");
    const willOpen = !parentItem.classList.contains("submenu-open");
    closeSubmenus();

    if (willOpen) {
      parentItem.classList.add("submenu-open");
      if (button) {
        button.setAttribute("aria-expanded", "true");
      }
    }
  }

  submenuToggles.forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();

      const parentItem = event.currentTarget.closest(".has-submenu");
      if (!parentItem || !isMobileView()) return;

      toggleSubmenu(parentItem);
    });
  });

  nav.querySelectorAll(".nav-link--parent").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (!isMobileView()) return;

      const parentItem = event.currentTarget.closest(".has-submenu");
      if (!parentItem) return;

      event.preventDefault();
      event.stopImmediatePropagation();
      toggleSubmenu(parentItem);
    });
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (link.classList.contains("nav-link--parent")) return;

      if (isMobileView()) {
        window.setTimeout(closeMobileNav, 0);
      }
    });
  });

  document.addEventListener("click", (event) => {
    const clickedInsideHeader = event.target.closest(".site-header");
    const clickedInsideNav = event.target.closest("#mainNav");

    if (isMobileView() && !clickedInsideHeader && !clickedInsideNav) {
      closeMobileNav();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileNav();
    }
  });

  window.addEventListener("resize", () => {
    syncHeaderLayout();
    if (!isMobileView()) {
      closeMobileNav();
    }
  });

  window.addEventListener("pageshow", closeMobileNav);
}

/*
  ---------------------------------------------------------
  FUNCTION: setActiveNavLink
  PURPOSE:
  تحديد:
  1) القسم الرئيسي النشط
  2) الرابط الفرعي النشط داخل القائمة المنسدلة

  المنهجية:
  - مطابقة دقيقة للرابط الفرعي الحالي إن أمكن
  - ثم تفعيل الرابط الرئيسي المناسب حسب القسم
  ---------------------------------------------------------
*/
function setActiveNavLink() {
  const normalize = p => p.toLowerCase().replace(/\/index\.html$/, "/").replace(/\/$/, "") || "/";
  const path = normalize(location.pathname);
  const main = Array.from(document.querySelectorAll(".main-nav .nav-link"));
  const sub = Array.from(document.querySelectorAll(".submenu a"));
  main.forEach(a => a.classList.remove("is-active"));
  sub.forEach(a => a.classList.remove("is-active-sub"));
  const target = a => { const u = new URL(a.href, location.href); return u.origin === location.origin ? normalize(u.pathname) : null; };
  const exact = main.find(a => target(a) === path);
  if (exact) { exact.classList.add("is-active"); return; }
  const matches = sub.filter(a => target(a) === path);
  const child = matches.find(a => new URL(a.href, location.href).search === location.search && new URL(a.href, location.href).hash === location.hash) || matches[0];
  if (child) {
    const parent = child.closest(".has-submenu")?.querySelector(".nav-link--parent");
    if (parent) { child.classList.add("is-active-sub"); parent.classList.add("is-active"); return; }
  }
  const prefix = path === "/fr" || path.startsWith("/fr/") ? "/fr" : "";
  const sections = [["/learn/startup-engineering", "/learn/startup-engineering"], ["/accounting", "/accounting"], ["/career", "/career"], ["/learn", "/learn.html"], ["/courses", "/courses"], ["/resources", "/resources"], ["/services", "/services.html"], ["/tools", "/tools.html"]];
  const section = sections.find(([base]) => path === prefix + base || path.startsWith(prefix + base + "/"));
  const link = section && main.find(a => target(a) === prefix + section[1]);
  if (link) link.classList.add("is-active");
}



/*
  ---------------------------------------------------------
  FUNCTION: initQuickContact
  PURPOSE:
  تشغيل زر التواصل السريع العائم بعد تحميل الفوتر.
  ---------------------------------------------------------
*/
function initQuickContact() {
  const widget = document.querySelector(".quick-contact-widget");
  const toggle = document.getElementById("quickContactToggle");
  const panel = document.getElementById("quickContactPanel");
  const closeButton = widget?.querySelector(".quick-contact-close");

  if (!widget || !toggle || !panel) return;

  function openPanel() {
    panel.removeAttribute("hidden");
    toggle.setAttribute("aria-expanded", "true");
  }

  function closePanel() {
    panel.setAttribute("hidden", "");
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (panel.hasAttribute("hidden")) {
      openPanel();
    } else {
      closePanel();
    }
  });

  closeButton?.addEventListener("click", (event) => {
    event.preventDefault();
    closePanel();
    toggle.focus();
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".quick-contact-widget")) {
      closePanel();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closePanel();
    }
  });
}

/*
  ---------------------------------------------------------
  FUNCTION: initBackToTop
  PURPOSE:
  تشغيل زر العودة إلى الأعلى المشترك بعد تحميل الفوتر.
  ---------------------------------------------------------
*/
function initBackToTop() {
  const backToTop = document.getElementById("backToTop");
  if (!backToTop) return;

  function updateBackToTopVisibility() {
    if (window.scrollY > 250) {
      backToTop.classList.add("show");
    } else {
      backToTop.classList.remove("show");
    }
  }

  window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
  updateBackToTopVisibility();

  backToTop.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  });
}

function getConsuTrainHomepageUrl() {
  const root = getRootPath();
  const homePath = isFrenchPage() ? `${root}/fr/index.html` : `${root}/index.html`;
  return new URL(homePath, window.location.href).href;
}

function getConsuTrainShareText() {
  if (isFrenchPage()) {
    return `ConsuTrain propose des outils, ressources et services pratiques pour l'administration, la stratégie, la qualité, les études de faisabilité et la gestion de projet.\n\nDécouvrir la plateforme :\n${getConsuTrainHomepageUrl()}`;
  }

  return `منصة ConsuTrain تقدم أدوات وموارد مجانية في الإدارة، التخطيط، الجودة، دراسات الجدوى، وإدارة المشاريع.\n\nجرّب المنصة:\n${getConsuTrainHomepageUrl()}`;
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

function showGlobalShareStatus(message) {
  const status = document.getElementById("globalShareStatus");
  if (!status) return;

  status.textContent = message;
  status.classList.add("show");
  window.clearTimeout(showGlobalShareStatus.timer);
  showGlobalShareStatus.timer = window.setTimeout(() => {
    status.classList.remove("show");
  }, 2400);
}

function initGlobalShareButton() {
  const shareButton = document.getElementById("globalShareButton");
  if (!shareButton) return;

  shareButton.addEventListener("click", async (event) => {
    event.preventDefault();

    const homepageUrl = getConsuTrainHomepageUrl();
    const shareText = getConsuTrainShareText();

    if (navigator.share) {
      try {
        await navigator.share({
          title: "ConsuTrain",
          text: shareText,
          url: homepageUrl
        });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }

    try {
      await copyTextToClipboard(shareText);
      showGlobalShareStatus(isFrenchPage() ? "Lien copié" : "تم نسخ رابط الموقع");
    } catch (error) {
      showGlobalShareStatus(isFrenchPage() ? "Impossible de copier le lien" : "تعذر النسخ، حاول مرة أخرى");
    }
  });
}

/*
  ---------------------------------------------------------
  DOM READY
  PURPOSE:
  بعد اكتمال تحميل الصفحة:
  - يتم احتساب مسار partials
  - يتم تحميل الهيدر
  - يتم تحميل الفوتر
  ---------------------------------------------------------
*/
// TECH-04: Start loading shared search styles before the asynchronous header fetch.
// The existing guard inside loadPartial prevents a duplicate stylesheet.
if (!document.querySelector('link[data-ct-global-search-css]')) {
  const searchCss = document.createElement("link");
  searchCss.rel = "stylesheet";
  searchCss.dataset.ctGlobalSearchCss = "true";
  searchCss.href = new URL(`${getRootPath()}/assets/css/site-search.css?v=ct08-account-v2`, document.baseURI).href;
  document.head.appendChild(searchCss);
}

document.addEventListener("DOMContentLoaded", () => {
  ensureSubscriberCaptureRuntime();
  const partialsBase = getPartialsBasePath();

  loadPartial("#header-placeholder", `${partialsBase}/${getLocalizedPartialFileName("header.html")}`);
  loadPartial("#footer-placeholder", `${partialsBase}/${getLocalizedPartialFileName("footer.html")}`);
  initBreadcrumbs();
  initFriendlyNextSteps();
  restoreHomeHashScroll();
});

window.addEventListener("load", () => {
  restoreHomeHashScroll();
  setTimeout(restoreHomeHashScroll, 120);
});

function restoreHomeHashScroll() {
  if (window.location.hash !== "#share-benefit") return;

  const path = window.location.pathname.toLowerCase();
  const isHomePage = path.endsWith("/") || path.endsWith("/index.html");
  if (!isHomePage) return;

  const target = document.getElementById("share-benefit");
  if (!target) return;

  target.scrollIntoView({ block: "start" });
}

/*
  ---------------------------------------------------------
  FUNCTION: initBreadcrumbs
  PURPOSE:
  إنشاء Breadcrumbs داخل الصفحات الداخلية اعتمادًا على:
  - data-breadcrumb-section
  - data-breadcrumb-title

  EXAMPLE:
  <body
    data-root="."
    data-breadcrumb-section="التعلّم"
    data-breadcrumb-title="القاموس الإداري"
  >
  ---------------------------------------------------------
*/
/* CT-01 — Synchronize sticky Breadcrumb with actual header height. */
let breadcrumbHeaderObserver = null;

function syncBreadcrumbHeaderOffset() {
  const header = document.getElementById("header-placeholder");
  if (!header) return;

  const update = () => {
    const height = Math.ceil(header.getBoundingClientRect().height);
    if (height > 0) {
      document.documentElement.style.setProperty(
        "--breadcrumbs-sticky-top",
        `${height}px`
      );
    }
  };

  update();

  if (!breadcrumbHeaderObserver && "ResizeObserver" in window) {
    breadcrumbHeaderObserver = new ResizeObserver(update);
    breadcrumbHeaderObserver.observe(header);
  }
}
function initBreadcrumbs() {
  const root = getRootPath();
  const section = document.body.dataset.breadcrumbSection;
  const title = document.body.dataset.breadcrumbTitle;

  if (!section || !title) return;

  const container = ensureBreadcrumbsContainer();
  if (!container) return;

  let sectionHref = null;

  if (isFrenchPage()) {
    if (section === "Services") {
      sectionHref = `${root}/fr/services.html`;
    } else if (section === "Apprendre") {
      sectionHref = `${root}/fr/learn.html`;
    } else if (section === "Outils") {
      sectionHref = `${root}/fr/tools.html`;
    } else if (section === "Ressources") {
      sectionHref = `${root}/fr/resources/index.html`;
    } else if (section === "Formations") {
      sectionHref = `${root}/fr/courses/index.html`;
    } else if (section === "À propos" || section === "A propos") {
      sectionHref = `${root}/fr/about.html`;
    } else if (section === "Contact") {
      sectionHref = `${root}/fr/contact.html`;
    }
  }

  if (section === "البداية") {
    sectionHref = `${root}/start-here.html`;
  } else if (section === "التعلّم") {
    sectionHref = `${root}/learn.html`;
  } else if (section === "الدورات") {
    sectionHref = `${root}/courses/index.html`;
  } else if (section === "الأدوات") {
    sectionHref = `${root}/tools.html`;
  } else if (section === "الخدمات") {
    sectionHref = `${root}/services.html`;
  } else if (section === "حول المنصة") {
    sectionHref = `${root}/about.html`;
  }

  const nav = document.createElement("nav");
  nav.className = "breadcrumbs";
  nav.setAttribute("aria-label", isFrenchPage() ? "Fil d'Ariane" : "مسار التنقل");

  const list = document.createElement("ol");

  const homeItem = document.createElement("li");
  homeItem.innerHTML = isFrenchPage()
    ? `<a href="${root}/fr/index.html">Accueil</a>`
    : `<a href="${root}/index.html">الرئيسية</a>`;
  list.appendChild(homeItem);

  if (section && sectionHref && section !== title) {
    const sectionItem = document.createElement("li");
    sectionItem.innerHTML = `<a href="${sectionHref}">${section}</a>`;
    list.appendChild(sectionItem);
  }

  const currentItem = document.createElement("li");
  currentItem.innerHTML = `<span class="current">${title}</span>`;
  list.appendChild(currentItem);

  nav.appendChild(list);
  container.innerHTML = "";
  container.appendChild(nav);
}

/*
  ---------------------------------------------------------
  FUNCTION: ensureBreadcrumbsContainer
  PURPOSE:
  توحيد مكان Breadcrumbs مركزيًا بعد الهيدر مباشرة.
  إذا كانت الصفحة لا تحتوي على الحاوية، يتم إنشاؤها تلقائيًا.
  وإذا كانت داخل حاوية أخرى، يتم نقلها بعد #header-placeholder.
  ---------------------------------------------------------
*/
function ensureBreadcrumbsContainer() {
  const headerPlaceholder = document.getElementById("header-placeholder");
  if (!headerPlaceholder) return null;

  let container = document.getElementById("breadcrumbs-placeholder");

  if (!container) {
    container = document.createElement("div");
    container.id = "breadcrumbs-placeholder";
  }

  if (container.previousElementSibling !== headerPlaceholder) {
    headerPlaceholder.insertAdjacentElement("afterend", container);
  }

  return container;
}

/*
  ---------------------------------------------------------
  FUNCTION: initFriendlyNextSteps
  PURPOSE:
  إضافة قسم "ماذا أفعل الآن؟" تلقائيًا في الصفحات الداخلية.
  الهدف: تسهيل حركة المستخدم غير الخبير دون تعديل كل صفحة يدويًا.
  ---------------------------------------------------------
*/
function initFriendlyNextSteps() {
  const title = document.body.dataset.breadcrumbTitle;
  const section = document.body.dataset.breadcrumbSection;
  const root = getRootPath();

  if (!title || !section) return;
  if (document.getElementById("friendlyNextSteps")) return;
  if (document.getElementById("resourcesNextStepsTitle")) return;

  const path = window.location.pathname.toLowerCase();
  const isHomePage = path.endsWith("/") || path.endsWith("/index.html");
  if (isHomePage) return;

  const main = document.querySelector("main");
  if (!main) return;

  const steps = getFriendlyNextStepsBySection(section, root);
  if (!steps.length) return;

  const sectionElement = document.createElement("section");
  sectionElement.className = "home-section friendly-next-steps";
  sectionElement.id = "friendlyNextSteps";
  sectionElement.setAttribute("aria-labelledby", "friendlyNextStepsTitle");

  sectionElement.innerHTML = `
    <div class="container">
      <div class="section-card friendly-next-steps-card">
        <div class="section-head">
          <div>
            <span class="eyebrow">ماذا أفعل الآن؟</span>
            <h2 id="friendlyNextStepsTitle">اختر خطوتك التالية بسهولة</h2>
            <p>
              يمكنك الانتقال مباشرة إلى الخطوة الأنسب دون الرجوع إلى أعلى الصفحة أو البحث في القوائم.
            </p>
          </div>
        </div>

        <div class="cards-grid friendly-next-steps-grid">
          ${steps.map((step) => `
            <article class="feature-card friendly-next-step-card">
              <h3>${step.title}</h3>
              <p>${step.description}</p>
              <a class="card-link" href="${step.href}">${step.label}</a>
            </article>
          `).join("")}
        </div>
      </div>
    </div>
  `;

  main.appendChild(sectionElement);
}

function getFriendlyNextStepsBySection(section, root) {
  const commonSteps = {
    learn: [
      {
        title: "أريد قراءة مقال آخر",
        description: "ارجع إلى مكتبة المعرفة واختر موضوعًا آخر حسب المجال أو الكلمات المفتاحية.",
        href: `${root}/learn/articles.html`,
        label: "فتح مكتبة المعرفة"
      },
      {
        title: "أريد تحميل مورد مجاني",
        description: "انتقل إلى مكتبة الموارد لتحميل قوالب ونماذج عملية قابلة للاستخدام.",
        href: `${root}/resources/index.html`,
        label: "فتح الموارد المجانية"
      },
      {
        title: "أريد استخدام أداة عملية",
        description: "جرّب أدوات ConsuTrain لمساعدتك في التخطيط والتنظيم والمتابعة.",
        href: `${root}/tools.html`,
        label: "فتح الأدوات"
      },
      {
        title: "أريد طلب استشارة أو دورة",
        description: "إذا احتجت تطبيقًا عمليًا أو تدريبًا منظمًا، أرسل طلبك عبر النموذج.",
        href: `${root}/services/consultation-form.html`,
        label: "إرسال طلب"
      }
    ],
    tools: [
      {
        title: "أريد تجربة أداة أخرى",
        description: "ارجع إلى صفحة الأدوات واختر الأداة الأنسب لاحتياجك الحالي.",
        href: `${root}/tools.html`,
        label: "فتح كل الأدوات"
      },
      {
        title: "أريد تحميل قالب جاهز",
        description: "استخدم الموارد المجانية للحصول على نماذج وقوالب قابلة للتعديل.",
        href: `${root}/resources/index.html`,
        label: "فتح الموارد"
      },
      {
        title: "أريد فهم المفهوم أولًا",
        description: "افتح مكتبة المعرفة لقراءة مقالات مبسطة قبل استخدام الأداة.",
        href: `${root}/learn/articles.html`,
        label: "فتح المقالات"
      },
      {
        title: "أريد دعمًا في التطبيق",
        description: "اطلب استشارة أو دورة إذا كنت تحتاج تطبيق الأداة على حالة واقعية.",
        href: `${root}/services/consultation-form.html`,
        label: "طلب دعم"
      }
    ],
    services: [
      {
        title: "أريد مقارنة الخدمات",
        description: "ارجع إلى صفحة الخدمات العامة لاختيار الخدمة الأقرب لاحتياجك.",
        href: `${root}/services.html`,
        label: "فتح الخدمات"
      },
      {
        title: "أريد طلب استشارة أو دورة",
        description: "أرسل طلبك عبر النموذج المنظم لتوضيح احتياجك وتسهيل المتابعة.",
        href: `${root}/services/consultation-form.html`,
        label: "إرسال طلب"
      },
      {
        title: "أريد موردًا يساعدني على البدء",
        description: "حمّل موردًا مجانيًا مرتبطًا بالتخطيط أو الجودة أو المخاطر أو الجدوى.",
        href: `${root}/resources/index.html`,
        label: "فتح الموارد"
      },
      {
        title: "أريد التعلم قبل الطلب",
        description: "اقرأ مقالات مبسطة تساعدك على فهم المجال قبل طلب الخدمة.",
        href: `${root}/learn/articles.html`,
        label: "فتح مكتبة المعرفة"
      }
    ],
    courses: [
      {
        title: "أريد رؤية كل الدورات",
        description: "ارجع إلى صفحة الدورات لاختيار المسار التدريبي المناسب.",
        href: `${root}/courses/index.html`,
        label: "فتح الدورات"
      },
      {
        title: "أريد طلب دورة مخصصة",
        description: "استخدم النموذج لتوضيح نوع الدورة والفئة المستهدفة وطريقة التنفيذ.",
        href: `${root}/services/consultation-form.html`,
        label: "طلب دورة"
      },
      {
        title: "أريد موارد قبل الدورة",
        description: "حمّل قوالب ونماذج تساعدك على التحضير العملي قبل التدريب.",
        href: `${root}/resources/index.html`,
        label: "فتح الموارد"
      },
      {
        title: "أريد محتوى تعليمي مجاني",
        description: "ابدأ بمقالات مبسطة قبل الانتقال إلى دورة كاملة أو ورشة تطبيقية.",
        href: `${root}/learn/articles.html`,
        label: "فتح المقالات"
      }
    ],
    resources: [
      {
        title: "أريد تحميل مورد آخر",
        description: "ارجع إلى مكتبة الموارد واختر التصنيف المناسب أو استخدم البحث.",
        href: `${root}/resources/index.html#resourcesLibrary`,
        label: "العودة إلى الموارد"
      },
      {
        title: "أريد استخدام أداة عملية",
        description: "انتقل إلى قسم الأدوات لاستخدام أدوات تساعدك في التخطيط والتنظيم والمتابعة.",
        href: `${root}/tools.html`,
        label: "فتح الأدوات"
      },
      {
        title: "أريد قراءة محتوى تعليمي",
        description: "استفد من المقالات والمسارات التعليمية لفهم المفاهيم قبل تطبيق النماذج.",
        href: `${root}/learn/articles.html`,
        label: "فتح مكتبة المعرفة"
      },
      {
        title: "أريد طلب استشارة أو دورة",
        description: "إذا احتجت تطبيقًا مخصصًا أو تدريبًا عمليًا، يمكنك إرسال طلبك عبر النموذج.",
        href: `${root}/services/consultation-form.html`,
        label: "إرسال طلب"
      }
    ]
  };

  if (section === "التعلّم") return commonSteps.learn;
  if (section === "الأدوات") return commonSteps.tools;
  if (section === "الخدمات") return commonSteps.services;
  if (section === "الدورات") return commonSteps.courses;
  if (section === "الموارد المجانية") return commonSteps.resources;

  return [];
}

/* Load the shared PWA runtime once on pages that declare a site-level manifest. */
function ensureSitePwaRuntime() {
  const manifestLink = document.querySelector('link[rel="manifest"]');
  if (!manifestLink || document.querySelector('script[data-consutrain-pwa-runtime]')) return;

  const manifestUrl = new URL(manifestLink.href, document.baseURI);
  if (!/\/manifest(?:-fr)?\.webmanifest$/.test(manifestUrl.pathname)) return;

  const script = document.createElement("script");
  script.src = new URL(`${getRootPath()}/assets/js/pwa.js`, document.baseURI).href;
  script.dataset.consutrainPwaRuntime = "true";
  document.head.appendChild(script);
}

ensureSitePwaRuntime();
