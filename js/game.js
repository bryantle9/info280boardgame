/*
  DIGITAL BOARD
  Hot seat play on one screen. Follows the rulebook turn loop:
  before your turn (market swap) -> roll 2 dice -> split moves between 2 chefs ->
  trigger landed tiles in any order -> trade -> end turn.
  Rules that need a human call (minigames, house rules) get helper buttons instead of automation.
*/
(function () {
  const G = window.GAME, R = window.RENDER, A = window.ART;
  const N = G.board.length;
  const SAVE_KEY = "tcgboard.save.v2";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = R.esc;

  let S = null;            // game state (plain JSON, saved after every action)
  let undoStack = [];
  let busy = false;
  let handView = 0;        // which player's hand is shown
  let selected = new Set();
  let boardBuilt = false;
  let rollingAnim = false;

  /* ---------- small helpers ---------- */
  const rand = (n) => Math.floor(Math.random() * n);
  const d6 = () => 1 + rand(6);
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const P = () => S.players[S.turn];
  const nm = (c) => R.cardName(c);
  const isIng = (c) => c.kind === "ingredient";
  function mk(kind, props) { return Object.assign({ uid: ++S.uid, kind }, props); }
  function log(msg, p) { S.log.push({ msg, pid: p ? p.id : null }); if (S.log.length > 250) S.log.shift(); }
  function tileLabel(i) {
    const t = G.board[i], type = R.tileType(t);
    return type === "customer" ? `Table ${R.tableOf(t)}` : G.tileInfo[type].name;
  }
  function plural(n, a, b) { return n === 1 ? a : b || a + "s"; }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } }
  function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2600);
  }

  /* ---------- decks ---------- */
  function buildDecks() {
    const ing = [], qt = [];
    G.ingredients.forEach((i) => { for (let k = 0; k < i.count; k++) ing.push(mk("ingredient", { id: i.id })); });
    G.quickTimes.forEach((q) => { for (let k = 0; k < q.count; k++) qt.push(mk("quick", { id: q.id })); });
    S.decks = {
      ingredient: shuffle(ing), ingredientDiscard: [],
      quick: shuffle(qt), quickDiscard: [],
      customer: shuffle(G.customers.map((c) => mk("customer", { id: c.id }))), customerDiscard: [],
      modifierDiscard: []
    };
    S.modifiers = {};
    G.attributes.forEach((a) => { S.modifiers[a.id + ":1"] = G.modifierCopies; S.modifiers[a.id + ":-1"] = G.modifierCopies; });
  }
  /* Every deck has its own discard pile. The moment a deck runs out,
     its discard pile gets shuffled back in to refill it. */
  const DECK_LABEL = { ingredient: "ingredient", quick: "quick-time", customer: "customer" };
  function refillDeck(name) {
    const disc = S.decks[name + "Discard"];
    if (S.decks[name].length || !disc || !disc.length) return;
    S.decks[name] = shuffle(disc.splice(0));
    log(`The ${DECK_LABEL[name]} deck ran out, so its discard pile got shuffled back in.`);
  }
  function draw(name) {
    refillDeck(name);
    const c = S.decks[name].pop() || null;
    refillDeck(name);
    return c;
  }
  function refillModifiers(force) {
    // modifiers work the same way: when the kitchen supply runs out, the modifier discard pile goes back in
    const disc = S.decks.modifierDiscard || (S.decks.modifierDiscard = []);
    if (!disc.length || (!force && supplyLeft() > 0)) return;
    disc.splice(0).forEach((m) => { S.modifiers[m.attr + ":" + m.sign]++; });
    log("The modifier supply ran out, so the modifier discard pile got shuffled back in.");
  }
  function discard(c) {
    if (!c) return;
    if (c.kind === "ingredient") S.decks.ingredientDiscard.push(c);
    else if (c.kind === "quick") S.decks.quickDiscard.push(c);
    else if (c.kind === "modifier") (S.decks.modifierDiscard || (S.decks.modifierDiscard = [])).push(c);
    else if (c.kind === "customer") S.decks.customerDiscard.push(c);
  }
  function takeFromHand(p, uid) { const i = p.hand.findIndex((c) => c.uid === uid); return i >= 0 ? p.hand.splice(i, 1)[0] : null; }
  function supplyLeft() { return Object.values(S.modifiers).reduce((a, b) => a + b, 0); }

  function drawIngredientSync(p) {
    const c = draw("ingredient"); if (c) p.hand.push(c);
  }
  function drawForMarket() { return draw("ingredient"); }

  function placeNextCustomer() {
    const roll = d6(), table = R.tableForRoll(roll);
    const c = draw("customer");
    if (!c) { S.customer = null; log("No customers left in the deck."); return null; }
    S.customer = { card: c, table, roll };
    log(`Rolled a ${roll}. ${nm(c)} sits at table ${table}.`);
    return S.customer;
  }

  /* ---------- modals ---------- */
  function openModal({ title, text, html = "", buttons = [], wide = false, onMount }) {
    return new Promise((resolve) => {
      const wrap = document.createElement("div");
      wrap.className = "modal";
      wrap.innerHTML = `<div class="modal__box${wide ? " wide" : ""}" role="dialog" aria-modal="true">
        <button class="btn btn--small btn--ghost modal__peek" type="button" title="Hide this pop-up to look at the board, then come back">View board</button>
        ${title ? `<h2 class="modal__title">${title}</h2>` : ""}${text ? `<p class="modal__text">${text}</p>` : ""}
        <div class="modal__body">${html}</div><div class="modal__buttons"></div></div>`;
      wrap.querySelector(".modal__peek").onclick = () => peekBoard(true);
      const bar = wrap.querySelector(".modal__buttons");
      let done = false;
      const close = (v) => { if (done) return; done = true; wrap.remove(); hidePreview(); if (!document.querySelector(".modal")) peekBoard(false); resolve(v); };
      buttons.forEach((b) => {
        const el = document.createElement("button");
        el.className = "btn" + ({ ghost: " btn--ghost", green: " btn--green", red: " btn--red", blue: " btn--blue" }[b.kind] || "");
        el.textContent = b.label;
        if (b.key) el.dataset.key = b.key;
        el.onclick = () => close(b.value);
        bar.appendChild(el);
      });
      document.body.appendChild(wrap);
      if (onMount) onMount(wrap, close);
      const first = bar.querySelector("button:not(:disabled)");
      if (first) first.focus({ preventScroll: true });
    });
  }
  /* "View board" hides every open pop-up until the player clicks Back */
  function peekBoard(on) {
    document.body.classList.toggle("peeking", on);
    const back = $("#peekBack");
    if (back) back.hidden = !on;
    hidePreview();
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("peeking")) peekBoard(false);
  });
  const choose = (o) => openModal(o);
  const info = (title, text, html) => openModal({ title, text, html, buttons: [{ label: "OK", value: true }] });

  function pickCards({ title, text, cards, min = 1, max = 1, confirm = "Confirm", cancellable = false, cancelLabel = "Cancel", big = false }) {
    if (!cards.length) return Promise.resolve(cancellable ? null : []);
    min = Math.min(min, cards.length);
    return openModal({
      title, text,
      html: `<div class="modal__cards${big ? " big" : ""}">${cards.map((c) => `<div class="pick" data-uid="${c.uid}">${R.card(c)}</div>`).join("")}</div><div class="modal__note" data-note></div>`,
      buttons: [...(cancellable ? [{ label: cancelLabel, value: null, kind: "ghost" }] : []), { label: confirm, value: "__ok", key: "ok" }],
      onMount(root, close) {
        const sel = new Set();
        const ok = root.querySelector('[data-key="ok"]');
        const note = root.querySelector("[data-note]");
        const upd = () => {
          ok.disabled = sel.size < min || sel.size > max;
          note.textContent = `${sel.size} picked. Pick ${min === max ? min : `${min} to ${max}`}.`;
        };
        root.querySelectorAll(".pick").forEach((el) => {
          el.onclick = () => {
            const u = +el.dataset.uid;
            if (sel.has(u)) { sel.delete(u); el.classList.remove("sel"); }
            else {
              if (max === 1) { sel.clear(); root.querySelectorAll(".pick.sel").forEach((x) => x.classList.remove("sel")); }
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
  function choosePlayer(title, text, players, cancellable = true) {
    return choose({
      title, text,
      buttons: [...players.map((p) => ({ label: p.name, value: p.id })), ...(cancellable ? [{ label: "Cancel", value: null, kind: "ghost" }] : [])]
    }).then((id) => S.players.find((p) => p.id === id) || null);
  }

  /* ---------- rules helpers ---------- */
  function addBucks(p, n, why) {
    p.bucks = Math.max(0, p.bucks + n);
    if (why) log(why, p);
    if (!S.winner && p.bucks >= G.winBucks) { S.winner = p.id; S.phase = "over"; log(`${p.name} reached ${p.bucks} victory bucks and wins!`, p); }
  }
  async function silentBlocks(p) {
    if (p.chef !== "silent" || !p.silentReady || p === P()) return false;
    const yes = await choose({
      title: `${esc(p.name)} is The Silent`,
      text: `Use the passive to skip giving or discarding this time? It refreshes when ${esc(p.name)}'s turn starts.`,
      buttons: [{ label: "Use The Silent", value: true }, { label: "Not this time", value: false, kind: "ghost" }]
    });
    if (yes) { p.silentReady = false; log(`${p.name} used The Silent and skipped it.`, p); }
    return yes;
  }
  async function robberCheck(p, c) {
    for (const q of S.players) {
      if (q === p) continue;
      const r = q.play.find((x) => x.kind === "quick" && x.id === "robber");
      if (!r) continue;
      const yes = await choose({
        title: `${esc(q.name)} has a Robber`,
        text: `${esc(p.name)} just drew ${esc(nm(c))}. Discard the Robber to steal it?`,
        html: `<div style="width:170px;margin:0 auto">${R.card(c)}</div>`,
        buttons: [{ label: "Steal it", value: true, kind: "red" }, { label: "Let it go", value: false, kind: "ghost" }]
      });
      if (yes) {
        q.play.splice(q.play.indexOf(r), 1); discard(r);
        const stolen = takeFromHand(p, c.uid); if (stolen) q.hand.push(stolen);
        log(`${q.name} used Robber and stole ${nm(c)} from ${p.name}.`, q);
        render(); return;
      }
    }
  }
  async function drawIngredient(p, n = 1) {
    for (let k = 0; k < n; k++) {
      const c = draw("ingredient");
      if (!c) { log("The ingredient deck and its discard pile are both empty."); return; }
      p.hand.push(c); log(`${p.name} drew ${nm(c)}.`, p); render();
      await robberCheck(p, c);
    }
  }
  /* Cards you hold and may discard during your own turn: Glitch (draw 2) and Imitation Crab (steal 1) */
  const usable = (c) => c && c.kind === "ingredient" && !!R.ING[c.id].action;
  async function useCard(p, uid) {
    const card = p.hand.find((c) => c.uid === uid);
    if (!usable(card) || p !== P() || S.phase === "over") return;
    const action = R.ING[card.id].action;
    if (action === "draw2") {
      discard(takeFromHand(p, uid));
      log(`${p.name} discarded a Glitch to draw 2 ingredients.`, p); render();
      await drawIngredient(p, 2);
      return;
    }
    if (action === "steal") {
      const targets = S.players.filter((x) => x !== p && x.hand.some(isIng));
      if (!targets.length) { toast("Nobody has any ingredients to steal yet."); return; }
      const id = await openModal({
        title: `Imitation Crab`,
        text: `${esc(p.name)} discards this to steal an ingredient. Pick who to steal from. You get one of their ingredients at random.`,
        html: `<div style="width:170px;margin:0 auto">${R.card(card)}</div>`,
        buttons: [{ label: "Cancel", value: null, kind: "ghost" }, ...targets.map((x) => ({ label: `${x.name} (${x.hand.filter(isIng).length})`, value: x.id, kind: "red" }))]
      });
      if (!id) return;
      discard(takeFromHand(p, uid)); render();
      const victim = S.players.find((x) => x.id === id);
      if (await silentBlocks(victim)) { log(`${victim.name} blocked ${p.name}'s Imitation Crab with The Silent.`, victim); return; }
      const ings = victim.hand.filter(isIng);
      const c = ings[rand(ings.length)];
      takeFromHand(victim, c.uid); p.hand.push(c);
      log(`${p.name} used Imitation Crab and stole ${nm(c)} from ${victim.name}.`, p); render();
      toast(`${p.name} stole ${nm(c)} from ${victim.name}.`);
    }
  }
  async function refillMarket(slot) {
    const vendor = S.players.find((p) => p.chef === "vendor");
    if (vendor && S.decks.ingredient.length) {
      const how = await choose({
        title: `${esc(vendor.name)} is The Vendor`,
        text: "Search the ingredient deck and pick what refills the market?",
        buttons: [{ label: "Pick the refill", value: "pick" }, { label: "Random from the deck", value: "rand", kind: "ghost" }]
      });
      if (how === "pick") {
        const seen = new Map();
        S.decks.ingredient.forEach((c) => { if (!seen.has(c.id)) seen.set(c.id, c); });
        const pick = await pickCards({ title: "Vendor: pick the market refill", text: "One of each ingredient still in the deck.", cards: [...seen.values()] });
        if (pick && pick.length) {
          const i = S.decks.ingredient.findIndex((c) => c.uid === pick[0]);
          S.market[slot] = S.decks.ingredient.splice(i, 1)[0];
          shuffle(S.decks.ingredient); refillDeck("ingredient");
          log(`${vendor.name} put ${nm(S.market[slot])} into the market and reshuffled the deck.`, vendor);
          render(); return;
        }
      }
    }
    S.market[slot] = drawForMarket();
    if (S.market[slot]) log(`${nm(S.market[slot])} fills the market.`);
    render();
  }
  async function takeFromMarket(p, { title = "Take 1 from the market", cancellable = true, cancelLabel = "Skip" } = {}) {
    const cards = S.market.filter(Boolean);
    if (!cards.length) { log("The market is empty."); return false; }
    const pick = await pickCards({ title, cards, cancellable, cancelLabel, big: true });
    if (!pick || !pick.length) { log(`${p.name} took nothing from the market.`, p); return false; }
    const slot = S.market.findIndex((c) => c && c.uid === pick[0]);
    const c = S.market[slot]; S.market[slot] = null;
    p.hand.push(c); log(`${p.name} took ${nm(c)} from the market.`, p);
    render();
    await refillMarket(slot);
    return true;
  }

  /* ---------- tiles ---------- */
  async function tileIngredient(p) {
    const ings = p.hand.filter(isIng);
    if (p.chef === "gatherer" && ings.length) {
      const how = await choose({
        title: "The Gatherer", text: "Discard 1 of your ingredients to draw 2 instead of 1?",
        buttons: [{ label: "Discard 1, draw 2", value: "g" }, { label: "Just draw 1", value: "n", kind: "ghost" }]
      });
      if (how === "g") {
        const pick = await pickCards({ title: "Pick an ingredient to discard", cards: ings, cancellable: true });
        if (pick && pick.length) {
          const c = takeFromHand(p, pick[0]); discard(c);
          log(`${p.name} used The Gatherer and discarded ${nm(c)}.`, p);
          await drawIngredient(p, 2); return;
        }
      }
    }
    await drawIngredient(p, 1);
  }

  async function tileKitchen(p) {
    const want = p.chef === "hoarder" ? G.kitchenTake + 1 : G.kitchenTake;
    if (supplyLeft() < want) refillModifiers(true);   // the supply would run out mid-pick, so the discards go back in first
    const take = Math.min(want, supplyLeft());
    if (!take) { log("The modifier supply is empty."); return; }
    // one column per attribute: name on top, +1 in the middle row, -1 on the bottom row
    const kbtn = (attr, sign) => `<button class="kbtn" data-k="${attr}:${sign}"><span class="pick">${R.modifierCard(attr, sign)}</span><span class="left" data-left></span></button>`;
    const order = [];
    G.attributes.forEach((a) => order.push(a.id + ":1"));
    G.attributes.forEach((a) => order.push(a.id + ":-1"));
    const picks = await openModal({
      title: `Kitchen: take ${take} ${plural(take, "modifier")}`,
      text: (p.chef === "hoarder" ? "The Hoarder takes 1 extra. " : "") + "Click a modifier to take it. Click it again for another copy.",
      wide: true,
      html: `<div class="kwrap">
        <div class="kitchen">
          ${G.attributes.map((a) => `<div class="khead" style="--c:${a.color}">${A.attr(a.id)}<span>${a.name}</span></div>`).join("")}
          ${G.attributes.map((a) => kbtn(a.id, 1)).join("")}
          ${G.attributes.map((a) => kbtn(a.id, -1)).join("")}
        </div>
        <aside class="kpicks">
          <div class="kpicks__title">${esc(p.name)} takes</div>
          <div class="kpicks__count" data-note></div>
          <div class="kpicks__list" data-picks></div>
        </aside>
      </div>`,
      buttons: [{ label: "Clear", value: "__clear", kind: "ghost", key: "clear" }, { label: "Take them", value: "__ok", key: "ok" }],
      onMount(root, close) {
        const chosen = {};
        const ok = root.querySelector('[data-key="ok"]');
        const upd = () => {
          const n = Object.values(chosen).reduce((a, b) => a + b, 0);
          $$(".kbtn", root).forEach((b) => {
            const k = b.dataset.k, left = S.modifiers[k] - (chosen[k] || 0);
            b.querySelector("[data-left]").textContent = `${left} left`;
            let badge = b.querySelector(".count");
            if (chosen[k]) { if (!badge) { badge = document.createElement("span"); badge.className = "count"; b.appendChild(badge); } badge.textContent = "x" + chosen[k]; }
            else if (badge) badge.remove();
            b.disabled = left <= 0 || n >= take;
          });
          ok.disabled = n !== take;
          root.querySelector("[data-note]").textContent = `${n} of ${take} picked`;
          const list = order.filter((k) => chosen[k]);
          root.querySelector("[data-picks]").innerHTML = list.length
            ? list.map((k) => {
              const [attr, sign] = k.split(":");
              return `<div class="kpick"><div class="kpick__card">${R.modifierCard(attr, +sign)}</div>
                <div class="kpick__name">${+sign > 0 ? "+1" : "−1"} ${esc(R.ATTR[attr].name)}${chosen[k] > 1 ? ` <b>x${chosen[k]}</b>` : ""}</div>
                <button class="kpick__x" data-rm="${k}" title="Put one back">✕</button></div>`;
            }).join("")
            : `<div class="kpicks__empty">Nothing yet. Click a modifier on the left.</div>`;
        };
        $$(".kbtn", root).forEach((b) => (b.onclick = () => { chosen[b.dataset.k] = (chosen[b.dataset.k] || 0) + 1; upd(); }));
        root.querySelector("[data-picks]").addEventListener("click", (e) => {
          const x = e.target.closest("[data-rm]"); if (!x) return;
          const k = x.dataset.rm; chosen[k]--; if (!chosen[k]) delete chosen[k]; upd();
        });
        root.querySelector('[data-key="clear"]').onclick = () => { Object.keys(chosen).forEach((k) => delete chosen[k]); upd(); };
        ok.onclick = () => { const out = []; Object.entries(chosen).forEach(([k, n]) => { for (let i = 0; i < n; i++) out.push(k); }); close(out); };
        upd();
      }
    });
    const names = [];
    (picks || []).forEach((k) => {
      const [attr, sign] = k.split(":");
      S.modifiers[k]--;
      const c = mk("modifier", { id: `${+sign > 0 ? "plus" : "minus"}_${attr}`, attr, sign: +sign });
      p.hand.push(c); names.push(nm(c));
    });
    log(`${p.name} took ${names.join(", ")} from the kitchen.`, p);
    refillModifiers(false);
  }

  /* ---------- quick-time cards ---------- */
  async function drawQuick(p) {
    const c = draw("quick");
    if (!c) { log("The quick-time deck is empty."); return; }
    log(`${p.name} drew the quick-time card ${nm(c)}.`, p); render();
    const q = R.QT[c.id];
    const action = await openModal({
      title: `Quick-time: ${esc(q.name)}`, wide: true,
      html: `<div class="modal__hero">${R.card(c)}<div class="helpers">${quickHelpers(q, p)}</div></div>`,
      buttons: q.keep
        ? [{ label: "Discard instead", value: "discard", kind: "ghost" }, { label: `Keep in ${p.name}'s play area`, value: "keep" }]
        : [{ label: "Done", value: "done" }],
      onMount(root) { wireQuickHelpers(root, q, p); }
    });
    if (action === "keep") {
      p.play.push(c); log(`${p.name} kept ${q.name} in their play area.`, p);
      if (q.bucks) addBucks(p, q.bucks, `${p.name} gets +${q.bucks} victory buck from ${q.name}.`);
    } else discard(c);
  }

  function quickHelpers(q, p) {
    const others = S.players.filter((x) => x !== p);
    const opt = (list) => list.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("");
    const attrOpts = G.attributes.map((a) => `<option value="${a.id}">${a.name}</option>`).join("");
    const note = (t) => `<div class="modal__note">${t}</div>`;
    switch (q.id) {
      case "rps":
        return `<div class="modal__text">Play rock paper scissors for real, then record who won.</div>
          <div class="helpers__row">Opponent <select data-opp>${opt(others)}</select></div>
          <div class="helpers__row"><button class="btn btn--small btn--green" data-h="rps-me">${esc(p.name)} won</button><button class="btn btn--small btn--red" data-h="rps-them">Opponent won</button></div>
          ${note("The winner takes a random ingredient from the loser.")}<div data-out></div>`;
      case "narwhal": case "groundhog":
        return `<div class="modal__text">Everyone races. Who was last?</div>
          <div class="helpers__row"><select data-opp>${opt(others)}</select><button class="btn btn--small" data-h="give-to-drawer">They give ${esc(p.name)} an ingredient</button></div><div data-out></div>`;
      case "categories":
        return `<div class="modal__text">${esc(p.name)} picks a category. Go around the table. Who got stuck?</div>
          <div class="helpers__row"><select data-opp>${opt(S.players)}</select><button class="btn btn--small" data-h="loser-discards">They discard an ingredient</button></div><div data-out></div>`;
      case "nhie":
        return `<div class="modal__text">${esc(p.name)} says a prompt. Who has done it?</div>
          <div class="helpers__row">${others.map((x) => `<label><input type="checkbox" data-nhie value="${x.id}"> ${esc(x.name)}</label>`).join(" ")}</div>
          <div class="helpers__row"><button class="btn btn--small" data-h="nhie">Checked players each give an ingredient</button></div><div data-out></div>`;
      case "inspection":
        return `<div class="modal__text">Check every hand.</div><div class="helpers__row"><button class="btn btn--small" data-h="inspect">Run the inspection</button></div><div data-out></div>`;
      case "fire":
        return `<div class="helpers__row"><button class="btn btn--small" data-h="fire">Roll a die</button></div><div data-out></div>`;
      case "tastetest":
        return `<div class="modal__text">${esc(P().name)} names an attribute.</div>
          <div class="helpers__row"><select data-attr>${attrOpts}</select><button class="btn btn--small" data-h="taste">Check hands</button></div><div data-out></div>`;
      case "cultivate":
        return `<div class="helpers__row"><button class="btn btn--small" data-h="cultivate">Pick an ingredient to copy</button></div><div data-out></div>`;
      case "coupon": return note("Use it from the Market swap button at the start of your next turn.");
      case "robber": return note("You'll get asked automatically when someone draws from the ingredient deck.");
      case "victorybuck": return note("Keeping it adds 1 victory buck right away.");
      default: return "";
    }
  }

  function wireQuickHelpers(root, q, p) {
    const out = (t) => { const o = root.querySelector("[data-out]"); if (o) o.innerHTML = `<div class="result">${t}</div>`; };
    const sel = (s) => root.querySelector(s);
    const byId = (id) => S.players.find((x) => x.id === id);
    const once = (btn) => { btn.disabled = true; };
    async function giveIngredient(from, to) {
      const ings = from.hand.filter(isIng);
      if (!ings.length) return `${esc(from.name)} has no ingredients.`;
      if (await silentBlocks(from)) return `${esc(from.name)} used The Silent.`;
      const pick = await pickCards({ title: `${esc(from.name)}: pick an ingredient to give ${esc(to.name)}`, cards: ings });
      const c = takeFromHand(from, pick[0]); to.hand.push(c);
      log(`${from.name} gave ${nm(c)} to ${to.name}.`, from); render();
      return `${esc(from.name)} gave ${esc(nm(c))} to ${esc(to.name)}.`;
    }
    root.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-h]"); if (!b || b.disabled) return;
      const h = b.dataset.h;
      if (h === "rps-me" || h === "rps-them") {
        const opp = byId(sel("[data-opp]").value);
        const winner = h === "rps-me" ? p : opp, loser = h === "rps-me" ? opp : p;
        const ings = loser.hand.filter(isIng);
        $$('[data-h^="rps"]', root).forEach(once);
        if (!ings.length) return out(`${esc(loser.name)} has no ingredients to take.`);
        if (await silentBlocks(loser)) return out(`${esc(loser.name)} used The Silent.`);
        const c = ings[rand(ings.length)]; takeFromHand(loser, c.uid); winner.hand.push(c);
        log(`${winner.name} won RPS and took ${nm(c)} from ${loser.name} at random.`, winner); render();
        out(`${esc(winner.name)} took ${esc(nm(c))} from ${esc(loser.name)}.`);
      }
      if (h === "give-to-drawer") { once(b); out(await giveIngredient(byId(sel("[data-opp]").value), p)); }
      if (h === "loser-discards") {
        once(b);
        const loser = byId(sel("[data-opp]").value), ings = loser.hand.filter(isIng);
        if (!ings.length) return out(`${esc(loser.name)} has no ingredients.`);
        if (await silentBlocks(loser)) return out(`${esc(loser.name)} used The Silent.`);
        const pick = await pickCards({ title: `${esc(loser.name)}: pick an ingredient to discard`, cards: ings });
        const c = takeFromHand(loser, pick[0]); discard(c); log(`${loser.name} lost Categories and discarded ${nm(c)}.`, loser); render();
        out(`${esc(loser.name)} discarded ${esc(nm(c))}.`);
      }
      if (h === "nhie") {
        once(b);
        const ids = $$("[data-nhie]:checked", root).map((x) => x.value);
        const lines = [];
        for (const id of ids) lines.push(await giveIngredient(byId(id), p));
        out(lines.join("<br>") || "Nobody had done it.");
      }
      if (h === "inspect") {
        once(b);
        const lines = [];
        for (const x of S.players) {
          const ings = x.hand.filter(isIng);
          if (ings.length < 7) continue;
          if (await silentBlocks(x)) { lines.push(`${esc(x.name)} used The Silent.`); continue; }
          const n = ings.length - 3;
          const pick = await pickCards({ title: `${esc(x.name)}: discard ${n} to get down to 3`, cards: ings, min: n, max: n });
          pick.forEach((u) => discard(takeFromHand(x, u)));
          log(`${x.name} failed the health inspection and discarded ${n}.`, x); render();
          lines.push(`${esc(x.name)} discarded ${n}.`);
        }
        out(lines.join("<br>") || "Everyone passed. Nobody holds 7 or more.");
      }
      if (h === "fire") {
        once(b);
        const roll = d6();
        log(`${p.name} rolled a ${roll} for Kitchen Fire.`, p);
        if (roll > 2) return out(`Rolled a ${roll}. Safe!`);
        const ings = p.hand.filter(isIng);
        if (!ings.length) return out(`Rolled a ${roll}. No ingredients to lose.`);
        const pick = await pickCards({ title: `Rolled a ${roll}. Discard 1 ingredient`, cards: ings });
        const c = takeFromHand(p, pick[0]); discard(c); log(`${p.name} lost ${nm(c)} in the fire.`, p); render();
        out(`Rolled a ${roll}. ${esc(p.name)} discarded ${esc(nm(c))}.`);
      }
      if (h === "taste") {
        const attr = sel("[data-attr]").value;
        const totals = S.players.map((x) => ({ x, v: handTotals(x)[attr] }));
        const best = Math.max(...totals.map((t) => t.v));
        const top = totals.filter((t) => t.v === best);
        const list = totals.map((t) => `${esc(t.x.name)} ${R.fmt(t.v)}`).join(" · ");
        root.querySelector("[data-out]").innerHTML = `<div class="result">${list}</div><div class="helpers__row" style="margin-top:8px">${top.map((t) => `<button class="btn btn--small btn--green" data-taste="${t.x.id}">${esc(t.x.name)} draws</button>`).join("")}</div>`;
        $$("[data-taste]", root).forEach((tb) => (tb.onclick = async () => {
          $$("[data-taste]", root).forEach(once); b.disabled = true;
          const w = byId(tb.dataset.taste); await drawIngredient(w, 1); out(`${esc(w.name)} drew an ingredient.`);
        }));
      }
      if (h === "cultivate") {
        const ings = p.hand.filter(isIng);
        if (!ings.length) return out("No ingredients in hand to copy.");
        const pick = await pickCards({ title: "Pick an ingredient to copy", cards: ings, cancellable: true });
        if (!pick || !pick.length) return;
        once(b);
        const id = p.hand.find((c) => c.uid === pick[0]).id;
        const i = S.decks.ingredient.findIndex((c) => c.id === id);
        if (i < 0) { shuffle(S.decks.ingredient); return out(`No ${esc(R.ING[id].name)} left in the deck. Deck reshuffled.`); }
        const c = S.decks.ingredient.splice(i, 1)[0]; p.hand.push(c); shuffle(S.decks.ingredient); refillDeck("ingredient");
        log(`${p.name} cultivated a copy of ${nm(c)}.`, p); render();
        out(`${esc(p.name)} got another ${esc(nm(c))}. Deck reshuffled.`);
      }
    });
  }

  /* ---------- serving customers ---------- */
  function handTotals(p) {
    const t = {}; G.attributes.forEach((a) => (t[a.id] = 0));
    p.hand.forEach((c) => {
      if (c.kind === "ingredient") Object.entries(R.ING[c.id].stats || {}).forEach(([k, v]) => (t[k] += v));
      if (c.kind === "modifier") t[c.attr] += c.sign;
    });
    return t;
  }
  function evaluate(cust, dish, wild) {
    const totals = {}; G.attributes.forEach((a) => (totals[a.id] = 0));
    let ingCount = 0, modCount = 0, hasSupp = false, hasMain = false, wildMissing = false;
    dish.forEach((c) => {
      if (c.kind === "ingredient") {
        const ing = R.ING[c.id]; ingCount++;
        Object.entries(ing.stats || {}).forEach(([k, v]) => (totals[k] += v));
        if (ing.wild) { if (wild[c.uid]) totals[wild[c.uid]] += ing.wild; else wildMissing = true; }
        if (ing.supplemental) hasSupp = true; else hasMain = true;
      } else if (c.kind === "modifier") {
        totals[c.attr] += c.sign; modCount++;   // modifiers add flavor but are never ingredients
      }
    });
    const A_ = R.ATTR, f = R.fmt, checks = [];
    if (!ingCount) checks.push({ ok: false, text: "Needs at least 1 ingredient card (modifiers don't count)" });
    if (hasSupp) checks.push({ ok: hasMain, text: "Has a non-supplemental ingredient (supplementals need one)" });
    if (wildMissing) checks.push({ ok: false, text: "Pick an attribute for each Cracker" });
    Object.entries(cust.min || {}).forEach(([k, v]) => checks.push({ ok: totals[k] >= v, text: `At least +${v} ${A_[k].name.toLowerCase()} (dish has ${f(totals[k])})` }));
    Object.entries(cust.max || {}).forEach(([k, v]) => checks.push({ ok: totals[k] <= v, text: `No more than +${v} ${A_[k].name.toLowerCase()} (dish has ${f(totals[k])})` }));
    if (cust.anyAttrMin) { const best = Math.max(...Object.values(totals)); checks.push({ ok: best >= cust.anyAttrMin, text: `At least +${cust.anyAttrMin} of any attribute (best is ${f(best)})` }); }
    if (cust.minIngredients) checks.push({ ok: ingCount >= cust.minIngredients, text: `At least ${cust.minIngredients} ingredients (dish has ${ingCount})` });
    if (cust.maxIngredients) checks.push({ ok: ingCount <= cust.maxIngredients, text: `${cust.maxIngredients} or less ingredients (dish has ${ingCount})` });
    if (cust.exactIngredients) checks.push({ ok: ingCount === cust.exactIngredients, text: `Only ${cust.exactIngredients} ingredient (dish has ${ingCount})` });
    return { totals, ingCount, modCount, checks, ok: ingCount > 0 && checks.every((c) => c.ok) };
  }
  function rewardFor(cust, dish, ev) {
    let bucks = cust.reward; const notes = [];
    const meteors = dish.filter((c) => c.kind === "ingredient" && R.ING[c.id].bonusBucks).reduce((a, c) => a + R.ING[c.id].bonusBucks, 0);
    if (meteors) { bucks += meteors; notes.push(`+${meteors} from Meteorite Chunk`); }
    if (cust.bonusIf && ev.ingCount === 1 && dish.some((c) => c.kind === "ingredient" && c.id === cust.bonusIf.ingredient)) { bucks += cust.bonusIf.bucks; notes.push(`+${cust.bonusIf.bucks} bonus`); }
    return { bucks, notes };
  }

  function serveGroup(label, cards, empty) {
    const wildSel = (c) => R.ING[c.id] && R.ING[c.id].wild
      ? `<div class="wildpick" hidden>as <select data-wild="${c.uid}"><option value="">pick</option>${G.attributes.map((a) => `<option value="${a.id}">${a.name}</option>`).join("")}</select></div>` : "";
    return `<div class="serve__group"><div class="serve__label">${label}</div><div class="serve__hand">${cards.length
      ? sortHand(cards).map((c) => `<div class="pick" data-uid="${c.uid}">${R.card(c)}${wildSel(c)}</div>`).join("")
      : `<div class="hand__empty">${empty}</div>`}</div></div>`;
  }
  async function serve(p) {
    const custCard = S.customer.card, cust = R.CUST[custCard.id];
    const hand = p.hand.filter((c) => c.kind === "ingredient" || c.kind === "modifier");
    const result = await openModal({
      title: `Serve ${esc(cust.name)}`, wide: true,
      html: `<div class="serve">${R.card(custCard)}<div>
        <div class="modal__text" style="margin:0">Pick cards from ${esc(p.name)}'s hand to make the dish.</div>
        <div class="serve__scroll">${serveGroup("Ingredients", hand.filter(isIng), "No ingredient cards in hand.")}${serveGroup("Modifiers", hand.filter((c) => c.kind === "modifier"), "No modifiers in hand.")}</div>
        <div class="serve__counts" data-counts></div>
        <div class="serve__totals" data-totals></div><div class="checks" data-checks></div><div class="modal__note" data-reward></div>
      </div></div>`,
      buttons: [{ label: "Not now", value: null, kind: "ghost" }, { label: "Serve anyway", value: "__force", kind: "ghost", key: "force" }, { label: "Serve dish", value: "__ok", kind: "green", key: "ok" }],
      onMount(root, close) {
        const sel = new Set(), wild = {};
        const ok = root.querySelector('[data-key="ok"]'), force = root.querySelector('[data-key="force"]');
        const upd = () => {
          const dish = hand.filter((c) => sel.has(c.uid));
          const ev = evaluate(cust, dish, wild);
          root.querySelector("[data-counts]").innerHTML = `<span><b>${ev.ingCount}</b> ${plural(ev.ingCount, "ingredient")}</span><span><b>${ev.modCount}</b> ${plural(ev.modCount, "modifier")}</span>`;
          root.querySelector("[data-totals]").innerHTML = G.attributes.map((a) => `<div class="serve__tot">${A.attr(a.id)}<b>${R.fmt(ev.totals[a.id])}</b><small>${a.name}</small></div>`).join("");
          root.querySelector("[data-checks]").innerHTML = dish.length ? ev.checks.map((c) => `<div class="check${c.ok ? " ok" : ""}"><i>${c.ok ? "✓" : "✕"}</i>${esc(c.text)}</div>`).join("") : `<div class="modal__note">Nothing picked yet.</div>`;
          const rw = rewardFor(cust, dish, ev);
          root.querySelector("[data-reward]").textContent = dish.length ? `Worth ${rw.bucks} victory ${plural(rw.bucks, "buck")}${rw.notes.length ? " (" + rw.notes.join(", ") + ")" : ""}.` : "";
          ok.disabled = !ev.ok; force.disabled = !ev.ingCount || ev.ok;
        };
        $$(".pick", root).forEach((el) => {
          el.addEventListener("click", (e) => {
            if (e.target.closest("select")) return;
            const u = +el.dataset.uid;
            if (sel.has(u)) sel.delete(u); else sel.add(u);
            el.classList.toggle("sel", sel.has(u));
            const wp = el.querySelector(".wildpick"); if (wp) wp.hidden = !sel.has(u);
            upd();
          });
        });
        $$("[data-wild]", root).forEach((s) => (s.onchange = () => { wild[s.dataset.wild] = s.value; upd(); }));
        ok.onclick = () => close({ uids: [...sel], wild });
        force.onclick = () => close({ uids: [...sel], wild, forced: true });
        upd();
      }
    });
    if (!result) { log(`${p.name} didn't serve ${cust.name}.`, p); return; }
    const dish = result.uids.map((u) => p.hand.find((c) => c.uid === u));
    const ev = evaluate(cust, dish, result.wild);
    const rw = rewardFor(cust, dish, ev);
    dish.forEach((c) => discard(takeFromHand(p, c.uid)));
    p.served.push(custCard.id);
    S.decks.customerDiscard.push(custCard);
    S.customer = null;
    addBucks(p, rw.bucks, `${p.name} served ${cust.name}${result.forced ? " (house rule)" : ""} for ${rw.bucks} victory ${plural(rw.bucks, "buck")}${rw.notes.length ? " (" + rw.notes.join(", ") + ")" : ""}.`);
    render();
    if (S.winner) return;
    const next = placeNextCustomer(); render();
    if (next) await info("Next customer", `Rolled a ${next.roll}. ${esc(nm(next.card))} sits at table ${next.table}.`, `<div style="width:190px;margin:0 auto">${R.card(next.card)}</div>`);
  }

  /* ---------- turn actions ---------- */
  async function act(fn) {
    if (busy || !S) return;
    busy = true;
    undoStack.push(JSON.stringify(S)); if (undoStack.length > 80) undoStack.shift();
    try { await fn(); } catch (err) { console.error(err); toast("Something went wrong. Try Undo."); }
    busy = false; save(); render(); maybeWinner();
  }

  function rollDice() {
    const p = P();
    S.dice = [d6(), d6()]; S.movesLeft = S.dice[0] + S.dice[1];
    S.phase = "move"; S.moved = [false, false]; S.selectedAvatar = 0; S.pending = [];
    S.turnStart = p.avatars.slice(); S.dist = [0, 0]; S.kitchenOverride = false;
    rollingAnim = true;
    log(`${p.name} rolled ${S.dice[0]} + ${S.dice[1]} = ${S.movesLeft}.`, p);
    checkStuck(); fixSelection();
  }

  /* Kitchen lock. Once a player uses a kitchen, neither chef can end a move on a kitchen
     until one of their chefs passes (or lands on) Start. Only 1 kitchen per lap. */
  const isKitchen = (i) => R.tileType(G.board[i]) === "kitchen";
  function planOK(p, d) {
    const st = S.turnStart;
    const crossed = [0, 1].some((a) => d[a] > 0 && st[a] + d[a] >= N);
    let kitchens = 0;
    [0, 1].forEach((a) => { if (d[a] > 0 && isKitchen((st[a] + d[a]) % N)) kitchens++; });
    return p.kitchenLocked && !crossed ? kitchens === 0 : kitchens <= 1;
  }
  function canFinish(p, d, left) {
    for (let x = 0; x <= left; x++) if (planOK(p, [d[0] + x, d[1] + left - x])) return true;
    return false;
  }
  function stopOK(p, d, a) {
    // no stopping on a kitchen while locked, and only 1 chef on a kitchen per turn
    const dest = (S.turnStart[a] + d[a]) % N;
    if (!isKitchen(dest)) return true;
    const crossed = [0, 1].some((x) => d[x] > 0 && S.turnStart[x] + d[x] >= N);
    const b = 1 - a, otherOnKitchen = d[b] > 0 && isKitchen((S.turnStart[b] + d[b]) % N);
    return (!p.kitchenLocked || crossed) && !otherOnKitchen;
  }
  function reachFor(a) {
    const p = P(), out = {};
    for (let s = S.movesLeft; s >= 1; s--) {
      const d = S.dist.slice(); d[a] += s;
      if (S.kitchenOverride || (stopOK(p, d, a) && canFinish(p, d, S.movesLeft - s))) out[(S.turnStart[a] + d[a]) % N] = s;
    }
    return out;
  }
  function reach() {
    if (!S || S.phase !== "move" || S.selectedAvatar == null || !S.dist) return {};
    return reachFor(S.selectedAvatar);
  }
  function checkStuck() {
    // almost never happens, but if every split ends on a locked kitchen, let the move through and skip the kitchen
    if (S.movesLeft > 0 && !S.kitchenOverride && !canFinish(P(), S.dist, S.movesLeft)) {
      S.kitchenOverride = true;
      log("Every way to move lands on a locked kitchen, so any move is allowed and the kitchen gives nothing this turn.");
    }
  }
  function fixSelection() {
    if (S.phase !== "move") return;
    const a = S.selectedAvatar;
    if (!Object.keys(reachFor(a)).length && Object.keys(reachFor(1 - a)).length) S.selectedAvatar = 1 - a;
  }
  function moveTo(i) {
    const steps = reach()[i]; if (!steps) return;
    const p = P(), ai = S.selectedAvatar;
    const before = (S.turnStart[ai] + S.dist[ai]);
    p.avatars[ai] = i; S.movesLeft -= steps; S.moved[ai] = true; S.dist[ai] += steps;
    log(`${p.name} moved chef ${ai + 1} ${steps} ${plural(steps, "tile")} to ${tileLabel(i)}.`, p);
    if (before < N && before + steps >= N && p.kitchenLocked) {
      p.kitchenLocked = false;
      log(`${p.name}'s chef passed Start, so kitchens are open again.`, p);
    }
    fixSelection();
    if (S.movesLeft === 0) {
      S.pending = [0, 1].filter((a) => S.moved[a]).map((a) => ({ ai: a, tile: p.avatars[a] }));
      S.phase = "resolve";
    } else {
      const other = 1 - ai;
      if (!S.moved[other]) S.selectedAvatar = ai;
    }
  }
  async function resolve(k) {
    const item = S.pending.splice(k, 1)[0]; render();
    const p = P(), t = G.board[item.tile], type = R.tileType(t);
    switch (type) {
      case "start": log(`${p.name}'s chef ${item.ai + 1} is on Start. Nothing happens.`, p); break;
      case "ingredient": await tileIngredient(p); break;
      case "quick": await drawQuick(p); break;
      case "market": await takeFromMarket(p); break;
      case "kitchen":
        if (p.kitchenLocked) { log(`${p.name} already used a kitchen this lap. No modifiers until a chef passes Start.`, p); break; }
        await tileKitchen(p);
        p.kitchenLocked = true;
        log(`${p.name} can't land on a kitchen again until a chef passes Start.`, p);
        break;
      case "customer": {
        const tb = R.tableOf(t);
        if (S.customer && S.customer.table === tb) await serve(p);
        else log(`Nobody sits at table ${tb}. Nothing happens.`, p);
        break;
      }
    }
    if (!S.pending.length && S.phase === "resolve") S.phase = "trade";
  }
  async function marketSwap() {
    const p = P();
    const coupon = p.play.find((c) => c.kind === "quick" && c.id === "coupon");
    let cost = G.marketSwapCost, useCoupon = false;
    if (coupon) {
      useCoupon = await choose({
        title: "Use your Coupon?", text: `Discard the Coupon and pay 1 ingredient instead of ${cost}.`,
        buttons: [{ label: "Pay full price", value: false, kind: "ghost" }, { label: "Use the Coupon", value: true }]
      });
      if (useCoupon) cost = 1;
    }
    const ings = p.hand.filter(isIng);
    if (ings.length < cost) { toast(`You need ${cost} ingredients for a market swap.`); return; }
    if (!S.market.some(Boolean)) { toast("The market is empty."); return; }
    const pick = await pickCards({ title: `Market swap: discard ${cost} ${plural(cost, "ingredient")}`, cards: ings, min: cost, max: cost, cancellable: true });
    if (!pick) return;
    pick.forEach((u) => discard(takeFromHand(p, u)));
    if (useCoupon) { p.play.splice(p.play.indexOf(coupon), 1); discard(coupon); }
    log(`${p.name} discarded ${cost} for a market swap${useCoupon ? " using a Coupon" : ""}.`, p);
    render();
    await takeFromMarket(p, { title: "Pick your market ingredient", cancellable: false });
  }
  async function trade() {
    const p = P();
    const partner = await choosePlayer("Trade with who?", "Agree on the trade out loud, then pick the cards.", S.players.filter((x) => x !== p));
    if (!partner) return;
    const tradable = (x) => x.hand;
    const res = await openModal({
      title: `Trade: ${esc(p.name)} and ${esc(partner.name)}`, wide: true,
      html: [p, partner].map((x, side) => `<div class="setup__label">${esc(x.name)} gives</div><div class="modal__cards" data-side="${side}">${tradable(x).map((c) => `<div class="pick" data-uid="${c.uid}">${R.card(c)}</div>`).join("") || '<div class="hand__empty">Nothing in hand.</div>'}</div>`).join(""),
      buttons: [{ label: "Cancel", value: null, kind: "ghost" }, { label: "Swap cards", value: "__ok", kind: "green", key: "ok" }],
      onMount(root, close) {
        const sel = new Set(); const ok = root.querySelector('[data-key="ok"]');
        const upd = () => (ok.disabled = !sel.size);
        $$(".pick", root).forEach((el) => (el.onclick = () => { const u = +el.dataset.uid; sel.has(u) ? sel.delete(u) : sel.add(u); el.classList.toggle("sel"); upd(); }));
        ok.onclick = () => close([...sel]); upd();
      }
    });
    if (!res) return;
    const give = res.map((u) => p.hand.find((c) => c.uid === u)).filter(Boolean);
    const get = res.map((u) => partner.hand.find((c) => c.uid === u)).filter(Boolean);
    give.forEach((c) => partner.hand.push(takeFromHand(p, c.uid)));
    get.forEach((c) => p.hand.push(takeFromHand(partner, c.uid)));
    log(`${p.name} traded ${give.map(nm).join(", ") || "nothing"} to ${partner.name} for ${get.map(nm).join(", ") || "nothing"}.`, p);
  }
  async function endTurn() {
    const p = P();
    if (p.chef === "chaotic" && !S.chaoticDone) {
      S.chaoticDone = true; log(`${p.name} is The Chaotic and draws a quick-time card.`, p); render();
      await drawQuick(p);
      if (S.winner) return;
    }
    const n = S.players.length;
    S.turn = (S.turn + S.order + n) % n;
    if (S.turn === S.firstPlayer) S.round++;
    Object.assign(S, { phase: "pre", dice: null, movesLeft: 0, moved: [false, false], pending: [], sousUsed: false, chaoticDone: false, selectedAvatar: 0 });
    const np = P(); if (np.chef === "silent") np.silentReady = true;
    S.timerLeft = S.timerLength || 0; S.timeUp = false;
    log(`Round ${S.round}. ${np.name}'s turn.`);
    handView = S.turn; selected.clear();
  }

  /* ---------- new game ---------- */
  function newGame(cfg) {
    S = {
      version: 2, uid: 0, players: [], turn: 0, firstPlayer: 0, order: cfg.order, round: 1,
      phase: "pre", dice: null, movesLeft: 0, moved: [false, false], pending: [], selectedAvatar: 0,
      sousUsed: false, chaoticDone: false, market: [], customer: null, log: [], winner: null, winnerShown: false,
      timerLength: cfg.timer || 0, timerLeft: cfg.timer || 0, timerPaused: false, timeUp: false
    };
    buildDecks();
    cfg.seats.forEach((s, i) => {
      const base = G.players[i];
      S.players.push({ id: base.id, name: s.name || base.name, color: base.color, dark: base.dark, chef: s.chef, hand: [], play: [], bucks: 0, served: [], avatars: [0, 0], silentReady: true, kitchenLocked: false });
    });
    log("New game. Every player picked a chef lead.");
    placeNextCustomer();
    for (let k = 0; k < G.marketSlots; k++) S.market.push(drawForMarket());
    log("3 ingredients went into the market.");
    S.players.forEach((p) => {
      for (let k = 0; k < G.startingIngredients; k++) drawIngredientSync(p);
      if (p.chef === "linecook") { drawIngredientSync(p); log(`${p.name} is The Line Cook and starts with 1 ingredient.`, p); }
    });
    S.turn = S.firstPlayer = cfg.first;
    log(`All chefs start on the Start tile. ${P().name} goes first, turn order ${cfg.order === 1 ? "as listed" : "reversed"}.`);
    handView = S.turn; selected.clear(); undoStack = [];
    save(); render();
  }

  /* ---------- rendering ---------- */
  function render() {
    if (!S) return;
    renderBoard(); renderTurn(); renderHand(); renderPlayers(); renderLog(); renderTimer();
  }

  /* ---------- turn timer ---------- */
  const TIMER_OPTS = [0, 60, 120, 180, 240, 300];
  function timerLabel(v) { return v ? `${v / 60} min per turn` : "Off"; }
  function clock(sec) { const t = Math.ceil(sec); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; }
  function renderTimer() {
    const box = $("#tbTimer"); if (!box) return;
    const len = (S && S.timerLength) || 0, left = S ? Math.max(0, S.timerLeft || 0) : 0;
    const sel = $("#timerLen");
    if (!sel.options.length) sel.innerHTML = TIMER_OPTS.map((v) => `<option value="${v}">${v ? `${v / 60} min` : "Off"}</option>`).join("");
    if (document.activeElement !== sel) sel.value = String(len);
    $("#timerTime").textContent = !S ? "Off" : len ? (S.timeUp ? "Time's up" : clock(left)) : "Off";
    $("#timerPause").hidden = !len || !S || S.phase === "over";
    $("#timerPause").textContent = S && S.timerPaused ? "\u25B6" : "II";
    box.classList.toggle("off", !len);
    box.classList.toggle("warn", !!len && !S.timeUp && left <= 30);
    box.classList.toggle("up", !!len && !!S.timeUp);
    box.classList.toggle("paused", !!len && !!S.timerPaused);
  }
  function beep() {
    try {
      const ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
      [0, 0.22, 0.44].forEach((t) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
        o.type = "sine"; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.25, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
        o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 0.2);
      });
    } catch (e) { /* no audio */ }
  }
  let lastTick = Date.now(), tickCount = 0;
  setInterval(() => {
    const now = Date.now(), dt = (now - lastTick) / 1000; lastTick = now;
    if (!S || !S.timerLength || S.timerPaused || S.timeUp || S.phase === "over" || !$("#setup").hidden) return;
    S.timerLeft = Math.max(0, (S.timerLeft || 0) - dt);
    if (S.timerLeft === 0) {
      S.timeUp = true; save(); beep();
      toast(`Time's up, ${P().name}! Wrap up and end your turn.`);
      renderTurn();
    }
    renderTimer();
    if (++tickCount % 20 === 0) save();
  }, 250);

  function slotCard(cls, html) { const el = $(`.${cls} .slot__card`); if (el) el.innerHTML = html; }
  function renderBoard() {
    const wrap = $("#boardWrap");
    if (!boardBuilt) { wrap.innerHTML = R.boardHTML("play"); boardBuilt = true; wireBoard(); }
    const r = reach();
    $$(".tile", wrap).forEach((t) => {
      const i = +t.dataset.i;
      t.classList.toggle("reach", r[i] != null);
      if (r[i] != null) t.dataset.steps = r[i]; else delete t.dataset.steps;
      const tb = R.tableOf(G.board[i]);
      const here = !!(S.customer && tb && S.customer.table === tb);
      t.classList.toggle("has-customer", here);
      const guest = t.querySelector(".tile__guest");
      if (guest) {
        const want = here ? S.customer.card.id : "";
        if (guest.dataset.who !== want) { guest.dataset.who = want; guest.innerHTML = here ? A.customer(want) : ""; }
      }
      t.classList.toggle("landed", S.phase === "resolve" && S.pending.some((x) => x.tile === i));
      t.classList.toggle("locked", isKitchen(i) && !!P().kitchenLocked);
      const tok = t.querySelector(".tile__tokens"); tok.innerHTML = "";
    });
    S.players.forEach((p, pi) => p.avatars.forEach((pos, ai) => {
      const tile = $(`.tile[data-i="${pos}"] .tile__tokens`, wrap);
      const mine = pi === S.turn;
      const selectedTok = mine && S.phase === "move" && S.selectedAvatar === ai;
      tile.insertAdjacentHTML("beforeend", `<button class="token${mine && S.phase === "move" ? " mine" : ""}${selectedTok ? " selected" : ""}" data-p="${pi}" data-a="${ai}" title="${esc(p.name)} chef ${ai + 1}">${A.token(p.color, p.dark, ai + 1)}</button>`);
    }));
    const cnt = (n) => `<span class="deck-count">${n}</span>`;
    const topOf = (arr) => (arr.length ? R.card(arr[arr.length - 1]) : "");
    slotCard("slot--ingredient", (S.decks.ingredient.length ? R.backCard("ingredient") : "") + cnt(S.decks.ingredient.length));
    slotCard("slot--ingredient-discard", topOf(S.decks.ingredientDiscard) + (S.decks.ingredientDiscard.length ? cnt(S.decks.ingredientDiscard.length) : ""));
    slotCard("slot--quick", (S.decks.quick.length ? R.backCard("quick") : "") + cnt(S.decks.quick.length));
    slotCard("slot--quick-discard", topOf(S.decks.quickDiscard) + (S.decks.quickDiscard.length ? cnt(S.decks.quickDiscard.length) : ""));
    slotCard("slot--customer", (S.decks.customer.length ? R.backCard("customer") : "") + cnt(S.decks.customer.length));
    slotCard("slot--customer-discard", topOf(S.decks.customerDiscard) + (S.decks.customerDiscard.length ? cnt(S.decks.customerDiscard.length) : ""));
    const modDisc = S.decks.modifierDiscard || [];
    slotCard("slot--modifier-discard", topOf(modDisc) + (modDisc.length ? cnt(modDisc.length) : ""));
    slotCard("slot--modifier", R.backCard("modifier") + cnt(supplyLeft()));
    slotCard("slot--active-customer", S.customer ? R.card(S.customer.card) : "");
    const banner = $(".spot__banner", wrap);
    if (banner) banner.innerHTML = S.customer ? `${S.customer.roll ? R.pips(S.customer.roll) : ""}<span>Seated at Table ${S.customer.table}</span>` : "";
    $$(".slot--market .slot__card", wrap).forEach((el, k) => (el.innerHTML = S.market[k] ? R.card(S.market[k]) : ""));
  }
  function wireBoard() {
    $("#boardWrap").addEventListener("click", (e) => {
      if (busy || !S) return;
      const tok = e.target.closest(".token");
      if (tok && S.phase === "move" && +tok.dataset.p === S.turn) {
        S.selectedAvatar = +tok.dataset.a; render(); return;
      }
      const tile = e.target.closest(".tile.reach");
      if (tile) act(async () => moveTo(+tile.dataset.i));
    });
  }

  function dieHTML(n, cls = "") {
    const spots = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }[n] || [];
    return `<div class="die ${n ? "" : "die--blank"} ${cls}">${Array.from({ length: 9 }, (_, k) => `<i class="${spots.includes(k + 1) ? "on" : ""}"></i>`).join("")}</div>`;
  }
  function renderTurn() {
    const p = P(), el = $("#turnPanel");
    el.style.setProperty("--pc", p.color); el.style.setProperty("--pc-dark", p.dark);
    const phaseText = { pre: "Before your roll", move: "Move your chefs", resolve: "Trigger your tiles", trade: "Trade, then end your turn", over: "Game over" }[S.phase];
    let actions = "", hint = "";
    if (S.phase === "pre") {
      actions = `<button class="btn btn--big" data-do="roll">Roll dice</button><button class="btn btn--ghost" data-do="swap">Market swap (${G.marketSwapCost} for 1)</button>`;
      hint = `Optional first. Discard ${G.marketSwapCost} ingredients to take 1 from the market. Then roll.`;
    } else if (S.phase === "move") {
      actions = [0, 1].map((a) => `<button class="btn btn--small ${S.selectedAvatar === a ? "" : "btn--ghost"}" data-do="sel" data-a="${a}">Chef ${a + 1}${S.moved[a] ? " (moved)" : ""}</button>`).join("") +
        (p.chef === "souschef" && !S.sousUsed ? `<button class="btn btn--small btn--blue" data-do="sous">Sous Chef: +1 move</button>` : "");
      hint = "Pick a chef, then click a blue tile. You can split moves between both chefs, but you have to use all of them." +
        (p.kitchenLocked ? " Kitchens are locked for you until a chef passes Start." : "");
    } else if (S.phase === "resolve") {
      actions = `<div class="pending">${S.pending.map((x, k) => `<button class="btn" data-do="resolve" data-k="${k}">Trigger chef ${x.ai + 1}: ${esc(tileLabel(x.tile))}</button>`).join("")}</div>`;
      hint = S.pending.length > 1 ? "You pick the order the tiles trigger." : "";
    } else if (S.phase === "trade") {
      actions = `<button class="btn btn--ghost" data-do="trade">Trade</button><button class="btn btn--green btn--big" data-do="end">End turn</button>`;
      hint = p.chef === "chaotic" ? "The Chaotic draws a quick-time card when you end your turn." : "";
    } else if (S.phase === "over") {
      const w = S.players.find((x) => x.id === S.winner);
      actions = `<button class="btn btn--big" data-do="new">New game</button>`;
      hint = `${esc(w.name)} wins with ${w.bucks} victory bucks.`;
    }
    if (S.timeUp && S.phase !== "over") hint = `<b>Time's up!</b> Wrap up and end your turn. ` + hint;
    el.innerHTML = `<h3><span>Turn · Round ${S.round}</span><span style="opacity:.6">${S.order === 1 ? "Order as listed" : "Order reversed"}</span></h3>
      <div class="turn__who"><div class="turn__chip">${A.token(p.color, p.dark, "")}</div><div><div class="turn__name">${esc(p.name)}</div><div class="turn__phase">${phaseText}</div></div></div>
      <div class="turn__row"><div class="dice">${dieHTML(S.dice ? S.dice[0] : 0, rollingAnim ? "rolling" : "")}${dieHTML(S.dice ? S.dice[1] : 0, rollingAnim ? "rolling" : "")}</div>
        ${S.phase === "move" ? `<div class="moves"><b>${S.movesLeft}</b> ${plural(S.movesLeft, "move")} left</div>` : S.dice ? `<div class="moves">Rolled <b>${S.dice[0] + S.dice[1]}</b></div>` : ""}</div>
      <div class="turn__actions">${actions}</div>${hint ? `<div class="turn__hint">${hint}</div>` : ""}`;
    rollingAnim = false;
  }

  function sortHand(cards) {
    const io = Object.fromEntries(G.ingredients.map((x, i) => [x.id, i]));
    const ao = Object.fromEntries(G.attributes.map((x, i) => [x.id, i]));
    return cards.slice().sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "ingredient" ? -1 : 1;
      if (a.kind === "ingredient") return io[a.id] - io[b.id];
      return ao[a.attr] - ao[b.attr] || b.sign - a.sign;
    });
  }
  function renderHand() {
    if (handView >= S.players.length) handView = S.turn;
    const v = S.players[handView], el = $("#handPanel");
    const t = handTotals(v);
    const wild = v.hand.filter((c) => c.kind === "ingredient" && R.ING[c.id].wild).length;
    const tots = G.attributes.filter((a) => t[a.id]).map((a) => `<span class="tot">${A.attr(a.id)}${R.fmt(t[a.id])}</span>`).join("") + (wild ? `<span class="tot">${A.wild()}+${wild * 2} any</span>` : "");
    [...selected].forEach((u) => { if (!v.hand.some((c) => c.uid === u)) selected.delete(u); });
    const others = S.players.filter((x) => x !== v);
    const ings = v.hand.filter(isIng), mods = v.hand.filter((c) => c.kind === "modifier");
    const myTurn = v === P() && S.phase !== "over";
    const pickHTML = (c) => `<div class="pick${selected.has(c.uid) ? " sel" : ""}${myTurn && usable(c) ? " usable" : ""}" data-uid="${c.uid}">${R.card(c)}</div>`;
    const selCards = [...selected].map((u) => v.hand.find((c) => c.uid === u)).filter(Boolean);
    const useThis = myTurn && selCards.length === 1 && usable(selCards[0]) ? selCards[0] : null;
    const group = (label, count, inner) => `<div class="hand__group"><div class="hand__label">${label} <span>${count}</span></div>${inner}</div>`;
    el.innerHTML = `<h3><span>${esc(v.name)}'s hand</span><span class="hand__tabs">${S.players.map((x, i) => `<button class="tab${i === handView ? " on" : ""}" style="--c:${x.color}" data-view="${i}">${esc(x.name)}</button>`).join("")}</span></h3>
      ${tots ? `<div class="hand__totals">${tots}</div>` : ""}
      <div class="hand__scroll">
        ${group("Ingredients", ings.length, `<div class="hand__cards">${ings.length ? sortHand(ings).map(pickHTML).join("") : `<div class="hand__empty">No ingredients yet. Land on ingredient tiles or the market.</div>`}</div>`)}
        ${group("Modifiers", mods.length, `<div class="hand__cards">${mods.length ? sortHand(mods).map(pickHTML).join("") : `<div class="hand__empty">No modifiers yet. Land on a kitchen.</div>`}</div>`)}
        ${v.play.length ? group("Play area", v.play.length, `<div class="hand__cards hand__cards--play">${v.play.map((c) => `<div class="playcard">${R.card(c)}</div>`).join("")}</div>`) : ""}
      </div>
      <div class="hand__tools">
        ${useThis ? `<button class="btn btn--small btn--green" data-do="useSel">Use ${esc(nm(useThis))}</button>` : ""}
        <button class="btn btn--small btn--ghost" data-do="discardSel" ${selected.size ? "" : "disabled"}>Discard picked</button>
        <button class="btn btn--small btn--ghost" data-do="giveSel" ${selected.size && others.length ? "" : "disabled"}>Give picked to</button>
        <select data-give>${others.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>
        <button class="btn btn--small btn--ghost" data-do="drawIng">Draw ingredient</button>
        <button class="btn btn--small btn--ghost" data-do="drawQt">Draw quick-time</button>
      </div>`;
  }

  function renderPlayers() {
    const el = $("#playersPanel");
    el.innerHTML = `<h3><span>Chefs</span><span style="opacity:.6">First to ${G.winBucks} wins</span></h3><div class="plist">${S.players.map((p, i) => {
      const extra = [];
      if (p.chef === "silent") extra.push(`Silent ${p.silentReady ? "ready" : "used"}`);
      if (p.kitchenLocked) extra.push("Kitchen used");
      if (p.served.length) extra.push(`Served ${p.served.length}`);
      return `<div class="pl${i === S.turn ? " active" : ""}" style="--c:${p.color}">
        <div class="pl__chef">${R.chefCard(p.chef)}</div>
        <div><div class="pl__name"><span class="pl__dot"></span>${esc(p.name)}</div>
          <div class="pl__meta">${esc(R.CHEF[p.chef].name)} · ${p.hand.filter(isIng).length} ingr · ${p.hand.filter((c) => c.kind === "modifier").length} mod${extra.length ? " · " + extra.join(" · ") : ""}</div>
          ${p.play.length ? `<div class="pl__play">${p.play.map((c) => `<div class="mini">${R.card(c)}</div>`).join("")}</div>` : ""}
          ${p.chef === "critic" ? `<button class="btn btn--small btn--ghost" style="margin-top:5px" data-do="peek" data-p="${i}">Peek next customer</button>` : ""}
          <div class="bar"><i style="width:${Math.min(100, (p.bucks / G.winBucks) * 100)}%"></i></div>
        </div>
        <div class="bucks"><div class="bucks__num">${A.buck()}${p.bucks}</div><div class="bucks__ctl"><button data-do="bucks" data-p="${i}" data-n="-1" title="Remove a victory buck">−</button><button data-do="bucks" data-p="${i}" data-n="1" title="Add a victory buck">+</button></div></div>
      </div>`;
    }).join("")}</div>`;
  }

  function renderLog() {
    const el = $("#logPanel");
    const items = S.log.slice(-80).map((l) => {
      const p = l.pid && S.players.find((x) => x.id === l.pid);
      return `<div class="log__item${p ? "" : " sys"}">${p ? `<span class="pl__dot" style="--c:${p.color}"></span>` : ""}<span>${esc(l.msg)}</span></div>`;
    }).reverse().join("");
    el.innerHTML = `<h3>Game log</h3><div class="log__list">${items}</div>`;
  }

  /* ---------- side panel clicks ---------- */
  document.addEventListener("click", (e) => {
    if (!S) return;
    const tab = e.target.closest("[data-view]");
    if (tab) { handView = +tab.dataset.view; selected.clear(); renderHand(); return; }
    const pk = e.target.closest("#handPanel .pick");
    if (pk) { const u = +pk.dataset.uid; selected.has(u) ? selected.delete(u) : selected.add(u); renderHand(); return; }
    const b = e.target.closest("[data-do]");
    if (!b || b.disabled) return;
    if (busy) { toast(document.body.classList.contains("peeking") ? "Click Back to pop-up to finish it first." : "Finish the pop-up first."); return; }
    const v = S.players[handView];
    switch (b.dataset.do) {
      case "roll": act(async () => rollDice()); break;
      case "swap": act(marketSwap); break;
      case "sel": S.selectedAvatar = +b.dataset.a; render(); break;
      case "sous": act(async () => { S.movesLeft += 1; S.sousUsed = true; log(`${P().name} used The Sous Chef for 1 extra move.`, P()); checkStuck(); fixSelection(); }); break;
      case "resolve": act(() => resolve(+b.dataset.k)); break;
      case "trade": act(trade); break;
      case "end": act(endTurn); break;
      case "new": showSetup(); break;
      case "bucks": act(async () => { const p = S.players[+b.dataset.p], n = +b.dataset.n; addBucks(p, n, `${p.name} ${n > 0 ? "gained" : "lost"} 1 victory buck (manual).`); }); break;
      case "peek": {
        const top = S.decks.customer[S.decks.customer.length - 1];
        info("The Food Critic peeks", top ? "This is the next customer to be placed." : "The customer deck is empty.", top ? `<div style="width:200px;margin:0 auto">${R.card(top)}</div>` : "");
        break;
      }
      case "useSel": { const u = [...selected][0]; selected.clear(); act(() => useCard(v, u)); break; }
      case "discardSel": act(async () => { const names = []; [...selected].forEach((u) => { const c = takeFromHand(v, u); if (c) { names.push(nm(c)); discard(c); } }); selected.clear(); log(`${v.name} discarded ${names.join(", ")}.`, v); }); break;
      case "giveSel": act(async () => {
        const to = S.players.find((x) => x.id === $("[data-give]").value); const names = [];
        [...selected].forEach((u) => { const c = takeFromHand(v, u); if (c) { names.push(nm(c)); to.hand.push(c); } }); selected.clear();
        log(`${v.name} gave ${names.join(", ")} to ${to.name}.`, v);
      }); break;
      case "drawIng": act(() => drawIngredient(v, 1)); break;
      case "drawQt": act(() => drawQuick(v)); break;
    }
  });

  /* ---------- winner ---------- */
  async function maybeWinner() {
    if (!S || !S.winner || S.winnerShown) return;
    S.winnerShown = true; save();
    const w = S.players.find((x) => x.id === S.winner);
    const again = await openModal({
      html: `<div class="winner"><div style="width:120px;margin:0 auto 10px">${A.token(w.color, w.dark, "")}</div><div class="winner__big">${esc(w.name)} wins!</div><p class="modal__text" style="margin-top:10px">${w.bucks} victory bucks, ${w.served.length} ${plural(w.served.length, "customer")} served, as ${esc(R.CHEF[w.chef].name)}.</p></div>`,
      buttons: [{ label: "Look at the board", value: false, kind: "ghost" }, { label: "New game", value: true }]
    });
    if (again) showSetup();
  }

  /* ---------- setup screen ---------- */
  let setupCfg = null;
  function showSetup() {
    const chefs = shuffle(G.chefLeads.map((c) => c.id));
    setupCfg = setupCfg || { count: 4, seats: G.players.map((p, i) => ({ name: p.name, chef: chefs[i] })), first: "random", order: 1, timer: 180 };
    const box = $("#setup"); box.hidden = false;
    drawSetup();
  }
  function drawSetup() {
    const c = setupCfg, box = $("#setup");
    const used = c.seats.slice(0, c.count).map((s) => s.chef);
    const dup = used.some((x, i) => used.indexOf(x) !== i);
    box.innerHTML = `<div class="setup__box">
      <div class="setup__head"><div><div class="setup__logo">${esc(G.title)}</div><div class="logo__sub" style="font-size:14px">${esc(G.subtitle)} · digital board</div></div>
        ${S ? `<button class="btn btn--ghost" data-s="close">Back to current game</button>` : ""}</div>
      <div class="setup__label">How many chefs?</div>
      <div class="seg">${[2, 3, 4].map((n) => `<button class="${c.count === n ? "on" : ""}" data-s="count" data-n="${n}">${n}</button>`).join("")}</div>
      <div class="setup__label">Name your chefs and pick chef leads</div>
      <div class="seats">${c.seats.slice(0, c.count).map((s, i) => `<div class="seat" style="--c:${G.players[i].color}">
        <input data-s="name" data-i="${i}" value="${esc(s.name)}" maxlength="16" aria-label="Player ${i + 1} name">
        <select data-s="chef" data-i="${i}">${G.chefLeads.map((ch) => `<option value="${ch.id}"${ch.id === s.chef ? " selected" : ""}>${esc(ch.name)}</option>`).join("")}</select>
        ${R.chefCard(s.chef)}</div>`).join("")}</div>
      <div class="setup__foot">
        <div class="setup__opts">
          <button class="btn btn--ghost" data-s="deal">Deal random chef leads</button>
          <label>Goes first <select data-s="first"><option value="random">Random</option>${c.seats.slice(0, c.count).map((s, i) => `<option value="${i}"${String(c.first) === String(i) ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
          <label>Turn order <select data-s="order"><option value="1"${c.order === 1 ? " selected" : ""}>As listed</option><option value="-1"${c.order === -1 ? " selected" : ""}>Reversed</option></select></label>
          <label>Turn timer <select data-s="timer">${TIMER_OPTS.map((v) => `<option value="${v}"${c.timer === v ? " selected" : ""}>${timerLabel(v)}</option>`).join("")}</select></label>
        </div>
        <div>${dup ? `<span style="font-weight:800;color:#C0392B;margin-right:10px">Two chefs share a chef lead.</span>` : ""}<button class="btn btn--big btn--green" data-s="start">Start game</button></div>
      </div></div>`;
  }
  $("#setup").addEventListener("click", (e) => {
    const b = e.target.closest("[data-s]"); if (!b) return;
    const c = setupCfg;
    if (b.dataset.s === "count") { c.count = +b.dataset.n; if (c.first !== "random" && +c.first >= c.count) c.first = "random"; drawSetup(); }
    if (b.dataset.s === "deal") { const ch = shuffle(G.chefLeads.map((x) => x.id)); c.seats.forEach((s, i) => (s.chef = ch[i])); drawSetup(); }
    if (b.dataset.s === "close") { $("#setup").hidden = true; }
    if (b.dataset.s === "start") {
      const used = c.seats.slice(0, c.count).map((s) => s.chef);
      if (used.some((x, i) => used.indexOf(x) !== i)) { toast("Each chef needs a different chef lead."); return; }
      const first = c.first === "random" ? rand(c.count) : +c.first;
      boardBuilt = false;
      newGame({ seats: c.seats.slice(0, c.count), first, order: c.order, timer: c.timer });
      $("#setup").hidden = true;
    }
  });
  $("#setup").addEventListener("input", (e) => {
    const t = e.target, c = setupCfg;
    if (t.dataset.s === "name") {
      c.seats[+t.dataset.i].name = t.value;
      const o = $(`#setup [data-s="first"] option[value="${t.dataset.i}"]`);
      if (o) o.textContent = t.value || G.players[+t.dataset.i].name;
    }
  });
  $("#setup").addEventListener("change", (e) => {
    const t = e.target, c = setupCfg;
    if (t.dataset.s === "chef") { c.seats[+t.dataset.i].chef = t.value; drawSetup(); }
    if (t.dataset.s === "first") c.first = t.value;
    if (t.dataset.s === "order") c.order = +t.value;
    if (t.dataset.s === "timer") c.timer = +t.value;
  });

  /* ---------- hover preview ---------- */
  const preview = $("#preview");
  function hidePreview() { preview.classList.remove("show"); }
  document.addEventListener("mouseover", (e) => {
    const card = e.target.closest(".card");
    if (!card || card.closest("#preview")) return hidePreview();
    const w = card.getBoundingClientRect().width;
    if (w > 190) return hidePreview();
    preview.innerHTML = card.outerHTML;
    preview.classList.add("show");
    placePreview(e);
  });
  document.addEventListener("mousemove", (e) => { if (preview.classList.contains("show")) placePreview(e); });
  document.addEventListener("mouseout", (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest(".card")) hidePreview(); });
  function placePreview(e) {
    const pw = 270, ph = 378, pad = 18;
    let x = e.clientX + pad, y = e.clientY - ph / 2;
    if (x + pw > innerWidth - 8) x = e.clientX - pw - pad;
    y = Math.max(8, Math.min(innerHeight - ph - 8, y));
    preview.style.left = x + "px"; preview.style.top = y + "px";
  }

  /* ---------- top bar ---------- */
  $("#gameTitle").textContent = G.title;
  document.title = `${G.title} · Digital Board`;
  $("#btnUndo").onclick = () => {
    if (busy || !undoStack.length) return toast("Nothing to undo.");
    const keep = { len: S.timerLength, left: S.timerLeft, paused: S.timerPaused, up: S.timeUp, turn: S.turn };
    S = JSON.parse(undoStack.pop()); handView = Math.min(handView, S.players.length - 1); selected.clear();
    // undo never rewinds the clock. Going back to an earlier turn gives that turn a fresh timer
    S.timerLength = keep.len; S.timerPaused = keep.paused;
    if (S.turn === keep.turn) { S.timerLeft = keep.left; S.timeUp = keep.up; } else { S.timerLeft = keep.len || 0; S.timeUp = false; }
    save(); render(); toast("Undid the last action.");
  };
  $("#btnNew").onclick = () => showSetup();
  $("#peekBack").onclick = () => peekBoard(false);
  $("#timerPause").onclick = () => { if (!S || !S.timerLength) return; S.timerPaused = !S.timerPaused; save(); renderTimer(); toast(S.timerPaused ? "Timer paused." : "Timer running."); };
  $("#timerLen").onchange = (e) => {
    if (!S) return;
    const v = +e.target.value;
    S.timerLength = v; S.timerLeft = v; S.timeUp = false; S.timerPaused = false;
    if (setupCfg) setupCfg.timer = v;
    save(); renderTimer(); renderTurn();
    toast(v ? `Turn timer set to ${v / 60} min. This turn starts over.` : "Turn timer off.");
  };


  /* ---------- start ---------- */
  const saved = loadSave();
  if (saved && saved.version === 2 && saved.players && saved.players.length) { S = saved; handView = S.turn; render(); maybeWinner(); }
  else showSetup();

  window.__game = { get state() { return S; }, act, evaluate };
})();
