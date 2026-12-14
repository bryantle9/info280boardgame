/*
  PATCH NOTES
  Every update, newest first. Each update has the same 7 sections.
  Entry kinds: new, changed, removed, fixed, note.
  card: { kind, id } shows a small card that links to it in the Card Catalogue.
*/
(function () {
  const G = window.GAME, R = window.RENDER;
  const $ = (s) => document.querySelector(s);
  const esc = R.esc;

  const SECTIONS = [
    { id: "website", name: "Website Updates", color: "#3D6FD9" },
    { id: "system", name: "System Updates", color: "#6F7F9C" },
    { id: "chefs", name: "Chef Leads", color: "#2F3E6B" },
    { id: "ingredients", name: "Ingredients", color: "#E9853C" },
    { id: "quick", name: "Quick-Times", color: "#3B2340" },
    { id: "customers", name: "Customers", color: "#7A4A2B" },
    { id: "qol", name: "QoL & Bug Fixes", color: "#4CAF50" }
  ];
  const chef = (id) => ({ kind: "chef", id }), ing = (id) => ({ kind: "ingredient", id }), qt = (id) => ({ kind: "quick", id }), cust = (id) => ({ kind: "customer", id });
  const textOf = (list, id) => (list.find((x) => x.id === id) || {}).text || "";

  const PATCHES = [
    {
      id: "dec-13-undo", date: "Dec 13, 2026", short: "Online undo", title: "Online Undo, Open Hands, and the New Rulebook",
      summary: "Online games picked up two things local play already had. Everyone can look at every hand, and anyone can ask to undo as long as everyone agrees. Cards with a special effect now show a Use button instead of needing a double click, and How to play opens the rulebook the team updated tonight.",
      system: [
        { k: "new", name: "See other hands online", text: "Online players can look at any player's hand. Click a name tab at the top of the hand panel. You can only play cards from your own hand." },
        { k: "new", name: "Undo online", text: "Press Undo to ask to take back the last action. Every other player gets a pop-up that lists what would be undone. It only goes through if everyone agrees. One no keeps it." },
        { k: "changed", name: "Use button", was: "Double click a card with a special effect to use it.", now: "Click the card once and a Use button shows up in the middle of it. Press Use to play it. Your chef lead card works the same way for The Vendor's lock and The Investor's shield." },
        { k: "changed", name: "Rulebook", text: "How to play opens the team's rulebook, updated Dec 13 at 8:00pm PST." }
      ]
    },
    {
      id: "dec-13-balance", date: "Dec 13, 2026", short: "Balance patch", title: "Balance Patch",
      summary: "A smaller follow up to the post INFO 280 update. The Silent now guards your ingredients on any turn, the deck counts shifted to make the new quick-time cards show up more, and The Taco Trucker sat down. Cards with a special effect now play with a double click.",
      chefs: [
        { k: "changed", name: "The Silent", power: true, was: "Prevent the next time I must give or discard a card when it is not my turn.", now: "Prevent the next time I must discard an ingredient or get an ingredient stolen from me. Works on any turn, and it blocks steals now. It no longer covers modifiers.", card: chef("silent") }
      ],
      ingredients: [
        { k: "changed", name: "Salt", was: "6 copies", now: "7 copies", card: ing("salt") },
        { k: "changed", name: "Sugar", was: "6 copies", now: "7 copies", card: ing("sugar") },
        { k: "note", name: "Deck size", was: "51 cards", now: "53 cards" }
      ],
      quick: [
        { k: "changed", name: "Rock Paper Scissors", was: "3 copies", now: "4 copies", card: qt("rps") },
        { k: "changed", name: "Shadow Boxing", was: "2 copies", now: "4 copies", card: qt("shadowboxing") },
        { k: "changed", name: "Coin Flip", was: "2 copies", now: "4 copies", card: qt("coinflip") },
        { k: "changed", name: "Kitchen Sweep", was: "2 copies", now: "3 copies", card: qt("kitchensweep") },
        { k: "changed", name: "Health Inspection", was: "2 copies", now: "4 copies", card: qt("inspection") },
        { k: "changed", name: "Coupon", was: "2 copies", now: "4 copies", card: qt("coupon") },
        { k: "changed", name: "Victory Buck", was: "1 copy", now: "3 copies", card: qt("victorybuck") },
        { k: "note", name: "Deck size", was: "35 cards in local play, 29 online", now: "47 cards in local play, 41 online" }
      ],
      customers: [
        { k: "new", name: "The Taco Trucker", text: "Medium. " + textOf(G.customers, "tacotrucker"), card: cust("tacotrucker") },
        { k: "note", name: "Deck size", was: "11 customers", now: "12 customers" }
      ],
      qol: [
        { k: "new", name: "Double click to use", text: "Double click a card with a special effect to use it. That covers Glitch and Imitation Crab in your hand. On your turn you can also double click your chef lead card to use The Vendor's lock or buy The Investor's shield." },
        { k: "new", name: "Glowing chef tiles", text: "During a turn, the tiles under the current player's chefs glow in that player's color, so it's easy to spot where they stand." }
      ]
    },
    {
      id: "dec-13", date: "Dec 13, 2026", short: "Post INFO 280 update", title: "Online Play and the Post INFO 280 Update",
      summary: "The biggest update yet. You can now play online from different devices, browse every card in the new Card Catalogue, and read these patch notes. Tart is gone, every customer got reworked, two chef leads and five quick-time cards joined the game, and three chef leads now have Passive Powers.",
      website: [
        { k: "new", name: "Card Catalogue", text: "Every card in one place with its design, its text, its special traits, and how many copies sit in its deck. Search by name or text, then filter by card type, flavor, and traits like Passive: Power or Supplemental. Open it from the Card Catalogue button at the top right." },
        { k: "new", name: "Patch Notes", text: "You're reading it. Each update lists what changed, sorted into the same 7 sections. Open it from the Patch Notes button at the top right." },
        { k: "new", name: "Online Play", text: "The game now opens on a menu with two choices.", list: [
          "Local Play works like before and goes straight to the chef lead screen.",
          "Online Play opens a page to create or join a room.",
          "Create Room asks for a room name and a 4 digit PIN. Your device hosts the game, so keep that tab open.",
          "Join Room lists every open room by name. Pick one and type its PIN to get in."
        ] },
        { k: "new", name: "Rooms", text: "Players wait in a room until the game starts.", list: [
          "The host can kick players, set the turn timer, set the turn order, and start the game once 2 or more players join.",
          "Each player sets their own name and chef lead. Two players can't share a chef lead.",
          "Once the game starts, only the current player can act. Everyone sees the same board, and each player only sees their own hand.",
          "If a player drops, they can rejoin with the PIN. The host can also decide for them so the game keeps going."
        ] },
        { k: "new", name: "Rock Paper Scissors and Shadow Boxing online", text: "In online games both players pick on their own screens at the same time, and the game scores each round. Rock Paper Scissors goes to 2 wins. Shadow Boxing swaps attacker and dodger after every miss." },
        { k: "new", name: "Original Version for INFO280 Submission", text: "The main menu links a copy of the game exactly as it was before this update. Click here if you're Mara or a TA!" }
      ],
      system: [
        { k: "changed", name: "Discards go back into the deck", text: "Discarded ingredients and modifiers shuffle back into their own deck. They don't have discard piles anymore. Quick-time and customer cards still use discard piles that reshuffle when the deck runs out." },
        { k: "removed", name: "−1 modifiers", text: "Kitchens only hand out +1 modifiers now." },
        { k: "changed", name: "+1 modifier copies", was: "5 per attribute", now: "6 per attribute, 36 in the deck" },
        { k: "removed", name: "Tart", text: "Tart is no longer a taste attribute. Every ingredient that gave tart and every customer that wanted tart left the game with it." }
      ],
      chefs: [
        { k: "new", name: "Passive Powers", text: "Chef leads marked PASSIVE: POWER work once, then refresh when one of your chefs lands on any table tile, empty or occupied. The Vendor, The Silent, and The Sushi Chef have powers." },
        { k: "new", name: "The Sushi Chef", power: true, text: textOf(G.chefLeads, "sushichef"), card: chef("sushichef") },
        { k: "new", name: "The Investor", text: "During my turn, I may discard 2 ingredients to prevent the next time I have to discard an ingredient or get an ingredient stolen.", card: chef("investor") },
        { k: "changed", name: "The Silent", power: true, text: "Now a Passive Power.", was: "Refresh this effect when my turn starts again.", now: "Refresh this effect when I land on an empty or occupied table tile.", card: chef("silent") },
        { k: "changed", name: "The Chaotic", was: "At the end of my turn, draw a quick-time card regardless of the tile I landed on.", now: textOf(G.chefLeads, "chaotic"), card: chef("chaotic") },
        { k: "changed", name: "The Vendor", power: true, text: "Now a Passive Power.", was: "Whenever an ingredient is bought from the market, I may search through the ingredient deck and put an ingredient of my choice into the market.", now: textOf(G.chefLeads, "vendor"), card: chef("vendor") },
        { k: "changed", name: "The Line Cook", was: "Start the game with 1 ingredient card.", now: textOf(G.chefLeads, "linecook"), card: chef("linecook") },
        { k: "changed", name: "The Hoarder", was: "Take 3 modifiers instead of 2.", now: "Take 4 modifiers instead of 2.", card: chef("hoarder") }
      ],
      ingredients: [
        { k: "removed", name: "Green Apple", text: "It gave +2 tart, so it left with tart." },
        { k: "changed", name: "Bittermelon", was: "+4 bitter", now: "+3 bitter", card: ing("bittermelon") },
        { k: "note", name: "Deck size", was: "56 cards", now: "51 cards" }
      ],
      quick: [
        { k: "removed", name: "Taste Test", text: "Removed from every mode." },
        { k: "removed", name: "Never Have I Ever", text: "Removed from every mode." },
        { k: "changed", name: "Narwhal and Groundhog", text: "Local play only. They stay in the deck for local games and leave it for online games, since they need everyone in the same room.", card: qt("narwhal") },
        { k: "new", name: "Kitchen Sweep", text: textOf(G.quickTimes, "kitchensweep"), card: qt("kitchensweep") },
        { k: "new", name: "Coin Flip", text: textOf(G.quickTimes, "coinflip"), card: qt("coinflip") },
        { k: "new", name: "Lifeline", text: textOf(G.quickTimes, "lifeline"), card: qt("lifeline") },
        { k: "new", name: "Heart of the Die", text: textOf(G.quickTimes, "heartdie"), card: qt("heartdie") },
        { k: "new", name: "Shadow Boxing", text: textOf(G.quickTimes, "shadowboxing"), card: qt("shadowboxing") },
        { k: "changed", name: "Health Inspection", was: "Anyone holding 7+ ingredients discards down to 3.", now: textOf(G.quickTimes, "inspection"), card: qt("inspection") },
        { k: "changed", name: "Categories", was: "The loser must discard one of their ingredients.", now: "The loser must discard one of their ingredients, randomly selected by another player.", card: qt("categories") },
        { k: "note", name: "Deck size", was: "30 cards", now: "35 cards in local play, 29 online" }
      ],
      customers: [
        { k: "changed", name: "Full customer revamp", text: "Every customer got reworked. Easy customers pay 3 victory bucks, Medium pay 4, and Hard pay 5 unless the card says otherwise." },
        { k: "changed", name: "Dessert Diner", text: "Easy.", was: "Gain 2 victory bucks.", now: "Gain 3 victory bucks.", card: cust("dessertdiner") },
        { k: "changed", name: "The Sour Patch Kid", text: "Easy.", was: "At least +2 sour, +2 sweet, 3 or less ingredients. 2 victory bucks.", now: "At least +3 sour, +3 sweet, 2 or less ingredients. 3 victory bucks.", card: cust("sourpatch") },
        { k: "changed", name: "Unicorn", text: "Medium to Easy.", was: "Only 1 ingredient. 1 victory buck, plus 2 if it's a meteorite chunk.", now: "At least 3 ingredients. 1 victory buck, plus 3 if a meteorite chunk is in the dish.", card: cust("unicorn") },
        { k: "changed", name: "Deep Fried Fiend", text: "Medium to Easy.", was: "At least +3 salty, +3 umami, 4 or more ingredients.", now: "At least +3 salty, +3 umami, +2 sour, 4 or more ingredients. 3 victory bucks.", card: cust("deepfried") },
        { k: "note", name: "Seafood Boiler", text: "Medium. Same order as before. Still pays 4.", card: cust("seafood") },
        { k: "changed", name: "The Unc", text: "Easy to Medium.", was: "At least +6 bitter, no more than +2 sweet, 3 or more ingredients. 3 victory bucks.", now: "At least +7 bitter, 5 or more ingredients. 4 victory bucks.", card: cust("unc") },
        { k: "new", name: "The Fraud", text: "Medium. " + textOf(G.customers, "fraud"), card: cust("fraud") },
        { k: "changed", name: "The Warhead", text: "Medium.", was: "At least +6 sour, no more than +2 salty, 3 or more ingredients. 3 victory bucks.", now: "At least +6 sour, +2 sweet, +2 salty, and two other ingredients that aren't salty, sweet, or sour. 4 victory bucks.", card: cust("warhead") },
        { k: "changed", name: "The Bulker", text: "Medium to Hard.", was: "At least 7 ingredients.", now: "At least 8 ingredients. 5 victory bucks.", card: cust("bulker") },
        { k: "changed", name: "The Challenger", text: "Hard.", was: "Gain 6 victory bucks.", now: "Gain 5 victory bucks and two +1 modifiers for the attribute used to reach +10.", card: cust("challenger") },
        { k: "new", name: "The Flavor Explorer", text: "Hard. " + textOf(G.customers, "flavorexplorer"), card: cust("flavorexplorer") },
        { k: "removed", name: "The Olive Gardener", text: "It wanted tart." }
      ],
      qol: [
        { k: "changed", name: "Sous Chef extra tile", text: "The extra tile now shows up on its own. It gets a purple dashed highlight marked +1, separate from your normal moves. Take it or press Skip extra tile. The old +1 move button is gone." },
        { k: "changed", name: "Current player's chefs", text: "The chefs of whoever's turn it is are bigger and glow in their color. Everyone else's chefs stay visible underneath." },
        { k: "new", name: "Chef lead info", text: "An info icon sits right of every chef lead dropdown. Hover it to read what that chef lead does." },
        { k: "new", name: "Whose choice is it", text: "Pop-ups now name the player who has to answer them." },
        { k: "new", name: "Notices", text: "A small note pops up in the corner when something happens, like a steal, a served dish, or a used power." },
        { k: "changed", name: "Print cards", text: "The Print cards button moved into the Card Catalogue." },
        { k: "fixed", name: "The Unc", text: "The card said victory points. It now says victory bucks like every other card." }
      ]
    },
    {
      id: "dec-8", date: "Dec 8, 2026", short: "Team rulebook", title: "Team Rulebook and Playable Specials",
      summary: "How to play opens the team's final rulebook. Glitch and Imitation Crab became cards you play from your hand, and every deck got a discard pile.",
      website: [
        { k: "changed", name: "How to play", text: "Opens the team's final rulebook PDF from the masterdoc, unchanged." }
      ],
      system: [
        { k: "new", name: "Discard piles", text: "Customers and modifiers got their own discard piles. Every deck reshuffles its discard pile the moment it runs out." }
      ],
      ingredients: [
        { k: "changed", name: "Glitch", now: "You may discard this during your turn to draw 2 ingredients.", card: ing("glitch") },
        { k: "changed", name: "Imitation Crab", was: "Discards itself as soon as you draw it and steals a random ingredient.", now: "You may discard this during your turn to steal an ingredient from another player.", card: ing("imitationcrab") },
        { k: "changed", name: "Imitation Crab copies", was: "17 cards, 25% of the deck", now: "6 cards. The ingredient deck went from 67 to 56." }
      ],
      qol: [
        { k: "new", name: "Use button", text: "Glitch and Imitation Crab get a Use tag in your hand during your turn." }
      ]
    },
    {
      id: "dec-7", date: "Dec 7, 2026", short: "Tables and kitchens", title: "Tables, Kitchens, and a Bigger Board",
      summary: "Three lettered tables, a kitchen lock, the Imitation Crab, a turn timer, and a bigger board with a spotlight on the current customer.",
      website: [
        { k: "new", name: "Turn timer", text: "Set it when you start a game. Change or pause it from the top bar. It resets every turn and beeps when time runs out." },
        { k: "changed", name: "Bigger board", text: "The board fills more of the screen. Tiles drop the fine print for bigger icons and names. Hover a tile to read it." },
        { k: "new", name: "Customer spotlight", text: "The table with a customer glows, shows the customer's face, and gets an Order up! tag. The center of the board shows the current customer big." },
        { k: "changed", name: "How to play", text: "Opens the rulebook PDF." }
      ],
      system: [
        { k: "changed", name: "Kitchens", text: "Kitchens give 2 modifiers. After using a kitchen, a player can't land on one again until a chef passes Start." },
        { k: "new", name: "Tables A, B, and C", text: "Three tables sit in the middle of the top, right, and bottom sides. A die roll seats each customer. 1 or 2 goes to A, 3 or 4 to B, 5 or 6 to C." },
        { k: "changed", name: "Board layout", text: "The old tables and the top right kitchen became quick-time tiles." },
        { k: "changed", name: "Modifiers aren't ingredients", text: "Modifiers never count toward ingredient requirements, and every dish needs at least 1 ingredient card." }
      ],
      ingredients: [
        { k: "new", name: "Imitation Crab", text: "17 copies, 25% of the deck. Drawing it stole a random ingredient from an opponent.", card: ing("imitationcrab") }
      ],
      customers: [
        { k: "changed", name: "The Bulker", now: "Needs at least 7 ingredients.", card: cust("bulker") }
      ],
      qol: [
        { k: "new", name: "View board", text: "Every pop-up has a View board button. Look at the board, then click Back to pop-up." },
        { k: "changed", name: "Kitchen picker", text: "One column per attribute with a panel on the right that lists your picks." },
        { k: "changed", name: "Modifier colors", text: "Minus modifiers use the same color as plus modifiers." },
        { k: "changed", name: "Hands", text: "Ingredients, modifiers, and the play area sit in separate rows. Kept quick-time cards show in the right player's play area." }
      ]
    },
    {
      id: "dec-6", date: "Dec 6, 2026", short: "New name", title: "Culinary Chaos",
      summary: "The game got its name.",
      website: [
        { k: "changed", name: "Renamed to Culinary Chaos", text: "The new name shows on the board, card backs, card footers, every page, and the print files." }
      ]
    },
    {
      id: "dec-5", date: "Dec 5, 2026", short: "First release", title: "First Release",
      summary: "The first digital version of the board game.",
      website: [
        { k: "new", name: "Digital board", text: "A pass and play board that follows the rulebook's turn loop." },
        { k: "new", name: "Card art", text: "Original art for every card design plus the deck backs." },
        { k: "new", name: "Print sheets", text: "Printable cards in poker and 3x5 sizes, the board, and card backs." }
      ]
    }
  ];

  /* ---------- drawing ---------- */
  const TAG = { new: "New", changed: "Changed", removed: "Removed", fixed: "Fixed", note: "Note" };
  function entry(e) {
    const thumb = e.card ? `<div class="pe__thumb"><a href="catalogue.html#card-${e.card.kind}-${e.card.id}" title="See it in the Card Catalogue">${R.card(e.card)}</a></div>` : "<div></div>";
    const diff = e.was || e.now ? `<dl class="pe__diff">${e.was ? `<dt class="was">Was</dt><dd class="was">${esc(e.was)}</dd>` : ""}${e.now ? `<dt class="now">Now</dt><dd>${esc(e.now)}</dd>` : ""}</dl>` : "";
    return `<li class="pe pe--${e.k}"><span class="pe__tag">${TAG[e.k]}</span><div>
      <div class="pe__name">${esc(e.name)}${e.power ? "<small>Passive: Power</small>" : ""}</div>
      ${e.text ? `<div class="pe__text">${esc(e.text)}</div>` : ""}
      ${e.list ? `<ul class="pe__sub">${e.list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${diff}
    </div>${thumb}</li>`;
  }
  function show(id) {
    const p = PATCHES.find((x) => x.id === id) || PATCHES[0];
    $("#dates").innerHTML = PATCHES.map((x, i) => `<a href="#${x.id}" class="${x === p ? "on" : ""}"><b>${esc(x.date)}${i === 0 ? '<span class="latest">Latest</span>' : ""}</b><span>${esc(x.short)}</span></a>`).join("");
    $("#toc").innerHTML = SECTIONS.map((s) => `<a class="toc__link${(p[s.id] || []).length ? "" : " toc__link--off"}" href="#${p.id}/${s.id}" data-sec="${s.id}"><span>${esc(s.name)}</span><b>${(p[s.id] || []).length}</b></a>`).join("");
    $("#info").innerHTML = `<div class="pninfo__kicker">Patch · ${esc(p.date)}</div><h1 class="pninfo__title">${esc(p.title)}</h1><p class="pninfo__summary">${esc(p.summary)}</p>` +
      SECTIONS.map((s) => `<section class="pnsec" id="sec-${s.id}" style="--c:${s.color}"><h2><i></i>${esc(s.name)}</h2>${(p[s.id] || []).length ? `<ul class="pnlist">${p[s.id].map(entry).join("")}</ul>` : `<p class="nochange">No changes in this update.</p>`}</section>`).join("");
    document.title = `Patch Notes · ${p.date} · ${G.title}`;
    return p;
  }
  function route() {
    const [id, sec] = location.hash.slice(1).split("/");
    const p = show(id);
    if (sec) { const el = document.getElementById("sec-" + sec); if (el) el.scrollIntoView({ behavior: "smooth" }); }
    else if (id) window.scrollTo(0, 0);
    return p;
  }
  window.addEventListener("hashchange", route);
  route();

  /* hover a small card for a bigger look */
  const preview = $("#preview");
  document.addEventListener("mouseover", (e) => {
    const card = e.target.closest(".pe__thumb .card");
    if (!card) { preview.classList.remove("show"); return; }
    preview.innerHTML = card.outerHTML; preview.classList.add("show");
  });
  document.addEventListener("mousemove", (e) => {
    if (!preview.classList.contains("show")) return;
    let x = e.clientX - 288, y = e.clientY - 189;
    if (x < 8) x = e.clientX + 18;
    preview.style.left = x + "px"; preview.style.top = Math.max(8, Math.min(innerHeight - 386, y)) + "px";
  });
})();
