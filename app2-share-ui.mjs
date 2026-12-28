// app2-share-ui.mjs - adds the automatic-sharing entry row and a one-time notice to the journal home.
const NOTICE_KEY = "app2-share-notice-v3";
const BROKER = "https://app2-share-prod.web.app/owner.html";
const STYLE_ID = "app2-share-style";

const CSS = [
  ".app2-open-sharing{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:44px;margin:0 0 12px;padding:10px 14px;border:1px solid rgba(72,108,98,.45);border-radius:16px;background:rgba(255,255,255,.74);color:#274640;font:600 .95rem/1.3 system-ui,sans-serif;cursor:pointer;direction:rtl;text-align:right;-webkit-tap-highlight-color:transparent}",
  ".app2-open-sharing:active{background:rgba(255,255,255,.92)}",
  ".app2-open-sharing:focus-visible{outline:3px solid #276b60;outline-offset:3px}",
  ".app2-open-sharing .app2-state{font:400 .82rem/1.2 system-ui,sans-serif;color:#5b6f68}",
  ".app2-notice{position:fixed;z-index:1300;inset-inline:10px;inset-block-end:calc(18px + env(safe-area-inset-bottom,0px));border:1px solid #486c62;border-radius:14px;background:#f8fff7;color:#183a32;padding:.85rem .9rem;box-shadow:0 10px 26px rgba(20,40,34,.28);direction:rtl;font:400 .95rem/1.45 system-ui,sans-serif}",
  ".app2-notice h2{margin:0 0 .35rem;font:700 1rem/1.25 system-ui,sans-serif;color:#174b45}",
  ".app2-notice p{margin:0 0 .6rem}",
  ".app2-notice button{font:600 .92rem/1.2 system-ui,sans-serif;min-height:40px;padding:6px 14px;border:1px solid #486c62;border-radius:10px;background:#fff;color:#274640;cursor:pointer}"
].join("\n");

function style() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = CSS;
  (document.head || document.documentElement).append(s);
}

function mount() {
  return document.querySelector("main.hani-content") || document.querySelector(".hani-home");
}

function addRow(host) {
  if (!host || document.getElementById("app2-open-sharing")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.id = "app2-open-sharing";
  b.className = "app2-open-sharing";
  const label = document.createElement("span");
  label.textContent = "שיתוף היומן עם א״ש";
  const state = document.createElement("span");
  state.className = "app2-state";
  state.textContent = "כבוי";
  b.append(label, state);
  b.addEventListener("click", () => { window.open(BROKER, "_blank", "noopener,noreferrer"); });
  if (host.tagName === "MAIN") host.insertBefore(b, host.firstChild);
  else host.append(b);
}

function addNotice() {
  try { if (localStorage.getItem(NOTICE_KEY)) return; } catch { return; }
  if (document.getElementById("app2-notice")) return;
  style();
  const box = document.createElement("div");
  box.id = "app2-notice";
  box.className = "app2-notice";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "אפשרות חדשה");
  const h = document.createElement("h2");
  h.textContent = "אפשרות חדשה ביומן";
  const p = document.createElement("p");
  p.textContent = "נוסף כפתור קטן: שיתוף היומן עם א״ש. הוא כבוי עד שתבחרי להפעיל אותו, ואפשר לסגור את ההודעה בלי לשתף.";
  const mail = document.createElement("p");
  mail.className = "app2-notice-email";
  mail.append(document.createTextNode("להתחברות לחצי על ״שיתוף היומן עם א״ש״ בראש המסך, והתחברי דרך האימייל "));
  const addr = document.createElement("span");
  addr.dir = "ltr";
  addr.style.unicodeBidi = "isolate";
  addr.textContent = "chaniw****th@gmail.com";
  mail.append(addr);
  const ok = document.createElement("button");
  ok.type = "button";
  ok.textContent = "הבנתי";
  ok.addEventListener("click", () => {
    try { localStorage.setItem(NOTICE_KEY, "1"); } catch {}
    box.remove();
  });
  box.append(h, p, mail, ok);
  (document.body || document.documentElement).append(box);
}

function ready() {
  const host = mount();
  if (!host) return false;
  style();
  addRow(host);
  addNotice();
  return true;
}

try {
  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    if (ready() || tries > 150) clearInterval(timer);
  }, 200);
  window.addEventListener("load", ready);
  new MutationObserver(() => { ready(); }).observe(document.documentElement, { childList: true, subtree: true });
  ready();
} catch {}
