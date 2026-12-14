/*
  RENDER
  Turns the data in data.js into card and board HTML.
  The same code draws cards on the digital board, the print sheets, and the PNG exports.
*/
(function () {
  const G = window.GAME;
  const A = window.ART;

  const DECK = {
    ingredient: { name: "Ingredient", color: "#E9853C", icon: "ingredient" },
    modifier:   { name: "Modifier",   color: "#6F7F9C", icon: "kitchen" },
    quick:      { name: "Quick-Time", color: "#3B2340", icon: "quick" },
    customer:   { name: "Customer",   color: "#7A4A2B", icon: "customer" },
    chef:       { name: "Chef Lead",  color: "#2F3E6B", icon: "start" }
  };
  const SPECIAL = { meteorite: "#6E5A8A", glitch: "#7B6BE0", cracker: "#C98E3E", imitationcrab: "#E8735C" };
  const DIFF = { E: { name: "Easy", color: "#4CAF50" }, M: { name: "Medium", color: "#F59B2B" }, H: { name: "Hard", color: "#E2523B" } };

  const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
  const ING = byId(G.ingredients), QT = byId(G.quickTimes), CHEF = byId(G.chefLeads), CUST = byId(G.customers), ATTR = byId(G.attributes);

  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const fmt = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0");
  function nameSize(name) {
    const n = name.length;
    return n > 17 ? "xs" : n > 13 ? "sm" : n > 9 ? "md" : "lg";
  }

  function textSize(html) {
    const n = String(html).replace(/<[^>]+>/g, "").length;
    return n > 185 ? " t-xs" : n > 135 ? " t-sm" : "";
  }
  function frame(opts) {
    const { kind, accent, badge, name, type, art, body, foot, extraClass = "", headRight = "" } = opts;
    return `<div class="card card--${kind} ${extraClass}" style="--accent:${accent}"><div class="card__face">
      <div class="card__inner">
        <div class="card__head">
          <div class="card__badge">${badge || ""}</div>
          <div class="card__titles">
            <div class="card__name card__name--${nameSize(name)}">${esc(name)}</div>
            <div class="card__type">${esc(type)}</div>
          </div>
          ${headRight}
        </div>
        <div class="card__art">${art || ""}</div>
        ${body || ""}
        <div class="card__foot"><span>${esc(G.title)}</span><span>${esc(foot || "")}</span></div>
      </div>
    </div></div>`;
  }

  function statChips(stats) {
    return Object.entries(stats || {}).map(([k, v]) =>
      `<span class="chip" style="--c:${ATTR[k].color}">${A.attr(k)}<b>${fmt(v)} ${esc(ATTR[k].name)}</b></span>`).join("");
  }

  function ingredientCard(id) {
    const ing = ING[id];
    const mainAttr = Object.keys(ing.stats || {})[0];
    const accent = SPECIAL[id] || (mainAttr ? ATTR[mainAttr].color : "#999");
    const badge = ing.wild ? A.wild() : mainAttr ? A.attr(mainAttr) : `<div class="badge-dot">${A.tile("ingredient")}</div>`;
    let chips = statChips(ing.stats);
    if (ing.wild) chips += `<span class="chip chip--wild">${A.wild()}<b>+${ing.wild} Any</b></span>`;
    const lines = [];
    if (ing.text) lines.push(esc(ing.text));
    if (ing.supplemental) lines.push(`<span class="supp">Supplemental.</span> ${esc(G.supplementalText)}`);
    const type = "Ingredient" + (mainAttr ? ": " + ATTR[mainAttr].name : ing.wild ? ": Wild" : ": Special") + (ing.supplemental ? " · Supplemental" : "");
    return frame({
      kind: "ingredient", accent, badge, name: ing.name, type, art: A.ingredient(id),
      body: (chips ? `<div class="card__chips">${chips}</div>` : "") + (lines.length ? `<div class="card__text${textSize(lines.join(" "))}">${lines.join("<br>")}</div>` : ""),
      foot: "Ingredient"
    });
  }

  function modifierCard(attrId, sign) {
    const at = ATTR[attrId];
    const val = sign > 0 ? "+1" : "−1";
    const text = (G.modifierText || "").replace("{value}", val).replace("{attr}", at.name.toLowerCase());
    return frame({
      kind: "modifier", accent: at.color, badge: A.attr(attrId), name: `${val} ${at.name}`, type: "Modifier",
      art: `<div class="modbig ${sign > 0 ? "up" : "down"}" style="--c:${at.color}"><div class="modbig__icon">${A.attr(attrId)}</div><div class="modbig__num">${val}</div></div>`,
      body: `<div class="card__text">${esc(text)}</div>`,
      foot: "Modifier"
    });
  }

  function quickCard(id) {
    const q = QT[id];
    return frame({
      kind: "quick", accent: "#F59B2B", badge: `<div class="badge-dot badge-dot--dark">${A.tile("quick")}</div>`,
      name: q.name, type: "Quick-Time" + (q.keep ? " · Keep" : "") + (q.localOnly ? " · Local only" : ""), art: A.quick(q.icon),
      body: (q.keep ? `<div class="keep">Keep in your play area</div>` : "") + `<div class="card__text${textSize(q.text)}">${esc(q.text)}</div>`,
      foot: "Quick-Time"
    });
  }

  function chefCard(id) {
    const c = CHEF[id];
    return frame({
      kind: "chef", accent: DECK.chef.color, badge: `<div class="badge-dot badge-dot--navy">${chefHat()}</div>`,
      name: c.name, type: "Chef Lead · " + (c.power ? "Passive: Power" : "Passive"), art: `<div class="portrait">${A.chef(id)}</div>`,
      body: `<div class="card__text card__text--box${textSize(c.text)}"><span class="label${c.power ? " label--power" : ""}">${c.power ? "Passive: Power" : "Passive"}</span>${esc(c.text)}</div>`,
      foot: "Chef Lead"
    });
  }
  function chefHat() {
    return `<svg viewBox="0 0 40 40"><circle cx="13" cy="15" r="7" fill="#fff" stroke="#4A2C1D" stroke-width="2.2"/><circle cx="27" cy="15" r="7" fill="#fff" stroke="#4A2C1D" stroke-width="2.2"/><circle cx="20" cy="11" r="8.5" fill="#fff" stroke="#4A2C1D" stroke-width="2.2"/><rect x="11" y="17" width="18" height="14" rx="3" fill="#fff" stroke="#4A2C1D" stroke-width="2.2"/></svg>`;
  }

  function requirementRows(c) {
    const rows = [];
    const ingWord = (n) => (n === 1 ? "ingredient" : "ingredients");
    Object.entries(c.min || {}).forEach(([k, v]) => rows.push({ icon: A.attr(k), text: `At least <b>+${v}</b> ${ATTR[k].name.toLowerCase()}` }));
    Object.entries(c.max || {}).forEach(([k, v]) => rows.push({ icon: A.attr(k), text: `No more than <b>+${v}</b> ${ATTR[k].name.toLowerCase()}`, neg: true }));
    if (c.anyAttrMin) rows.push({ icon: A.wild(), text: `At least <b>+${c.anyAttrMin}</b> of any attribute` });
    const plate = `<span class="plate">${A.tile("ingredient")}</span>`;
    if (c.minIngredients) rows.push({ icon: plate, text: `At least <b>${c.minIngredients}</b> ${ingWord(c.minIngredients)}` });
    if (c.maxIngredients) rows.push({ icon: plate, text: `<b>${c.maxIngredients}</b> or less ${ingWord(c.maxIngredients)}` });
    if (c.exactIngredients) rows.push({ icon: plate, text: `Only <b>${c.exactIngredients}</b> ${ingWord(c.exactIngredients)}` });
    if (c.anyOtherMin) rows.push({ icon: A.wild(), text: `At least <b>+${c.anyOtherMin.min}</b> of any attribute that isn't ${c.anyOtherMin.exclude.join(" or ")}` });
    if (c.attrsAtLeast) rows.push({ icon: A.wild(), text: `At least <b>+${c.attrsAtLeast.min}</b> in <b>${c.attrsAtLeast.count}</b> different attributes` });
    Object.entries(c.needIngredients || {}).forEach(([id, n]) => rows.push({ icon: `<span class="plate">${A.ingredient(id)}</span>`, text: `At least <b>${n}</b> ${esc(ING[id].name)}${n === 1 ? "" : "s"}` }));
    if (c.noModifiers) rows.push({ icon: `<span class="plate">${A.tile("kitchen")}</span>`, text: `No modifiers. <b>Ingredients only</b>`, neg: true });
    if (c.otherIngredients) rows.push({ icon: plate, text: `<b>${c.otherIngredients.count}</b> other ingredients that aren't ${c.otherIngredients.exclude.join(", ").replace(/, ([^,]*)$/, ", or $1")}` });
    return rows;
  }

  function customerCard(id) {
    const c = CUST[id];
    const d = DIFF[c.difficulty];
    const rows = requirementRows(c).map((r) => `<div class="req${r.neg ? " req--neg" : ""}"><span class="req__icon">${r.icon}</span><span>${r.text}</span></div>`).join("");
    return frame({
      kind: "customer", accent: DECK.customer.color,
      badge: `<div class="badge-dot badge-dot--brown">${A.tile("customer")}</div>`,
      name: c.name, type: `Customer · ${d.name}`,
      headRight: `<div class="diff" style="--c:${d.color}">${c.difficulty}</div>`,
      art: `<div class="portrait portrait--small">${A.customer(id)}</div>`,
      body: (c.quote ? `<div class="quote">“${esc(c.quote)}”</div>` : "") +
        `<div class="reqs">${rows}</div>` +
        `<div class="reward">${A.buck()}<b>${c.reward}</b><span>victory ${c.reward === 1 ? "buck" : "bucks"}</span></div>` +
        (c.bonusText ? `<div class="bonus">${esc(c.bonusText)}</div>` : ""),
      foot: "Customer"
    });
  }

  function backCard(deck) {
    const d = DECK[deck];
    const icon = deck === "chef" ? chefHat() : A.tile(d.icon);
    return `<div class="card card--back card--back-${deck}" style="--accent:${d.color}"><div class="card__face">
      <div class="card__inner">
        <div class="back__pattern">${Array.from({ length: 24 }, () => `<i>${icon}</i>`).join("")}</div>
        <div class="back__emblem">
          <div class="back__icon">${icon}</div>
          <div class="back__title">${esc(G.title)}</div>
          <div class="back__deck">${esc(d.name)}</div>
        </div>
      </div>
    </div></div>`;
  }

  /* Card instance helpers: { kind, id, attr, sign } */
  function card(c) {
    switch (c.kind) {
      case "ingredient": return ingredientCard(c.id);
      case "modifier": return modifierCard(c.attr, c.sign);
      case "quick": return quickCard(c.id);
      case "chef": return chefCard(c.id);
      case "customer": return customerCard(c.id);
      default: return "";
    }
  }
  function cardName(c) {
    switch (c.kind) {
      case "ingredient": return ING[c.id].name;
      case "modifier": return `${c.sign > 0 ? "+1" : "−1"} ${ATTR[c.attr].name}`;
      case "quick": return QT[c.id].name;
      case "chef": return CHEF[c.id].name;
      case "customer": return CUST[c.id].name;
    }
    return "?";
  }

  /* Every unique card design, with copy counts */
  function catalog() {
    const out = [];
    G.ingredients.forEach((i) => out.push({ kind: "ingredient", id: i.id, count: i.count }));
    G.attributes.forEach((a) => out.push({ kind: "modifier", id: `plus_${a.id}`, attr: a.id, sign: 1, count: G.modifierCopies }));
    G.quickTimes.forEach((q) => out.push({ kind: "quick", id: q.id, count: q.count }));
    G.customers.forEach((c) => out.push({ kind: "customer", id: c.id, count: 1 }));
    G.chefLeads.forEach((c) => out.push({ kind: "chef", id: c.id, count: 1 }));
    return out;
  }

  /* ---------- board ---------- */
  function tilePos(i, n = G.board.length) {
    const side = n / 4; // 8
    const max = side + 1; // 9
    if (i === 0) return [max, 1];
    if (i < side) return [max - i, 1];
    if (i === side) return [1, 1];
    if (i < side * 2) return [1, 1 + (i - side)];
    if (i === side * 2) return [1, max];
    if (i < side * 3) return [1 + (i - side * 2), max];
    if (i === side * 3) return [max, max];
    return [max, max - (i - side * 3)];
  }
  function tileType(t) { return t.startsWith("table") ? "customer" : t; }
  function tableOf(t) { return t.startsWith("table") ? t.slice(5) : null; }   // "tableB" -> "B"
  function tableForRoll(n) { return Object.keys(G.tables).find((k) => G.tables[k].includes(n)) || null; }
  function pips(n) {
    const spots = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }[n] || [];
    return `<span class="pips">${Array.from({ length: 9 }, (_, k) => `<i${spots.includes(k + 1) ? ' class="on"' : ""}></i>`).join("")}</span>`;
  }
  function arrowFor(i, n = G.board.length) {
    const side = n / 4;
    if (i < side) return "up";
    if (i < side * 2) return "right";
    if (i < side * 3) return "down";
    return "left";
  }

  function tileHTML(t, i, mode) {
    const type = tileType(t);
    const info = G.tileInfo[type];
    const table = tableOf(t);
    const [r, c] = tilePos(i);
    const corner = i % (G.board.length / 4) === 0;
    const text = type === "kitchen" ? `Take ${G.kitchenTake} modifiers. Once per lap` : info.text;
    const tip = table ? `Table ${table}. A roll of ${(G.tables[table] || []).join(" or ")} seats a customer here` : text;
    const q = G.board.length / 4, sideName = i < q ? "left" : i < q * 2 ? "top" : i < q * 3 ? "right" : "bottom";
    return `<div class="tile tile--${type}${corner ? " tile--corner" : ""}" data-i="${i}" data-side="${sideName}" style="grid-row:${r};grid-column:${c}" title="${esc(tip)}">
      <div class="tile__body">
        <div class="tile__name">${table ? `Table ${table}` : esc(info.name)}</div>
        <div class="tile__icon">${A.tile(type)}</div>
        ${table ? `<div class="tile__guest"></div>` : ""}
        ${table ? `<div class="tile__num">${(G.tables[table] || []).map(pips).join("")}</div>` : mode === "print" ? `<div class="tile__text">${esc(text)}</div>` : ""}
      </div>
      <span class="tile__arrow tile__arrow--${arrowFor(i)}"></span>
      <div class="tile__tokens"></div>
    </div>`;
  }

  function boardHTML(mode) {
    const tiles = G.board.map((t, i) => tileHTML(t, i, mode)).join("");
    const print = mode === "print";
    const slot = (label, cls = "", inner = "") => `<div class="slot ${cls}"><div class="slot__card">${inner}</div><div class="slot__label">${label}</div></div>`;
    const marketSlots = Array.from({ length: G.marketSlots }, (_, k) => slot(`Market ${k + 1}`, "slot--market", "")).join("");
    const center = `<div class="board__center">
      <div class="center__title"><div class="logo">${esc(G.title)}</div><div class="logo__sub">${esc(G.subtitle)}</div></div>
      <div class="center__mid">
        <div class="center__decks">
          ${slot("Ingredients", "slot--deck slot--ingredient", print ? backCard("ingredient") : "")}
          ${slot("Customers", "slot--deck slot--customer", print ? backCard("customer") : "")}
          ${slot("Discard", "slot--discard slot--customer-discard")}
          ${slot("Modifiers", "slot--deck slot--modifier", print ? backCard("modifier") : "")}
          ${slot("Quick-Time", "slot--deck slot--quick", print ? backCard("quick") : "")}
          ${slot("Discard", "slot--discard slot--quick-discard")}
        </div>
        <div class="center__spot">
          <div class="spot__banner"></div>
          ${slot("Current customer", "slot--active-customer")}
        </div>
      </div>
      <div class="center__row center__market"><div class="market__awning"></div>${marketSlots}</div>
    </div>`;
    return `<div class="board board--${mode}"><div class="board__grid">${tiles}${center}</div></div>`;
  }

  window.RENDER = {
    DECK, DIFF, ING, QT, CHEF, CUST, ATTR, esc, fmt,
    ingredientCard, modifierCard, quickCard, chefCard, customerCard, backCard, card, cardName, catalog,
    requirementRows, boardHTML, tilePos, tileType, tableOf, tableForRoll, pips
  };
})();
