/*
  GAME DATA
  This is the one file the team edits. Change a name, a number, or a count here
  and the digital board, the print sheets, and the card exports all update.

  Card text comes straight from the rulebook and card list.
  Copy counts and the board layout are PLACEHOLDERS that add up to the deck sizes
  in the rulebook. Josh and Shin should set the real numbers.
*/

window.GAME = {
  title: "Culinary Chaos",
  subtitle: "A cooking strategy board game",
  winBucks: 10,
  startingIngredients: 0,          // rulebook gives no starting hand. Line Cook adds 1.
  marketSlots: 3,
  kitchenTake: 2,                  // modifiers taken on a kitchen tile (Hoarder takes 3)
  // After a player uses a kitchen, they can't land on any kitchen until one of their chefs passes Start.
  marketSwapCost: 3,               // ingredients discarded to grab from the market before your turn
  // Ingredients and modifiers are separate. Only ingredient cards count as "ingredients"
  // on customer cards, Health Inspection, and market swaps. A dish needs at least 1 ingredient.

  attributes: [
    { id: "sweet",  name: "Sweet",  color: "#EE7FAA" },
    { id: "salty",  name: "Salty",  color: "#4F9BE0" },
    { id: "sour",   name: "Sour",   color: "#E9B923" },
    { id: "bitter", name: "Bitter", color: "#4F9550" },
    { id: "umami",  name: "Umami",  color: "#A0673E" },
    { id: "spice",  name: "Spice",  color: "#E2523B" },
    { id: "tart",   name: "Tart",   color: "#9466CF" }
  ],

  /* 67 ingredient cards. 17 Imitation Crabs make up 25% of the deck */
  ingredients: [
    { id: "salt",        name: "Salt",            count: 6, stats: { salty: 2 },  supplemental: true },
    { id: "sugar",       name: "Sugar",           count: 6, stats: { sweet: 2 },  supplemental: true },
    { id: "citricacid",  name: "Citric Acid",     count: 4, stats: { sour: 2 },   supplemental: true },
    { id: "lime",        name: "Lime",            count: 5, stats: { sour: 2 } },
    { id: "jalapeno",    name: "Jalapeño",        count: 5, stats: { spice: 2 } },
    { id: "greenapple",  name: "Green Apple",     count: 5, stats: { tart: 2 } },
    { id: "bittermelon", name: "Bittermelon",     count: 4, stats: { bitter: 4 } },
    { id: "mushrooms",   name: "Mushrooms",       count: 6, stats: { umami: 2 } },
    { id: "meteorite",   name: "Meteorite Chunk", count: 2, stats: {}, bonusBucks: 1,
      text: "If this is used in a dish, +1 victory buck." },
    { id: "glitch",      name: "Glitch",          count: 3, stats: {}, onDraw: "glitch",
      text: "Upon drawing this, discard and draw 2 new ingredients." },
    { id: "cracker",     name: "Cracker",         count: 4, stats: {}, wild: 2, supplemental: true,
      text: "+2 any characteristic of your choice." },
    { id: "imitationcrab", name: "Imitation Crab", count: 17, stats: {}, onDraw: "steal",
      text: "Upon drawing this or buying it from the market, discard it. Pick an opponent and steal 1 random ingredient from them." }
  ],
  supplementalText: "Another non-supplemental ingredient must be played with me to be a valid dish.",

  /* 70 modifier cards. Five +1 and five -1 for every attribute */
  modifierCopies: 5,
  modifierText: "Adds {value} {attr} to a dish. Modifiers are not ingredients.",

  /* 30 quick-time cards */
  quickTimes: [
    { id: "rps",        name: "Rock Paper Scissors", count: 3, icon: "rps",
      text: "Pick another player. The first player to 2 games of RPS takes an ingredient from the loser at random." },
    { id: "narwhal",    name: "Narwhal",             count: 3, icon: "narwhal",
      text: "The last player to raise their hand out fully extended must discard an ingredient of their choice and give it to the player who drew this card." },
    { id: "groundhog",  name: "Groundhog",           count: 3, icon: "groundhog",
      text: "The last player to put their hand on the ground (not the table) must discard an ingredient of their choice and give it to the player who drew this card." },
    { id: "coupon",     name: "Coupon",              count: 2, icon: "coupon", keep: true,
      text: "Keep this card in your play area. On your next turn, you can discard this card to discard only 1 ingredient when acquiring an ingredient from the market." },
    { id: "cultivate",  name: "Cultivate",           count: 2, icon: "cultivate",
      text: "Choose an ingredient in your hand and grab a copy of it from the ingredient deck. Then, reshuffle the ingredient deck." },
    { id: "victorybuck",name: "Victory Buck",        count: 1, icon: "buck", keep: true, bucks: 1,
      text: "Place this card in your play area. +1 victory buck." },
    { id: "robber",     name: "Robber",              count: 2, icon: "robber", keep: true,
      text: "Place this card in your play area. Whenever someone draws a new ingredient from the ingredient deck, you have the option to discard this and steal their recently drawn ingredient." },
    { id: "categories", name: "Categories",          count: 3, icon: "categories",
      text: "The player who drew this picks a category (e.g. car brands, elements on the periodic table). Go around the table until one player cannot name something in time. The loser must discard one of their ingredients." },
    { id: "nhie",       name: "Never Have I Ever",   count: 2, icon: "nhie",
      text: "The player who drew this must think of a “never have I ever” prompt that is true for the player. All other players who have done that prompt must give the player an ingredient." },
    { id: "inspection", name: "Health Inspection",   count: 2, icon: "inspection",
      text: "Anyone holding 7+ ingredients discards down to 3." },
    { id: "fire",       name: "Kitchen Fire",        count: 4, icon: "fire",
      text: "Roll a die. If you roll a 1 or 2, discard 1 ingredient." },
    { id: "tastetest",  name: "Taste Test",          count: 3, icon: "tastetest",
      text: "The active player names an attribute, and whoever has the most of it in hand draws an ingredient card." }
  ],

  /* 8 chef lead cards */
  chefLeads: [
    { id: "gatherer",  name: "The Gatherer",  text: "Whenever I land on an ingredient tile, I have the option to discard one of my ingredients to draw 2 ingredients instead of 1." },
    { id: "vendor",    name: "The Vendor",    text: "Whenever an ingredient is bought from the market, I may search through the ingredient deck and put an ingredient of my choice into the market and reshuffle the ingredient deck." },
    { id: "silent",    name: "The Silent",    text: "Prevent the next time I must give or discard a card when it is not my turn. Refresh this effect when my turn starts again." },
    { id: "chaotic",   name: "The Chaotic",   text: "At the end of my turn, draw a quick-time card regardless of the tile I landed on." },
    { id: "linecook",  name: "The Line Cook", text: "Start the game with 1 ingredient card." },
    { id: "souschef",  name: "The Sous Chef", text: "Once per turn, move 1 extra tile." },
    { id: "critic",    name: "The Food Critic", text: "You can peek at the next customer before it's placed." },
    { id: "hoarder",   name: "The Hoarder",   text: "When landing on a kitchen tile, take 3 modifiers instead of 2." }
  ],

  /* 10 customer cards
     min = at least, max = no more than
     minIngredients / maxIngredients / exactIngredients count ingredient cards only (never modifiers)
     anyAttrMin = at least this much of any one attribute */
  customers: [
    { id: "dessertdiner", name: "Dessert Diner", difficulty: "E", reward: 2,
      min: { sweet: 5 }, minIngredients: 3,
      text: "I want a dish with at least +5 sweet and contains at least 3 ingredients. Gain 2 victory bucks upon my completion." },
    { id: "deepfried", name: "Deep Fried Fiend", difficulty: "M", reward: 3,
      min: { salty: 3, umami: 3 }, minIngredients: 4,
      text: "I want a dish with at least +3 salty, at least +3 umami, and contains at least 4 ingredients. Gain 3 victory bucks upon my completion." },
    { id: "seafood", name: "Seafood Boiler", difficulty: "M", reward: 4,
      min: { salty: 2, umami: 4, spice: 2 }, minIngredients: 6,
      text: "I want a dish with at least +2 salty, +4 umami, +2 spice, and contains at least 6 ingredients. Gain 4 victory bucks upon my completion." },
    { id: "unicorn", name: "Unicorn", difficulty: "M", reward: 1,
      exactIngredients: 1, bonusIf: { ingredient: "meteorite", bucks: 2 },
      bonusText: "If the ingredient in the dish was a meteorite chunk, gain an additional 2 victory bucks.",
      text: "I want a dish with only 1 ingredient. Gain 1 victory buck upon my completion. If the ingredient in the dish was a meteorite chunk, gain an additional 2 victory bucks." },
    { id: "sourpatch", name: "The Sour Patch Kid", difficulty: "E", reward: 2,
      min: { sour: 2, sweet: 2 }, maxIngredients: 3,
      text: "I want a dish with at least +2 sour, at least +2 sweet, and contains 3 or less ingredients. Gain 2 victory bucks upon my completion." },
    { id: "unc", name: "The Unc", difficulty: "E", reward: 3,
      min: { bitter: 6 }, max: { sweet: 2 }, minIngredients: 3,
      text: "I want a dish with at least +6 bitter, no more than +2 sweet, and contains at least 3 ingredients. Gain 3 victory bucks upon my completion." },
    { id: "challenger", name: "The Challenger", difficulty: "H", reward: 6,
      anyAttrMin: 10,
      text: "I want a dish with at least +10 of any attribute. Gain 6 victory bucks upon my completion." },
    { id: "olivegardener", name: "The Olive Gardener", difficulty: "H", reward: 5,
      min: { salty: 2, umami: 2, tart: 4, spice: 1 }, quote: "I want a spaghetti dish.",
      text: "I want a spaghetti dish. It should have at least +2 salty, +2 umami, +4 tart, +1 spice. Gain 5 victory bucks upon my completion." },
    { id: "warhead", name: "The Warhead", difficulty: "M", reward: 3,
      min: { sour: 6 }, max: { salty: 2 }, minIngredients: 3,
      text: "I want a dish with at least +6 sour, no more than +2 salty, and contains at least 3 ingredients. Gain 3 victory bucks upon my completion." },
    { id: "bulker", name: "The Bulker", difficulty: "M", reward: 5,
      minIngredients: 7,
      text: "I want a dish with at least 7 ingredients. Gain 5 victory bucks upon my completion." }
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
    customer:   { name: "Table",      text: "Serve the customer sitting here" }
  },

  players: [
    { id: "tomato",    name: "Tomato",    color: "#E04F3E", dark: "#A8301F" },
    { id: "blueberry", name: "Blueberry", color: "#3D6FD9", dark: "#22479E" },
    { id: "basil",     name: "Basil",     color: "#3FA34D", dark: "#25702F" },
    { id: "mango",     name: "Mango",     color: "#F5A623", dark: "#B9730A" }
  ]
};
