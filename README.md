# Culinary Chaos

INFO 280 group prototype by Joshua Ton, Shin Jingjang, Quang Nguyen, and Bryant Le.

A cooking strategy board game. Move 2 chefs around the restaurant, grab ingredients, and cook dishes for customers. First chef to 10 victory bucks wins.

Play it at https://bryantle.net/info280boardgame/

## What's in here

| Page | What it does |
| --- | --- |
| `index.html` | The game. Opens on a menu with Local Play, Online Play, and the original INFO 280 version. |
| `catalogue.html` | Card Catalogue. Every card with its design, text, traits, and copy count. Search and filter. |
| `patchnotes.html` | Patch Notes. Every update, newest first, split into 7 sections. |
| `print.html` | Print sheets for every card plus the board. Poker size or 3x5 index cards. |
| `gallery.html` | Every card design on one page. The export script uses it. |
| `original/` | A frozen copy of the game from Dec 8, before the post INFO 280 update. This is the version for grading. Don't edit it. |
| `rulebook.pdf` | The team's rulebook, updated Dec 13 at 8:00pm PST, as is. How to play opens it. |
| `assets/` | Ready made exports. Card PNGs, board PNG, print PDFs, and the card database CSV. |

## Local play

Pass and play for 2 to 4 people on one screen.

1. Before you roll, you can discard 3 ingredients to take 1 from the market. A Coupon drops that to 1.
2. Roll both dice. Split the moves between your 2 chefs and use every one.
3. Trigger the tiles you landed on in any order. Only chefs that moved trigger.
4. Trade, then end your turn.

The board handles the rest. Robber and Lifeline prompts, market refills, the Vendor lock, kitchen modifiers and the kitchen lock, seating customers with a die roll, discards shuffling back into their deck, and every chef lead.

Serving a customer opens a checker that adds up the dish and turns green when it meets every requirement. It checks the supplemental rule and lets you pick what each Cracker counts as. "Serve anyway" is there for house rules during playtests.

Quick-time minigames like Narwhal or Categories still happen at the table. The card pops up with buttons to record who won, and the board moves the cards for you.

Other things worth knowing.

* Glitch and Imitation Crab show a green "Use" tag in your hand on your turn. Click one and a Use button shows up in the middle of the card. Press it to play the card. Your chef lead card works the same way on your turn for The Vendor's lock and The Investor's shield.
* The Sous Chef's extra tile shows up on its own with a purple dashed outline marked +1. Take it or press Skip extra tile.
* The tiles under the current player's chefs glow in that player's color.
* Powers show as Power ready or Power used next to each player. They come back when that player lands on a table.
* Every pop-up names whose choice it is and has a View board button.
* The turn timer sits in the top right. It resets every turn, turns orange in the last 30 seconds, and beeps when time's up. It never ends a turn on its own.
* Undo steps back one action. The game saves in your browser, so refreshing won't lose it.
* Hover a tile to read it. Hover any small card to see it big.

## Online play

Everyone plays from their own device.

1. One person picks Online Play, then Create Room. They name the room and set a 4 digit PIN.
2. Everyone else picks Online Play, finds the room in the list, and types the PIN.
3. In the room, each player sets their name and chef lead. The host can kick players, set the turn timer, turn order, and who goes first.
4. The host presses Start once 2 or more players join.

Only the current player can act. Everyone sees the same board. Your hand shows first, and the name tabs on the hand panel let you look at anyone else's. You can only play from your own.

Anyone can press Undo. Every other player gets a pop-up listing what would be undone, and the undo only goes through if everyone agrees. Rock Paper Scissors and Shadow Boxing get played on screen with both players picking at the same time. Narwhal and Groundhog stay out of the deck in online games.

How it works. The host's browser runs the whole game. Every device talks through a free public relay (MQTT over a secure WebSocket at broker.emqx.io, with HiveMQ and Mosquitto as backups), so there's no server to run.

Some limits to know about.

* The host has to keep their tab open. If the host leaves, the game ends for everyone.
* If a player drops, they can rejoin from the room list with the PIN. While they're gone, the host can press "Decide for them" so the game keeps moving.
* The relay is public. The PIN keeps strangers out of the room, but it travels over the relay in plain text, so don't use a PIN you use anywhere else.

To test online play on one computer, run a local MQTT broker with WebSockets and add `?broker=ws://localhost:8888` to the page address on every tab.

## Card Catalogue and Patch Notes

