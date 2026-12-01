const menu = document.querySelector(".menu");
const navigation = document.querySelector("#primary");
function setMenuOpen(open) {
  menu.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("open", open);
}
menu.addEventListener("click", () => setMenuOpen(menu.getAttribute("aria-expanded") !== "true"));
navigation.addEventListener("click", event => {
  if (event.target.closest("a")) setMenuOpen(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menu.focus();
  }
});
const compactHeader = window.matchMedia("(max-width: 760px)");
function resetWideMenu(event) { if (!event.matches) setMenuOpen(false); }
if (compactHeader.addEventListener) compactHeader.addEventListener("change", resetWideMenu);
else compactHeader.addListener(resetWideMenu);
document.documentElement.classList.add("js");
const motionAllowed = window.matchMedia("(prefers-reduced-motion: no-preference)");
if ("IntersectionObserver" in window && motionAllowed.matches) {
  const sections = document.querySelectorAll(".guide-page .story > section, .guide-page .route, .guide-example, .founder-profile, .agency-close-inner, main img[loading=lazy]");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const target = entry.target;
        observer.unobserve(target);
        if (target.tagName === "IMG") {
          const reveal = () => { if (target.naturalWidth) target.classList.add("photo-arrival"); };
          if (target.complete) reveal();
          else target.addEventListener("load", reveal, {once:true});
        } else target.classList.add("scroll-arrival");
      }
    }
  });
  sections.forEach(section => { if (!section.querySelector("img")) observer.observe(section); });
}
const languageSwitch = document.querySelector(".language-switch");
const intakeLanguage = document.querySelector(".intake-language");
const root = document.documentElement;
const officeOrigins = new Set(["https://www.nowincometax.com", "https://nowincometaxgranadahills.com", "https://nowincometaxlawndale.com"]);
const motionKey = "now-page-motion";
const notice = document.querySelector(".cookie-notice");
const settings = document.querySelector("[data-cookie-settings]");
const spanishSettings = root.lang === "es";
let pageChoice = "";
let reopened = false;
function cookieChoice() {
  try {
    const stored = document.cookie.match(/(?:^|;\s*)now_privacy=(essential|optional)(?:;|$)/);
    return stored?.[1] || pageChoice;
  } catch { return pageChoice; }
}
function displayChoice() {
  const current = cookieChoice();
  const label = notice.querySelector("[data-cookie-current]");
  label.hidden = !current;
  if (current) {
    const button = notice.querySelector(`[data-choice="${current}"]`);
    label.textContent = (spanishSettings ? "Selección actual: " : "Current choice: ") + button.textContent;
  }
}
if (notice && settings) {
  function syncNotice() {
    if (!reopened) notice.hidden = Boolean(cookieChoice());
    displayChoice();
  }
  syncNotice();
  window.addEventListener("pageshow", syncNotice);
  settings.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    reopened = true;
    notice.hidden = false;
    displayChoice();
    notice.querySelector("h2").focus();
  });
  notice.addEventListener("click", event => {
    const button = event.target.closest("button[data-choice]");
    if (!button) return;
    const choice = button.dataset.choice;
    // Fall back to this page when the browser blocks preference cookies.
    pageChoice = choice;
    try {
      document.cookie = `now_privacy=${choice}; Path=/; Max-Age=15552000; SameSite=Lax; Secure`;
      if (document.cookie.split(";").some(item => item.trim() === "now_privacy=" + choice)) pageChoice = "";
      if (choice === "essential") sessionStorage.removeItem(motionKey);
    } catch {}
    notice.hidden = true;
    if (reopened) settings.focus();
    else {
      const main = document.getElementById("main");
      main.tabIndex = -1;
      main.focus({preventScroll:true});
    }
    reopened = false;
  });
}
try {
  const next = cookieChoice() === "optional" ? JSON.parse(sessionStorage.getItem(motionKey)) : null;
  sessionStorage.removeItem(motionKey);
  if (motionAllowed.matches && next?.path === location.pathname && Date.now() - next.time < 15000) {
    root.dataset.arriving = next.kind;
  }
} catch { /* Navigation also works without browser storage. */ }
function changedLanguage(from, to) {
  if (!from || !to) return false;
  const a = new URL(from), b = new URL(to);
  return a.origin === b.origin && a.pathname !== b.pathname &&
    a.pathname.replace(/\/es\/$/, "/") === b.pathname.replace(/\/es\/$/, "/");
}
// The no-referrer policy can hide the previous URL. Carry only the type of
// navigation through a language switch, then restore the ordinary page URL.
const arrivalUrl = new URL(location.href);
if (arrivalUrl.searchParams.get("transition") === "language") {
  root.dataset.arriving = "language";
  arrivalUrl.searchParams.delete("transition");
  history.replaceState(history.state, "", arrivalUrl);
} else if (changedLanguage(window.navigation?.activation?.from?.url, location.href)) {
  root.dataset.arriving = "language";
}
let pendingNavigation;
window.addEventListener("pageshow", () => {
  clearTimeout(pendingNavigation);
  delete root.dataset.leaving;
});
document.addEventListener("click", event => {
  const control = event.target.closest("a[href], button:enabled, summary, [role=button]");
  if (control && motionAllowed.matches && control.animate) {
    control.animate([{opacity: .63}, {opacity: 1}], {duration: 220, easing: "ease-out"});
  }
}, true);
document.addEventListener("click", event => {
  if (!motionAllowed.matches || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const anchor = event.target.closest("a[href]");
  if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
  const dest = new URL(anchor.href);
  const sameOrigin = dest.origin === location.origin;
  if (!sameOrigin && !officeOrigins.has(dest.origin)) return;
  if (sameOrigin && dest.pathname === location.pathname && dest.search === location.search && dest.hash === "#services") {
    const section = document.getElementById("services");
    if (section) {
      event.preventDefault();
      if (location.hash !== dest.hash) history.pushState(null, "", dest.hash);
      section.scrollIntoView({behavior:"smooth"});
      const heading = section.querySelector("h2");
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      section.classList.add("service-arrival");
      setTimeout(() => section.classList.remove("service-arrival"), 600);
    }
    return;
  }
  if (sameOrigin && dest.pathname === location.pathname && dest.search === location.search) return;
  const kind = changedLanguage(location.href, dest.href) ? "language" : "page";
  event.preventDefault();
  clearTimeout(pendingNavigation);
  root.dataset.leaving = kind;
  if (kind === "language") dest.searchParams.set("transition", "language");
  if (sameOrigin && cookieChoice() === "optional") {
    try { sessionStorage.setItem(motionKey, JSON.stringify({path:dest.pathname, kind, time:Date.now()})); } catch {}
  }
  pendingNavigation = setTimeout(() => {
    location.assign(dest.href);
    setTimeout(() => delete root.dataset.leaving, 650);
  }, kind === "language" ? 190 : 115);
});
const age = document.querySelector("[data-founded]");
if (age) {
  const today = new Intl.DateTimeFormat("sv-SE", {timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const start = age.dataset.founded;
  age.textContent = Number(today.slice(0,4)) - Number(start.slice(0,4)) - Number(today.slice(5) < start.slice(5));
}
const alternatePage = new URL(languageSwitch.href);
const params = new URLSearchParams(location.search);
const office = document.querySelector('#appointment-request [name="office"]');
if (office && [...office.options].some(option => option.value === params.get("office"))) {
  alternatePage.searchParams.set("office", params.get("office"));
}
let languageFragment = null;
function updateLanguageLink() {
  alternatePage.hash = languageFragment === null ? location.hash : languageFragment;
  languageSwitch.href = alternatePage.href;
  if (intakeLanguage) intakeLanguage.href = alternatePage.href;
}
if (office) office.addEventListener("change", () => {
  alternatePage.searchParams.set("office", office.value);
  updateLanguageLink();
});
updateLanguageLink();
window.addEventListener("hashchange", updateLanguageLink);

const checklist = document.querySelector("[data-checklist]");
if (checklist) {
  const buttons = [...checklist.querySelectorAll("[data-filter]")];
  const sections = [...checklist.querySelectorAll("[data-section]")];
  const status = checklist.querySelector("[role=status]");
  const refresh = () => {
    const visible = sections.filter(section => !section.hidden);
    const items = visible.flatMap(section => [...section.querySelectorAll("input")]);
    const checked = items.filter(item => item.checked).length;
    status.textContent = document.documentElement.lang === "es"
      ? `${checked} de ${items.length} elementos marcados`
      : `${checked} of ${items.length} items checked`;
  };
  const choices = buttons.map(button => button.dataset.filter).filter(name => name !== "all");
  const fragment = new URLSearchParams(location.hash.slice(1));
  const incoming = fragment.has("sections") ? fragment.get("sections") : params.get("for") || "";
  const selected = new Set(incoming.split(",").filter(name => choices.includes(name)));
  const showSections = () => {
    const all = selected.size === 0;
    // Keep the language switch on the same list without sending choices to the server.
    languageFragment = all ? "" : "sections=" + [...selected].join(",");
    updateLanguageLink();
    buttons.forEach(button => {
      const active = button.dataset.filter === "all" ? all : selected.has(button.dataset.filter);
      button.setAttribute("aria-pressed", String(active));
    });
    sections.forEach(section => {
      section.hidden = !all && section.dataset.section !== "everyone" && !selected.has(section.dataset.section);
    });
    refresh();
  };
  buttons.forEach(button => button.addEventListener("click", () => {
    const name = button.dataset.filter;
    if (name === "all") selected.clear();
    else if (selected.has(name)) selected.delete(name);
    else selected.add(name);
    showSections();
  }));
  checklist.addEventListener("change", refresh);
  checklist.querySelector(".print").addEventListener("click", () => window.print());
  showSections();
}

const finder = document.querySelector("[data-form-finder]");
if (finder) {
  const input = finder.querySelector("#form-query");
  const scope = finder.querySelector("select");
  const clear = finder.querySelector(".finder-clear");
  const more = finder.querySelector("[data-more]");
  const status = finder.querySelector("[role=status]");
  const results = finder.querySelector("[data-catalog-results]");
  const common = finder.querySelector("[data-common]");
  const spanish = document.documentElement.lang === "es";
  const tr = (en, es) => spanish ? es : en;
  const catalogs = new Map();
  const byName = new Intl.Collator("en", {numeric:true});
  const fold = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2010-\u2015\u2212]/g, "-");
  const compact = text => text.replace(/[^a-z0-9]/g, "");
  const synonyms = {
    jubilacion: "retirement", pension: "pension", sueldo: "wage", salario: "wage", nomina: "payroll",
    intereses: "interest", desempleo: "unemployment", vivienda: "home", universidad: "tuition",
    educacion: "education", credito: "credit", ingresos: "income", negocio: "business", anexo: "schedule",
    contratista: "nonemployee", reembolso: "refund", cuidado: "care", freelance: "nonemployee"
  };
  // Keep the plain-language explanations available while searching the agency catalogs.
  const guides = [...common.querySelectorAll(".form-entry")].map(el => ({
    el, id: compact(fold(el.dataset.formCode)), terms: fold(el.textContent + " " + el.dataset.terms)
  }));
  let revision = 0;
  let limit = 25;
  let matched = [];
  let position = 0;
  function loadCatalog(archive) {
    const file = archive ? "form-archive" : "form-catalog";
    if (!catalogs.has(file)) {
      const request = fetch("/assets/" + file + ".json").then(response => {
        if (!response.ok) throw new Error("Catalog unavailable");
        return response.json();
      }).then(groups => Object.entries(groups).flatMap(([agency, records]) => records.map(([name,title,year,url]) => {
        const code = compact(fold(name).replace(/^(form|ftb|publication|instruction[s]?)\s+/, ""));
        return {agency,name,title,year,url,code,terms:fold([name,title,year].join(" "))};
      }))).catch(error => { catalogs.delete(file); throw error; });
      catalogs.set(file,request);
    }
    return catalogs.get(file);
  }
  function addPage() {
    const batch = document.createDocumentFragment();
    for (const row of matched.slice(position, limit)) {
      const a = document.createElement("a");
      a.className = "catalog-result";
      a.href = row.url;
      a.target = "_blank";
      a.rel = "noopener";
      const title = document.createElement("strong");
      title.textContent = row.name;
      const agency = row.agency === "ca" ? "California FTB" : "IRS";
      const detail = document.createElement("small");
      detail.textContent = [agency,row.year].filter(Boolean).join(" · ");
      const description = document.createElement("span");
      description.textContent = row.title;
      if (row.agency === "ca" && row.name === "FTB 593") {
        const note = document.createElement("small");
        note.textContent = tr(
          "If the footer shows a different year, check “Taxable Year” at the top of the form.",
          "Si el pie de página muestra otro año, consulte «Taxable Year» (año fiscal) en la parte superior del formulario."
        );
        description.append(document.createElement("br"), note);
      }
      a.append(title,detail,description);
      batch.append(a);
    }
    results.append(batch);
    position = Math.min(limit, matched.length);
    more.hidden = position >= matched.length;
    status.textContent = matched.length
      ? tr("Showing " + position + " of " + matched.length + " catalog results.", "Se muestran " + position + " de " + matched.length + " resultados del catálogo.")
      : tr("No catalog matches. Try a shorter number or check the official catalogs above the results.", "No hay coincidencias en el catálogo. Pruebe con un número más corto o consulte los catálogos oficiales.");
  }
  async function search() {
    const token = ++revision;
    const query = input.value.trim();
    const archive = scope.value === "archive";
    const words = fold(query).split(/\s+/).filter(word => word && !["form","formulario","tax","de","del"].includes(word));
    const cleaned = fold(query).replace(/^(?:forms?|formularios?)\s+/,"");
    const queryCode = compact(cleaned.replace(/^(?:ca|ftb|irs)\s*(?=\d)/,""));
    const translated = words.map(word => synonyms[word] || word);
    const normalized = new URLSearchParams();
    if (query) normalized.set("form", query);
    if (scope.value) normalized.set("agency", scope.value);
    languageFragment = normalized.toString();
    updateLanguageLink();
    results.replaceChildren();
    position = 0;
    limit = 25;
    more.hidden = true;
    clear.hidden = !query && !scope.value;
    const browsing = Boolean(query || scope.value);
    const showGuides = !scope.value || scope.value === "irs";
    let shown = 0;
    for (const guide of guides) {
      const show = !browsing || (showGuides && query && (guide.id === queryCode || words.every(word => guide.terms.includes(word))));
      guide.el.hidden = !show;
      if (show) shown++;
    }
    common.hidden = !shown;
    status.textContent = tr("Searching the catalog…","Buscando en el catálogo…");
    try {
      const rows = await loadCatalog(archive);
      if (token !== revision) return;
      const hits = [];
      for (const row of rows) {
        if (scope.value && row.agency !== scope.value) continue;
        if (/^(?:ca|ftb)\s*\d/.test(cleaned) && row.agency !== "ca") continue;
        const score = queryCode && row.code === queryCode ? 0 :
          queryCode && row.code.startsWith(queryCode) ? 1 :
          words.every((word,i) => row.terms.includes(word) || row.terms.includes(translated[i])) ? 2 : -1;
        if (score !== -1) hits.push({row,score});
      }
      hits.sort((a,b) => a.score-b.score || (archive && b.row.year.localeCompare(a.row.year)) || byName.compare(a.row.name,b.row.name));
      matched = hits.map(hit => hit.row);
      addPage();
    } catch {
      if (token === revision) status.textContent = tr("The catalog couldn’t load. Use the official catalog links below.", "No se pudo cargar el catálogo. Use los enlaces oficiales de abajo.");
    }
  }
  function readFragment() {
    const values = new URLSearchParams(location.hash.slice(1));
    input.value = values.get("form") || "";
    scope.value = ["irs","ca","archive"].includes(values.get("agency")) ? values.get("agency") : "";
    search();
  }
  finder.querySelector(".form-shortcuts").addEventListener("click",event => {
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const fragment = new URL(link.href).hash;
    if (location.hash !== fragment) location.hash = fragment;
    else readFragment();
    input.focus({preventScroll:true});
  });
  window.addEventListener("hashchange",readFragment);
  function updateQuery() {
    search();
    const url = new URL(location.href);
    url.hash = languageFragment;
    history.replaceState(null,"",url);
  }
  input.addEventListener("input",updateQuery);
  scope.addEventListener("change",updateQuery);
  clear.addEventListener("click",() => { input.value = ""; scope.value = ""; updateQuery(); input.focus(); });
  more.addEventListener("click",() => { limit += 25; addPage(); });
  readFragment();
}

for (const offer of document.querySelectorAll("[data-offer-ends]")) {
  if (Date.now() >= Date.parse(offer.dataset.offerEnds)) offer.hidden = true;
}
