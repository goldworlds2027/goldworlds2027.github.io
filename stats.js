// Gold Worlds 2027 – tiny visit counter.
// Sends one record per page per visit and one per click on a link to the Google Sheet (sheet "Visits").
// No cookies, no IP address, no personal data. Turned off on localhost and for automated browsers.
(() => {
  const API = "https://script.google.com/macros/s/AKfycbwv1bYHRZ2l0GAVbAmYdE9Xz62orR2XYPj_RPAX8hrduQA8y4BjTErTsIKfidNgaKO6/exec";
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const test = /[?&]stats=test\b/.test(location.search);
  if ((local && !test) || navigator.webdriver && !test) return;

  const page = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "").replace(/^index$/, "home");
  const phone = matchMedia("(pointer:coarse)").matches || /Mobi|Android|iPhone/i.test(navigator.userAgent);

  function from() {
    const src = new URLSearchParams(location.search).get("src");
    if (src) return src;
    const ua = navigator.userAgent;
    if (/Instagram/i.test(ua)) return "instagram app";
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook app";
    try {
      const h = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (h === location.hostname) return "this website";
      return h || "direct";
    } catch (e) { return "direct"; }
  }

  function send(event) {
    const body = JSON.stringify({ type: "visit", page, event, from: from(), device: phone ? "phone" : "computer", lang: (navigator.language || "").slice(0, 10) });
    if (test) console.log("[stats]", body);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(API, new Blob([body], { type: "text/plain;charset=utf-8" }))) return;
    } catch (e) {}
    try { fetch(API, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body }); } catch (e) {}
  }

  // one view per page per visit (reloads are not counted again)
  let seen = false;
  try { seen = sessionStorage.getItem("gw-seen-" + page) === "1"; sessionStorage.setItem("gw-seen-" + page, "1"); } catch (e) {}
  if (!seen) send("view");

  // what people click: other pages, hotels, maps, calendar, social, tour booking form, copy booking code
  document.addEventListener("click", e => {
    const el = e.target.closest("a[href],#bk-open,[data-copy]");
    if (!el) return;
    if (el.id === "bk-open") return send("click:booking form");
    if (el.dataset && el.dataset.copy) return send("click:copy code " + el.dataset.copy);
    const href = el.getAttribute("href") || "";
    if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
    let name;
    try {
      const u = new URL(href, location.href);
      if (u.hostname === location.hostname) {
        name = (u.pathname.split("/").pop() || "home").replace(/\.html$/, "").replace(/^index$/, "home");
        if (/\.ics$/.test(name)) name = "calendar apple-outlook";
      } else if (u.hostname === "calendar.google.com") name = "calendar google";
      else if (/google\.[a-z.]+$/.test(u.hostname) && u.pathname.startsWith("/maps")) name = "Google Maps";
      else name = u.hostname.replace(/^www\./, "") + (u.pathname.length > 1 ? u.pathname.replace(/\/$/, "").slice(0, 30) : "");
    } catch (err) { return; }
    send("click:" + name);
  }, { capture: true, passive: true });
})();
