# Culinary Chaos

INFO 280 group prototype by Joshua Ton, Shin Jingjang, Quang Nguyen, and Bryant Le.

A cooking strategy board game. Move 2 chefs around the restaurant, grab ingredients, and cook dishes for customers. First chef to 10 victory bucks wins.

Everything here follows the rulebook and card list.

## What's in here

| Page | What it does |
| --- | --- |
| `index.html` | Digital board. Hot seat play for 2 to 4 people on one screen. |
| `print.html` | Print sheets for every card plus the board. Poker size or 3x5 index cards. |
| `gallery.html` | Every card design on one page with copy counts. |
| `rulebook.pdf` | The rulebook with pictures. The board's How to play button opens it. Built from `rulebook.html`. |
| `assets/` | Ready made exports. Card PNGs, board PNG, print PDFs, and the card database CSV. |

### Digital board

The board runs the rulebook turn loop for you.

1. Before you roll, you can discard 3 ingredients to take 1 from the market. A Coupon drops that to 1.
2. Roll both dice. Split the moves between your 2 chefs and use every one.
3. Trigger the tiles you landed on in any order. Only chefs that moved trigger.
4. Trade, then end your turn.

It handles the rest automatically. Glitch redraws, Imitation Crab steals, the Robber steal prompt, the market refill (with the Vendor's pick), kitchen modifiers (3 for the Hoarder), the kitchen lock, and seating customers with a die roll. Each chef lead's passive works too.

Serving a customer opens a checker that adds up the dish and turns green when it meets every requirement. It also checks the supplemental rule and lets you pick what each Cracker counts as. "Serve anyway" is there for house rules during playtests.

Quick-time minigames (Rock Paper Scissors, Narwhal, Categories, and so on) still happen at the table. The card pops up with buttons to record who won, and the board moves the cards for you.

Every pop-up has a View board button. It hides the pop-up so you can check the board, hands, or customers, and a Back to pop-up button brings it right back.

Each hand shows ingredients, modifiers, and the play area (kept quick-time cards like Coupon or Robber) in separate rows.

There's a turn timer in the top right. Pick the length on the setup screen (off, or 1 to 5 minutes per turn) and change or pause it anytime from the toolbar. It resets every turn, turns orange in the last 30 seconds, and beeps when time's up. It never ends a turn on its own.

The table with a customer glows, shows the customer's face, and gets an "Order up!" tag. The middle of the board shows the current customer big, with a "Seated at Table" banner.

Hover a board tile to see what it does. Undo steps back one action. The game saves in your browser, so refreshing won't lose it. Hover any small card to see it big.

### Print sheets

Open `print.html`, pick your options, and print at 100% scale with background graphics on.

* Card size. Poker 2.5 x 3.5 in (9 per page) or index card 3 x 5 in (4 per page).
* Backs. Turn on back pages for 2 sided printing and flip on the long edge.
* Board. One letter page, 4 letter pages that tape into a 15 inch board, or one 11 x 17 page.

Prebuilt PDFs live in `assets/print/` if you just want to print.

## Changing cards

All card text, numbers, copy counts, and the board layout live in one file, `js/data.js`. Change it and every page updates.

After editing, regenerate the PNGs and PDFs in `assets/` like this.

```
pip install playwright
python -m playwright install chromium
python tools/export.py
```

## Placeholders for the team to decide

These aren't in the rulebook yet, so the current numbers are stand ins that match the deck sizes.

* Copy counts for the ingredient and quick-time cards. The ingredient deck is 67 cards now (50 regular plus 17 Imitation Crabs).
* The board tile mix. Right now it's 32 tiles. 11 ingredient, 11 quick-time, 4 market, 3 tables, 2 kitchens, 1 start.
* Starting hand size. The rulebook doesn't give one, so players start with 0 and the Line Cook starts with 1.

## Rule changes since the rulebook

These came from the team after the first draft. `rulebook.pdf` already includes them.

* **Kitchens.** A kitchen gives 2 modifiers (the Hoarder takes 3). After a player uses a kitchen, neither of their chefs can land on a kitchen again until one of them passes Start. The board only has 2 kitchens now, in the top left and bottom right corners.
* **Tables.** There are 3 tables instead of 6. Table A sits in the middle of the top side, Table B on the right side, and Table C on the bottom side. A die roll seats each new customer. 1 or 2 is Table A, 3 or 4 is Table B, and 5 or 6 is Table C. The old table tiles and the top right kitchen became quick-time tiles. A few ingredient and market tiles slid one space so every side keeps its mix.
* **Imitation Crab.** A new ingredient card that makes up 25% of the ingredient deck (17 of 67). It never stays in your hand. When you draw it or buy it from the market, it gets discarded, you pick an opponent, and you steal 1 random ingredient from them.

## The rulebook PDF

`rulebook.html` lays out the team's rulebook text with pictures of the board, tiles, cards, and dice. Card counts, the kitchen number, and the table rolls come from `js/data.js`, so running the export keeps the PDF in sync.

The wording is the team's. The only edits are for the rule changes above, plus one grammar fix.

* Title is Culinary Chaos instead of "TCG Name."
* Game Contents says 67 ingredient cards.
* How to Start explains which die rolls go to Tables A, B, and C.
* Kitchen Tile says 2 modifiers, explains the kitchen lock, and says modifiers aren't ingredients.
* Customer Tile is labeled Tables A, B, C.
* "if you rolled a 8" is now "if you rolled an 8."

If the team writes its own version, export it as a PDF named `rulebook.pdf` and replace the file in this repo. The How to play button will open the new one.

## Ingredients vs modifiers

Ingredients and modifiers are separate card types. Modifiers add +1 or −1 to a dish's flavor, but they never count as ingredients. That means every "ingredients" requirement on a customer card (including The Bulker's 7) and Health Inspection's 7+ count only use ingredient cards. A dish needs at least 1 ingredient card. The rulebook still calls modifiers "supplemental ingredients," so that line should get updated.

## Rules questions found while building

* The scoring example (2 salt + 1 sugar) breaks the supplemental rule, since all 3 cards are supplemental.
* A Glitch that flips into the market gets discarded and replaced. The rulebook only covers drawing one.
* Small text fixes on the cards. The Unc and The Warhead said "victory points," and the Vendor said "brought" instead of "bought."
* The Bulker now reads "at least 7 ingredients" instead of "at least 7 cards," so modifiers can't pad the count.

## Put it online

GitHub Pages deploys the `main` branch automatically. The board lives at https://bryantle.net/info280boardgame/ and updates a minute or two after each push.

## Credits

All art is original SVG drawn for this project. Fonts are Fredoka and Nunito under the SIL Open Font License (see `fonts/`).