Both pages read `js/data.js`, so they always match the game. The catalogue flags cards that are new or changed in the latest update.

Patch notes live in `js/patchnotes.js`. Add a new object to the top of the `PATCHES` list for the next update. Each one has the same 7 sections. Website Updates, System Updates, Chef Leads, Ingredients, Quick-Times, Customers, and QoL & Bug Fixes.

## Print sheets

Open `print.html` (or Print cards in the Card Catalogue), pick your options, and print at 100% scale with background graphics on.

* Card size. Poker 2.5 x 3.5 in (9 per page) or index card 3 x 5 in (4 per page).
* Backs. Turn on back pages for 2 sided printing and flip on the long edge.
* Board. One letter page, 4 letter pages that tape into a 15 inch board, or one 11 x 17 page.

Prebuilt PDFs live in `assets/print/` if you just want to print.

## Changing cards

All card text, numbers, copy counts, and the board layout live in one file, `js/data.js`. Change it and every page updates. The only exception is `original/`, which keeps its own copy on purpose.

After editing, regenerate the PNGs and PDFs in `assets/` like this.

```
pip install playwright
python -m playwright install chromium
python tools/export.py
```

## Placeholders for the team to decide

* Copy counts for Heart of the Die and Lifeline. They have 2 copies each for now. With the balance patch counts, the quick-time deck is 47 cards in local play and 41 online.
* The board tile mix. 32 tiles. 11 ingredient, 11 quick-time, 4 market, 3 tables, 2 kitchens, 1 start.
* Starting hand size. The rulebook doesn't give one, so players start with 0 and the Line Cook starts with 2.

## The rulebook

`rulebook.pdf` is the team's rulebook updated Dec 13 at 8:00pm PST, as is. It covers the 3 lettered tables, the kitchen lock, and modifiers. A few spots still don't match the game, so the team may want to update them.

* It lists 8 chef lead cards. The game has 10.
* It says modifiers give +1 or −1. The Dec 13 update removed −1 modifiers, so every modifier is +1.
* It lists 4 chef avatars. Each player moves 2, so a 4 player game uses 8.
* It doesn't mention that discarded ingredients and modifiers shuffle back into their deck, or that quick-time and customer cards use discard piles.
* It doesn't cover Passive Powers. Those are explained on the chef lead cards.

`original/` keeps the Dec 8 rulebook so the INFO 280 version stays as it was.

To update the rulebook, download the new version as a PDF and replace `rulebook.pdf`. How to play always opens whatever file is there.

## Rules calls made while building

The team's text left a few things open. Here's how the board reads them, so the team can change any of them.

* **Health Inspection.** "Half of their initial hand size" uses the hand they hold when the card gets drawn. A player with 9 ingredients keeps 4.
* **Unicorn.** The card says "if the ingredient in the dish was a meteorite chunk," but the dish needs 3 ingredients now. The bonus pays out if any Meteorite Chunk is in the dish.
* **The Silent, The Investor, and Lifeline.** All three cover having to discard an ingredient or getting one stolen, on any turn. Narwhal and Groundhog count, since they make you discard an ingredient to give away. None of them stop Health Inspection, and none cover modifiers (so Kitchen Sweep always hits).
* **Which one goes first.** If a player has more than one, the Investor shield gets used up first, then the board asks about Lifeline, then The Silent. The Silent asks before it fires so you can save it for something bigger. The Investor shield fires on its own since you paid for it.
* **The Taco Trucker.** "All cards used in my dish should be ingredients" means no modifier cards in the dish. Glitch, Imitation Crab, Cracker, and Meteorite Chunk are ingredients, so they're fine.
* **Passive Powers.** A power refreshes when one of that player's chefs triggers a table tile, empty or occupied.
* **The Vendor's lock.** The locked slot is off limits for market tiles and market swaps alike.
* **Categories.** If the player who drew the card loses, the next player in turn order picks the face down card.
* **The Challenger.** If more than one attribute hits +10, the player picks which modifiers to take.
* **Heart of the Die.** Each player picks a different number.
* **The Unc.** The card said "victory points." It says victory bucks now like every other card.

## Put it online

GitHub Pages deploys the `main` branch automatically. The game lives at https://bryantle.net/info280boardgame/ and updates a minute or two after each push.

## Credits

All art is original SVG drawn for this project. Fonts are Fredoka and Nunito under the SIL Open Font License (see `fonts/`). Online play uses mqtt.js under the MIT License (see `js/vendor/LICENSE_mqtt.md`).
