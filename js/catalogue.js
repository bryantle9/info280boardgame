/*
  CARD CATALOGUE
  Every card from data.js with its design, text, traits, and copy count.
  Search matches names, card text, and traits. Filters stack: a card shows when it matches all of them.
*/
(function () {
  const G = window.GAME, R = window.RENDER, A = window.ART;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = R.esc;
  const sum = (a) => a.reduce((x, y) => x + y, 0);

  // what changed in the Dec 13 update, so the catalogue can flag it
  const NEW = new Set(["chef:sushichef", "chef:investor", "quick:shadowboxing", "quick:heartdie", "quick:coinflip", "quick:kitchensweep", "quick:lifeline", "customer:fraud", "customer:flavorexplorer", "customer:tacotrucker"]);
  const CHANGED = new Set(["ingredient:salt", "ingredient:sugar", "quick:rps", "quick:coupon", "quick:victorybuck", "chef:vendor", "chef:silent", "chef:chaotic", "chef:linecook", "chef:hoarder", "ingredient:bittermelon", "quick:categories", "quick:inspection", "quick:narwhal", "quick:groundhog",
    "customer:dessertdiner", "customer:sourpatch", "customer:unicorn", "customer:deepfried", "customer:unc", "customer:warhead", "customer:bulker", "customer:challenger"]);

  const DECKS = {
    ingredient: sum(G.ingredients.map((i) => i.count)),
    modifier: G.attributes.length * G.modifierCopies,
    quick: sum(G.quickTimes.map((q) => q.count)),
    quickOnline: sum(G.quickTimes.filter((q) => !q.localOnly).map((q) => q.count)),
    customer: G.customers.length,
    chef: G.chefLeads.length
  };
  const SECTIONS = [
    { id: "chef", name: "Chef Leads", blurb: "Each player takes one chef lead at the start. It changes how you play all game." },
    { id: "ingredient", name: "Ingredients", blurb: `${DECKS.ingredient} cards. Draw them from ingredient tiles and the market, then cook them into dishes.` },
    { id: "modifier", name: "Modifiers", blurb: `${DECKS.modifier} cards. Kitchens hand these out. They add flavor to a dish but never count as ingredients.` },
    { id: "quick", name: "Quick-Times", blurb: `${DECKS.quick} cards in local play, ${DECKS.quickOnline} online. Landing on a quick-time tile draws one.` },
    { id: "customer", name: "Customers", blurb: `${DECKS.customer} cards. A die roll seats each customer at Table A, B, or C. Serve their order to earn victory bucks.` }
  ];
  const DIFF = { E: "Easy", M: "Medium", H: "Hard" };
  const low = (k) => R.ATTR[k].name.toLowerCase();

  /* ---------- one entry per card design ---------- */
  function attrsOfCustomer(c) {
    const s = new Set([...Object.keys(c.min || {}), ...Object.keys(c.max || {})]);
    if (c.anyAttrMin || c.attrsAtLeast || c.anyOtherMin) G.attributes.forEach((a) => s.add(a.id));
    return [...s];
  }
  const entries = [];
  G.chefLeads.forEach((c) => entries.push({
    kind: "chef", id: c.id, name: c.name, text: c.text, card: { kind: "chef", id: c.id },
    tags: [c.power ? { t: "Passive: Power", cls: "power", f: "power" } : { t: "Passive", f: "passive" }],
    copies: `1 card. ${DECKS.chef} chef leads in the game, one per player.`, attrs: []
  }));
  G.ingredients.forEach((i) => {
    const tags = [], stats = Object.entries(i.stats || {});
    if (i.supplemental) tags.push({ t: "Supplemental", f: "supplemental" });
    if (i.action) tags.push({ t: "Use from hand", cls: "use", f: "use" });
    if (i.wild) tags.push({ t: "Wild flavor", f: "wild" });
    if (i.bonusBucks) tags.push({ t: "Bonus victory buck", f: "bonus" });
    let text = stats.map(([k, v]) => `${R.fmt(v)} ${low(k)}.`).join(" ");
    if (i.text) text += (text ? " " : "") + i.text;
    if (i.supplemental) text += " " + G.supplementalText;
    entries.push({
      kind: "ingredient", id: i.id, name: i.name, text: text.trim(), card: { kind: "ingredient", id: i.id }, tags,
      copies: `${i.count} of ${DECKS.ingredient} cards in the Ingredient deck.`, count: i.count,
      attrs: i.wild ? G.attributes.map((a) => a.id) : stats.map(([k]) => k)
    });
  });
  G.attributes.forEach((a) => entries.push({
    kind: "modifier", id: "plus_" + a.id, name: `+1 ${a.name}`, text: G.modifierText.replace("{value}", "+1").replace("{attr}", a.name.toLowerCase()),
    card: { kind: "modifier", id: "plus_" + a.id, attr: a.id, sign: 1 }, tags: [{ t: "Not an ingredient", f: "notingredient" }],
    copies: `${G.modifierCopies} of ${DECKS.modifier} cards in the Modifier deck.`, count: G.modifierCopies, attrs: [a.id]
  }));
  G.quickTimes.forEach((q) => {
    const tags = [];
    if (q.keep) tags.push({ t: "Keep in play area", cls: "keep", f: "keep" });
    if (q.localOnly) tags.push({ t: "Local play only", cls: "local", f: "local" });
    entries.push({
      kind: "quick", id: q.id, name: q.name, text: q.text, card: { kind: "quick", id: q.id }, tags,
      copies: q.localOnly
        ? `${q.count} of ${DECKS.quick} cards in the Quick-Time deck. Left out of online games.`
        : `${q.count} of ${DECKS.quick} cards in the Quick-Time deck (${q.count} of ${DECKS.quickOnline} online).`,
      count: q.count, attrs: []
    });
  });
  G.customers.forEach((c) => {
    const tags = [{ t: DIFF[c.difficulty], cls: "diff" + c.difficulty, f: "diff" + c.difficulty }, { t: `${c.reward} victory ${c.reward === 1 ? "buck" : "bucks"}`, f: "" }];
    if (c.effect || c.bonusIf) tags.push({ t: "Bonus reward", cls: "use", f: "bonus" });
    if (c.noModifiers) tags.push({ t: "Ingredients only", f: "nomods" });
    entries.push({
      kind: "customer", id: c.id, name: c.name, text: c.text, card: { kind: "customer", id: c.id }, tags,
      copies: `1 of ${DECKS.customer} cards in the Customer deck.`, attrs: attrsOfCustomer(c)
    });
  });
  entries.forEach((e) => {
    const key = e.kind + ":" + e.id;
    if (NEW.has(key)) e.tags.unshift({ t: "New Dec 13", cls: "new", f: "new" });
    else if (CHANGED.has(key)) e.tags.unshift({ t: "Changed Dec 13", cls: "changed", f: "changed" });
    e.hay = (e.name + " " + e.text + " " + e.tags.map((t) => t.t).join(" ") + " " + e.attrs.map(low).join(" ")).toLowerCase();
  });

  /* ---------- filters ---------- */
  const TRAITS = [
    ["power", "Passive: Power"], ["passive", "Passive"], ["supplemental", "Supplemental"], ["use", "Use from hand"], ["keep", "Keep in play area"],
    ["local", "Local play only"], ["bonus", "Bonus reward"], ["diffE", "Easy"], ["diffM", "Medium"], ["diffH", "Hard"], ["new", "New Dec 13"], ["changed", "Changed Dec 13"]
  ];
  const state = { q: "", types: new Set(), attrs: new Set(), traits: new Set() };
  const chip = (group, val, label, extra = "") => `<button class="fchip" type="button" data-g="${group}" data-v="${val}" aria-pressed="false"${extra}>${label}</button>`;
  $("#filters").innerHTML = `
    <div class="frow"><span class="flabel">Type</span>${SECTIONS.map((s) => chip("types", s.id, s.name)).join("")}</div>
    <div class="frow"><span class="flabel">Flavor</span>${G.attributes.map((a) => chip("attrs", a.id, `${A.attr(a.id)}${a.name}`, ` style="--c:${a.color}"`)).join("")}</div>
    <div class="frow"><span class="flabel">Traits</span>${TRAITS.map(([v, l]) => chip("traits", v, l)).join("")}</div>`;

  function matches(e) {
    if (state.types.size && !state.types.has(e.kind)) return false;
    if (state.attrs.size && ![...state.attrs].some((a) => e.attrs.includes(a))) return false;
    if (state.traits.size && ![...state.traits].every((t) => e.tags.some((x) => x.f === t))) return false;
    if (state.q && !state.q.split(/\s+/).every((w) => e.hay.includes(w))) return false;
    return true;
  }

  /* ---------- drawing ---------- */
  function row(e) {
    return `<article class="crow" id="card-${e.kind}-${e.id}">
      <div class="crow__card">${R.card(e.card)}</div>
      <div class="crow__info">
        <div class="crow__kind">${esc(R.DECK[e.kind].name)}</div>
        <h3 class="crow__name">${esc(e.name)}</h3>
        <div class="crow__tags">${e.tags.map((t) => `<span class="tag${t.cls ? " tag--" + t.cls : ""}">${esc(t.t)}</span>`).join("")}${e.attrs.length && e.attrs.length < G.attributes.length ? e.attrs.map((k) => `<span class="tag tag--attr" style="--c:${R.ATTR[k].color}">${A.attr(k)}${esc(R.ATTR[k].name)}</span>`).join("") : ""}</div>
        <p class="crow__text">${esc(e.text)}</p>
        <div class="crow__copies">${e.count ? `<b>x${e.count}</b>` : `<b>x1</b>`}<span>${esc(e.copies)}</span></div>
      </div>
    </article>`;
  }
  function draw() {
    let shown = 0;
    $("#sections").innerHTML = SECTIONS.map((s) => {
      const list = entries.filter((e) => e.kind === s.id && matches(e));
      shown += list.length;
      const copies = sum(list.map((e) => e.count || 1));
      return `<section class="csec" id="${s.id}" ${list.length ? "" : "hidden"}>
        <h2 class="csec__title">${esc(s.name)} <span>${list.length} ${list.length === 1 ? "design" : "designs"} · ${copies} ${copies === 1 ? "card" : "cards"}</span></h2>
        <p class="csec__blurb">${esc(s.blurb)}</p>
        ${list.map(row).join("")}
      </section>`;
    }).join("") + (shown ? "" : `<div class="empty">No cards match. Try fewer filters.</div>`);
    $("#toc").innerHTML = SECTIONS.map((s) => {
      const n = entries.filter((e) => e.kind === s.id && matches(e)).length;
      return `<a class="toc__link${n ? "" : " toc__link--off"}" href="#${s.id}" data-sec="${s.id}"><span>${esc(s.name)}</span><b>${n}</b></a>`;
    }).join("");
    const filtered = state.q || state.types.size || state.attrs.size || state.traits.size;
    $("#shown").textContent = filtered ? `Showing ${shown} of ${entries.length} card designs` : `${entries.length} card designs`;
    $("#clear").hidden = !filtered;
    watchSections();
  }
  $("#totals").innerHTML = `<div><b>${DECKS.ingredient}</b> ingredients</div><div><b>${DECKS.modifier}</b> modifiers</div><div><b>${DECKS.quick}</b> quick-times <small>(${DECKS.quickOnline} online)</small></div><div><b>${DECKS.customer}</b> customers</div><div><b>${DECKS.chef}</b> chef leads</div><div class="sidebar__ver">${esc(G.version)}</div>`;

  $("#q").addEventListener("input", (e) => { state.q = e.target.value.trim().toLowerCase(); draw(); });
  $("#filters").addEventListener("click", (e) => {
    const b = e.target.closest(".fchip"); if (!b) return;
    const set = state[b.dataset.g];
    set.has(b.dataset.v) ? set.delete(b.dataset.v) : set.add(b.dataset.v);
    b.setAttribute("aria-pressed", set.has(b.dataset.v));
    draw();
  });
  $("#clear").onclick = () => {
    state.q = ""; $("#q").value = ""; ["types", "attrs", "traits"].forEach((g) => state[g].clear());
    document.querySelectorAll(".fchip").forEach((b) => b.setAttribute("aria-pressed", "false"));
    draw();
  };

  /* highlight the section you're reading */
  let io = null;
  function watchSections() {
    if (io) io.disconnect();
    if (!("IntersectionObserver" in window)) return;
    io = new IntersectionObserver((list) => {
      list.forEach((en) => {
        if (!en.isIntersecting) return;
        document.querySelectorAll(".toc__link").forEach((a) => a.classList.toggle("on", a.dataset.sec === en.target.id));
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    document.querySelectorAll(".csec:not([hidden])").forEach((s) => io.observe(s));
  }

  /* hover a card for a bigger look */
  const preview = $("#preview");
  document.addEventListener("mouseover", (e) => {
    const card = e.target.closest(".crow__card .card");
    if (!card) { preview.classList.remove("show"); return; }
    preview.innerHTML = card.outerHTML; preview.classList.add("show");
  });
  document.addEventListener("mousemove", (e) => {
    if (!preview.classList.contains("show")) return;
    let x = e.clientX + 18, y = e.clientY - 189;
    if (x + 270 > innerWidth - 8) x = e.clientX - 288;
    preview.style.left = x + "px"; preview.style.top = Math.max(8, Math.min(innerHeight - 386, y)) + "px";
  });

  draw();
  if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => el.scrollIntoView(), 50); }
})();
