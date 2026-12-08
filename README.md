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
| `assets/` | Ready made exports. Card PNGs, board PNG, print PDFs, and the card database CSV. |

### Digital board

The board runs the rulebook turn loop for you.

1. Before you roll, you can discard 3 ingredients to take 1 from the market. A Coupon drops that to 1.
2. Roll both dice. Split the moves between your 2 chefs and use every one.
3. Trigger the tiles you landed on in any order. Only chefs that moved trigger.
4. Trade, then end your turn.

It handles the rest automatically. Glitch redraws, the Robber steal prompt, the market refill (with the Vendor's pick), kitchen modifiers (4 for the Hoarder), and placing customers with a die roll. Each chef lead's passive works too.

Serving a customer opens a checker that adds up the dish and turns green when it meets every requirement. It also checks the supplemental rule and lets you pick what each Cracker counts as. "Serve anyway" is there for house rules during playtests.

Quick-time minigames (Rock Paper Scissors, Narwhal, Categories, and so on) still happen at the table. The card pops up with buttons to record who won, and the board moves the cards for you.

Every pop-up has a View board button. It hides the pop-up so you can check the board, hands, or customers, and a Back to pop-up button brings it right back.

Each hand shows ingredients, modifiers, and the play area (kept quick-time cards like Coupon or Robber) in separate rows.

Undo steps back one action. The game saves in your browser, so refreshing won't lose it. Hover any small card to see it big.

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

* Copy counts for the 50 ingredient cards and 30 quick-time cards.
* The board tile mix. Right now it's 32 tiles. 11 ingredient, 7 quick-time, 6 tables, 4 market, 3 kitchen, 1 start.
* Starting hand size. The rulebook doesn't give one, so players start with 0 and the Line Cook starts with 1.

## Ingredients vs modifiers

Ingredients and modifiers are separate card types. Modifiers add +1 or −1 to a dish's flavor, but they never count as ingredients. That means every "ingredients" requirement on a customer card (including The Bulker's 7) and Health Inspection's 7+ count only use ingredient cards. A dish needs at least 1 ingredient card. The rulebook still calls modifiers "supplemental ingredients," so that line should get updated.

## Rules questions found while building

* The scoring example (2 salt + 1 sugar) breaks the supplemental rule, since all 3 cards are supplemental.
* A Glitch that flips into the market gets discarded and replaced. The rulebook only covers drawing one.
* Small text fixes on the cards. The Unc and The Warhead said "victory points," and the Vendor said "brought" instead of "bought."
* The Bulker now reads "at least 7 ingredients" instead of "at least 7 cards," so modifiers can't pad the count.

## Put it online

In this repo's GitHub settings, open Pages and deploy from the `main` branch root. The board then lives at `https://bryantle9.github.io/info280boardgame/`.

## Credits

All art is original SVG drawn for this project. Fonts are Fredoka and Nunito under the SIL Open Font License (see `fonts/`).
