/* PRINT SHEETS. Lays every card onto letter pages with cut lines. */
(function () {
  const G = window.GAME, R = window.RENDER;
  const $ = (s) => document.querySelector(s);
  const DECKS = [
    { id: "ingredient", name: "Ingredients" },
    { id: "modifier", name: "Modifiers" },
    { id: "quick", name: "Quick-Time" },
    { id: "customer", name: "Customers" },
    { id: "chef", name: "Chef leads" }
  ];
  const params = new URLSearchParams(location.search);
  const opt = {
    size: params.get("size") || "poker",
    copies: params.get("copies") || "all",
    backs: params.get("backs") || "none",
    board: params.get("board") || "letter",
    decks: new Set((params.get("decks") || DECKS.map((d) => d.id).join(",")).split(","))
  };

  $("#ptitle").textContent = G.title;
  document.title = `${G.title} · Print sheets`;
  $("#optSize").value = opt.size; $("#optCopies").value = opt.copies; $("#optBacks").value = opt.backs; $("#optBoard").value = opt.board;
  $("#optDecks").innerHTML = DECKS.map((d) => `<label><input type="checkbox" value="${d.id}"${opt.decks.has(d.id) ? " checked" : ""}> ${d.name}</label>`).join("");

  function build() {
    const per = opt.size === "poker" ? { cols: 3, rows: 3 } : { cols: 2, rows: 2 };
    const perPage = per.cols * per.rows;
    const list = [];
    R.catalog().forEach((c) => {
      if (!opt.decks.has(c.kind)) return;
      const n = opt.copies === "all" ? c.count : 1;
      for (let i = 0; i < n; i++) list.push(c);
    });
    const pages = [];
    let total = 0;
    for (let i = 0; i < list.length; i += perPage) {
      const chunk = list.slice(i, i + perPage);
      total++;
      pages.push(sheet(`<div class="grid grid--${opt.size}">${chunk.map((c) => `<div class="cell">${R.card(c)}</div>`).join("")}</div>`, `Fronts · page ${total}`));
      if (opt.backs === "duplex") {
        // mirror each row so backs line up when flipped on the long edge
        const cells = [];
        for (let r = 0; r < per.rows; r++) {
          const row = [];
          for (let col = 0; col < per.cols; col++) {
            const c = chunk[r * per.cols + col];
            row.push(c ? `<div class="cell">${R.backCard(c.kind)}</div>` : `<div class="cell" style="outline:none"></div>`);
          }
          cells.push(...row.reverse());
        }
        while (cells.length && cells[cells.length - 1].includes('outline:none')) cells.pop();
        pages.push(sheet(`<div class="grid grid--${opt.size}">${cells.join("")}</div>`, `Backs for page ${total}`));
      }
    }
    if (opt.board === "letter") pages.unshift(sheet(`<div class="boardpage">${R.boardHTML("print")}</div>`, "Board"));
    if (opt.board === "tabloid") pages.unshift(sheet(`<div class="boardpage">${R.boardHTML("print")}</div>`, "Board · 11 x 17", "tabloid"));
    if (opt.board === "poster") {
      const q = [[0, 0, "top left"], [-7.5, 0, "top right"], [0, -7.5, "bottom left"], [-7.5, -7.5, "bottom right"]];
      pages.unshift(...q.map(([x, y, name]) => sheet(`<div class="quad"><div class="boardpage" style="left:${x}in;top:${y}in">${R.boardHTML("print")}</div></div><div class="quad__note">Board ${name}. Trim on the dashed line and tape the 4 pieces together.</div>`, `Board · ${name}`)));
    }
    $("#pages").innerHTML = pages.join("");
    $("#pcount").textContent = `${list.length} cards · ${pages.length} pages`;
  }
  function sheet(inner, label, kind = "") {
    return `<section class="sheet${kind ? " sheet--" + kind : ""}">${inner}<div class="sheet__label">${R.esc(G.title)} · ${label}</div></section>`;
  }

  document.querySelector(".ptool").addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "optSize") opt.size = t.value;
    if (t.id === "optCopies") opt.copies = t.value;
    if (t.id === "optBacks") opt.backs = t.value;
    if (t.id === "optBoard") opt.board = t.value;
    if (t.type === "checkbox") t.checked ? opt.decks.add(t.value) : opt.decks.delete(t.value);
    build();
  });
  $("#btnPrint").onclick = () => document.fonts.ready.then(() => window.print());
  build();
  window.__printReady = document.fonts.ready.then(() => true);
})();
