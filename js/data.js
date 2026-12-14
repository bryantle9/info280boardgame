/*
  GAME DATA
  This is the one file the team edits. Change a name, a number, or a count here
  and the digital board, the print sheets, the card catalogue, and the exports all update.

  Card text comes from the team's card list and patch documents.
  Copy counts marked PLACEHOLDER were not in the team's notes. Josh and Shin should set the real numbers.
*/

window.GAME = {
  title: "Culinary Chaos",
  subtitle: "A cooking strategy board game",
  version: "Dec 13, 2026 online undo update",
  winBucks: 10,
  startingIngredients: 0,          // the rulebook gives no starting hand. The Line Cook starts with 2.
  marketSlots: 3,
  kitchenTake: 2,                  // modifiers taken on a kitchen tile
  hoarderTake: 4,                  // The Hoarder takes this many instead
  // After a player uses a kitchen, they can't land on any kitchen until one of their chefs passes Start.
  marketSwapCost: 3,               // ingredients discarded to grab from the market before your turn
  lineCookStart: 2,                // The Line Cook's starting hand
  lineCookServeDraw: 2,            // The Line Cook draws this many when an opponent serves a dish
  investorCost: 2,                 // ingredients The Investor discards for a shield
  // Ingredients and modifiers go back into their own deck when discarded (no discard pile).
  // Quick-time and customer cards have discard piles that reshuffle in when their deck runs out.
  // Only ingredient cards count as "ingredients". A dish needs at least 1 ingredient.

  attributes: [
    { id: "sweet",  name: "Sweet",  color: "#EE7FAA" },
    { id: "salty",  name: "Salty",  color: "#4F9BE0" },
    { id: "sour",   name: "Sour",   color: "#E9B923" },
    { id: "bitter", name: "Bitter", color: "#4F9550" },
    { id: "umami",  name: "Umami",  color: "#A0673E" },
    { id: "spice",  name: "Spice",  color: "#E2523B" }
  ],

  /* 53 ingredient cards */
  ingredients: [
    { id: "salt",        name: "Salt",            count: 7, stats: { salty: 2 },  supplemental: true },
    { id: "sugar",       name: "Sugar",           count: 7, stats: { sweet: 2 },  supplemental: true },
    { id: "citricacid",  name: "Citric Acid",     count: 4, stats: { sour: 2 },   supplemental: true },
    { id: "lime",        name: "Lime",            count: 5, stats: { sour: 2 } },
    { id: "jalapeno",    name: "Jalapeño",        count: 5, stats: { spice: 2 } },
    { id: "bittermelon", name: "Bittermelon",     count: 4, stats: { bitter: 3 } },
    { id: "mushrooms",   name: "Mushrooms",       count: 6, stats: { umami: 2 } },
    { id: "meteorite",   name: "Meteorite Chunk", count: 2, stats: {}, bonusBucks: 1,
      text: "If this is used in a dish, +1 victory buck." },
    { id: "glitch",      name: "Glitch",          count: 3, stats: {}, action: "draw2",
      text: "You may discard this during your turn to draw 2 ingredients." },
    { id: "cracker",     name: "Cracker",         count: 4, stats: {}, wild: 2, supplemental: true,
      text: "+2 any characteristic of your choice." },
    { id: "imitationcrab", name: "Imitation Crab", count: 6, stats: {}, action: "steal",
      text: "You may discard this during your turn to steal an ingredient from another player." }
  ],
  supplementalText: "Another non-supplemental ingredient must be played with me to be a valid dish.",

  /* 36 modifier cards. Six +1 cards for every attribute. There are no -1 modifiers. */
  modifierCopies: 6,
  modifierText: "Adds {value} {attr} to a dish. Modifiers are not ingredients.",

  /* 47 quick-time cards in local play, 41 online (Narwhal and Groundhog are local only).
     PLACEHOLDER: Heart of the Die and Lifeline have 2 copies each. The team hasn't set them yet. */
  quickTimes: [
    { id: "rps",        name: "Rock Paper Scissors", count: 4, icon: "rps",
      text: "Pick another player. The first player to 2 games of RPS takes an ingredient from the loser at random." },
    { id: "shadowboxing", name: "Shadow Boxing",     count: 4, icon: "shadowboxing",
      text: "Pick another player. The first player to win a round of shadow boxing steals one ingredient from the loser. The person who drew this card moves first." },
    { id: "narwhal",    name: "Narwhal",             count: 3, icon: "narwhal", localOnly: true,
      text: "The last player to raise their hand out fully extended must discard an ingredient of their choice and give it to the player who drew this card." },
    { id: "groundhog",  name: "Groundhog",           count: 3, icon: "groundhog", localOnly: true,
      text: "The last player to put their hand on the ground (not the table) must discard an ingredient of their choice and give it to the player who drew this card." },
    { id: "categories", name: "Categories",          count: 3, icon: "categories",
      text: "The player who drew this picks a category (e.g. car brands, elements on the periodic table). Go around the table until one player cannot name something in time. The loser must discard one of their ingredients, randomly selected by another player." },
    { id: "heartdie",   name: "Heart of the Die",    count: 2, icon: "heartdie",
      text: "All players choose a number from 1-6 in the same order as player order, with the player that drew this choosing first. Roll a die. Players who chose the number that matches the die draw an ingredient." },
    { id: "coinflip",   name: "Coin Flip",           count: 4, icon: "coinflip",
      text: "Flip a coin. If heads, draw 1 ingredient. If tails, discard 1 ingredient." },
    { id: "kitchensweep", name: "Kitchen Sweep",     count: 3, icon: "kitchensweep",
      text: "All players discard 1 modifier." },
    { id: "fire",       name: "Kitchen Fire",        count: 4, icon: "fire",
      text: "Roll a die. If you roll a 1 or 2, discard 1 ingredient." },
    { id: "inspection", name: "Health Inspection",   count: 4, icon: "inspection",
      text: "Anyone holding 7 or more ingredients discards down to half of their initial hand size (rounded down). This bypasses effects that prevent discarding." },
    { id: "cultivate",  name: "Cultivate",           count: 2, icon: "cultivate",
      text: "Choose an ingredient in your hand and grab a copy of it from the ingredient deck. Then, reshuffle the ingredient deck." },
    { id: "coupon",     name: "Coupon",              count: 4, icon: "coupon", keep: true,
      text: "Keep this card in your play area. On your next turn, you can discard this card to discard only 1 ingredient when acquiring an ingredient from the market." },
    { id: "robber",     name: "Robber",              count: 2, icon: "robber", keep: true,
      text: "Place this card in your play area. Whenever someone draws a new ingredient from the ingredient deck, you have the option to discard this and steal their recently drawn ingredient." },
    { id: "lifeline",   name: "Lifeline",            count: 2, icon: "lifeline", keep: true,
      text: "You may discard me at any time to prevent the next time an ingredient would be discarded or stolen from me." },
    { id: "victorybuck",name: "Victory Buck",        count: 3, icon: "buck", keep: true, bucks: 1,
      text: "Place this card in your play area. +1 victory buck." }
  ],

  /* 10 chef lead cards. power: true marks a PASSIVE: POWER. A power works once,
     then refreshes when one of that player's chefs lands on any table tile. */
  chefLeads: [
    { id: "gatherer",  name: "The Gatherer",  text: "Whenever I land on an ingredient tile, I have the option to discard one of my ingredients to draw 2 ingredients instead of 1." },
    { id: "vendor",    name: "The Vendor",    power: true, text: "During my turn, I may lock a market slot, preventing other players from purchasing the ingredient in that slot. The lock expires when I purchase an ingredient in the locked slot. Refresh this effect when I land on an empty or occupied table tile." },
    { id: "silent",    name: "The Silent",    power: true, text: "Prevent the next time I must discard an ingredient or get an ingredient stolen from me. Refresh this effect when I land on an empty or occupied table tile." },
    { id: "chaotic",   name: "The Chaotic",   text: "At the end of my turn, I may discard 1 ingredient to draw a quick-time card." },
    { id: "linecook",  name: "The Line Cook", text: "I start the game with 2 ingredient cards. I draw 2 ingredient cards whenever an opponent successfully serves a dish to a customer." },
    { id: "souschef",  name: "The Sous Chef", text: "Once per turn, move 1 extra tile." },
    { id: "critic",    name: "The Food Critic", text: "You can peek at the next customer before it's placed." },
    { id: "hoarder",   name: "The Hoarder",   text: "When landing on a kitchen tile, I take 4 modifiers instead of 2." },
    { id: "sushichef", name: "The Sushi Chef", power: true, text: "When I use an “Imitation Crab”, I can choose the card I steal from my opponent instead of it being random. Refresh this effect when I land on an empty or occupied table tile." },
    { id: "investor",  name: "The Investor",  text: "During my turn, I may discard 2 ingredients to prevent the next time I have to discard an ingredient or get an ingredient stolen from me." }
  ],

  /* 12 customer cards. Easy pays 3, Medium 4, Hard 5 unless the card says otherwise.
     min = at least, max = no more than
     minIngredients / maxIngredients count ingredient cards only (never modifiers)
     anyAttrMin = at least this much of any one attribute
     anyOtherMin = at least this much of any one attribute outside the excluded ones
     attrsAtLeast = at least `min` in `count` different attributes
     needIngredients = specific ingredient cards the dish must include
     otherIngredients = ingredient cards whose flavor isn't one of the excluded attributes
     noModifiers = every card in the dish has to be an ingredient
     effect = an extra reward handled by the board */
  customers: [
    { id: "dessertdiner", name: "Dessert Diner", difficulty: "E", reward: 3,
      min: { sweet: 5 }, minIngredients: 3,
      text: "I want a dish with at least +5 sweet and contains at least 3 ingredients. Gain 3 victory bucks upon my completion." },
    { id: "sourpatch", name: "The Sour Patch Kid", difficulty: "E", reward: 3,
      min: { sour: 3, sweet: 3 }, maxIngredients: 2,
      text: "I want a dish with at least +3 sour, at least +3 sweet, and contains 2 or less ingredients. Gain 3 victory bucks upon my completion." },
    { id: "unicorn", name: "Unicorn", difficulty: "E", reward: 1,
      minIngredients: 3, bonusIf: { ingredient: "meteorite", bucks: 3 },
      bonusText: "If the ingredient in the dish was a meteorite chunk, gain an additional 3 victory bucks.",
      text: "I want a dish with at least 3 ingredients. Gain 1 victory buck upon my completion. If the ingredient in the dish was a meteorite chunk, gain an additional 3 victory bucks." },
    { id: "deepfried", name: "Deep Fried Fiend", difficulty: "E", reward: 3,
      min: { salty: 3, umami: 3, sour: 2 }, minIngredients: 4,
      text: "I want a dish with at least +3 salty, at least +3 umami, at least +2 sour, and contains at least 4 ingredients. Gain 3 victory bucks upon my completion." },
    { id: "seafood", name: "Seafood Boiler", difficulty: "M", reward: 4,
      min: { salty: 2, umami: 4, spice: 2 }, minIngredients: 6,
      text: "I want a dish with at least +2 salty, +4 umami, +2 spice, and contains at least 6 ingredients. Gain 4 victory bucks upon my completion." },
    { id: "unc", name: "The Unc", difficulty: "M", reward: 4,
      min: { bitter: 7 }, minIngredients: 5,
      text: "I want a dish with at least +7 bitter and contains at least 5 ingredients. Gain 4 victory bucks upon my completion." },
    { id: "fraud", name: "The Fraud", difficulty: "M", reward: 4,
      min: { umami: 4 }, anyOtherMin: { exclude: ["umami"], min: 3 }, needIngredients: { imitationcrab: 2 },
      effect: "steal", bonusText: "Steal a random ingredient from an opponent of your choice upon my completion.",
      text: "I want a dish with at least 4 umami, and at least 3 of any attribute that isn’t umami. I also need at least 2 imitation crabs. Gain 4 victory bucks and steal a random ingredient from an opponent of your choice upon my completion." },
    { id: "warhead", name: "The Warhead", difficulty: "M", reward: 4,
      min: { sour: 6, sweet: 2, salty: 2 }, otherIngredients: { exclude: ["salty", "sweet", "sour"], count: 2 },
      text: "I want a dish with at least +6 sour, at least +2 sweet, at least +2 salty, and at least two other ingredients that aren't salty, sweet, or sour. Gain 4 victory bucks upon my completion." },
    { id: "tacotrucker", name: "The Taco Trucker", difficulty: "M", reward: 4,
      min: { salty: 4, spice: 4, sour: 2 }, noModifiers: true,
      text: "I want at least +4 salty and at least +4 spicy, and +2 sour. All cards used in my dish should be ingredients, not modifiers. Grant 4 victory bucks upon my completion." },
    { id: "bulker", name: "The Bulker", difficulty: "H", reward: 5,
      minIngredients: 8,
      text: "I want a dish with at least 8 ingredients. Gain 5 victory bucks upon my completion." },
    { id: "challenger", name: "The Challenger", difficulty: "H", reward: 5,
      anyAttrMin: 10, effect: "challenger", bonusText: "Gain 2 +1 modifiers for the attribute used to reach the +10 threshold.",
      text: "I want a dish with at least +10 of any attribute. Gain 5 victory bucks upon my completion and gain 2 +1 modifiers for the attribute used to reach the +10 threshold." },
    { id: "flavorexplorer", name: "The Flavor Explorer", difficulty: "H", reward: 5,
      minIngredients: 4, attrsAtLeast: { count: 4, min: 4 }, effect: "draw1", bonusText: "Draw 1 new ingredient upon my completion.",
      text: "I want a dish with at least 4 ingredients and at least +4 in 4 of any attribute. Gain 5 victory bucks and draw 1 new ingredient upon my completion." }
  ],

  /* Tables. A die roll picks where each new customer sits */
  tables: { A: [1, 2], B: [3, 4], C: [5, 6] },

  /* Board. 32 tiles in a loop, read clockwise from Start (bottom left).
     Table A sits in the middle of the top side, B on the right side, C on the bottom side.
     Mix: 11 ingredient, 11 quick-time, 4 market, 3 tables, 2 kitchens, 1 start */
  board: [
    "start", "ingredient", "quick", "quick", "ingredient", "market", "ingredient", "quick",
    "kitchen", "ingredient", "quick", "quick", "tableA", "market", "ingredient", "ingredient",
    "quick", "quick", "ingredient", "ingredient", "tableB", "market", "quick", "ingredient",
    "kitchen", "quick", "ingredient", "quick", "tableC", "ingredient", "market", "quick"
  ],

  tileInfo: {
    start:      { name: "Start",      text: "All chefs begin here" },
    ingredient: { name: "Ingredient", text: "Draw 1 ingredient" },
    quick:      { name: "Quick-Time", text: "Draw 1 quick-time card" },
    market:     { name: "Market",     text: "Take 1 from the market" },
    kitchen:    { name: "Kitchen",    text: "Take 2 modifiers. Once per lap" },
    customer:   { name: "Table",      text: "Serve the customer sitting here. Refreshes passive powers" }
  },

  players: [
    { id: "tomato",    name: "Tomato",    color: "#E04F3E", dark: "#A8301F" },
    { id: "blueberry", name: "Blueberry", color: "#3D6FD9", dark: "#22479E" },
    { id: "basil",     name: "Basil",     color: "#3FA34D", dark: "#25702F" },
    { id: "mango",     name: "Mango",     color: "#F5A623", dark: "#B9730A" }
  ]
};
