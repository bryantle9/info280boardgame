/*
  CULINARY CHAOS · DIGITAL BOARD
  One rules engine for two ways to play:
    Local play   everyone shares one screen
    Online play  the host's browser runs the game, other players join from their own devices
  Every decision goes through ask(playerId, kind, args), which opens the pop-up on the right device.
*/
(function () {
  const G = window.GAME, R = window.RENDER, A = window.ART, U = window.CCUI, NET = window.NET;
  const N = G.board.length;
  const SAVE_KEY = "tcgboard.save.v3";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = R.esc;

  /* ================= session ================= */
  let MODE = "local";        // local | host | client
  let ME = null;             // my player id in online play
  const online = () => MODE !== "local";
  let S = null;
  let undoStack = [], busy = false, handView = null, selected = new Set(), boardBuilt = false, rollingAnim = false, winnerShownHere = false, chefUse = null;

  /* ================= helpers ================= */
  const rand = (n) => Math.floor(Math.random() * n);
  const d6 = () => 1 + rand(6);
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const P = () => S.players[S.turn];
  const byId = (id) => S.players.find((x) => x.id === id);
  const nm = (c) => R.cardName(c);
  const isIng = (c) => c && c.kind === "ingredient";
  const isMod = (c) => c && c.kind === "modifier";
  const ingsOf = (p) => p.hand.filter(isIng);
  const modsOf = (p) => p.hand.filter(isMod);
  const chefOf = (p) => R.CHEF[p.chef] || {};
  const hasPower = (p) => !!chefOf(p).power;
  const plural = (n, a, b) => (n === 1 ? a : b || a + "s");
  function mk(kind, props) { return Object.assign({ uid: ++S.uid, kind }, props); }
  function log(msg, p) { S.logN = (S.logN || 0) + 1; S.log.push({ msg, pid: p ? p.id : null, n: S.logN }); if (S.log.length > 250) S.log.shift(); }
  function tileLabel(i) { const t = G.board[i], type = R.tileType(t); return type === "customer" ? `Table ${R.tableOf(t)}` : G.tileInfo[type].name; }
  function save() { if (MODE !== "local" || !S) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } }
  function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  const toast = U.toast;
  const whoOf = (p) => (p ? { name: p.name, color: p.color } : null);
  function turnOrderFrom(p) {
    const n = S.players.length, start = S.players.indexOf(p), out = [];
    for (let k = 0; k < n; k++) out.push(S.players[((start + k * S.order) % n + n) % n]);
    return out;
  }
  function notice(title, text, card, p) {
    U.notice(title, text || "", card ? R.card(card) : "", p && p.color);
    if (MODE === "host") NET.broadcast({ t: "notice", title, text: text || "", card: card || null, color: p ? p.color : null });
  }

  /* ================= decks ================= */
  // Ingredients and modifiers go back into their own deck. Quick-time and customer cards use discard piles.
  function buildDecks(isOnline) {
    const ing = [], qt = [];
    G.ingredients.forEach((i) => { for (let k = 0; k < i.count; k++) ing.push(mk("ingredient", { id: i.id })); });
    G.quickTimes.filter((q) => !(isOnline && q.localOnly)).forEach((q) => { for (let k = 0; k < q.count; k++) qt.push(mk("quick", { id: q.id })); });
    S.decks = {
      ingredient: shuffle(ing),
      quick: shuffle(qt), quickDiscard: [],
      customer: shuffle(G.customers.map((c) => mk("customer", { id: c.id }))), customerDiscard: []
    };
    S.modifiers = {};
    G.attributes.forEach((a) => { S.modifiers[a.id] = G.modifierCopies; });
  }
  const DECK_LABEL = { quick: "quick-time", customer: "customer" };
  function refillDeck(name) {
    const disc = S.decks[name + "Discard"];
    if (!disc || S.decks[name].length || !disc.length) return;
    S.decks[name] = shuffle(disc.splice(0));
    log(`The ${DECK_LABEL[name]} deck ran out, so its discard pile got shuffled back in.`);
  }
  function draw(name) {
    refillDeck(name);
    const c = S.decks[name].pop() || null;
    refillDeck(name);
    return c;
  }
  function discard(c) {
    if (!c) return;
    if (c.kind === "ingredient") S.decks.ingredient.splice(rand(S.decks.ingredient.length + 1), 0, c);   // shuffled back in
    else if (c.kind === "modifier") S.modifiers[c.attr] = (S.modifiers[c.attr] || 0) + 1;
    else if (c.kind === "quick") S.decks.quickDiscard.push(c);
    else if (c.kind === "customer") S.decks.customerDiscard.push(c);
  }
  function takeFromHand(p, uid) { const i = p.hand.findIndex((c) => c.uid === uid); return i >= 0 ? p.hand.splice(i, 1)[0] : null; }
  const supplyLeft = () => Object.values(S.modifiers).reduce((a, b) => a + b, 0);
  function giveModifier(p, attr) {
    if (!S.modifiers[attr]) return null;
    S.modifiers[attr]--;
    const c = mk("modifier", { id: "plus_" + attr, attr, sign: 1 });
    p.hand.push(c); return c;
  }
  function placeNextCustomer() {
    const roll = d6(), table = R.tableForRoll(roll);
    const c = draw("customer");
    if (!c) { S.customer = null; log("No customers left."); return null; }
    S.customer = { card: c, table, roll };
    log(`Rolled a ${roll}. ${nm(c)} sits at table ${table}.`);
    return S.customer;
  }
  function addBucks(p, n, why) {
    p.bucks = Math.max(0, p.bucks + n);
    if (why) log(why, p);
    if (!S.winner && p.bucks >= G.winBucks) { S.winner = p.id; S.phase = "over"; log(`${p.name} reached ${p.bucks} victory bucks and wins!`, p); }
  }

  /* ================= asking players (local pop-up or another device) ================= */
  const PROMPTS = {
    choose: (a) => U.choose(a),
    pick: (a) => U.pick(Object.assign({ renderCard: R.card, backCard: (c) => R.backCard(c.kind === "modifier" ? "modifier" : c.kind === "quick" ? "quick" : c.kind === "customer" ? "customer" : "ingredient") }, a)),
    kitchen: (a) => promptKitchen(a),
    serve: (a) => promptServe(a),
    trade: (a) => promptTrade(a)
  };
  const clean = (v) => (v === U.CANCELLED ? null : v);
  async function localPrompt(kind, args) { return clean(await PROMPTS[kind](args)); }
  const pendingAsks = new Map();
  let askSeq = 0;
  function clientOf(pid) { const p = byId(pid); return p && p.client; }
  function ask(pid, kind, args) {
    const p = byId(pid);
    args = Object.assign({ who: whoOf(p) }, args);
    if (MODE !== "host" || pid === ME) return localPrompt(kind, args);
    return new Promise((resolve) => {
      const id = "q" + (++askSeq) + "_" + Date.now().toString(36);
      pendingAsks.set(id, { resolve, pid, kind, args });
      S.waiting = (S.waiting || []).concat({ id, pid, label: args.waitLabel || "deciding" });
      flushSync();
      NET.sendTo(clientOf(pid), { t: "ask", id, kind, args });
      renderTurn();
    });
  }
  function finishAsk(id, value) {
    const q = pendingAsks.get(id); if (!q) return;
    pendingAsks.delete(id);
    U.closeTag(id);
    S.waiting = (S.waiting || []).filter((w) => w.id !== id);
    q.resolve(clean(value));
    syncSoon(); renderTurn();
  }
  async function decideFor(id) {
    const q = pendingAsks.get(id); if (!q) return;
    NET.sendTo(clientOf(q.pid), { t: "cancelAsk", id });
    const v = await localPrompt(q.kind, Object.assign({}, q.args, { tag: id }));
    if (v !== null || pendingAsks.has(id)) finishAsk(id, v);
  }

  /* ================= protections ================= */
  // kind: discard | give | steal (ingredients) or modifier. Nothing protects modifiers right now.
  // Health Inspection skips this on purpose.
  async function protect(victim, kind, what) {
    const ingredientLoss = kind !== "modifier";
    if (ingredientLoss && victim.shield) {
      victim.shield = false;
      log(`${victim.name}'s Investor shield stopped it.`, victim); notice("Shield used", `${victim.name}'s Investor shield stopped it.`, null, victim);
      return true;
    }
    if (ingredientLoss) {
      const ll = victim.play.find((c) => c.kind === "quick" && c.id === "lifeline");
      if (ll) {
        const yes = await ask(victim.id, "choose", {
          title: "Use your Lifeline?", text: `${esc(what)}. Discard your Lifeline to stop it?`, html: `<div style="width:150px;margin:0 auto">${R.card(ll)}</div>`,
          buttons: [{ label: "Not this time", value: false, kind: "ghost" }, { label: "Use Lifeline", value: true, kind: "green" }], waitLabel: "deciding on their Lifeline"
        });
        if (yes) { victim.play.splice(victim.play.indexOf(ll), 1); discard(ll); log(`${victim.name} used a Lifeline and stopped it.`, victim); notice("Lifeline!", `${victim.name} stopped it.`, ll, victim); return true; }
      }
    }
    if (ingredientLoss && victim.chef === "silent" && victim.power) {
      const yes = await ask(victim.id, "choose", {
        title: "Use The Silent's power?", text: `${esc(what)}. Block it? Your power comes back when one of your chefs lands on a table.`,
        buttons: [{ label: "Not this time", value: false, kind: "ghost" }, { label: "Use the power", value: true, kind: "green" }], waitLabel: "deciding on The Silent"
      });
      if (yes) { victim.power = false; log(`${victim.name} used The Silent's power and blocked it.`, victim); notice("The Silent", `${victim.name} blocked it.`, null, victim); return true; }
    }
    return false;
  }
  async function stealRandom(thief, victim, reason, checked) {
    if (!ingsOf(victim).length) { log(`${victim.name} has no ingredients to steal.`, victim); return null; }
    if (!checked && await protect(victim, "steal", `${thief.name} is stealing one of your ingredients (${reason})`)) return null;
    const ings = ingsOf(victim);
    if (!ings.length) return null;
    const c = ings[rand(ings.length)];
    takeFromHand(victim, c.uid); thief.hand.push(c);
    log(`${thief.name} stole ${nm(c)} from ${victim.name} (${reason}).`, thief);
    notice(`${thief.name} stole from ${victim.name}`, reason, null, thief);
    render();
    return c;
  }
  async function loseOneIngredient(p, kind, why, title) {
    if (!ingsOf(p).length) { log(`${p.name} has no ingredients to lose.`, p); return null; }
    if (await protect(p, kind, why)) return null;
    const pick = await ask(p.id, "pick", { title: title || "Discard 1 ingredient", text: esc(why), cards: ingsOf(p), waitLabel: "picking an ingredient to lose" });
    const uid = pick && pick.length ? pick[0] : ingsOf(p)[0].uid;
    const c = takeFromHand(p, uid); discard(c);
    log(`${p.name} discarded ${nm(c)}.`, p); render();
    return c;
  }

  /* ================= drawing ================= */
  async function robberCheck(p, c) {
    for (const q of S.players) {
      if (q === p) continue;
      const r = q.play.find((x) => x.kind === "quick" && x.id === "robber");
      if (!r) continue;
      const yes = await ask(q.id, "choose", {
        title: `${esc(q.name)}, use your Robber?`, text: `${esc(p.name)} just drew ${esc(nm(c))}. Discard the Robber to steal it?`,
        html: `<div style="width:160px;margin:0 auto">${R.card(c)}</div>`,
        buttons: [{ label: "Let it go", value: false, kind: "ghost" }, { label: "Steal it", value: true, kind: "red" }], waitLabel: "deciding on their Robber"
      });
      if (!yes) continue;
      q.play.splice(q.play.indexOf(r), 1); discard(r);
      if (await protect(p, "steal", `${q.name} is using a Robber to steal your ${nm(c)}`)) return;
      const stolen = takeFromHand(p, c.uid);
      if (stolen) { q.hand.push(stolen); log(`${q.name} used Robber and stole ${nm(c)} from ${p.name}.`, q); notice("Robbed!", `${q.name} stole ${nm(c)} from ${p.name}.`, null, q); }
      render(); return;
    }
  }
  async function drawIngredient(p, n = 1) {
    for (let k = 0; k < n; k++) {
      const c = draw("ingredient");
      if (!c) { log("The ingredient deck is empty."); return; }
      p.hand.push(c); log(`${p.name} drew ${nm(c)}.`, p); render();
      await robberCheck(p, c);
    }
  }
  function drawIngredientSync(p) { const c = draw("ingredient"); if (c) p.hand.push(c); }

  /* ================= market ================= */
  function lockedUidFor(p) {
    const L = S.marketLock;
    if (!L || L.by === p.id || !S.market[L.slot]) return null;
    return S.market[L.slot].uid;
  }
  async function takeFromMarket(p, { title = "Take 1 from the market", cancellable = true, cancelLabel = "Skip" } = {}) {
    const cards = S.market.filter(Boolean);
    const locked = lockedUidFor(p);
    if (!cards.filter((c) => c.uid !== locked).length) { log("There's nothing in the market you can take."); return false; }
    const pick = await ask(p.id, "pick", {
      title, cards, cancellable, cancelLabel, big: true,
      disabled: locked ? [locked] : [], disabledNote: "Locked by The Vendor", waitLabel: "shopping at the market"
    });
    if (!pick || !pick.length) { log(`${p.name} took nothing from the market.`, p); return false; }
    const slot = S.market.findIndex((c) => c && c.uid === pick[0]);
    if (slot < 0 || pick[0] === locked) return false;
    const c = S.market[slot]; S.market[slot] = null;
    p.hand.push(c); log(`${p.name} took ${nm(c)} from the market.`, p);
    if (S.marketLock && S.marketLock.slot === slot && S.marketLock.by === p.id) { S.marketLock = null; log(`${p.name} bought from their locked slot, so the lock is gone.`, p); }
    S.market[slot] = draw("ingredient");
    if (S.market[slot]) log(`${nm(S.market[slot])} fills the market.`);
    render();
    return true;
  }

  /* ================= tiles ================= */
  async function tileIngredient(p) {
    if (p.chef === "gatherer" && ingsOf(p).length) {
      const pick = await ask(p.id, "pick", {
        title: "The Gatherer", text: "Discard 1 ingredient to draw 2 instead of 1? Skip to just draw 1.",
        cards: ingsOf(p), cancellable: true, cancelLabel: "Just draw 1", confirm: "Discard and draw 2", waitLabel: "using The Gatherer"
      });
      if (pick && pick.length) {
        const c = takeFromHand(p, pick[0]); discard(c);
        log(`${p.name} used The Gatherer and discarded ${nm(c)}.`, p);
        await drawIngredient(p, 2); return;
      }
    }
    await drawIngredient(p, 1);
  }
  async function tileKitchen(p) {
    const want = p.chef === "hoarder" ? G.hoarderTake : G.kitchenTake;
    const take = Math.min(want, supplyLeft());
    if (!take) { log("The modifier deck is empty."); return; }
    const picks = await ask(p.id, "kitchen", { take, supply: Object.assign({}, S.modifiers), waitLabel: "picking modifiers" }) || [];
    const names = [];
    picks.slice(0, take).forEach((attr) => { const c = giveModifier(p, attr); if (c) names.push(nm(c)); });
    log(`${p.name} took ${names.join(", ") || "nothing"} from the kitchen.`, p);
  }
  function refreshPower(p) {
    if (hasPower(p) && !p.power) {
      p.power = true;
      log(`${p.name} landed on a table, so ${chefOf(p).name}'s power is ready again.`, p);
      notice("Power refreshed", `${p.name}'s ${chefOf(p).name} power is ready.`, null, p);
    }
  }

  /* ================= quick-time cards ================= */
  async function drawQuick(p) {
    const c = draw("quick");
    if (!c) { log("The quick-time deck is empty."); return; }
    log(`${p.name} drew the quick-time card ${nm(c)}.`, p);
    notice(`${p.name} drew ${nm(c)}`, R.QT[c.id].text, c, p);
    render();
    await resolveQuick(p, c);
  }
  const cardBox = (c, w = 170) => `<div style="width:${w}px;margin:0 auto">${R.card(c)}</div>`;
  async function pickOpponent(p, c, text, filter) {
    const others = S.players.filter((x) => x !== p && (!filter || filter(x)));
    if (!others.length) return null;
    const id = await ask(p.id, "choose", { title: esc(nm(c)), text, html: cardBox(c), buttons: others.map((x) => ({ label: x.name, value: x.id })), waitLabel: "picking a player" });
    return byId(id) || others[0];
  }
  async function resolveQuick(p, c) {
    const q = R.QT[c.id];
    let kept = false;
    switch (c.id) {
      case "rps": case "shadowboxing": await duel(p, c); break;
      case "narwhal": case "groundhog": await lastPlayerGives(p, c); break;
      case "categories": await categories(p, c); break;
      case "heartdie": await heartOfTheDie(p, c); break;
      case "coinflip": await coinFlip(p, c); break;
      case "kitchensweep": await kitchenSweep(p, c); break;
      case "fire": await kitchenFire(p, c); break;
      case "inspection": await inspection(p, c); break;
      case "cultivate": await cultivate(p, c); break;
      default:
        if (q.keep) {
          const keep = await ask(p.id, "choose", {
            title: esc(q.name), text: esc(q.text), html: cardBox(c),
            buttons: [{ label: "Discard instead", value: false, kind: "ghost" }, { label: `Keep in ${p.name}'s play area`, value: true }], waitLabel: "reading a quick-time card"
          });
          if (keep !== false) {
            kept = true; p.play.push(c); log(`${p.name} kept ${q.name} in their play area.`, p);
            if (q.bucks) addBucks(p, q.bucks, `${p.name} gets +${q.bucks} victory buck from ${q.name}.`);
          }
        }
    }
    if (!kept) discard(c);
    render();
  }
  async function duel(p, c) {
    const o = await pickOpponent(p, c, "Pick another player.");
    if (!o) return;
    let winner;
    if (!online()) {
      const id = await ask(p.id, "choose", {
        title: esc(nm(c)), text: `Play it for real, then pick who won. ${c.id === "rps" ? "First to 2 wins." : `${esc(p.name)} moves first.`}`,
        html: cardBox(c), buttons: [p, o].map((x) => ({ label: `${x.name} won`, value: x.id, kind: "green" }))
      });
      winner = byId(id) || p;
    } else winner = c.id === "rps" ? await rpsMatch(p, o) : await shadowMatch(p, o);
    const loser = winner === p ? o : p;
    log(`${winner.name} beat ${loser.name} at ${nm(c)}.`, winner);
    notice(`${winner.name} wins ${nm(c)}`, `${winner.name} steals from ${loser.name}.`, null, winner);
    await stealRandom(winner, loser, nm(c));
  }
  async function rpsMatch(p, o) {
    const score = { [p.id]: 0, [o.id]: 0 }, beats = { rock: "scissors", paper: "rock", scissors: "paper" };
    const opts = [["rock", "Rock"], ["paper", "Paper"], ["scissors", "Scissors"]];
    const ask1 = (me, them, round) => ask(me.id, "choose", {
      title: `Rock Paper Scissors · Round ${round}`, text: `You vs ${esc(them.name)}. First to 2 wins. Score ${score[me.id]} to ${score[them.id]}.`,
      html: `<div class="duelart">${A.quick("rps")}</div>`, buttons: opts.map(([v, l]) => ({ label: l, value: v, kind: "blue" })), waitLabel: "playing rock paper scissors"
    });
    for (let round = 1; round <= 15 && score[p.id] < 2 && score[o.id] < 2; round++) {
      let [a, b] = await Promise.all([ask1(p, o, round), ask1(o, p, round)]);
      a = a || opts[rand(3)][0]; b = b || opts[rand(3)][0];
      let res = "Tie.";
      if (beats[a] === b) { score[p.id]++; res = `${p.name} wins the round.`; }
      else if (beats[b] === a) { score[o.id]++; res = `${o.name} wins the round.`; }
      notice(`RPS round ${round}`, `${p.name} threw ${a}. ${o.name} threw ${b}. ${res} (${score[p.id]} to ${score[o.id]})`, null, p);
      log(`RPS round ${round}: ${p.name} ${a}, ${o.name} ${b}. ${res}`);
    }
    return score[p.id] >= score[o.id] ? p : o;
  }
  async function shadowMatch(p, o) {
    const dirs = [["up", "Up"], ["down", "Down"], ["left", "Left"], ["right", "Right"]];
    let atk = p, def = o;
    for (let ex = 1; ex <= 30; ex++) {
      let [a, d] = await Promise.all([
        ask(atk.id, "choose", { title: "Shadow Boxing · Punch", text: `You're punching at ${esc(def.name)}. If they turn the same way you punch, it lands and you win.`, html: `<div class="duelart">${A.quick("shadowboxing")}</div>`, buttons: dirs.map(([v, l]) => ({ label: l, value: v, kind: "red" })), waitLabel: "throwing a punch" }),
        ask(def.id, "choose", { title: "Shadow Boxing · Dodge", text: `${esc(atk.name)} is punching. Turn your head. If you turn the same way they punch, you get hit.`, html: `<div class="duelart">${A.quick("shadowboxing")}</div>`, buttons: dirs.map(([v, l]) => ({ label: l, value: v, kind: "blue" })), waitLabel: "dodging" })
      ]);
      a = a || dirs[rand(4)][0]; d = d || dirs[rand(4)][0];
      if (a === d) { notice("Shadow Boxing", `${atk.name} punched ${a} and ${def.name} turned ${d}. It lands!`, null, atk); log(`${atk.name} landed a punch on ${def.name}.`, atk); return atk; }
      notice("Shadow Boxing", `${atk.name} punched ${a}, ${def.name} turned ${d}. Miss! ${def.name} punches next.`, null, def);
      [atk, def] = [def, atk];
    }
    return atk;
  }
  async function lastPlayerGives(p, c) {
    const giver = await pickOpponent(p, c, "Everyone races. Who was last?");
    if (!giver) return;
    if (!ingsOf(giver).length) { log(`${giver.name} has no ingredients to give.`, giver); return; }
    if (await protect(giver, "give", `You were last at ${nm(c)} and have to give ${p.name} an ingredient`)) return;
    const pick = await ask(giver.id, "pick", { title: `Give ${esc(p.name)} an ingredient`, text: `You were last at ${esc(nm(c))}.`, cards: ingsOf(giver), waitLabel: "picking an ingredient to give" });
    const card = takeFromHand(giver, pick && pick.length ? pick[0] : ingsOf(giver)[0].uid);
    if (card) { p.hand.push(card); log(`${giver.name} gave ${nm(card)} to ${p.name}.`, giver); }
  }
  async function categories(p, c) {
    const id = await ask(p.id, "choose", {
      title: "Categories", text: "Pick a category and go around the table. Who couldn't name something in time?",
      html: cardBox(c), buttons: S.players.map((x) => ({ label: x.name, value: x.id })), waitLabel: "running Categories"
    });
    const loser = byId(id) || p;
    if (!ingsOf(loser).length) { log(`${loser.name} has no ingredients to lose.`, loser); return; }
    if (await protect(loser, "discard", `You lost Categories and have to discard an ingredient`)) return;
    const selector = loser !== p ? p : turnOrderFrom(p)[1];
    const cards = shuffle(ingsOf(loser).slice());
    const pick = await ask(selector.id, "pick", {
      title: `Pick one of ${esc(loser.name)}'s cards`, text: `${esc(loser.name)} lost Categories. The card you pick gets discarded. You can't see them.`,
      cards, faceDown: true, waitLabel: "picking a face down card"
    });
    const card = takeFromHand(loser, pick && pick.length ? pick[0] : cards[0].uid);
    discard(card);
    log(`${selector.name} picked ${loser.name}'s ${nm(card)} to discard.`, selector);
    notice("Categories", `${loser.name} lost ${nm(card)}.`, card, loser);
  }
  async function heartOfTheDie(p, c) {
    const taken = {};
    for (const pl of turnOrderFrom(p)) {
      let n = await ask(pl.id, "choose", {
        title: "Heart of the Die", text: "Pick a number. If the die lands on it, you draw an ingredient.", html: cardBox(c, 140),
        buttons: [1, 2, 3, 4, 5, 6].map((k) => ({ label: String(k), value: k, disabled: !!taken[k], kind: "blue" })), waitLabel: "picking a number"
      });
      if (!n || taken[n]) n = [1, 2, 3, 4, 5, 6].find((k) => !taken[k]);
      taken[n] = pl.id;
      log(`${pl.name} picked ${n}.`, pl);
    }
    const roll = d6(), w = byId(taken[roll]);
    log(`Heart of the Die rolled a ${roll}.`);
    notice("Heart of the Die", `Rolled a ${roll}. ${w ? `${w.name} draws an ingredient!` : "Nobody picked it."}`, null, w || p);
    if (w) await drawIngredient(w, 1);
  }
  async function coinFlip(p, c) {
    const heads = rand(2) === 0;
    log(`${p.name} flipped ${heads ? "heads" : "tails"}.`, p);
    notice("Coin Flip", `${p.name} flipped ${heads ? "heads and draws 1 ingredient" : "tails and discards 1 ingredient"}.`, null, p);
    if (heads) await drawIngredient(p, 1);
    else await loseOneIngredient(p, "discard", "Coin Flip landed on tails", "Tails. Discard 1 ingredient");
  }
  async function kitchenSweep(p, c) {
    for (const pl of turnOrderFrom(p)) {
      if (!modsOf(pl).length) continue;
      const pick = await ask(pl.id, "pick", { title: "Kitchen Sweep", text: "Discard 1 modifier.", cards: modsOf(pl), waitLabel: "discarding a modifier" });
      const m = takeFromHand(pl, pick && pick.length ? pick[0] : modsOf(pl)[0].uid);
      discard(m); log(`${pl.name} swept away ${nm(m)}.`, pl);
    }
  }
  async function kitchenFire(p, c) {
    const roll = d6();
    log(`${p.name} rolled a ${roll} for Kitchen Fire.`, p);
    notice("Kitchen Fire", `${p.name} rolled a ${roll}. ${roll <= 2 ? "They lose an ingredient." : "Safe!"}`, null, p);
    if (roll <= 2) await loseOneIngredient(p, "discard", `Kitchen Fire rolled a ${roll}`, `Rolled a ${roll}. Discard 1 ingredient`);
  }
  async function inspection(p, c) {
    let any = false;
    for (const x of turnOrderFrom(p)) {
      const n = ingsOf(x).length;
      if (n < 7) continue;
      any = true;
      const keep = Math.floor(n / 2), lose = n - keep;
      const pick = await ask(x.id, "pick", {
        title: `Health Inspection: discard ${lose}`, text: `You hold ${n} ingredients, so you keep ${keep}. Nothing can block this.`,
        cards: ingsOf(x), min: lose, max: lose, waitLabel: "failing a health inspection"
      });
      const uids = pick && pick.length === lose ? pick : ingsOf(x).slice(0, lose).map((cc) => cc.uid);
      uids.forEach((u) => discard(takeFromHand(x, u)));
      log(`${x.name} failed the health inspection and discarded ${lose}.`, x);
    }
    if (!any) notice("Health Inspection", "Everyone passed. Nobody holds 7 or more ingredients.", null, p);
  }
  async function cultivate(p, c) {
    if (!ingsOf(p).length) { log(`${p.name} has nothing to cultivate.`, p); return; }
    const pick = await ask(p.id, "pick", { title: "Cultivate", text: "Pick an ingredient to copy from the deck.", cards: ingsOf(p), waitLabel: "cultivating" });
    const src = p.hand.find((x) => x.uid === (pick && pick[0])) || ingsOf(p)[0];
    const i = S.decks.ingredient.findIndex((x) => x.id === src.id);
    if (i < 0) { shuffle(S.decks.ingredient); log(`No ${nm(src)} left in the deck. ${p.name} reshuffled it.`, p); return; }
    const copy = S.decks.ingredient.splice(i, 1)[0]; p.hand.push(copy); shuffle(S.decks.ingredient);
    log(`${p.name} cultivated another ${nm(copy)}.`, p);
  }

  /* ================= serving customers ================= */
  function effAttrs(c, wild) { const ing = R.ING[c.id], out = Object.keys(ing.stats || {}); if (ing.wild && wild[c.uid]) out.push(wild[c.uid]); return out; }
  function evaluate(cust, dish, wild) {
    wild = wild || {};
    const totals = {}; G.attributes.forEach((a) => (totals[a.id] = 0));
    let ingCount = 0, modCount = 0, hasSupp = false, hasMain = false, wildMissing = false;
    dish.forEach((c) => {
      if (c.kind === "ingredient") {
        const ing = R.ING[c.id]; ingCount++;
        Object.entries(ing.stats || {}).forEach(([k, v]) => (totals[k] += v));
        if (ing.wild) { if (wild[c.uid]) totals[wild[c.uid]] += ing.wild; else wildMissing = true; }
        if (ing.supplemental) hasSupp = true; else hasMain = true;
      } else if (c.kind === "modifier") { totals[c.attr] += c.sign; modCount++; }
    });
    const A_ = R.ATTR, f = R.fmt, checks = [], low = (k) => A_[k].name.toLowerCase();
    if (!ingCount) checks.push({ ok: false, text: "Needs at least 1 ingredient card (modifiers don't count)" });
    if (hasSupp) checks.push({ ok: hasMain, text: "Has a non-supplemental ingredient (supplementals need one)" });
    if (wildMissing) checks.push({ ok: false, text: "Pick an attribute for each Cracker" });
    Object.entries(cust.min || {}).forEach(([k, v]) => checks.push({ ok: totals[k] >= v, text: `At least +${v} ${low(k)} (dish has ${f(totals[k])})` }));
    Object.entries(cust.max || {}).forEach(([k, v]) => checks.push({ ok: totals[k] <= v, text: `No more than +${v} ${low(k)} (dish has ${f(totals[k])})` }));
    if (cust.anyAttrMin) { const best = Math.max(...Object.values(totals)); checks.push({ ok: best >= cust.anyAttrMin, text: `At least +${cust.anyAttrMin} of any attribute (best is ${f(best)})` }); }
    if (cust.anyOtherMin) {
      const best = Math.max(...G.attributes.filter((a) => !cust.anyOtherMin.exclude.includes(a.id)).map((a) => totals[a.id]));
      checks.push({ ok: best >= cust.anyOtherMin.min, text: `At least +${cust.anyOtherMin.min} of an attribute that isn't ${cust.anyOtherMin.exclude.join(" or ")} (best is ${f(best)})` });
    }
    if (cust.attrsAtLeast) {
      const n = G.attributes.filter((a) => totals[a.id] >= cust.attrsAtLeast.min).length;
      checks.push({ ok: n >= cust.attrsAtLeast.count, text: `At least +${cust.attrsAtLeast.min} in ${cust.attrsAtLeast.count} attributes (dish has ${n})` });
    }
    if (cust.minIngredients) checks.push({ ok: ingCount >= cust.minIngredients, text: `At least ${cust.minIngredients} ingredients (dish has ${ingCount})` });
    if (cust.maxIngredients) checks.push({ ok: ingCount <= cust.maxIngredients, text: `${cust.maxIngredients} or less ingredients (dish has ${ingCount})` });
    if (cust.exactIngredients) checks.push({ ok: ingCount === cust.exactIngredients, text: `Only ${cust.exactIngredients} ingredient (dish has ${ingCount})` });
    Object.entries(cust.needIngredients || {}).forEach(([id, n]) => {
      const have = dish.filter((c) => c.kind === "ingredient" && c.id === id).length;
      checks.push({ ok: have >= n, text: `At least ${n} ${R.ING[id].name}${n === 1 ? "" : "s"} (dish has ${have})` });
    });
    if (cust.noModifiers) checks.push({ ok: modCount === 0, text: `No modifiers, ingredients only (dish has ${modCount} ${plural(modCount, "modifier")})` });
    if (cust.otherIngredients) {
      const ex = cust.otherIngredients.exclude;
      const have = dish.filter((c) => c.kind === "ingredient" && !effAttrs(c, wild).some((k) => ex.includes(k))).length;
      checks.push({ ok: have >= cust.otherIngredients.count, text: `${cust.otherIngredients.count} ingredients that aren't ${ex.slice(0, -1).join(", ")}, or ${ex[ex.length - 1]} (dish has ${have})` });
    }
    return { totals, ingCount, modCount, checks, ok: ingCount > 0 && checks.every((c) => c.ok) };
  }
  function rewardFor(cust, dish) {
    let bucks = cust.reward; const notes = [];
    const meteors = dish.filter((c) => c.kind === "ingredient" && R.ING[c.id].bonusBucks).reduce((a, c) => a + R.ING[c.id].bonusBucks, 0);
    if (meteors) { bucks += meteors; notes.push(`+${meteors} from Meteorite Chunk`); }
    if (cust.bonusIf && dish.some((c) => c.kind === "ingredient" && c.id === cust.bonusIf.ingredient)) { bucks += cust.bonusIf.bucks; notes.push(`+${cust.bonusIf.bucks} bonus`); }
    return { bucks, notes };
  }
  async function serve(p) {
    const custCard = S.customer.card, cust = R.CUST[custCard.id];
    const res = await ask(p.id, "serve", { hand: p.hand.filter((c) => isIng(c) || isMod(c)), card: custCard, allowForce: !online(), waitLabel: "cooking a dish" });
    if (!res || !res.uids || !res.uids.length) { log(`${p.name} didn't serve ${cust.name}.`, p); return; }
    const dish = res.uids.map((u) => p.hand.find((c) => c.uid === u)).filter(Boolean);
    const ev = evaluate(cust, dish, res.wild);
    if (!ev.ok && !(res.forced && !online())) { log(`${p.name}'s dish didn't meet ${cust.name}'s order.`, p); return; }
    const rw = rewardFor(cust, dish);
    dish.forEach((c) => discard(takeFromHand(p, c.uid)));
    p.served.push(custCard.id);
    S.decks.customerDiscard.push(custCard);
    S.customer = null;
    addBucks(p, rw.bucks, `${p.name} served ${cust.name}${res.forced ? " (house rule)" : ""} for ${rw.bucks} victory ${plural(rw.bucks, "buck")}${rw.notes.length ? " (" + rw.notes.join(", ") + ")" : ""}.`);
    notice(`${p.name} served ${cust.name}`, `+${rw.bucks} victory ${plural(rw.bucks, "buck")}`, custCard, p);
    render();
    if (S.winner) return;
    if (cust.effect === "steal") {
      const v = await pickOpponent(p, custCard, "The Fraud lets you steal a random ingredient. Pick an opponent.", (x) => ingsOf(x).length);
      if (v) await stealRandom(p, v, "The Fraud");
    }
    if (cust.effect === "challenger") {
      const attrs = G.attributes.filter((a) => ev.totals[a.id] >= cust.anyAttrMin).map((a) => a.id);
      let at = attrs[0];
      if (attrs.length > 1) at = await ask(p.id, "choose", { title: "The Challenger", text: "Pick which attribute's +1 modifiers you get.", buttons: attrs.map((k) => ({ label: R.ATTR[k].name, value: k })) }) || attrs[0];
      const got = [giveModifier(p, at), giveModifier(p, at)].filter(Boolean);
      log(`${p.name} gained ${got.length} +1 ${R.ATTR[at].name} ${plural(got.length, "modifier")} from The Challenger.`, p);
    }
    if (cust.effect === "draw1") await drawIngredient(p, 1);
    for (const lc of S.players.filter((x) => x !== p && x.chef === "linecook")) {
      log(`${lc.name} is The Line Cook and draws ${G.lineCookServeDraw} because ${p.name} served a dish.`, lc);
      await drawIngredient(lc, G.lineCookServeDraw);
    }
    const next = placeNextCustomer(); render();
    if (next) notice("Next customer", `Rolled a ${next.roll}. ${nm(next.card)} sits at table ${next.table}.`, next.card);
  }

  /* ================= cards and powers you use on your turn ================= */
  const usable = (c) => c && c.kind === "ingredient" && !!R.ING[c.id].action;
  async function useCard(p, uid) {
    const card = p.hand.find((c) => c.uid === uid);
    if (!usable(card)) return;
    const action = R.ING[card.id].action;
    if (action === "draw2") {
      discard(takeFromHand(p, uid));
      log(`${p.name} discarded a Glitch to draw 2 ingredients.`, p); render();
      await drawIngredient(p, 2);
      return;
    }
    if (action === "steal") {
      const targets = S.players.filter((x) => x !== p && ingsOf(x).length);
      if (!targets.length) { toastTo(p, "Nobody has any ingredients to steal yet."); return; }
      const id = await ask(p.id, "choose", {
        title: "Imitation Crab", text: "Discard this to steal an ingredient. Pick who to steal from.", html: cardBox(card),
        buttons: [{ label: "Cancel", value: null, kind: "ghost" }, ...targets.map((x) => ({ label: `${x.name} (${ingsOf(x).length})`, value: x.id, kind: "red" }))]
      });
      const victim = byId(id); if (!victim) return;
      discard(takeFromHand(p, uid)); render();
      log(`${p.name} discarded an Imitation Crab to steal from ${victim.name}.`, p);
      if (await protect(victim, "steal", `${p.name} is using an Imitation Crab to steal one of your ingredients`)) return;
      if (!ingsOf(victim).length) return;
      if (p.chef === "sushichef" && p.power) {
        const usePower = await ask(p.id, "choose", {
          title: "The Sushi Chef", text: `Use your power to pick which card you steal from ${esc(victim.name)}? It comes back when one of your chefs lands on a table.`,
          buttons: [{ label: "Steal at random", value: false, kind: "ghost" }, { label: "Use power and pick", value: true, kind: "green" }]
        });
        if (usePower) {
          p.power = false;
          const pick = await ask(p.id, "pick", { title: `Pick a card from ${esc(victim.name)}`, cards: ingsOf(victim) });
          const c = takeFromHand(victim, pick && pick.length ? pick[0] : ingsOf(victim)[0].uid);
          if (c) { p.hand.push(c); log(`${p.name} used The Sushi Chef's power and took ${nm(c)} from ${victim.name}.`, p); notice("Imitation Crab", `${p.name} picked ${nm(c)} from ${victim.name}.`, null, p); }
          return;
        }
      }
      await stealRandom(p, victim, "Imitation Crab", true);
    }
  }
  async function investorShield(p) {
    if (p.chef !== "investor" || p.shield) return;
    if (ingsOf(p).length < G.investorCost) { toastTo(p, `You need ${G.investorCost} ingredients for a shield.`); return; }
    const pick = await ask(p.id, "pick", {
      title: "The Investor", text: `Discard ${G.investorCost} ingredients to block the next time you'd discard an ingredient or get one stolen.`,
      cards: ingsOf(p), min: G.investorCost, max: G.investorCost, cancellable: true, confirm: "Buy the shield"
    });
    if (!pick || pick.length !== G.investorCost) return;
    pick.forEach((u) => discard(takeFromHand(p, u)));
    p.shield = true;
    log(`${p.name} invested ${G.investorCost} ingredients in a shield.`, p);
    notice("The Investor", `${p.name} has a shield up.`, null, p);
  }
  async function vendorLock(p) {
    if (p.chef !== "vendor" || !p.power) return;
    const slot = await ask(p.id, "choose", {
      title: "The Vendor", text: "Lock a market slot so nobody else can buy it. The lock ends when you buy from it.",
      html: `<div class="modal__cards">${S.market.map((c, i) => c ? `<div><div class="pick">${R.card(c)}</div><div class="modal__note" style="text-align:center">Market ${i + 1}</div></div>` : "").join("")}</div>`,
      buttons: [{ label: "Cancel", value: null, kind: "ghost" }, ...S.market.map((c, i) => ({ label: `Lock Market ${i + 1}`, value: i, disabled: !c }))]
    });
    if (slot === null || slot === undefined) return;
    S.marketLock = { slot, by: p.id };
    p.power = false;
    log(`${p.name} locked Market ${slot + 1} (${nm(S.market[slot])}).`, p);
    notice("Market locked", `${p.name} locked Market ${slot + 1}.`, S.market[slot], p);
  }
  function toastTo(p, msg) {
    if (MODE === "host" && p.id !== ME) NET.sendTo(p.client, { t: "toast", msg });
    else toast(msg);
  }

  /* ================= movement, kitchen lock, Sous Chef extra tile ================= */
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
    const dest = (S.turnStart[a] + d[a]) % N;
    if (!isKitchen(dest)) return true;
    const crossed = [0, 1].some((x) => d[x] > 0 && S.turnStart[x] + d[x] >= N);
    const b = 1 - a, otherOnKitchen = d[b] > 0 && isKitchen((S.turnStart[b] + d[b]) % N);
    return (!p.kitchenLocked || crossed) && !otherOnKitchen;
  }
  function reachFor(a) {
    const p = P(), out = {}, max = S.movesLeft + (S.bonus || 0);
    for (let s = max; s >= 1; s--) {
      const d = S.dist.slice(); d[a] += s;
      const extra = s > S.movesLeft;
      const left = extra ? 0 : S.movesLeft - s;
      if (S.kitchenOverride || (stopOK(p, d, a) && canFinish(p, d, left))) out[(S.turnStart[a] + d[a]) % N] = { s, extra };
    }
    return out;
  }
  function reach() {
    if (!S || S.phase !== "move" || S.selectedAvatar == null || !S.dist) return {};
    return reachFor(S.selectedAvatar);
  }
  function checkStuck() {
    if (S.movesLeft > 0 && !S.kitchenOverride && !canFinish(P(), S.dist, S.movesLeft)) {
      S.kitchenOverride = true;
      log("Every way to move lands on a locked kitchen, so any move is allowed and the kitchen gives nothing this turn.");
    }
    if (S.movesLeft === 0 && S.bonus && !Object.keys(reachFor(0)).length && !Object.keys(reachFor(1)).length) { S.bonus = 0; }
    if (S.movesLeft === 0 && !S.bonus && S.phase === "move") startResolve();
  }
  function fixSelection() {
    if (S.phase !== "move") return;
    const a = S.selectedAvatar;
    if (!Object.keys(reachFor(a)).length && Object.keys(reachFor(1 - a)).length) S.selectedAvatar = 1 - a;
  }
  function startResolve() {
    const p = P();
    S.pending = [0, 1].filter((a) => S.dist[a] > 0).map((a) => ({ ai: a, tile: p.avatars[a] }));
    S.phase = S.pending.length ? "resolve" : "trade";
  }
  function rollDice() {
    const p = P();
    S.dice = [d6(), d6()]; S.movesLeft = S.dice[0] + S.dice[1];
    S.bonus = p.chef === "souschef" ? 1 : 0;
    S.phase = "move"; S.selectedAvatar = 0; S.pending = [];
    S.turnStart = p.avatars.slice(); S.dist = [0, 0]; S.kitchenOverride = false;
    rollingAnim = true;
    log(`${p.name} rolled ${S.dice[0]} + ${S.dice[1]} = ${S.movesLeft}${S.bonus ? " (plus 1 optional Sous Chef tile)" : ""}.`, p);
    checkStuck(); fixSelection();
  }
  function moveTo(i) {
    const r = reach()[i]; if (!r) return;
    const p = P(), ai = S.selectedAvatar, before = S.turnStart[ai] + S.dist[ai];
    S.movesLeft -= Math.min(r.s, S.movesLeft);
    if (r.extra) S.bonus = 0;
    p.avatars[ai] = i; S.dist[ai] += r.s;
    log(`${p.name} moved chef ${ai + 1} ${r.s} ${plural(r.s, "tile")} to ${tileLabel(i)}${r.extra ? " (using the Sous Chef's extra tile)" : ""}.`, p);
    if (before < N && before + r.s >= N && p.kitchenLocked) { p.kitchenLocked = false; log(`${p.name}'s chef passed Start, so kitchens are open again.`, p); }
    fixSelection();
    checkStuck();
  }
  function skipExtra() { S.bonus = 0; log(`${P().name} skipped the Sous Chef's extra tile.`, P()); checkStuck(); }
  async function resolve(k) {
    const item = S.pending.splice(k, 1)[0]; if (!item) return;
    render();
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
        refreshPower(p);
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
      useCoupon = await ask(p.id, "choose", {
        title: "Use your Coupon?", text: `Discard the Coupon and pay 1 ingredient instead of ${cost}.`,
        buttons: [{ label: "Pay full price", value: false, kind: "ghost" }, { label: "Use the Coupon", value: true }]
      });
      if (useCoupon) cost = 1;
    }
    if (ingsOf(p).length < cost) { toastTo(p, `You need ${cost} ingredients for a market swap.`); return; }
    const locked = lockedUidFor(p);
    if (!S.market.some((c) => c && c.uid !== locked)) { toastTo(p, "There's nothing in the market you can take."); return; }
    const pick = await ask(p.id, "pick", { title: `Market swap: discard ${cost} ${plural(cost, "ingredient")}`, cards: ingsOf(p), min: cost, max: cost, cancellable: true });
    if (!pick || pick.length !== cost) return;
    pick.forEach((u) => discard(takeFromHand(p, u)));
    if (useCoupon) { p.play.splice(p.play.indexOf(coupon), 1); discard(coupon); }
    log(`${p.name} discarded ${cost} for a market swap${useCoupon ? " using a Coupon" : ""}.`, p);
    render();
    await takeFromMarket(p, { title: "Pick your market ingredient", cancellable: false });
  }
  const tradeable = (x) => x.hand.filter((c) => isIng(c) || isMod(c));
  async function trade() {
    const p = P();
    const others = S.players.filter((x) => x !== p);
    const pid = await ask(p.id, "choose", { title: "Trade with who?", text: online() ? "Offer cards, they pick what to give back, then you accept." : "Agree on the trade, then pick the cards.", buttons: [...others.map((x) => ({ label: x.name, value: x.id })), { label: "Cancel", value: null, kind: "ghost" }] });
    const partner = byId(pid); if (!partner) return;
    let give, get;
    if (!online()) {
      const res = await ask(p.id, "trade", { mine: tradeable(p), theirs: tradeable(partner), partnerName: partner.name });
      if (!res || !res.length) return;
      give = res.map((u) => p.hand.find((c) => c.uid === u)).filter(Boolean);
      get = res.map((u) => partner.hand.find((c) => c.uid === u)).filter(Boolean);
    } else {
      const offer = await ask(p.id, "pick", { title: `Trade with ${esc(partner.name)}: what do you offer?`, text: "Pick the cards you give.", cards: tradeable(p), min: 0, max: 99, cancellable: true, confirm: "Send offer" });
      if (!offer) return;
      give = offer.map((u) => p.hand.find((c) => c.uid === u)).filter(Boolean);
      const back = await ask(partner.id, "pick", {
        title: `${esc(p.name)} wants to trade`, text: `They offer ${esc(give.map(nm).join(", ") || "nothing")}. Pick what you give back, or decline.`,
        cards: tradeable(partner), min: 0, max: 99, cancellable: true, cancelLabel: "Decline", confirm: "Send back", waitLabel: "looking at a trade"
      });
      if (!back) { log(`${partner.name} declined ${p.name}'s trade.`, partner); toastTo(p, `${partner.name} declined the trade.`); return; }
      get = back.map((u) => partner.hand.find((c) => c.uid === u)).filter(Boolean);
      if (!give.length && !get.length) return;
      const ok = await ask(p.id, "choose", {
        title: "Accept the trade?", text: `You give ${esc(give.map(nm).join(", ") || "nothing")}. You get ${esc(get.map(nm).join(", ") || "nothing")}.`,
        html: get.length ? `<div class="modal__cards">${get.map((c) => `<div>${R.card(c)}</div>`).join("")}</div>` : "",
        buttons: [{ label: "Cancel", value: false, kind: "ghost" }, { label: "Accept trade", value: true, kind: "green" }]
      });
      if (!ok) { log(`${p.name} called off the trade with ${partner.name}.`, p); return; }
    }
    give.forEach((c) => { const x = takeFromHand(p, c.uid); if (x) partner.hand.push(x); });
    get.forEach((c) => { const x = takeFromHand(partner, c.uid); if (x) p.hand.push(x); });
    log(`${p.name} traded ${give.map(nm).join(", ") || "nothing"} to ${partner.name} for ${get.map(nm).join(", ") || "nothing"}.`, p);
  }
  async function endTurn() {
    const p = P();
    if (p.chef === "chaotic" && !S.chaoticDone && ingsOf(p).length) {
      S.chaoticDone = true;
      const pick = await ask(p.id, "pick", {
        title: "The Chaotic", text: "Discard 1 ingredient to draw a quick-time card? Skip to just end your turn.",
        cards: ingsOf(p), cancellable: true, cancelLabel: "Skip", confirm: "Discard and draw"
      });
      if (pick && pick.length) {
        const c = takeFromHand(p, pick[0]); discard(c);
        log(`${p.name} is The Chaotic and discarded ${nm(c)} to draw a quick-time card.`, p);
        await drawQuick(p);
        if (S.winner) return;
      }
    }
    const n = S.players.length;
    S.turn = ((S.turn + S.order) % n + n) % n;
    if (S.turn === S.firstPlayer) S.round++;
    Object.assign(S, { phase: "pre", dice: null, movesLeft: 0, bonus: 0, pending: [], chaoticDone: false, selectedAvatar: 0, dist: null });
    S.timerLeft = S.timerLength || 0; S.timeUp = false;
    log(`Round ${S.round}. ${P().name}'s turn.`);
    if (!online()) handView = S.turn;
    selected.clear();
  }

  /* ================= new game ================= */
  function newGame(cfg) {
    S = {
      version: 3, uid: 0, players: [], turn: 0, firstPlayer: 0, order: cfg.order || 1, round: 1,
      phase: "pre", dice: null, movesLeft: 0, bonus: 0, pending: [], selectedAvatar: 0, dist: null,
      market: [], marketLock: null, customer: null, log: [], winner: null, waiting: [], online: !!cfg.online,
      timerLength: cfg.timer || 0, timerLeft: cfg.timer || 0, timerPaused: false, timeUp: false, chaoticDone: false
    };
    buildDecks(!!cfg.online);
    cfg.seats.forEach((s, i) => {
      const base = G.players[i];
      S.players.push({
        id: base.id, name: s.name || base.name, color: base.color, dark: base.dark, chef: s.chef, client: s.client || null,
        hand: [], play: [], bucks: 0, served: [], avatars: [0, 0], kitchenLocked: false,
        power: !!(R.CHEF[s.chef] || {}).power, shield: false
      });
    });
    log("New game. Every player picked a chef lead.");
    placeNextCustomer();
    for (let k = 0; k < G.marketSlots; k++) S.market.push(draw("ingredient"));
    S.players.forEach((p) => {
      for (let k = 0; k < G.startingIngredients; k++) drawIngredientSync(p);
      if (p.chef === "linecook") { for (let k = 0; k < G.lineCookStart; k++) drawIngredientSync(p); log(`${p.name} is The Line Cook and starts with ${G.lineCookStart} ingredients.`, p); }
    });
    S.turn = S.firstPlayer = cfg.first || 0;
    log(`All chefs start on the Start tile. ${P().name} goes first.`);
    handView = online() ? null : S.turn; selected.clear(); undoStack = []; winnerShownHere = false; chefUse = null;
    boardBuilt = false;
    save(); render();
  }

  /* ================= prompts that need the game state ================= */
  function promptKitchen({ take, supply, who, tag }) {
    const ids = G.attributes.map((a) => a.id);
    return U.openModal({
      title: `Kitchen: take ${take} ${plural(take, "modifier")}`, who, tag, wide: true,
      text: "Click a modifier to take it. Click it again for another copy.",
      html: `<div class="kwrap"><div class="kitchen kitchen--one">${ids.map((id) => `<button class="kbtn" data-k="${id}">
          <span class="khead" style="--c:${R.ATTR[id].color}">${A.attr(id)}<span>${R.ATTR[id].name}</span></span>
          <span class="pick">${R.modifierCard(id, 1)}</span><span class="left" data-left></span></button>`).join("")}</div>
        <aside class="kpicks"><div class="kpicks__title">Taking</div><div class="kpicks__count" data-note></div><div class="kpicks__list" data-picks></div></aside></div>`,
      buttons: [{ label: "Clear", value: "__clear", kind: "ghost", key: "clear" }, { label: "Take them", value: "__ok", key: "ok" }],
      onMount(root, close) {
        const chosen = {};
        const ok = root.querySelector('[data-key="ok"]');
        const upd = () => {
          const n = Object.values(chosen).reduce((a, b) => a + b, 0);
          $$(".kbtn", root).forEach((b) => {
            const k = b.dataset.k, left = (supply[k] || 0) - (chosen[k] || 0);
            b.querySelector("[data-left]").textContent = `${left} left`;
            let badge = b.querySelector(".count");
            if (chosen[k]) { if (!badge) { badge = document.createElement("span"); badge.className = "count"; b.appendChild(badge); } badge.textContent = "x" + chosen[k]; }
            else if (badge) badge.remove();
            b.disabled = left <= 0 || n >= take;
          });
          ok.disabled = n !== take;
          root.querySelector("[data-note]").textContent = `${n} of ${take} picked`;
          const list = ids.filter((k) => chosen[k]);
          root.querySelector("[data-picks]").innerHTML = list.length
            ? list.map((k) => `<div class="kpick"><div class="kpick__card">${R.modifierCard(k, 1)}</div><div class="kpick__name">+1 ${esc(R.ATTR[k].name)}${chosen[k] > 1 ? ` <b>x${chosen[k]}</b>` : ""}</div><button class="kpick__x" data-rm="${k}" title="Put one back">✕</button></div>`).join("")
            : `<div class="kpicks__empty">Nothing yet. Click a modifier.</div>`;
        };
        $$(".kbtn", root).forEach((b) => (b.onclick = () => { chosen[b.dataset.k] = (chosen[b.dataset.k] || 0) + 1; upd(); }));
        root.querySelector("[data-picks]").addEventListener("click", (e) => {
          const x = e.target.closest("[data-rm]"); if (!x) return;
          chosen[x.dataset.rm]--; if (!chosen[x.dataset.rm]) delete chosen[x.dataset.rm]; upd();
        });
        root.querySelector('[data-key="clear"]').onclick = () => { Object.keys(chosen).forEach((k) => delete chosen[k]); upd(); };
        ok.onclick = () => { const out = []; Object.entries(chosen).forEach(([k, n]) => { for (let i = 0; i < n; i++) out.push(k); }); close(out); };
        upd();
      }
    });
  }
  function sortHand(cards) {
    const io = Object.fromEntries(G.ingredients.map((x, i) => [x.id, i]));
    const ao = Object.fromEntries(G.attributes.map((x, i) => [x.id, i]));
    return cards.slice().sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "ingredient" ? -1 : 1;
      if (a.kind === "ingredient") return io[a.id] - io[b.id];
      return ao[a.attr] - ao[b.attr];
    });
  }
  function serveGroup(label, cards, empty) {
    const wildSel = (c) => R.ING[c.id] && R.ING[c.id].wild
      ? `<div class="wildpick" hidden>as <select data-wild="${c.uid}"><option value="">pick</option>${G.attributes.map((a) => `<option value="${a.id}">${a.name}</option>`).join("")}</select></div>` : "";
    return `<div class="serve__group"><div class="serve__label">${label}</div><div class="serve__hand">${cards.length
      ? sortHand(cards).map((c) => `<div class="pick" data-uid="${c.uid}">${R.card(c)}${wildSel(c)}</div>`).join("")
      : `<div class="hand__empty">${empty}</div>`}</div></div>`;
  }
  function promptServe({ hand, card, allowForce, who, tag }) {
    const cust = R.CUST[card.id];
    return U.openModal({
      title: `Serve ${esc(cust.name)}`, wide: true, who, tag,
      html: `<div class="serve">${R.card(card)}<div>
        <div class="modal__text" style="margin:0">Pick cards from your hand to make the dish.</div>
        <div class="serve__scroll">${serveGroup("Ingredients", hand.filter(isIng), "No ingredient cards in hand.")}${serveGroup("Modifiers", hand.filter(isMod), "No modifiers in hand.")}</div>
        <div class="serve__counts" data-counts></div><div class="serve__totals" data-totals></div><div class="checks" data-checks></div><div class="modal__note" data-reward></div>
      </div></div>`,
      buttons: [{ label: "Not now", value: null, kind: "ghost" }, ...(allowForce ? [{ label: "Serve anyway", value: "__force", kind: "ghost", key: "force" }] : []), { label: "Serve dish", value: "__ok", kind: "green", key: "ok" }],
      onMount(root, close) {
        const sel = new Set(), wild = {};
        const ok = root.querySelector('[data-key="ok"]'), force = root.querySelector('[data-key="force"]');
        const upd = () => {
          const dish = hand.filter((c) => sel.has(c.uid));
          const ev = evaluate(cust, dish, wild);
          root.querySelector("[data-counts]").innerHTML = `<span><b>${ev.ingCount}</b> ${plural(ev.ingCount, "ingredient")}</span><span><b>${ev.modCount}</b> ${plural(ev.modCount, "modifier")}</span>`;
          root.querySelector("[data-totals]").innerHTML = G.attributes.map((a) => `<div class="serve__tot">${A.attr(a.id)}<b>${R.fmt(ev.totals[a.id])}</b><small>${a.name}</small></div>`).join("");
          root.querySelector("[data-checks]").innerHTML = dish.length ? ev.checks.map((c) => `<div class="check${c.ok ? " ok" : ""}"><i>${c.ok ? "✓" : "✕"}</i>${esc(c.text)}</div>`).join("") : `<div class="modal__note">Nothing picked yet.</div>`;
          const rw = rewardFor(cust, dish);
          root.querySelector("[data-reward]").textContent = dish.length ? `Worth ${rw.bucks} victory ${plural(rw.bucks, "buck")}${rw.notes.length ? " (" + rw.notes.join(", ") + ")" : ""}${cust.bonusText && cust.effect ? ". " + cust.bonusText : ""}` : "";
          ok.disabled = !ev.ok; if (force) force.disabled = !ev.ingCount || ev.ok;
        };
        $$(".pick", root).forEach((el) => {
          el.addEventListener("click", (e) => {
            if (e.target.closest("select")) return;
            const u = +el.dataset.uid;
            sel.has(u) ? sel.delete(u) : sel.add(u);
            el.classList.toggle("sel", sel.has(u));
            const wp = el.querySelector(".wildpick"); if (wp) wp.hidden = !sel.has(u);
            upd();
          });
        });
        $$("[data-wild]", root).forEach((s) => (s.onchange = () => { wild[s.dataset.wild] = s.value; upd(); }));
        ok.onclick = () => close({ uids: [...sel], wild });
        if (force) force.onclick = () => close({ uids: [...sel], wild, forced: true });
        upd();
      }
    });
  }
  function promptTrade({ mine, theirs, partnerName, who, tag }) {
    return U.openModal({
      title: `Trade with ${esc(partnerName)}`, wide: true, who, tag, text: "Pick what each of you gives.",
      html: [[mine, "You give"], [theirs, `${esc(partnerName)} gives`]].map(([cards, label]) => `<div class="setup__label">${label}</div><div class="modal__cards">${cards.map((c) => `<div class="pick" data-uid="${c.uid}">${R.card(c)}</div>`).join("") || '<div class="hand__empty">Nothing in hand.</div>'}</div>`).join(""),
      buttons: [{ label: "Cancel", value: null, kind: "ghost" }, { label: "Swap cards", value: "__ok", kind: "green", key: "ok" }],
      onMount(root, close) {
        const sel = new Set(); const ok = root.querySelector('[data-key="ok"]');
        const upd = () => (ok.disabled = !sel.size);
        $$(".pick", root).forEach((el) => (el.onclick = () => { const u = +el.dataset.uid; sel.has(u) ? sel.delete(u) : sel.add(u); el.classList.toggle("sel"); upd(); }));
        ok.onclick = () => close([...sel]); upd();
      }
    });
  }

  /* ================= actions ================= */
  // turn: only the current player. owner: only for your own hand. sandbox: local or host tools.
  const ACTIONS = {
    roll:     { turn: true, phase: ["pre"], fn: async () => rollDice() },
    select:   { turn: true, fn: async ({ a }) => { S.selectedAvatar = a; } },
    move:     { turn: true, phase: ["move"], fn: async ({ i }) => moveTo(i) },
    skipExtra:{ turn: true, phase: ["move"], fn: async () => skipExtra() },
    resolve:  { turn: true, phase: ["resolve"], fn: ({ k }) => resolve(k) },
    endTurn:  { turn: true, phase: ["trade"], fn: () => endTurn() },
    trade:    { turn: true, phase: ["trade"], fn: () => trade() },
    swap:     { turn: true, phase: ["pre"], fn: () => marketSwap() },
    use:      { turn: true, fn: ({ uid }) => useCard(P(), uid) },
    investor: { turn: true, fn: () => investorShield(P()) },
    vendor:   { turn: true, fn: () => vendorLock(P()) },
    discardSel: { owner: true, fn: async ({ pid, uids }) => { const v = byId(pid), names = []; uids.forEach((u) => { const c = takeFromHand(v, u); if (c) { names.push(nm(c)); discard(c); } }); if (names.length) log(`${v.name} discarded ${names.join(", ")}.`, v); } },
    giveSel:  { sandbox: true, fn: async ({ pid, uids, to }) => { const v = byId(pid), t = byId(to), names = []; uids.forEach((u) => { const c = takeFromHand(v, u); if (c) { names.push(nm(c)); t.hand.push(c); } }); log(`${v.name} gave ${names.join(", ")} to ${t.name}.`, v); } },
    drawIng:  { sandbox: true, fn: ({ pid }) => drawIngredient(byId(pid), 1) },
    drawQt:   { sandbox: true, fn: ({ pid }) => drawQuick(byId(pid)) },
    bucks:    { sandbox: true, fn: async ({ pid, n }) => { const p = byId(pid); addBucks(p, n, `${p.name} ${n > 0 ? "gained" : "lost"} 1 victory buck (manual).`); } }
  };
  function hostCovers() { return MODE === "host" && S && P() && P().id !== ME && isOffline(P().id); }
  function myTurn() { return S && S.phase !== "over" && (!online() || P().id === ME || hostCovers()); }
  // the timer and pending prompts don't count as a change worth undoing
  const sameState = (a, b) => JSON.stringify(Object.assign({}, a, { timerLeft: 0, timeUp: false, timerPaused: false, waiting: [] })) ===
    JSON.stringify(Object.assign({}, b, { timerLeft: 0, timeUp: false, timerPaused: false, waiting: [] }));
  async function act(fn) {
    if (busy || !S) { if (MODE === "host") return false; return; }
    busy = true;
    const before = MODE !== "client" ? JSON.stringify(S) : null;
    try { await fn(); } catch (err) { console.error(err); toast("Something went wrong. Try Undo."); }
    if (before && S && !sameState(JSON.parse(before), S)) {
      undoStack.push({ json: before, n: JSON.parse(before).logN || 0 });
      if (undoStack.length > 80) undoStack.shift();
    }
    busy = false; save(); render(); maybeWinner();
    return true;
  }
  function applyUndo() {
    const keep = { len: S.timerLength, left: S.timerLeft, paused: S.timerPaused, up: S.timeUp, turn: S.turn };
    S = JSON.parse(undoStack.pop().json); selected.clear(); chefUse = null;
    S.timerLength = keep.len; S.timerPaused = keep.paused;
    if (S.turn === keep.turn) { S.timerLeft = keep.left; S.timeUp = keep.up; } else { S.timerLeft = keep.len || 0; S.timeUp = false; }
    if (!S.winner) winnerShownHere = false;
    save(); render();
  }
  /* online undo: anyone can ask, every other player has to agree */
  let undoVote = false;
  async function requestUndo(pid) {
    const asker = byId(pid); if (!asker) return;
    if (busy || undoVote) return toastTo(asker, "Wait until the current action finishes.");
    if (!undoStack.length) return toastTo(asker, "Nothing to undo.");
    const lines = S.log.filter((l) => l.n > undoStack[undoStack.length - 1].n).map((l) => l.msg);
    busy = true; undoVote = true; render();
    notice("Undo requested", `${asker.name} wants to undo the last action. Everyone has to agree.`, null, asker);
    const voters = S.players.filter((x) => x !== asker);
    const list = lines.length ? `<ul class="undolist">${lines.slice(-6).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : `<p class="modal__note">The last action didn't add anything to the log.</p>`;
    let votes = [];
    try {
      votes = await Promise.all(voters.map((x) => ask(x.id, "choose", {
        title: "Undo the last action?", text: `${esc(asker.name)} wants to take this back. It only goes through if everyone agrees.`, html: list,
        buttons: [{ label: "Keep it", value: false, kind: "ghost" }, { label: "Undo it", value: true, kind: "green" }], waitLabel: "voting on an undo"
      })));
    } finally { busy = false; undoVote = false; }
    const no = voters.filter((x, i) => votes[i] !== true);
    if (no.length) {
      log(`${no.map((x) => x.name).join(" and ")} said no to undoing, so nothing changed.`, no[0]);
      notice("Undo declined", `${no.map((x) => x.name).join(" and ")} said no.`, null, no[0]);
      save(); render(); return;
    }
    applyUndo();
    log(`Everyone agreed, so ${asker.name} undid the last action.`, asker);
    notice("Undone", `Everyone agreed to undo the last action.`, null, asker);
    render(); flushSync();
  }
  function permitted(a, args, pid) {
    const spec = ACTIONS[a]; if (!spec || !S) return false;
    if (spec.phase && !spec.phase.includes(S.phase)) return false;
    if (S.phase === "over" && a !== "discardSel") return false;
    if (!online()) return true;
    const turnPid = P().id;
    if (spec.turn && pid !== turnPid && !(pid === ME && MODE === "host" && isOffline(turnPid))) return false;
    if (spec.owner && args.pid !== pid) return false;
    if (spec.sandbox && !(MODE === "host" && pid === ME)) return false;
    return true;
  }
  function request(a, args = {}) {
    if (MODE === "client") { NET.send({ t: "act", a, args }); return; }
    const pid = MODE === "host" ? ME : null;
    if (!permitted(a, args, pid)) return;
    if (a === "select") { ACTIONS.select.fn(args); render(); return; }
    act(() => ACTIONS[a].fn(args));
  }
  function hostRunAct(pid, a, args) {
    if (!permitted(a, args, pid)) return NET.sendTo(byId(pid).client, { t: "toast", msg: busy ? "Hold on, something is still resolving." : "You can't do that right now." });
    if (a === "select") { ACTIONS.select.fn(args); render(); return; }
    if (busy) return NET.sendTo(byId(pid).client, { t: "toast", msg: "Hold on, something is still resolving." });
    act(() => ACTIONS[a].fn(args));
  }

  /* ================= rendering ================= */
  function render() {
    if (!S) return;
    renderBoard(); renderTurn(); renderHand(); renderPlayers(); renderLog(); renderTimer();
    if (MODE === "host") syncSoon();
  }
  function slotCard(cls, html) { const el = $(`.${cls} .slot__card`); if (el) el.innerHTML = html; }
  function renderBoard() {
    const wrap = $("#boardWrap");
    if (!boardBuilt) { wrap.innerHTML = R.boardHTML("play"); boardBuilt = true; }
    const canMove = myTurn() && S.phase === "move";
    const r = canMove ? reach() : {};
    const chefTiles = new Set(S.phase === "over" ? [] : P().avatars);
    wrap.style.setProperty("--turn-color", P().color);
    $$(".tile", wrap).forEach((t) => {
      const i = +t.dataset.i;
      t.classList.toggle("reach", r[i] != null);
      t.classList.toggle("extra", !!(r[i] && r[i].extra));
      if (r[i]) t.dataset.steps = r[i].extra ? `+1` : r[i].s; else delete t.dataset.steps;
      const tb = R.tableOf(G.board[i]);
      const here = !!(S.customer && tb && S.customer.table === tb);
      t.classList.toggle("has-customer", here);
      const guest = t.querySelector(".tile__guest");
      if (guest) { const want = here ? S.customer.card.id : ""; if (guest.dataset.who !== want) { guest.dataset.who = want; guest.innerHTML = here ? A.customer(want) : ""; } }
      t.classList.toggle("landed", S.phase === "resolve" && S.pending.some((x) => x.tile === i));
      t.classList.toggle("locked", isKitchen(i) && !!P().kitchenLocked);
      t.classList.toggle("here", chefTiles.has(i));
      t.querySelector(".tile__tokens").innerHTML = "";
    });
    S.players.forEach((p, pi) => p.avatars.forEach((pos, ai) => {
      const tile = $(`.tile[data-i="${pos}"] .tile__tokens`, wrap);
      const active = pi === S.turn && S.phase !== "over";
      const sel = active && canMove && S.selectedAvatar === ai;
      const html = `<button class="token${active ? " active" : ""}${active && canMove ? " mine" : ""}${sel ? " selected" : ""}" data-p="${pi}" data-a="${ai}" title="${esc(p.name)} chef ${ai + 1}" style="--glow:${p.color}">${A.token(p.color, p.dark, ai + 1)}</button>`;
      active ? tile.insertAdjacentHTML("beforeend", html) : tile.insertAdjacentHTML("afterbegin", html);
    }));
    const cnt = (n) => `<span class="deck-count">${n}</span>`;
    const topOf = (arr) => (arr.length ? R.card(arr[arr.length - 1]) : "");
    slotCard("slot--ingredient", (S.decks.ingredient.length ? R.backCard("ingredient") : "") + cnt(S.decks.ingredient.length));
    slotCard("slot--quick", (S.decks.quick.length ? R.backCard("quick") : "") + cnt(S.decks.quick.length));
    slotCard("slot--quick-discard", topOf(S.decks.quickDiscard) + (S.decks.quickDiscard.length ? cnt(S.decks.quickDiscard.length) : ""));
    slotCard("slot--customer", (S.decks.customer.length ? R.backCard("customer") : "") + cnt(S.decks.customer.length));
    slotCard("slot--customer-discard", topOf(S.decks.customerDiscard) + (S.decks.customerDiscard.length ? cnt(S.decks.customerDiscard.length) : ""));
    slotCard("slot--modifier", (supplyLeft() ? R.backCard("modifier") : "") + cnt(supplyLeft()));
    slotCard("slot--active-customer", S.customer ? R.card(S.customer.card) : "");
    const banner = $(".spot__banner", wrap);
    if (banner) banner.innerHTML = S.customer ? `${S.customer.roll ? R.pips(S.customer.roll) : ""}<span>Seated at Table ${S.customer.table}</span>` : "";
    $$(".slot--market", wrap).forEach((el, k) => {
      el.querySelector(".slot__card").innerHTML = S.market[k] ? R.card(S.market[k]) : "";
      const L = S.marketLock && S.marketLock.slot === k ? byId(S.marketLock.by) : null;
      el.classList.toggle("locked", !!L);
      let tag = el.querySelector(".lock-tag");
      if (L && !tag) { tag = document.createElement("span"); tag.className = "lock-tag"; el.querySelector(".slot__card").appendChild(tag); }
      if (L) { tag = el.querySelector(".lock-tag") || tag; tag.textContent = `Locked by ${L.name}`; tag.style.setProperty("--c", L.color); }
    });
  }
  $("#boardWrap").addEventListener("click", (e) => {
    if (!S || !myTurn()) { if (S && online() && e.target.closest(".tile.reach, .token")) toast(`It's ${P().name}'s turn.`); return; }
    const tok = e.target.closest(".token");
    if (tok && S.phase === "move" && +tok.dataset.p === S.turn) { request("select", { a: +tok.dataset.a }); return; }
    const tile = e.target.closest(".tile.reach");
    if (tile) request("move", { i: +tile.dataset.i });
  });

  function dieHTML(n, cls = "") {
    const spots = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }[n] || [];
    return `<div class="die ${n ? "" : "die--blank"} ${cls}">${Array.from({ length: 9 }, (_, k) => `<i class="${spots.includes(k + 1) ? "on" : ""}"></i>`).join("")}</div>`;
  }
  function renderTurn() {
    if (!S) return;
    const p = P(), el = $("#turnPanel");
    el.style.setProperty("--pc", p.color); el.style.setProperty("--pc-dark", p.dark);
    const mine = myTurn();
    const phaseText = { pre: "Before the roll", move: "Moving chefs", resolve: "Triggering tiles", trade: "Trade, then end the turn", over: "Game over" }[S.phase];
    let actions = "", hint = "";
    if (S.phase === "over") {
      const w = byId(S.winner);
      actions = MODE !== "client" ? `<button class="btn btn--big" data-ui="newgame">${online() ? "Back to the room" : "New game"}</button>` : "";
      hint = `${esc(w.name)} wins with ${w.bucks} victory bucks.`;
    } else if (!mine) {
      hint = online() ? `It's ${esc(p.name)}'s turn. You can still look at your hand and the board.` : "";
    } else if (S.phase === "pre") {
      actions = `<button class="btn btn--big" data-do="roll">Roll dice</button><button class="btn btn--ghost" data-do="swap">Market swap (${G.marketSwapCost} for 1)</button>`;
      hint = `Optional first. Discard ${G.marketSwapCost} ingredients to take 1 from the market. Then roll.`;
    } else if (S.phase === "move") {
      actions = [0, 1].map((a) => `<button class="btn btn--small ${S.selectedAvatar === a ? "" : "btn--ghost"}" data-do="select" data-a="${a}">Chef ${a + 1}${S.dist && S.dist[a] ? " (moved)" : ""}</button>`).join("") +
        (S.bonus && !S.movesLeft ? `<button class="btn btn--small btn--blue" data-do="skipExtra">Skip extra tile</button>` : "");
      hint = S.movesLeft ? "Pick a chef, then click a blue tile. Split moves between both chefs, but use all of them." : "";
      if (S.bonus) hint += ` Sous Chef: a dashed tile marked +1 uses your free extra tile. ${S.movesLeft ? "It's optional." : "Use it or skip it."}`;
      if (p.kitchenLocked) hint += " Kitchens are locked for you until a chef passes Start.";
    } else if (S.phase === "resolve") {
      actions = `<div class="pending">${S.pending.map((x, k) => `<button class="btn" data-do="resolve" data-k="${k}">Trigger chef ${x.ai + 1}: ${esc(tileLabel(x.tile))}</button>`).join("")}</div>`;
      hint = S.pending.length > 1 ? "You pick the order the tiles trigger." : "";
    } else if (S.phase === "trade") {
      actions = `<button class="btn btn--ghost" data-do="trade">Trade</button><button class="btn btn--green btn--big" data-do="endTurn">End turn</button>`;
      if (p.chef === "chaotic") hint = "The Chaotic can discard 1 ingredient to draw a quick-time card when the turn ends.";
    }
    if (mine && S.phase !== "over") {
      const extra = [];
      if (p.chef === "investor" && !p.shield) extra.push(`<button class="btn btn--small btn--ghost" data-do="investor">Investor: discard ${G.investorCost} for a shield</button>`);
      if (p.chef === "vendor" && p.power) extra.push(`<button class="btn btn--small btn--ghost" data-do="vendor">Vendor power: lock a market slot</button>`);
      if (extra.length) actions += `<div class="turn__powers">${extra.join("")}</div>`;
    }
    if (S.timeUp && S.phase !== "over") hint = `<b>Time's up!</b> Wrap up and end the turn. ` + hint;
    const waiting = (S.waiting || []).map((w) => {
      const x = byId(w.pid); if (!x) return "";
      return `<div class="waitrow" style="--c:${x.color}"><span class="pl__dot"></span>Waiting for ${esc(x.name)} (${esc(w.label)})${MODE === "host" ? `<button class="btn btn--small btn--ghost" data-ui="decide" data-q="${w.id}">Decide for them</button>` : ""}</div>`;
    }).join("");
    el.innerHTML = `<h3><span>Turn · Round ${S.round}</span><span style="opacity:.6">${S.order === 1 ? "Order as listed" : "Order reversed"}</span></h3>
      <div class="turn__who"><div class="turn__chip">${A.token(p.color, p.dark, "")}</div><div><div class="turn__name">${esc(p.name)}${online() && p.id === ME ? " (you)" : ""}</div><div class="turn__phase">${phaseText}</div></div></div>
      <div class="turn__row"><div class="dice">${dieHTML(S.dice ? S.dice[0] : 0, rollingAnim ? "rolling" : "")}${dieHTML(S.dice ? S.dice[1] : 0, rollingAnim ? "rolling" : "")}</div>
        ${S.phase === "move" ? `<div class="moves"><b>${S.movesLeft}</b> ${plural(S.movesLeft, "move")} left${S.bonus ? " +1" : ""}</div>` : S.dice ? `<div class="moves">Rolled <b>${S.dice[0] + S.dice[1]}</b></div>` : ""}</div>
      <div class="turn__actions">${actions}</div>${hint ? `<div class="turn__hint">${hint}</div>` : ""}${waiting ? `<div class="waiting">${waiting}</div>` : ""}`;
    rollingAnim = false;
  }

  function viewer() {
    if (handView == null || handView >= S.players.length) handView = online() ? Math.max(0, S.players.findIndex((x) => x.id === ME)) : S.turn;
    return S.players[handView];
  }
  const ownsView = () => !online() || viewer().id === ME;
  function renderHand() {
    const v = viewer(), el = $("#handPanel"); if (!v) return;
    const t = {}; G.attributes.forEach((a) => (t[a.id] = 0));
    v.hand.forEach((c) => { if (c.kind === "ingredient") Object.entries(R.ING[c.id].stats || {}).forEach(([k, n]) => (t[k] += n)); if (c.kind === "modifier") t[c.attr] += c.sign; });
    const wild = v.hand.filter((c) => c.kind === "ingredient" && R.ING[c.id].wild).length;
    const tots = G.attributes.filter((a) => t[a.id]).map((a) => `<span class="tot">${A.attr(a.id)}${R.fmt(t[a.id])}</span>`).join("") + (wild ? `<span class="tot">${A.wild()}+${wild * 2} any</span>` : "");
    [...selected].forEach((u) => { if (!v.hand.some((c) => c.uid === u)) selected.delete(u); });
    const yourTurn = myTurn() && P() === v;
    const mine = ownsView();
    const pickHTML = (c) => `<div class="pick${selected.has(c.uid) ? " sel" : ""}${yourTurn && usable(c) ? " usable" : ""}${mine ? "" : " look"}" data-uid="${c.uid}"${yourTurn && usable(c) ? ' title="Click, then press Use"' : ""}>${R.card(c)}${yourTurn && usable(c) && selected.has(c.uid) ? `<button class="usebtn" type="button" data-use="${c.uid}">Use</button>` : ""}</div>`;
    const group = (label, count, inner) => `<div class="hand__group"><div class="hand__label">${label} <span>${count}</span></div>${inner}</div>`;
    const ings = ingsOf(v), mods = modsOf(v);
    const selCards = [...selected].map((u) => v.hand.find((c) => c.uid === u)).filter(Boolean);
    const others = S.players.filter((x) => x !== v);
    const tabs = `<span class="hand__tabs">${S.players.map((x, i) => `<button class="tab${x === v ? " on" : ""}" style="--c:${x.color}" data-view="${i}">${esc(x.name)}</button>`).join("")}</span>`;
    const sandbox = MODE === "local";
    el.innerHTML = `<h3><span>${online() && v.id === ME ? "Your hand" : `${esc(v.name)}'s hand`}</span>${tabs}</h3>
      ${tots ? `<div class="hand__totals">${tots}</div>` : ""}
      ${yourTurn && v.hand.some(usable) ? `<div class="hand__hint">Click a card with a Use tag, then press Use.</div>` : ""}
      ${mine ? "" : `<div class="hand__look">You're looking at ${esc(v.name)}'s hand. Only ${esc(v.name)} can play these.</div>`}
      <div class="hand__scroll">
        ${group("Ingredients", ings.length, `<div class="hand__cards">${ings.length ? sortHand(ings).map(pickHTML).join("") : `<div class="hand__empty">No ingredients yet. Land on ingredient tiles or the market.</div>`}</div>`)}
        ${group("Modifiers", mods.length, `<div class="hand__cards">${mods.length ? sortHand(mods).map(pickHTML).join("") : `<div class="hand__empty">No modifiers yet. Land on a kitchen.</div>`}</div>`)}
        ${v.play.length ? group("Play area", v.play.length, `<div class="hand__cards hand__cards--play">${v.play.map((c) => `<div class="playcard">${R.card(c)}</div>`).join("")}</div>`) : ""}
      </div>
      <div class="hand__tools"${mine ? "" : " hidden"}>
        <button class="btn btn--small btn--ghost" data-ui="discardSel" ${selected.size ? "" : "disabled"}>Discard picked</button>
        ${sandbox ? `<button class="btn btn--small btn--ghost" data-ui="giveSel" ${selected.size && others.length ? "" : "disabled"}>Give picked to</button>
        <select data-give>${others.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>
        <button class="btn btn--small btn--ghost" data-ui="drawIng">Draw ingredient</button>
        <button class="btn btn--small btn--ghost" data-ui="drawQt">Draw quick-time</button>` : ""}
      </div>`;
  }
  const offline = new Set();
  function isOffline(pid) { return offline.has(pid); }
  function chefCanUse(p) {
    if (p !== P() || !myTurn() || S.phase === "over") return false;
    return (p.chef === "vendor" && p.power) || (p.chef === "investor" && !p.shield);
  }
  function renderPlayers() {
    const el = $("#playersPanel");
    el.innerHTML = `<h3><span>Chefs</span><span style="opacity:.6">First to ${G.winBucks} wins</span></h3><div class="plist">${S.players.map((p, i) => {
      const extra = [];
      if (hasPower(p)) extra.push(`<span class="badge ${p.power ? "badge--on" : ""}">Power ${p.power ? "ready" : "used"}</span>`);
      if (p.shield) extra.push(`<span class="badge badge--on">Shield up</span>`);
      if (p.kitchenLocked) extra.push(`<span class="badge">Kitchen used</span>`);
      if (online() && isOffline(p.id)) extra.push(`<span class="badge badge--off">Offline</span>`);
      if (p.served.length) extra.push(`<span class="badge">Served ${p.served.length}</span>`);
      const canPeek = p.chef === "critic" && (!online() || p.id === ME);
      return `<div class="pl${i === S.turn ? " active" : ""}" style="--c:${p.color}">
        <div class="pl__chef${chefCanUse(p) ? " usable" : ""}" data-p="${p.id}"${chefCanUse(p) ? ' title="Click, then press Use"' : ""}>${R.chefCard(p.chef)}${chefCanUse(p) && chefUse === p.id ? `<button class="usebtn usebtn--chef" type="button" data-usechef="${p.id}">Use</button>` : ""}</div>
        <div><div class="pl__name"><span class="pl__dot"></span>${esc(p.name)}${online() && p.id === ME ? " (you)" : ""}</div>
          <div class="pl__meta">${esc(chefOf(p).name)} · ${ingsOf(p).length} ingr · ${modsOf(p).length} mod</div>
          ${extra.length ? `<div class="pl__badges">${extra.join("")}</div>` : ""}
          ${p.play.length ? `<div class="pl__play">${p.play.map((c) => `<div class="mini">${R.card(c)}</div>`).join("")}</div>` : ""}
          ${canPeek ? `<button class="btn btn--small btn--ghost" style="margin-top:5px" data-ui="peek">Peek next customer</button>` : ""}
          <div class="bar"><i style="width:${Math.min(100, (p.bucks / G.winBucks) * 100)}%"></i></div>
        </div>
        <div class="bucks"><div class="bucks__num">${A.buck()}${p.bucks}</div>${MODE !== "client" ? `<div class="bucks__ctl"><button data-ui="bucks" data-p="${p.id}" data-n="-1" title="Remove a victory buck">−</button><button data-ui="bucks" data-p="${p.id}" data-n="1" title="Add a victory buck">+</button></div>` : ""}</div>
      </div>`;
    }).join("")}</div>`;
  }
  function renderLog() {
    const el = $("#logPanel");
    const items = S.log.slice(-80).map((l) => {
      const p = l.pid && byId(l.pid);
      return `<div class="log__item${p ? "" : " sys"}">${p ? `<span class="pl__dot" style="--c:${p.color}"></span>` : ""}<span>${esc(l.msg)}</span></div>`;
    }).reverse().join("");
    el.innerHTML = `<h3>Game log</h3><div class="log__list">${items}</div>`;
  }

  /* side panel clicks. Clicking a card with a special effect shows a Use button on it. */
  document.addEventListener("click", (e) => {
    if (!S || $("#game").hidden) return;
    const tab = e.target.closest("[data-view]");
    if (tab) { handView = +tab.dataset.view; selected.clear(); renderHand(); return; }
    const ub = e.target.closest("[data-use]");
    if (ub) {
      const u = +ub.dataset.use; selected.delete(u); renderHand();
      if (busy && MODE !== "client") toast("Finish the pop-up first.");
      else request("use", { uid: u });
      return;
    }
    const uc = e.target.closest("[data-usechef]");
    if (uc) {
      const p = byId(uc.dataset.usechef); chefUse = null; renderPlayers();
      if (!p || !chefCanUse(p)) return;
      if (busy && MODE !== "client") { toast("Finish the pop-up first."); return; }
      request(p.chef === "vendor" ? "vendor" : "investor");
      return;
    }
    const pk = e.target.closest("#handPanel .pick");
    if (pk) {
      if (!ownsView()) return;
      const u = +pk.dataset.uid;
      selected.has(u) ? selected.delete(u) : selected.add(u); renderHand(); return;
    }
    const chefCard = e.target.closest("#playersPanel .pl__chef");
    if (chefCard) {
      const p = byId(chefCard.dataset.p);
      if (p && chefCanUse(p)) { chefUse = chefUse === p.id ? null : p.id; renderPlayers(); }
      return;
    }
    const ui = e.target.closest("[data-ui]");
    if (ui && !ui.disabled) {
      const v = viewer();
      switch (ui.dataset.ui) {
        case "use": { const u = [...selected][0]; selected.clear(); request("use", { uid: u }); break; }
        case "discardSel": { const uids = [...selected]; selected.clear(); request("discardSel", { pid: v.id, uids }); break; }
        case "giveSel": { const uids = [...selected]; selected.clear(); request("giveSel", { pid: v.id, uids, to: $("[data-give]").value }); break; }
        case "drawIng": request("drawIng", { pid: v.id }); break;
        case "drawQt": request("drawQt", { pid: v.id }); break;
        case "bucks": request("bucks", { pid: ui.dataset.p, n: +ui.dataset.n }); break;
        case "peek": {
          const top = S.decks.customer[S.decks.customer.length - 1];
          U.choose({ title: "The Food Critic peeks", text: top ? "This is the next customer to be placed." : "The customer deck is empty.", html: top ? cardBox(top, 200) : "", buttons: [{ label: "OK", value: true }] });
          break;
        }
        case "decide": decideFor(ui.dataset.q); break;
        case "newgame": online() ? backToRoom() : showLocalSetup(); break;
      }
      return;
    }
    const b = e.target.closest("[data-do]");
    if (!b || b.disabled) return;
    if (busy && MODE !== "client") { toast(document.body.classList.contains("peeking") ? "Click Back to pop-up to finish it first." : "Finish the pop-up first."); return; }
    const args = {};
    if (b.dataset.a != null) args.a = +b.dataset.a;
    if (b.dataset.k != null) args.k = +b.dataset.k;
    request(b.dataset.do, args);
  });

  /* ================= winner ================= */
  async function maybeWinner() {
    if (!S || !S.winner || winnerShownHere) return;
    winnerShownHere = true;
    const w = byId(S.winner);
    const again = await U.openModal({
      html: `<div class="winner"><div style="width:120px;margin:0 auto 10px">${A.token(w.color, w.dark, "")}</div><div class="winner__big">${esc(w.name)} wins!</div><p class="modal__text" style="margin-top:10px">${w.bucks} victory bucks, ${w.served.length} ${plural(w.served.length, "customer")} served, as ${esc(chefOf(w).name)}.</p></div>`,
      buttons: [{ label: "Look at the board", value: false, kind: "ghost" }, ...(MODE !== "client" ? [{ label: online() ? "Back to the room" : "New game", value: true }] : [])]
    });
    if (again) online() ? backToRoom() : showLocalSetup();
  }

  /* ================= turn timer ================= */
  const TIMER_OPTS = [0, 60, 120, 180, 240, 300];
  const timerLabel = (v) => (v ? `${v / 60} min per turn` : "Off");
  const clock = (sec) => { const t = Math.ceil(sec); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
  function renderTimer() {
    const box = $("#tbTimer"); if (!box) return;
    const len = (S && S.timerLength) || 0, left = S ? Math.max(0, S.timerLeft || 0) : 0;
    const sel = $("#timerLen");
    if (!sel.options.length) sel.innerHTML = TIMER_OPTS.map((v) => `<option value="${v}">${v ? `${v / 60} min` : "Off"}</option>`).join("");
    if (document.activeElement !== sel) sel.value = String(len);
    sel.disabled = MODE === "client";
    $("#timerTime").textContent = !S ? "Off" : len ? (S.timeUp ? "Time's up" : clock(left)) : "Off";
    $("#timerPause").hidden = !len || !S || S.phase === "over" || MODE === "client";
    $("#timerPause").textContent = S && S.timerPaused ? "▶" : "II";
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
    if (!S || $("#game").hidden || !S.timerLength || S.timerPaused || S.timeUp || S.phase === "over") return;
    S.timerLeft = Math.max(0, (S.timerLeft || 0) - dt);
    if (S.timerLeft === 0 && MODE !== "client") {
      S.timeUp = true; save(); beep();
      toast(`Time's up, ${P().name}! Wrap up and end the turn.`);
      if (MODE === "host") { NET.sendTo(P().client, { t: "beep" }); flushSync(); }
      renderTurn();
    }
    renderTimer();
    if (++tickCount % 20 === 0) { save(); if (MODE === "host") syncSoon(); }
  }, 250);
  $("#timerPause").onclick = () => { if (!S || !S.timerLength || MODE === "client") return; S.timerPaused = !S.timerPaused; save(); renderTimer(); if (MODE === "host") flushSync(); toast(S.timerPaused ? "Timer paused." : "Timer running."); };
  $("#timerLen").onchange = (e) => {
    if (!S || MODE === "client") return;
    const v = +e.target.value;
    S.timerLength = v; S.timerLeft = v; S.timeUp = false; S.timerPaused = false;
    save(); renderTimer(); renderTurn(); if (MODE === "host") flushSync();
    toast(v ? `Turn timer set to ${v / 60} min. This turn starts over.` : "Turn timer off.");
  };

  /* ================= screens ================= */
  const screens = ["menu", "setup", "lobby", "room", "game"];
  function show(name) {
    screens.forEach((s) => { const el = $("#" + s); if (el) el.hidden = s !== name; });
    document.body.dataset.screen = name;
    $("#btnUndo").hidden = name !== "game";
    $("#btnUndo").title = online() ? "Ask everyone to undo the last action" : "Undo the last action";
    $("#tbTimer").hidden = name !== "game";
  }

  /* ----- main menu ----- */
  function showMenu() {
    if (online()) leaveOnline();
    if (stopRooms) { stopRooms(); stopRooms = null; }
    const saved = loadSave();
    const hasSave = !!(S && MODE === "local" && S.phase !== "over") || !!(saved && saved.version === 3 && saved.phase !== "over");
    $("#menu").innerHTML = `<div class="menu__box">
      <div class="menu__logo">${esc(G.title)}</div><div class="menu__sub">${esc(G.subtitle)}</div>
      <div class="menu__cast">${["salt", "mushrooms", "imitationcrab", "jalapeno", "meteorite"].map((id) => `<i>${A.ingredient(id)}</i>`).join("")}</div>
      <div class="menu__options">
        <button class="menu__btn" data-m="local"><b>Local Play</b><span>Pass and play on one screen</span></button>
        <button class="menu__btn menu__btn--blue" data-m="online"><b>Online Play</b><span>Create or join a room from different devices</span></button>
        ${hasSave ? `<button class="menu__btn menu__btn--ghost" data-m="continue"><b>Continue local game</b><span>Pick up where you left off</span></button>` : ""}
        <a class="menu__btn menu__btn--paper" href="original/index.html"><b>Original Version for INFO280 Submission</b><span>Click here if you're Mara or a TA!</span></a>
      </div>
      <div class="menu__links"><a href="catalogue.html">Card Catalogue</a><a href="patchnotes.html">Patch Notes</a><a href="rulebook.pdf" target="_blank" rel="noopener">Rulebook</a></div>
    </div>`;
    show("menu");
  }
  $("#menu").addEventListener("click", (e) => {
    const b = e.target.closest("[data-m]"); if (!b) return;
    if (b.dataset.m === "local") showLocalSetup();
    if (b.dataset.m === "online") { if (location.protocol === "file:") toast("Online play needs the hosted site, not a file on your computer."); showLobby(); }
    if (b.dataset.m === "continue") {
      MODE = "local"; ME = null;
      if (!S || S.version !== 3) { const saved = loadSave(); if (saved) S = saved; }
      boardBuilt = false; winnerShownHere = false; handView = S.turn;
      show("game"); render(); maybeWinner();
    }
  });

  /* ----- chef lead picker with an info icon ----- */
  function chefSelect(attrs, value, takenBy = {}) {
    return `<div class="chefpick"><select ${attrs}>${G.chefLeads.map((ch) => `<option value="${ch.id}"${ch.id === value ? " selected" : ""}${takenBy[ch.id] ? " disabled" : ""}>${esc(ch.name)}${ch.power ? " ★" : ""}${takenBy[ch.id] ? ` (${esc(takenBy[ch.id])})` : ""}</option>`).join("")}</select>
      <span class="info" tabindex="0" aria-label="What this chef lead does">i<span class="info__tip"><b>${esc(R.CHEF[value].name)}</b>${R.CHEF[value].power ? `<em>Passive: Power</em>` : ""}${esc(R.CHEF[value].text)}</span></span></div>`;
  }

  /* ----- local setup ----- */
  let setupCfg = null;
  function showLocalSetup() {
    if (online()) leaveOnline();
    MODE = "local"; ME = null;
    const chefs = shuffle(G.chefLeads.map((c) => c.id));
    setupCfg = setupCfg || { count: 4, seats: G.players.map((p, i) => ({ name: p.name, chef: chefs[i] })), first: "random", order: 1, timer: 180 };
    drawSetup(); show("setup");
  }
  function drawSetup() {
    const c = setupCfg;
    const used = c.seats.slice(0, c.count).map((s) => s.chef);
    const dup = used.some((x, i) => used.indexOf(x) !== i);
    $("#setup").innerHTML = `<div class="setup__box">
      <div class="setup__head"><div><div class="setup__logo">${esc(G.title)}</div><div class="logo__sub" style="font-size:14px">Local play · pass and play on one screen</div></div>
        <button class="btn btn--ghost" data-s="menu">Back to menu</button></div>
      <div class="setup__label">How many chefs?</div>
      <div class="seg">${[2, 3, 4].map((n) => `<button class="${c.count === n ? "on" : ""}" data-s="count" data-n="${n}">${n}</button>`).join("")}</div>
      <div class="setup__label">Name your chefs and pick chef leads <span class="setup__hint">★ marks a Passive: Power</span></div>
      <div class="seats">${c.seats.slice(0, c.count).map((s, i) => `<div class="seat" style="--c:${G.players[i].color}">
        <input data-s="name" data-i="${i}" value="${esc(s.name)}" maxlength="16" aria-label="Player ${i + 1} name">
        ${chefSelect(`data-s="chef" data-i="${i}"`, s.chef)}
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
    const b = e.target.closest("[data-s]"); if (!b || b.tagName === "SELECT" || b.tagName === "INPUT") return;
    const c = setupCfg;
    if (b.dataset.s === "menu") showMenu();
    if (b.dataset.s === "count") { c.count = +b.dataset.n; if (c.first !== "random" && +c.first >= c.count) c.first = "random"; drawSetup(); }
    if (b.dataset.s === "deal") { const ch = shuffle(G.chefLeads.map((x) => x.id)); c.seats.forEach((s, i) => (s.chef = ch[i])); drawSetup(); }
    if (b.dataset.s === "start") {
      const used = c.seats.slice(0, c.count).map((s) => s.chef);
      if (used.some((x, i) => used.indexOf(x) !== i)) { toast("Each chef needs a different chef lead."); return; }
      MODE = "local"; ME = null;
      newGame({ seats: c.seats.slice(0, c.count), first: c.first === "random" ? rand(c.count) : +c.first, order: c.order, timer: c.timer });
      show("game"); render();
    }
  });
  $("#setup").addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.s === "name") {
      setupCfg.seats[+t.dataset.i].name = t.value;
      const o = $(`#setup [data-s="first"] option[value="${t.dataset.i}"]`); if (o) o.textContent = t.value || G.players[+t.dataset.i].name;
    }
  });
  $("#setup").addEventListener("change", (e) => {
    const t = e.target, c = setupCfg;
    if (t.dataset.s === "chef") { c.seats[+t.dataset.i].chef = t.value; drawSetup(); }
    if (t.dataset.s === "first") c.first = t.value;
    if (t.dataset.s === "order") c.order = +t.value;
    if (t.dataset.s === "timer") c.timer = +t.value;
  });

  /* ================= online: lobby ================= */
  let stopRooms = null, roomList = [];
  const profile = { name: (() => { try { return localStorage.getItem("cc.name") || ""; } catch (e) { return ""; } })() };
  function rememberName(n) { profile.name = n; try { localStorage.setItem("cc.name", n); } catch (e) { /* ignore */ } }
  function showLobby(msg) {
    MODE = "local"; ME = null;
    if (stopRooms) { stopRooms(); stopRooms = null; }
    show("lobby");
    drawLobby(msg);
    NET.watchRooms((list) => { roomList = list; drawRoomList(); })
      .then((stop) => { stopRooms = stop; const st = $("#lobbyStatus .status"); if (st) { st.className = "status status--ok"; st.textContent = "Connected"; } drawRoomList(); })
      .catch(() => { const st = $("#lobbyStatus"); if (st) st.innerHTML = `<span class="status status--bad">Couldn't reach an online relay. Check your internet and try again.</span>`; });
  }
  function drawLobby(msg) {
    $("#lobby").innerHTML = `<div class="setup__box lobby">
      <div class="setup__head"><div><div class="setup__logo">Online Play</div><div class="logo__sub" style="font-size:14px">Create a room or join one</div></div>
        <button class="btn btn--ghost" data-l="menu">Back to menu</button></div>
      <div id="lobbyStatus">${NET.connected ? `<span class="status status--ok">Connected</span>` : `<span class="status">Connecting…</span>`}${msg ? ` <span class="status status--bad">${esc(msg)}</span>` : ""}</div>
      <div class="lobby__grid">
        <form class="lobby__card" id="createForm" autocomplete="off">
          <h3>Create Room</h3>
          <label>Your name <input name="you" maxlength="16" required value="${esc(profile.name)}" placeholder="Chef name"></label>
          <label>Room name <input name="room" maxlength="24" required placeholder="Josh's kitchen"></label>
          <label>4 digit PIN <input name="pin" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required placeholder="1234"></label>
          <button class="btn btn--big btn--green" type="submit">Create room</button>
          <p class="lobby__note">Your device hosts the game, so keep this tab open while you play.</p>
        </form>
        <div class="lobby__card">
          <h3>Join Room</h3>
          <div class="rooms" id="roomList"></div>
          <p class="lobby__note">Rooms show up here a few seconds after someone creates them. Don't use a PIN you use anywhere else.</p>
        </div>
      </div></div>`;
    drawRoomList();
  }
  function drawRoomList() {
    const el = $("#roomList"); if (!el) return;
    el.innerHTML = roomList.length ? roomList.map((r) => `<div class="room">
        <div><b>${esc(r.name)}</b><span>Host ${esc(r.host)} · ${r.count}/4 · ${r.status === "playing" ? "In game" : "Waiting"}</span></div>
        <button class="btn btn--small" data-join="${esc(r.id)}" ${r.count >= 4 && r.status !== "playing" ? "disabled" : ""}>${r.status === "playing" ? "Rejoin" : "Join"}</button></div>`).join("")
      : `<div class="hand__empty">No open rooms yet.</div>`;
  }
  $("#lobby").addEventListener("click", (e) => {
    if (e.target.closest('[data-l="menu"]')) { if (stopRooms) stopRooms(); showMenu(); return; }
    const j = e.target.closest("[data-join]"); if (!j) return;
    const r = roomList.find((x) => x.id === j.dataset.join); if (!r) return;
    U.openModal({
      title: `Join ${esc(r.name)}`, text: "Type the room's PIN and your name.",
      html: `<form class="joinform" autocomplete="off"><label>Your name <input name="you" maxlength="16" value="${esc(profile.name)}" required></label><label>PIN <input name="pin" inputmode="numeric" maxlength="4" required></label></form>`,
      buttons: [{ label: "Cancel", value: null, kind: "ghost" }, { label: "Join", value: "__ok", key: "ok", kind: "green" }],
      onMount(root, close) {
        const f = root.querySelector("form");
        const go = () => { const you = f.you.value.trim(), pin = f.pin.value.trim(); if (!you || !/^\d{4}$/.test(pin)) { toast("Type your name and the 4 digit PIN."); return; } close({ you, pin }); };
        root.querySelector('[data-key="ok"]').onclick = go;
        f.addEventListener("submit", (ev) => { ev.preventDefault(); go(); });
        f.pin.focus();
      }
    }).then((v) => { if (v) joinRoom(r, v.you, v.pin); });
  });
  $("#lobby").addEventListener("submit", (e) => {
    if (e.target.id !== "createForm") return;
    e.preventDefault();
    const f = e.target, you = f.you.value.trim(), name = f.room.value.trim(), pin = f.pin.value.trim();
    if (!/^\d{4}$/.test(pin)) { toast("The PIN has to be 4 digits."); return; }
    rememberName(you);
    createRoom(name, pin, you);
  });

  /* ================= online: hosting ================= */
  let room = null;           // host only: { name, pin, seats:[{client,name,chef}], settings, started }
  let roomView = null;       // what the room screen shows (host and players)
  let hostTimers = [];
  const lastSeen = new Map();
  function freeChef(taken) { return G.chefLeads.map((c) => c.id).find((id) => !taken.includes(id)); }
  async function createRoom(name, pin, you) {
    try { await NET.host(); } catch (e) { toast("Couldn't reach an online relay."); return; }
    if (stopRooms) stopRooms();
    MODE = "host";
    room = { name, pin, started: false, settings: { timer: 180, order: 1, first: "random" }, seats: [{ client: NET.myId, name: you, chef: G.chefLeads[0].id }] };
    hostTimers.forEach(clearInterval);
    hostTimers = [
      setInterval(() => publishListing(), 12000),
      setInterval(() => { NET.broadcast({ t: "ping" }); checkClients(); }, 5000)
    ];
    publishListing(); pushRoster(); show("room");
  }
  function publishListing() {
    if (MODE !== "host" || !room) return;
    NET.publishRoom({ name: room.name, host: room.seats[0].name, count: room.seats.length, max: 4, status: room.started ? "playing" : "waiting" });
  }
  function rosterMsg() {
    return { t: "roster", room: { name: room.name, started: room.started, settings: room.settings, seats: room.seats.map((s, i) => ({ client: s.client, name: s.name, chef: s.chef, color: G.players[i].color, host: i === 0, offline: s.client !== NET.myId && isClientOffline(s.client) })) } };
  }
  function pushRoster() { const m = rosterMsg(); roomView = m.room; NET.broadcast(m); drawRoom(); publishListing(); }
  function isClientOffline(cid) { const t = lastSeen.get(cid); return !t || Date.now() - t > 20000; }
  function checkClients() {
    if (!room) return;
    if (!room.started) {
      const gone = room.seats.filter((s, i) => i > 0 && isClientOffline(s.client));
      if (gone.length) { room.seats = room.seats.filter((s) => !gone.includes(s)); pushRoster(); }
      return;
    }
    let changed = false;
    S.players.forEach((p) => {
      if (!p.client || p.id === ME) return;
      const off = isClientOffline(p.client);
      if (off !== offline.has(p.id)) { off ? offline.add(p.id) : offline.delete(p.id); changed = true; }
    });
    if (changed) render();
  }
  function hostMessage(m) {
    if (!m || !m.from) return;
    lastSeen.set(m.from, Date.now());
    const seat = room && room.seats.find((s) => s.client === m.from);
    switch (m.t) {
      case "join": {
        if (!room) return;
        if (m.pin !== room.pin) return NET.sendTo(m.from, { t: "denied", reason: "Wrong PIN." });
        if (room.started) {
          if (!seat) return NET.sendTo(m.from, { t: "denied", reason: "That game already started." });
          NET.sendTo(m.from, { t: "joined" }); NET.sendTo(m.from, rosterMsg());
          NET.sendTo(m.from, { t: "start", you: S.players[room.seats.indexOf(seat)].id });
          flushSync(); offline.delete(S.players[room.seats.indexOf(seat)].id); render();
          return;
        }
        if (!seat) {
          if (room.seats.length >= 4) return NET.sendTo(m.from, { t: "denied", reason: "That room is full." });
          room.seats.push({ client: m.from, name: (m.name || "Chef").slice(0, 16), chef: freeChef(room.seats.map((s) => s.chef)) });
        }
        NET.sendTo(m.from, { t: "joined" });
        pushRoster();
        break;
      }
      case "seat": {
        if (!seat || room.started) return;
        if (m.name) seat.name = String(m.name).slice(0, 16);
        if (m.chef && R.CHEF[m.chef] && !room.seats.some((s) => s !== seat && s.chef === m.chef)) seat.chef = m.chef;
        pushRoster();
        break;
      }
      case "leave": {
        if (!seat) return;
        if (!room.started) { room.seats.splice(room.seats.indexOf(seat), 1); pushRoster(); }
        else { lastSeen.set(m.from, 0); checkClients(); }
        break;
      }
      case "act": { if (!room.started || !seat) return; hostRunAct(S.players[room.seats.indexOf(seat)].id, m.a, m.args || {}); break; }
      case "answer": {
        const q = pendingAsks.get(m.id);
        if (q && seat && S.players[room.seats.indexOf(seat)].id === q.pid) finishAsk(m.id, m.value);
        break;
      }
      case "hello": if (room.started && seat) flushSync(); break;
      case "undo": if (room.started && seat) requestUndo(S.players[room.seats.indexOf(seat)].id); break;
    }
  }
  function startOnlineGame() {
    if (!room || room.seats.length < 2) return;
    const s = room.settings;
    room.started = true;
    MODE = "host"; ME = G.players[0].id;
    newGame({ online: true, seats: room.seats.map((x) => ({ name: x.name, chef: x.chef, client: x.client })), first: s.first === "random" ? rand(room.seats.length) : Math.min(+s.first, room.seats.length - 1), order: s.order, timer: s.timer });
    room.seats.forEach((seat, i) => { if (i > 0) NET.sendTo(seat.client, { t: "start", you: S.players[i].id }); });
    pushRoster(); flushSync();
    show("game"); render();
  }
  function backToRoom() {
    if (MODE !== "host") return;
    room.started = false; S = null; offline.clear(); pendingAsks.clear();
    NET.broadcast({ t: "toRoom" });
    pushRoster(); show("room");
  }
  let syncTimer = null;
  function syncSoon() { if (MODE !== "host" || !room || !room.started) return; clearTimeout(syncTimer); syncTimer = setTimeout(flushSync, 120); }
  function flushSync() { if (MODE !== "host" || !room || !room.started || !S) return; clearTimeout(syncTimer); NET.broadcast({ t: "state", S, offline: [...offline] }); }

  /* ================= online: joining ================= */
  let joinWait = null, hostSeen = 0, clientPing = null;
  async function joinRoom(r, you, pin) {
    rememberName(you);
    roomView = null; S = null;
    try { await NET.enter(r.id); } catch (e) { toast("Couldn't reach an online relay."); return; }
    MODE = "client";
    NET.send({ t: "join", pin, name: you });
    clearTimeout(joinWait);
    joinWait = setTimeout(() => { if (MODE === "client" && document.body.dataset.screen === "lobby") { NET.leave(); MODE = "local"; toast("The host didn't answer. The room may be closed."); } }, 9000);
  }
  function clientMessage(m) {
    hostSeen = Date.now();
    switch (m.t) {
      case "denied": clearTimeout(joinWait); NET.leave(); MODE = "local"; showLobby(m.reason); break;
      case "joined":
        clearTimeout(joinWait);
        if (stopRooms) stopRooms();
        clearInterval(clientPing); clientPing = setInterval(() => { NET.send({ t: "ping" }); if (Date.now() - hostSeen > 25000) hostLost(); }, 5000);
        if (!S || !S.online) { show("room"); if (roomView) drawRoom(); else $("#room").innerHTML = `<div class="setup__box"><div class="setup__logo">Joining…</div></div>`; }
        break;
      case "roster": roomView = m.room; if (document.body.dataset.screen === "room") drawRoom(); break;
      case "kicked": leaveOnline(); showLobby("The host removed you from the room."); break;
      case "closed": leaveOnline(); showLobby("The host closed the room."); break;
      case "toRoom": S = null; show("room"); drawRoom(); break;
      case "start": ME = m.you; handView = null; boardBuilt = false; winnerShownHere = false; show("game"); if (S) render(); break;
      case "state": {
        S = m.S; offline.clear(); (m.offline || []).forEach((x) => offline.add(x));
        if (!S.winner) winnerShownHere = false;
        if (ME && document.body.dataset.screen !== "game") { boardBuilt = false; show("game"); }
        if (document.body.dataset.screen === "game") { render(); maybeWinner(); }
        break;
      }
      case "ask": localPrompt(m.kind, Object.assign({}, m.args, { tag: m.id })).then((v) => { if (v !== U.CANCELLED) NET.send({ t: "answer", id: m.id, value: v === undefined ? null : v }); }); break;
      case "cancelAsk": U.closeTag(m.id); break;
      case "notice": U.notice(m.title, m.text, m.card ? R.card(m.card) : "", m.color); break;
      case "toast": toast(m.msg); break;
      case "beep": beep(); break;
    }
  }
  let lostToast = 0;
  function hostLost() {
    if (MODE !== "client") return;
    if (Date.now() - lostToast < 30000) { NET.send({ t: "hello" }); return; }
    lostToast = Date.now();
    toast("Lost touch with the host. Trying to reconnect…");
    NET.send({ t: "hello" });
  }
  NET.on((m) => {
    if (m.t === "_net") { if (m.status === "offline") toast("Connection dropped. Reconnecting…"); if (m.status === "connected" && MODE === "client") NET.send({ t: "hello" }); return; }
    if (MODE === "host") hostMessage(m);
    else if (MODE === "client") clientMessage(m);
  });
  function leaveOnline() {
    if (MODE === "host") { NET.broadcast({ t: "closed" }); hostTimers.forEach(clearInterval); hostTimers = []; room = null; }
    if (MODE === "client") { NET.send({ t: "leave" }); clearInterval(clientPing); }
    NET.leave();
    MODE = "local"; ME = null; S = null; roomView = null; offline.clear(); pendingAsks.clear();
  }

  /* ================= room screen (host and players) ================= */
  function drawRoom() {
    const v = roomView; if (!v) return;
    const isHost = MODE === "host";
    const mine = v.seats.find((s) => s.client === NET.myId);
    const takenBy = {}; v.seats.forEach((s) => { if (s !== mine) takenBy[s.chef] = s.name; });
    const st = v.settings;
    $("#room").innerHTML = `<div class="setup__box">
      <div class="setup__head"><div><div class="setup__logo">${esc(v.name)}</div><div class="logo__sub" style="font-size:14px">${isHost ? "You're the host. Your device runs the game." : "Waiting for the host to start"}</div></div>
        <button class="btn btn--ghost" data-r="leave">${isHost ? "Close room" : "Leave room"}</button></div>
      <div class="setup__label">Chefs in the room (${v.seats.length}/4)</div>
      <div class="seats">${v.seats.map((s) => `<div class="seat" style="--c:${s.color}">
          <div class="seat__name">${esc(s.name)}${s.host ? ` <span class="badge badge--on">Host</span>` : ""}${s === mine ? ` <span class="badge">You</span>` : ""}${s.offline ? ` <span class="badge badge--off">Offline</span>` : ""}</div>
          ${R.chefCard(s.chef)}
          ${isHost && !s.host ? `<button class="btn btn--small btn--red" data-kick="${esc(s.client)}">Kick</button>` : ""}
        </div>`).join("")}${Array.from({ length: 4 - v.seats.length }, () => `<div class="seat seat--empty">Open seat</div>`).join("")}</div>
      ${mine ? `<div class="setup__label">Your settings</div>
      <div class="room__me"><label>Name <input data-r="name" maxlength="16" value="${esc(mine.name)}"></label><label>Chef lead ${chefSelect('data-r="chef"', mine.chef, takenBy)}</label></div>` : ""}
      <div class="setup__label">Game rules ${isHost ? "" : "(the host sets these)"}</div>
      <div class="setup__opts">
        <label>Turn timer <select data-r="timer" ${isHost ? "" : "disabled"}>${TIMER_OPTS.map((x) => `<option value="${x}"${st.timer === x ? " selected" : ""}>${timerLabel(x)}</option>`).join("")}</select></label>
        <label>Turn order <select data-r="order" ${isHost ? "" : "disabled"}><option value="1"${st.order === 1 ? " selected" : ""}>As listed</option><option value="-1"${st.order === -1 ? " selected" : ""}>Reversed</option></select></label>
        <label>Goes first <select data-r="first" ${isHost ? "" : "disabled"}><option value="random">Random</option>${v.seats.map((s, i) => `<option value="${i}"${String(st.first) === String(i) ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
      </div>
      <div class="setup__foot"><div class="lobby__note">Narwhal and Groundhog stay out of online games. Rock Paper Scissors and Shadow Boxing get played on screen.</div>
        ${isHost ? `<button class="btn btn--big btn--green" data-r="start" ${v.seats.length < 2 ? "disabled" : ""}>${v.seats.length < 2 ? "Need 2+ chefs to start" : "Start game"}</button>` : ""}</div>
    </div>`;
  }
  $("#room").addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest('[data-r="leave"]')) { leaveOnline(); showLobby(); return; }
    if (t.closest('[data-r="start"]')) { startOnlineGame(); return; }
    const k = t.closest("[data-kick]");
    if (k && MODE === "host") { const cid = k.dataset.kick; room.seats = room.seats.filter((s) => s.client !== cid); NET.sendTo(cid, { t: "kicked" }); pushRoster(); }
  });
  $("#room").addEventListener("change", (e) => {
    const t = e.target, r = t.dataset.r;
    if (r === "name" || r === "chef") {
      const val = t.value;
      if (r === "name") rememberName(val);
      if (MODE === "host") { const s = room.seats[0]; if (r === "name") s.name = val.slice(0, 16) || s.name; else if (!room.seats.some((x) => x !== s && x.chef === val)) s.chef = val; pushRoster(); }
      else NET.send({ t: "seat", [r]: val });
    }
    if (MODE === "host" && ["timer", "order", "first"].includes(r)) {
      room.settings[r] = r === "first" ? t.value : +t.value;
      pushRoster();
    }
  });

  /* ================= top bar ================= */
  $("#gameTitle").textContent = G.title;
  document.title = `${G.title} · Digital Board`;
  $("#btnUndo").onclick = () => {
    if (!S || document.body.dataset.screen !== "game") return;
    if (MODE === "client") { NET.send({ t: "undo" }); toast("Asked everyone to undo the last action."); return; }
    if (MODE === "host") { requestUndo(ME); return; }
    if (busy || !undoStack.length) return toast("Nothing to undo.");
    applyUndo(); toast("Undid the last action.");
  };
  $("#btnMenu").onclick = async () => {
    if (online() && document.body.dataset.screen === "game") {
      const yes = await U.choose({ title: MODE === "host" ? "Close the room?" : "Leave the game?", text: MODE === "host" ? "Your device runs this game, so leaving ends it for everyone." : "You can rejoin from the room list with the PIN.", buttons: [{ label: "Stay", value: false, kind: "ghost" }, { label: MODE === "host" ? "Close room" : "Leave", value: true, kind: "red" }] });
      if (!yes) return;
    }
    showMenu();
  };
  $("#peekBack").onclick = () => U.peekBoard(false);
  window.addEventListener("beforeunload", () => { if (MODE === "host") { NET.broadcast({ t: "closed" }); NET.closeRoom(); } if (MODE === "client") NET.send({ t: "leave" }); });

  /* ================= start ================= */
  U.initPreview();
  showMenu();

  // handles for automated tests
  window.__game = {
    get state() { return S; }, get mode() { return MODE; }, get me() { return ME; }, get busy() { return busy; }, act, evaluate, request,
    newLocal(cfg) { if (online()) leaveOnline(); MODE = "local"; ME = null; newGame(cfg); show("game"); render(); }
  };
})();
