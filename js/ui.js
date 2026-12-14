/*
  UI PRIMITIVES
  Pop-ups, card pickers, notices, toasts, the "View board" peek, and the hover card preview.
  Nothing in here knows the game rules. game.js builds every prompt out of these.
*/
window.CCUI = (function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const closers = new Map();   // tag -> close function, so another device's answer can close a pop-up here
  const CANCELLED = "__closed_elsewhere__";

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* ---------- pop-ups ---------- */
  function openModal({ title, text, html = "", buttons = [], wide = false, onMount, who, tag }) {
    return new Promise((resolve) => {
      const wrap = document.createElement("div");
      wrap.className = "modal";
      wrap.innerHTML = `<div class="modal__box${wide ? " wide" : ""}" role="dialog" aria-modal="true">
        <button class="btn btn--small btn--ghost modal__peek" type="button" title="Hide this pop-up to look at the board, then come back">View board</button>
        ${who ? `<div class="modal__who" style="--c:${who.color}"><span></span>${esc(who.name)}'s choice</div>` : ""}
        ${title ? `<h2 class="modal__title">${title}</h2>` : ""}${text ? `<p class="modal__text">${text}</p>` : ""}
        <div class="modal__body">${html}</div><div class="modal__buttons"></div></div>`;
      wrap.querySelector(".modal__peek").onclick = () => peekBoard(true);
      const bar = wrap.querySelector(".modal__buttons");
      let done = false;
      const close = (v) => {
        if (done) return; done = true;
        if (tag) closers.delete(tag);
        wrap.remove(); hidePreview();
        if (!document.querySelector(".modal")) peekBoard(false);
        resolve(v);
      };
      if (tag) closers.set(tag, close);
      buttons.forEach((b) => {
        const el = document.createElement("button");
        el.className = "btn" + ({ ghost: " btn--ghost", green: " btn--green", red: " btn--red", blue: " btn--blue" }[b.kind] || "");
        el.textContent = b.label;
        if (b.key) el.dataset.key = b.key;
        if (b.disabled) el.disabled = true;
        el.onclick = () => close(b.value);
        bar.appendChild(el);
      });
      document.body.appendChild(wrap);
      if (onMount) onMount(wrap, close);
      const first = bar.querySelector("button:not(:disabled)");
      if (first) first.focus({ preventScroll: true });
    });
  }
  function closeTag(tag) { const c = closers.get(tag); if (c) c(CANCELLED); }

  function choose(a) { return openModal(a); }

  /* pick cards. faceDown hides them (for "randomly selected by another player").
     disabled lists uids that can't be picked, with an optional reason */
  function pick({ title, text, cards, min = 1, max = 1, confirm = "Confirm", cancellable = false, cancelLabel = "Cancel", big = false,
    faceDown = false, disabled = [], disabledNote = "", who, tag, renderCard, backCard }) {
    if (!cards.length) return Promise.resolve(cancellable ? null : []);
    const usable = cards.filter((c) => !disabled.includes(c.uid));
    min = Math.min(min, usable.length);
    const face = (c, i) => faceDown ? `<div class="facedown">${backCard(c)}<span>${i + 1}</span></div>` : renderCard(c);
    return openModal({
      title, text, who, tag,
      html: `<div class="modal__cards${big ? " big" : ""}">${cards.map((c, i) => `<div class="pick${disabled.includes(c.uid) ? " dim" : ""}" data-uid="${c.uid}">${face(c, i)}${disabled.includes(c.uid) && disabledNote ? `<div class="pick__lock">${esc(disabledNote)}</div>` : ""}</div>`).join("")}</div><div class="modal__note" data-note></div>`,
      buttons: [...(cancellable ? [{ label: cancelLabel, value: null, kind: "ghost" }] : []), { label: confirm, value: "__ok", key: "ok" }],
      onMount(root, close) {
        const sel = new Set();
        const ok = root.querySelector('[data-key="ok"]');
        const note = root.querySelector("[data-note]");
        const upd = () => {
          ok.disabled = sel.size < min || sel.size > max;
          note.textContent = `${sel.size} picked. Pick ${min === max ? min : `${min} to ${max}`}.`;
        };
        $$(".pick", root).forEach((el) => {
          if (el.classList.contains("dim")) return;
          el.onclick = () => {
            const u = +el.dataset.uid;
            if (sel.has(u)) { sel.delete(u); el.classList.remove("sel"); }
            else {
              if (max === 1) { sel.clear(); $$(".pick.sel", root).forEach((x) => x.classList.remove("sel")); }
              if (sel.size < max) { sel.add(u); el.classList.add("sel"); }
            }
            upd();
          };
        });
        ok.onclick = () => close([...sel]);
        upd();
      }
    });
  }

  /* ---------- notices: small cards that stack in the corner and fade on their own ---------- */
  function notice(title, text, cardHTML, color) {
    let box = $("#notices");
    if (!box) { box = document.createElement("div"); box.id = "notices"; box.className = "notices"; document.body.appendChild(box); }
    const n = document.createElement("div");
    n.className = "notice";
    if (color) n.style.setProperty("--c", color);
    n.innerHTML = `${cardHTML ? `<div class="notice__card">${cardHTML}</div>` : ""}<div><b>${esc(title)}</b>${text ? `<p>${esc(text)}</p>` : ""}</div><button class="notice__x" title="Dismiss">✕</button>`;
    n.querySelector(".notice__x").onclick = () => n.remove();
    box.prepend(n);
    while (box.children.length > 4) box.lastChild.remove();
    setTimeout(() => n.classList.add("out"), 9000);
    setTimeout(() => n.remove(), 9600);
  }

  function toast(msg) {
    const t = $("#toast"); if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2800);
  }

  /* ---------- "View board" hides every pop-up until Back is clicked ---------- */
  function peekBoard(on) {
    document.body.classList.toggle("peeking", on);
    const back = $("#peekBack");
    if (back) back.hidden = !on;
    hidePreview();
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("peeking")) peekBoard(false); });

  /* ---------- hover preview for small cards ---------- */
  let preview = null;
  function hidePreview() { if (preview) preview.classList.remove("show"); }
  function placePreview(e) {
    const pw = 270, ph = 378, pad = 18;
    let x = e.clientX + pad, y = e.clientY - ph / 2;
    if (x + pw > innerWidth - 8) x = e.clientX - pw - pad;
    y = Math.max(8, Math.min(innerHeight - ph - 8, y));
    preview.style.left = x + "px"; preview.style.top = y + "px";
  }
  function initPreview() {
    preview = $("#preview"); if (!preview) return;
    document.addEventListener("mouseover", (e) => {
      const card = e.target.closest(".card");
      if (!card || card.closest("#preview") || card.closest(".facedown")) return hidePreview();
      if (card.getBoundingClientRect().width > 190) return hidePreview();
      preview.innerHTML = card.outerHTML;
      preview.classList.add("show");
      placePreview(e);
    });
    document.addEventListener("mousemove", (e) => { if (preview.classList.contains("show")) placePreview(e); });
    document.addEventListener("mouseout", (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest(".card")) hidePreview(); });
  }

  return { openModal, choose, pick, closeTag, CANCELLED, notice, toast, peekBoard, hidePreview, initPreview, esc };
})();
