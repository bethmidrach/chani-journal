// app2-share-notice.mjs - one-time, dismissible notice about the new sharing option.
const KEY = "app2-share-notice-v1";
const PAGE = "https://bethmidrach.github.io/chani-journal/";
try {
  if (location.origin + location.pathname === PAGE && !localStorage.getItem(KEY)) {
    const style = document.createElement("style");
    style.textContent = ".app2-notice{position:fixed;z-index:1300;inset-inline:10px;inset-block-end:calc(74px + env(safe-area-inset-bottom,0px));border:1px solid #486c62;border-radius:14px;background:#f8fff7;color:#183a32;padding:.85rem .9rem;box-shadow:0 10px 26px rgba(20,40,34,.28);direction:rtl;font:400 .95rem/1.45 system-ui,sans-serif}.app2-notice h2{margin:0 0 .35rem;font:700 1rem/1.25 system-ui,sans-serif;color:#174b45}.app2-notice p{margin:0 0 .6rem}.app2-notice button{font:600 .92rem/1.2 system-ui,sans-serif;min-height:40px;padding:6px 14px;border:1px solid #486c62;border-radius:10px;background:#fff;color:#274640;cursor:pointer}";
    document.head.append(style);
    const box = document.createElement("div");
    box.className = "app2-notice";
    box.id = "app2-notice";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "אפשרות חדשה");
    const h = document.createElement("h2");
    h.textContent = "אפשרות חדשה ביומן";
    const p = document.createElement("p");
    p.textContent = "נוסף כפתור קטן: שיתוף אוטומטי של היומן. הוא כבוי עד שתבחרי להפעיל אותו, ואפשר לסגור את ההודעה בלי לשתף.";
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "הבנתי";
    b.addEventListener("click", () => {
      try { localStorage.setItem(KEY, "1"); } catch {}
      box.remove();
    });
    box.append(h, p, b);
    const mount = () => { if (document.body && !document.getElementById("app2-notice")) document.body.append(box); };
    if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount, { once: true });
  }
} catch {}
