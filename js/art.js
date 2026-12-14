/*
  ART
  Every illustration is hand drawn SVG so it prints sharp at any size.
  ART.ingredient(id), ART.attr(id), ART.chef(id), ART.customer(id),
  ART.quick(icon), ART.tile(type), ART.buck(), ART.token(color, label)
*/
(function () {
  const O = "#4A2C1D";          // outline brown
  const W = 5;                  // outline width at 200px art size
  const BLUSH = "#F7A1B5";
  const st = (w = W) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const svg = (inner, vb = "0 0 200 200") =>
    `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  const shadow = (cx = 100, cy = 182, rx = 52) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${Math.max(5, rx * 0.15)}" fill="#000" opacity="0.10"/>`;

  /* ---------- faces ---------- */
  function eyes(cx, cy, s, kind) {
    const dx = 15 * s, r = 6.2 * s;
    const L = cx - dx, R = cx + dx;
    const one = (x) => {
      switch (kind) {
        case "happy":
          return `<path d="M${x - r} ${cy + r * 0.4} Q${x} ${cy - r * 1.2} ${x + r} ${cy + r * 0.4}" fill="none" ${st(4.5 * s)}/>`;
        case "closed":
          return `<path d="M${x - r} ${cy - r * 0.2} Q${x} ${cy + r} ${x + r} ${cy - r * 0.2}" fill="none" ${st(4.5 * s)}/>`;
        case "squint":
          return `<path d="M${x - r} ${cy} L${x + r} ${cy}" ${st(5 * s)}/>`;
        case "star":
          return `<path d="${starPath(x, cy, r * 1.35, r * 0.6, 5)}" fill="#FFD84A" ${st(2.5 * s)}/>`;
        case "swirl":
          return `<path d="M${x} ${cy} m-1 0 a1.5 1.5 0 1 1 3 0 a3.5 3.5 0 1 1 -7 0 a5.5 5.5 0 1 1 11 0 a7.5 7.5 0 1 1 -15 0" transform="translate(${x} ${cy}) scale(${s}) translate(${-x} ${-cy})" fill="none" ${st(2.8)}/>`;
        case "x":
          return `<path d="M${x - r} ${cy - r} L${x + r} ${cy + r} M${x + r} ${cy - r} L${x - r} ${cy + r}" ${st(4.5 * s)}/>`;
        case "pinch":
          return x < cx
            ? `<path d="M${x - r} ${cy - r} L${x + r} ${cy} L${x - r} ${cy + r}" fill="none" ${st(4.5 * s)}/>`
            : `<path d="M${x + r} ${cy - r} L${x - r} ${cy} L${x + r} ${cy + r}" fill="none" ${st(4.5 * s)}/>`;
        case "heart":
          return `<path d="M${x} ${cy + r} C${x - r * 2} ${cy - r * 0.2} ${x - r * 0.8} ${cy - r * 1.6} ${x} ${cy - r * 0.5} C${x + r * 0.8} ${cy - r * 1.6} ${x + r * 2} ${cy - r * 0.2} ${x} ${cy + r} Z" fill="#E2523B" ${st(2 * s)}/>`;
        default: {
          const ry = r * 1.2;
          return `<ellipse cx="${x}" cy="${cy}" rx="${r}" ry="${ry}" fill="${O}"/>` +
            `<circle cx="${x - r * 0.3}" cy="${cy - ry * 0.4}" r="${r * 0.38}" fill="#fff"/>`;
        }
      }
    };
    return one(L) + one(R);
  }
  function mouth(cx, cy, s, kind) {
    const w = 10 * s;
    switch (kind) {
      case "open":
        return `<path d="M${cx - w} ${cy - 2 * s} Q${cx} ${cy + 16 * s} ${cx + w} ${cy - 2 * s} Z" fill="#B23A3A" ${st(3.5 * s)}/>` +
          `<path d="M${cx - w * 0.45} ${cy + 6 * s} Q${cx} ${cy + 2 * s} ${cx + w * 0.45} ${cy + 6 * s}" fill="none" stroke="#F58A8A" stroke-width="${3 * s}" stroke-linecap="round"/>`;
      case "grin":
        return `<path d="M${cx - w * 1.3} ${cy - 3 * s} Q${cx} ${cy + 16 * s} ${cx + w * 1.3} ${cy - 3 * s} Z" fill="#fff" ${st(3.5 * s)}/>`;
      case "flat":
        return `<path d="M${cx - w * 0.7} ${cy} L${cx + w * 0.7} ${cy}" ${st(4 * s)}/>`;
      case "frown":
        return `<path d="M${cx - w * 0.8} ${cy + 5 * s} Q${cx} ${cy - 5 * s} ${cx + w * 0.8} ${cy + 5 * s}" fill="none" ${st(4 * s)}/>`;
      case "o":
        return `<ellipse cx="${cx}" cy="${cy + 2 * s}" rx="${4.5 * s}" ry="${5.5 * s}" fill="#B23A3A" ${st(3 * s)}/>`;
      case "pucker":
        return `<path d="M${cx - 4 * s} ${cy - 3 * s} Q${cx + 6 * s} ${cy} ${cx - 4 * s} ${cy + 3 * s} Q${cx + 6 * s} ${cy + 6 * s} ${cx - 4 * s} ${cy + 9 * s}" fill="none" ${st(3.5 * s)}/>`;
      case "zip": {
        let d = `M${cx - w * 1.1} ${cy} L${cx + w * 1.1} ${cy}`;
        let t = "";
        for (let i = -3; i <= 3; i++) t += `M${cx + i * 3.2 * s} ${cy - 3 * s} L${cx + i * 3.2 * s} ${cy + 3 * s}`;
        return `<path d="${d}" ${st(4 * s)}/><path d="${t}" ${st(2 * s)}/>`;
      }
      case "smirk":
        return `<path d="M${cx - w * 0.8} ${cy + 2 * s} Q${cx + w * 0.2} ${cy + 8 * s} ${cx + w} ${cy - 3 * s}" fill="none" ${st(4 * s)}/>`;
      case "wavy":
        return `<path d="M${cx - w} ${cy + 2 * s} q${w / 4} ${-5 * s} ${w / 2} 0 t${w / 2} 0 t${w / 2} 0 t${w / 2} 0" fill="none" ${st(3.5 * s)}/>`;
      case "stuffed":
        return `<path d="M${cx - w * 0.5} ${cy + 2 * s} Q${cx} ${cy + 6 * s} ${cx + w * 0.5} ${cy + 2 * s}" fill="none" ${st(3.5 * s)}/>`;
      default:
        return `<path d="M${cx - w * 0.8} ${cy - 1 * s} Q${cx} ${cy + 9 * s} ${cx + w * 0.8} ${cy - 1 * s}" fill="none" ${st(4 * s)}/>`;
    }
  }
  function face(cx, cy, s = 1, o = {}) {
    let out = "";
    if (o.blush !== false) {
      out += `<ellipse cx="${cx - 25 * s}" cy="${cy + 9 * s}" rx="${7 * s}" ry="${4.2 * s}" fill="${o.blushColor || BLUSH}" opacity="0.85"/>` +
        `<ellipse cx="${cx + 25 * s}" cy="${cy + 9 * s}" rx="${7 * s}" ry="${4.2 * s}" fill="${o.blushColor || BLUSH}" opacity="0.85"/>`;
    }
    if (o.brows === "angry") {
      out += `<path d="M${cx - 23 * s} ${cy - 13 * s} L${cx - 8 * s} ${cy - 8 * s} M${cx + 23 * s} ${cy - 13 * s} L${cx + 8 * s} ${cy - 8 * s}" ${st(4 * s)}/>`;
    } else if (o.brows === "worried") {
      out += `<path d="M${cx - 22 * s} ${cy - 9 * s} L${cx - 9 * s} ${cy - 14 * s} M${cx + 22 * s} ${cy - 9 * s} L${cx + 9 * s} ${cy - 14 * s}" ${st(3.5 * s)}/>`;
    } else if (o.brows === "raised") {
      out += `<path d="M${cx - 22 * s} ${cy - 13 * s} Q${cx - 15 * s} ${cy - 18 * s} ${cx - 8 * s} ${cy - 13 * s} M${cx + 22 * s} ${cy - 13 * s} Q${cx + 15 * s} ${cy - 18 * s} ${cx + 8 * s} ${cy - 13 * s}" fill="none" ${st(3.5 * s)}/>`;
    }
    out += eyes(cx, cy, s, o.eyes);
    out += mouth(cx, cy + 12 * s, s, o.mouth);
    return out;
  }
  function starPath(cx, cy, R, r, n) {
    let d = "";
    for (let i = 0; i < n * 2; i++) {
      const rad = i % 2 === 0 ? R : r;
      const a = (Math.PI / n) * i - Math.PI / 2;
      d += (i === 0 ? "M" : "L") + (cx + rad * Math.cos(a)).toFixed(1) + " " + (cy + rad * Math.sin(a)).toFixed(1);
    }
    return d + "Z";
  }
  const sparkle = (x, y, s = 1, c = "#FFD84A") =>
    `<path d="M${x} ${y - 10 * s} Q${x + 2 * s} ${y - 2 * s} ${x + 10 * s} ${y} Q${x + 2 * s} ${y + 2 * s} ${x} ${y + 10 * s} Q${x - 2 * s} ${y + 2 * s} ${x - 10 * s} ${y} Q${x - 2 * s} ${y - 2 * s} ${x} ${y - 10 * s} Z" fill="${c}" ${st(2 * s)}/>`;
  const hl = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="0.75"/>`;

  /* ---------- ingredients ---------- */
  const ING = {
    salt: () => svg(
      shadow(100, 180, 46) +
      `<rect x="60" y="72" width="80" height="102" rx="24" fill="#F3F7FB" ${st()}/>` +
      `<path d="M66 76 Q66 38 100 38 Q134 38 134 76 Z" fill="#B7C5D3" ${st()}/>` +
      `<rect x="56" y="68" width="88" height="15" rx="7.5" fill="#8EA1B4" ${st()}/>` +
      [[86, 54], [100, 49], [114, 54], [93, 63], [107, 63]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${O}"/>`).join("") +
      `<rect x="60" y="146" width="80" height="12" fill="#4F9BE0" opacity="0.9"/>` +
      `<rect x="60" y="72" width="80" height="102" rx="24" fill="none" ${st()}/>` +
      hl("M72 98 L72 132") +
      face(100, 112, 1, {}) +
      [[38, 44, 0], [160, 30, 20], [152, 64, -15], [44, 78, 30], [30, 112, 10]].map(([x, y, r]) =>
        `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" rx="2" fill="#fff" ${st(3)} transform="rotate(${r} ${x} ${y})"/>`).join("")
    ),
    sugar: () => svg(
      shadow(100, 176, 62) +
      // back cube
      `<polygon points="106,70 124,56 172,56 154,70" fill="#FCEAF1" ${st()}/>` +
      `<polygon points="154,70 172,56 172,106 154,120" fill="#F0D3DF" ${st()}/>` +
      `<rect x="106" y="70" width="48" height="50" fill="#fff" ${st()}/>` +
      // front cube
      `<polygon points="40,96 66,76 138,76 112,96" fill="#FCEAF1" ${st()}/>` +
      `<polygon points="112,96 138,76 138,146 112,168" fill="#F0D3DF" ${st()}/>` +
      `<rect x="40" y="96" width="72" height="72" rx="4" fill="#fff" ${st()}/>` +
      [[52, 108], [98, 112], [60, 156], [104, 152], [80, 104]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="4" fill="#F2C3D4"/>`).join("") +
      face(76, 128, 0.95, { eyes: "happy" }) +
      sparkle(40, 50, 1.2, "#EE7FAA") + sparkle(170, 140, 0.9, "#EE7FAA") + sparkle(150, 30, 0.7, "#FFD84A")
    ),
    citricacid: () => svg(
      shadow(100, 178, 46) +
      `<rect x="58" y="70" width="84" height="102" rx="20" fill="#EAF6FB" ${st()}/>` +
      `<path d="M62 132 Q80 124 100 132 T138 132 L138 152 Q138 168 122 168 L78 168 Q62 168 62 152 Z" fill="#F7D64A"/>` +
      [[74, 150], [92, 158], [110, 146], [126, 156], [84, 140], [118, 138]].map(([x, y]) => `<rect x="${x}" y="${y}" width="6" height="6" fill="#fff" opacity="0.8" transform="rotate(45 ${x + 3} ${y + 3})"/>`).join("") +
      `<rect x="58" y="70" width="84" height="102" rx="20" fill="none" ${st()}/>` +
      `<rect x="62" y="50" width="76" height="24" rx="7" fill="#E9B923" ${st()}/>` +
      `<path d="M74 56 L74 68 M88 56 L88 68 M102 56 L102 68 M116 56 L116 68 M128 56 L128 68" stroke="#C8970F" stroke-width="3"/>` +
      `<rect x="70" y="88" width="60" height="38" rx="8" fill="#fff" ${st(4)}/>` +
      face(100, 101, 0.72, { eyes: "pinch", mouth: "pucker" }) +
      hl("M67 90 L67 120") +
      sparkle(36, 92, 0.9) + sparkle(166, 70, 1.1) + sparkle(158, 150, 0.7)
    ),
    lime: () => svg(
      shadow(96, 178, 56) +
      `<path d="M150 96 Q164 98 166 108 Q156 112 148 106 Z" fill="#5E9E2F" ${st(4)}/>` +
      `<ellipse cx="92" cy="110" rx="62" ry="54" fill="#7CC242" ${st()}/>` +
      `<path d="M28 104 Q22 110 28 116" fill="#5E9E2F" ${st(4)}/>` +
      `<path d="M96 56 C 104 40 126 34 140 40 C 130 56 112 60 96 56 Z" fill="#4E9A35" ${st(4)}/>` +
      `<path d="M98 55 Q118 46 136 42" fill="none" stroke="#3B7A28" stroke-width="3"/>` +
      hl("M54 88 Q60 76 72 70") +
      [[60, 140], [118, 76], [130, 136], [70, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#5E9E2F"/>`).join("") +
      face(92, 108, 1, {}) +
      // slice
      `<circle cx="160" cy="160" r="26" fill="#4FA33A" ${st(4)}/>` +
      `<circle cx="160" cy="160" r="20" fill="#E9F6CB"/>` +
      `<circle cx="160" cy="160" r="17" fill="#B5DC5B"/>` +
      [0, 45, 90, 135].map((a) => `<path d="M${160 - 17 * Math.cos(a * Math.PI / 180)} ${160 - 17 * Math.sin(a * Math.PI / 180)} L${160 + 17 * Math.cos(a * Math.PI / 180)} ${160 + 17 * Math.sin(a * Math.PI / 180)}" stroke="#E9F6CB" stroke-width="3"/>`).join("") +
      `<circle cx="160" cy="160" r="26" fill="none" ${st(4)}/>`
    ),
    jalapeno: () => svg(
      shadow(110, 180, 54) +
      `<path d="M58 72 C54 50 90 42 106 60 C126 84 134 120 164 150 C174 162 162 176 146 170 C102 158 66 124 58 72 Z" fill="#4CAF50" ${st()}/>` +
      hl("M74 86 C80 112 98 134 118 148") +
      `<path d="M58 70 C66 54 96 50 106 60 C92 66 74 70 58 70 Z" fill="#6E8F2A" ${st(4)}/>` +
      `<path d="M82 56 C78 40 68 30 54 28" fill="none" stroke="#6E8F2A" stroke-width="9" stroke-linecap="round"/>` +
      `<path d="M82 56 C78 40 68 30 54 28" fill="none" stroke="${O}" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>` +
      face(104, 104, 0.95, { mouth: "open", brows: "angry" }) +
      `<path d="M166 92 C152 80 162 64 170 56 C170 70 184 70 182 86 C181 98 172 102 166 92 Z" fill="#F59B2B" ${st(3.5)}/>` +
      `<path d="M168 88 C164 82 168 76 171 72 C172 80 178 80 177 87 C176 92 171 93 168 88 Z" fill="#FFD84A"/>`
    ),
    greenapple: () => svg(
      shadow(100, 178, 54) +
      `<path d="M100 64 C80 48 42 58 42 104 C42 148 72 174 100 164 C128 174 158 148 158 104 C158 58 120 48 100 64 Z" fill="#9BD157" ${st()}/>` +
      `<path d="M100 64 C100 50 104 40 112 32" fill="none" stroke="#7A4A2B" stroke-width="8" stroke-linecap="round"/>` +
      `<path d="M106 50 C114 30 140 26 154 34 C144 52 122 56 106 50 Z" fill="#5BAE3A" ${st(4)}/>` +
      `<path d="M108 49 Q130 40 150 35" fill="none" stroke="#3E8A28" stroke-width="3"/>` +
      hl("M58 92 Q62 76 76 70") +
      face(100, 112, 1, { eyes: "happy" })
    ),
    bittermelon: () => {
      let bumps = "";
      const pts = [[60, 76], [80, 68], [102, 66], [124, 72], [144, 84], [56, 98], [76, 92], [98, 88], [120, 94], [140, 104], [158, 116], [62, 120], [84, 116], [106, 118], [128, 124], [148, 136], [80, 138], [102, 142], [124, 148]];
      pts.forEach(([x, y], i) => { bumps += `<ellipse cx="${x}" cy="${y}" rx="${7 + (i % 3)}" ry="5" fill="#86C964" stroke="#3E7F2D" stroke-width="2" transform="rotate(30 ${x} ${y})"/>`; });
      return svg(
        shadow(104, 180, 64) +
        `<g transform="rotate(28 100 108)"><ellipse cx="100" cy="108" rx="80" ry="40" fill="#5FA845" ${st()}/></g>` +
        `<path d="M34 62 C26 54 30 40 42 38" fill="none" stroke="#6E8F2A" stroke-width="7" stroke-linecap="round"/>` +
        bumps +
        `<g transform="rotate(28 100 108)"><ellipse cx="100" cy="108" rx="80" ry="40" fill="none" ${st()}/></g>` +
        `<ellipse cx="104" cy="110" rx="34" ry="24" fill="#5FA845"/>` +
        face(104, 106, 0.9, { eyes: "squint", mouth: "frown", brows: "angry", blush: false }) +
        `<path d="M150 50 q6 -8 0 -16 M162 56 q8 -8 2 -18" fill="none" stroke="#7A8F6B" stroke-width="4" stroke-linecap="round"/>`
      );
    },
    mushrooms: () => svg(
      shadow(104, 180, 64) +
      // small mushroom
      `<path d="M146 126 C144 148 146 166 152 170 C158 172 166 172 170 168 C174 160 172 146 168 126 Z" fill="#F6E7CF" ${st(4)}/>` +
      `<path d="M132 128 C132 104 146 92 158 92 C172 92 186 104 186 128 C172 134 146 134 132 128 Z" fill="#B87B4B" ${st(4)}/>` +
      `<circle cx="150" cy="108" r="4" fill="#F6E7CF"/><circle cx="168" cy="112" r="3" fill="#F6E7CF"/>` +
      face(158, 150, 0.45, { eyes: "happy", blush: true }) +
      // big mushroom
      `<path d="M74 104 C70 140 68 160 76 170 C88 176 112 176 124 170 C132 160 130 140 126 104 Z" fill="#F6E7CF" ${st()}/>` +
      `<path d="M30 106 C30 60 64 36 100 36 C136 36 170 60 170 106 C146 116 54 116 30 106 Z" fill="#A0673E" ${st()}/>` +
      `<path d="M44 102 Q100 112 156 102" fill="none" stroke="#7A4A2B" stroke-width="3"/>` +
      [[70, 62, 8], [104, 52, 6], [134, 70, 9], [88, 84, 5], [56, 88, 4]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="#F6E7CF"/>`).join("") +
      hl("M46 82 Q54 60 74 50") +
      face(100, 136, 0.85, {})
    ),
    meteorite: () => svg(
      `<path d="M120 70 C140 46 168 26 192 14 C176 36 172 46 160 66 C176 58 186 56 196 56 C178 70 168 84 150 98 Z" fill="#F59B2B" ${st(4)}/>` +
      `<path d="M126 76 C144 58 160 44 176 34 C168 48 164 56 156 70 C166 66 174 64 180 64 C168 74 160 82 146 92 Z" fill="#FFD84A"/>` +
      shadow(100, 182, 50) +
      `<path d="M56 96 Q58 72 82 64 Q104 54 126 60 Q152 70 156 98 Q160 128 140 148 Q118 166 90 160 Q62 154 54 130 Q50 112 56 96 Z" fill="#6E5A8A" ${st()}/>` +
      [[78, 84, 9], [134, 92, 7], [124, 140, 10], [74, 136, 6], [104, 72, 5]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.75}" fill="#4F3F66" stroke="#3A2E4C" stroke-width="2"/>`).join("") +
      hl("M64 104 Q66 86 80 76") +
      face(106, 112, 0.95, { eyes: "star", mouth: "grin", blushColor: "#C98AD9" }) +
      sparkle(36, 50, 1.1, "#FFD84A") + sparkle(40, 160, 0.8, "#BFA8F0") + sparkle(170, 150, 0.9, "#FFD84A") + sparkle(70, 30, 0.6, "#fff")
    ),
    glitch: () => {
      const body = (dx, dy, fill, extra = "") => `<path d="M64 52 H136 V64 H148 V140 H136 V152 H64 V140 H52 V64 H64 Z" transform="translate(${dx} ${dy})" fill="${fill}" ${extra}/>`;
      return svg(
        shadow(100, 180, 52) +
        body(-8, 2, "#36E0E0", `opacity="0.9"`) +
        body(8, -2, "#FF4FA3", `opacity="0.9"`) +
        body(0, 0, "#8C7CF0", st()) +
        [62, 76, 90, 104, 118, 132].map((y) => `<rect x="54" y="${y}" width="92" height="4" fill="#7565DA" opacity="0.6"/>`).join("") +
        `<rect x="120" y="66" width="14" height="14" fill="#2A1F55"/><rect x="66" y="124" width="12" height="12" fill="#2A1F55"/>` +
        `<rect x="72" y="86" width="14" height="14" fill="${O}"/><rect x="114" y="86" width="14" height="14" fill="${O}"/>` +
        `<rect x="74" y="88" width="5" height="5" fill="#fff"/><rect x="116" y="88" width="5" height="5" fill="#fff"/>` +
        `<path d="M78 118 L86 112 L94 118 L102 112 L110 118 L118 112 L124 118" fill="none" ${st(4)}/>` +
        [[30, 60, "#36E0E0"], [168, 46, "#FF4FA3"], [160, 120, "#8C7CF0"], [36, 136, "#FF4FA3"], [176, 160, "#36E0E0"], [24, 96, "#8C7CF0"]].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="12" height="12" fill="${c}" ${st(2.5)}/>`).join("")
      );
    },
    cracker: () => {
      let edge = "";
      const holes = [[68, 68], [100, 64], [132, 68], [64, 100], [136, 100], [68, 132], [132, 132], [100, 140]];
      return svg(
        shadow(100, 180, 56) +
        `<rect x="40" y="40" width="120" height="120" rx="18" fill="#E8B365" ${st()}/>` +
        `<rect x="52" y="52" width="96" height="96" rx="10" fill="none" stroke="#C98E3E" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>` +
        holes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#B07A33"/>`).join("") +
        hl("M54 70 L54 92") +
        face(100, 98, 0.95, { mouth: "open" }) +
        [[28, 168], [168, 26], [176, 176], [22, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#E8B365" ${st(2.5)}/>`).join("") +
        sparkle(172, 96, 0.8, "#fff")
      );
    },
    imitationcrab: () => {
      // a crab stick in a fake glasses, nose, and mustache disguise, holding up a cardboard claw
      const fibers = [62, 76, 90, 104, 118, 132].map((x) => `<path d="M${x} 116 L${x + 4} 128" stroke="#F2C9BC" stroke-width="2.5" stroke-linecap="round"/>`).join("");
      const slice = (cx, cy, r) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFF6F0" ${st(3.5)}/>` +
        `<path d="M${cx - r + 2} ${cy - 2} A${r - 2} ${r - 2} 0 0 1 ${cx + r - 2} ${cy - 2} Z" fill="#E8735C"/>` +
        `<path d="M${cx - r * 0.5} ${cy + r * 0.2} Q${cx} ${cy + r * 0.55} ${cx + r * 0.5} ${cy + r * 0.2}" fill="none" stroke="#F2C9BC" stroke-width="2.5"/>` +
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" ${st(3.5)}/>`;
      return svg(
        shadow(100, 182, 64) +
        // the cardboard claw on a stick, behind the body
        `<path d="M158 124 L164 66" stroke="#C98E3E" stroke-width="6" stroke-linecap="round"/>` +
        `<path d="M158 124 L164 66" stroke="${O}" stroke-width="2" stroke-linecap="round" opacity="0.35"/>` +
        // top pincer, bottom pincer, then the palm over both
        `<path d="M156 50 C150 30 160 12 180 6 C178 16 176 26 174 40 Z" fill="#E2523B" ${st(4)}/>` +
        `<path d="M176 60 C190 60 200 46 198 26 C190 32 184 38 172 44 Z" fill="#E2523B" ${st(4)}/>` +
        `<ellipse cx="166" cy="56" rx="17" ry="14" fill="#E2523B" ${st(4)} transform="rotate(-30 166 56)"/>` +
        `<path d="M156 52 Q160 46 168 46" fill="none" stroke="#F7A08E" stroke-width="3.5" stroke-linecap="round"/>` +
        `<path d="M162 22 Q166 16 172 13" fill="none" stroke="#F7A08E" stroke-width="3" stroke-linecap="round"/>` +
        `<g transform="rotate(-10 100 108)">` +
        // body: white crab stick with an orange top
        `<rect x="30" y="76" width="140" height="64" rx="32" fill="#FFF6F0" ${st()}/>` +
        `<path d="M62 79 H138 A29 29 0 0 1 166 104 H34 A29 29 0 0 1 62 79 Z" fill="#E8735C"/>` +
        `<path d="M50 92 L54 100 M72 86 L75 96 M128 86 L125 96 M148 92 L145 100" stroke="#C9523D" stroke-width="2.5" stroke-linecap="round"/>` +
        fibers +
        `<rect x="30" y="76" width="140" height="64" rx="32" fill="none" ${st()}/>` +
        // disguise
        `<path d="M72 92 Q84 84 96 92 M104 92 Q116 84 128 92" fill="none" stroke="#2E1E14" stroke-width="7" stroke-linecap="round"/>` +
        `<circle cx="85" cy="106" r="11" fill="#fff" stroke="#2E1E14" stroke-width="4"/><circle cx="115" cy="106" r="11" fill="#fff" stroke="#2E1E14" stroke-width="4"/>` +
        `<path d="M96 104 Q100 100 104 104" fill="none" stroke="#2E1E14" stroke-width="4"/>` +
        `<ellipse cx="86" cy="107" rx="4.5" ry="5.5" fill="${O}"/><ellipse cx="114" cy="107" rx="4.5" ry="5.5" fill="${O}"/>` +
        `<circle cx="84.5" cy="105" r="1.8" fill="#fff"/><circle cx="112.5" cy="105" r="1.8" fill="#fff"/>` +
        `<ellipse cx="100" cy="117" rx="8" ry="9" fill="#F4B38F" ${st(3)}/>` +
        `<path d="M80 126 Q90 120 100 126 Q110 120 120 126 Q114 134 100 130 Q86 134 80 126 Z" fill="#2E1E14"/>` +
        `<ellipse cx="66" cy="122" rx="6" ry="3.5" fill="${BLUSH}" opacity="0.85"/><ellipse cx="134" cy="122" rx="6" ry="3.5" fill="${BLUSH}" opacity="0.85"/>` +
        hl("M50 112 Q46 124 56 132") +
        `</g>` +
        slice(40, 160, 15) + slice(70, 170, 12)
      );
    }
  };

  /* ---------- attribute icons (40 x 40, colored badge) ---------- */
  const AT = {
    sweet: `<circle cx="20" cy="20" r="7" fill="#fff" ${st(2.2)}/><path d="M13 20 L6 14 L6 26 Z M27 20 L34 14 L34 26 Z" fill="#fff" ${st(2.2)}/><path d="M17 16 L23 24" stroke="#EE7FAA" stroke-width="2"/>`,
    salty: `<rect x="13" y="15" width="14" height="18" rx="5" fill="#fff" ${st(2.2)}/><path d="M14 16 Q14 8 20 8 Q26 8 26 16 Z" fill="#fff" ${st(2.2)}/><circle cx="18" cy="12" r="1" fill="${O}"/><circle cx="22" cy="12" r="1" fill="${O}"/>`,
    sour: `<ellipse cx="20" cy="21" rx="11" ry="8.5" fill="#fff" ${st(2.2)}/><path d="M8 21 L5 21 M32 21 L35 21" ${st(2.2)}/><path d="M20 13 Q24 8 28 9" fill="none" ${st(2)}/>`,
    bitter: `<ellipse cx="20" cy="20" rx="9" ry="12" fill="#fff" ${st(2.2)} transform="rotate(25 20 20)"/><path d="M17 10 Q24 20 23 30" fill="none" ${st(2)}/>`,
    umami: `<path d="M7 19 H33 Q33 32 20 32 Q7 32 7 19 Z" fill="#fff" ${st(2.2)}/><path d="M15 15 q-3 -4 0 -8 M21 15 q-3 -4 0 -8 M27 15 q-3 -4 0 -8" fill="none" ${st(2)}/>`,
    spice: `<path d="M20 34 C10 34 9 25 13 19 C14 23 17 23 17 21 C15 14 19 9 23 6 C22 12 30 15 30 24 C30 30 26 34 20 34 Z" fill="#fff" ${st(2.2)}/>`,
    tart: `<path d="M14 23 Q18 10 26 7 M26 23 Q25 14 26 7" fill="none" ${st(2)}/><circle cx="13" cy="27" r="6" fill="#fff" ${st(2.2)}/><circle cx="27" cy="27" r="6" fill="#fff" ${st(2.2)}/>`
  };
  function attr(id, color) {
    const c = color || (window.GAME.attributes.find((a) => a.id === id) || {}).color || "#999";
    return svg(`<circle cx="20" cy="20" r="18.5" fill="${c}" ${st(2.5)}/>` + (AT[id] || ""), "0 0 40 40");
  }
  function wild() {
    const cols = window.GAME.attributes.map((a) => a.color);
    let seg = "";
    cols.forEach((c, i) => {
      const a0 = (i / cols.length) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / cols.length) * Math.PI * 2 - Math.PI / 2;
      seg += `<path d="M20 20 L${20 + 18.5 * Math.cos(a0)} ${20 + 18.5 * Math.sin(a0)} A18.5 18.5 0 0 1 ${20 + 18.5 * Math.cos(a1)} ${20 + 18.5 * Math.sin(a1)} Z" fill="${c}"/>`;
    });
    return svg(seg + `<circle cx="20" cy="20" r="18.5" fill="none" ${st(2.5)}/><circle cx="20" cy="20" r="8" fill="#fff" ${st(2.2)}/><text x="20" y="24.5" font-family="Fredoka, sans-serif" font-weight="700" font-size="12" text-anchor="middle" fill="${O}">?</text>`, "0 0 40 40");
  }

  /* ---------- people ---------- */
  const SKIN = ["#F6D2B4", "#E9B48A", "#C98B5E", "#8D5A3B", "#F2C7A0", "#B07650"];
  function head(skin, cx = 100, cy = 112, r = 46) {
    return `<ellipse cx="${cx - r + 2}" cy="${cy + 6}" rx="9" ry="11" fill="${skin}" ${st(4)}/>` +
      `<ellipse cx="${cx + r - 2}" cy="${cy + 6}" rx="9" ry="11" fill="${skin}" ${st(4)}/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin}" ${st()}/>`;
  }
  function chefCoat(scarf) {
    return `<path d="M30 204 C34 168 62 152 100 152 C138 152 166 168 170 204 Z" fill="#fff" ${st()}/>` +
      `<path d="M100 156 L100 204" stroke="#D9D2C7" stroke-width="3"/>` +
      `<circle cx="88" cy="178" r="3.5" fill="${O}"/><circle cx="88" cy="194" r="3.5" fill="${O}"/><circle cx="112" cy="178" r="3.5" fill="${O}"/><circle cx="112" cy="194" r="3.5" fill="${O}"/>` +
      (scarf ? `<path d="M76 152 Q100 170 124 152 L118 146 Q100 158 82 146 Z" fill="${scarf}" ${st(4)}/><path d="M96 160 L90 178 L104 174 Z" fill="${scarf}" ${st(3.5)}/>` : "");
  }
  function shirt(color, collar) {
    return `<path d="M30 204 C34 168 62 152 100 152 C138 152 166 168 170 204 Z" fill="${color}" ${st()}/>` +
      (collar ? `<path d="M84 152 L100 170 L116 152" fill="none" ${st(4)}/>` : `<path d="M82 154 Q100 166 118 154" fill="none" ${st(4)}/>`);
  }
  function toque(tilt = 0, color = "#fff") {
    return `<g transform="rotate(${tilt} 100 70)">` +
      `<circle cx="70" cy="48" r="20" fill="${color}" ${st()}/><circle cx="130" cy="48" r="20" fill="${color}" ${st()}/><circle cx="100" cy="36" r="25" fill="${color}" ${st()}/>` +
      `<rect x="62" y="52" width="76" height="26" rx="6" fill="${color}" ${st()}/>` +
      `<path d="M70 50 Q100 62 130 50" fill="${color}"/>` +
      `<path d="M82 58 L82 72 M100 58 L100 72 M118 58 L118 72" stroke="#E2DBD0" stroke-width="3"/></g>`;
  }
  function hair(color, style) {
    switch (style) {
      case "messy":
        return `<path d="M58 92 L52 70 L68 80 L70 58 L84 74 L92 52 L102 72 L114 54 L118 76 L134 60 L132 82 L148 74 L142 96 Q100 70 58 92 Z" fill="${color}" ${st(4)}/>`;
      case "bob":
        return `<path d="M54 116 Q48 70 100 64 Q152 70 146 116 Q140 92 118 86 Q100 98 72 88 Q58 96 54 116 Z" fill="${color}" ${st(4)}/>`;
      case "pigtails":
        return `<circle cx="48" cy="96" r="16" fill="${color}" ${st(4)}/><circle cx="152" cy="96" r="16" fill="${color}" ${st(4)}/>` +
          `<path d="M56 104 Q50 66 100 64 Q150 66 144 104 Q130 84 100 86 Q72 84 56 104 Z" fill="${color}" ${st(4)}/>`;
      case "slick":
        return `<path d="M56 100 Q52 62 100 60 Q150 60 146 98 Q132 76 96 80 Q72 82 56 100 Z" fill="${color}" ${st(4)}/><path d="M80 70 Q104 64 128 74" fill="none" stroke="#fff" stroke-width="3" opacity="0.6"/>`;
      case "sides":
        return `<path d="M56 108 Q54 88 64 82 L70 104 Z M144 108 Q146 88 136 82 L130 104 Z" fill="${color}" ${st(3.5)}/>`;
      case "rainbow":
        return ["#E2523B", "#F5A623", "#F7D64A", "#4CAF50", "#4F9BE0", "#9466CF"].map((c, i) =>
          `<path d="M${50 - i} ${110 + i * 3} Q${44 + i * 2} ${66 - i * 2} ${100} ${62 - i * 2}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`).join("") +
          `<path d="M56 100 Q56 66 100 64 Q144 66 144 100 Q124 80 100 84 Q76 80 56 100 Z" fill="#F4D9F0" ${st(4)}/>`;
      case "short":
        return `<path d="M58 96 Q56 64 100 62 Q144 64 142 96 Q128 80 100 82 Q72 80 58 96 Z" fill="${color}" ${st(4)}/>`;
      default:
        return "";
    }
  }
  const frame = (bg, inner) => svg(`<rect x="-400" y="-400" width="1000" height="1000" fill="${bg}"/>` + inner).replace("<svg ", '<svg style="overflow:visible" ');
  const burst = (c1, c2) => `<path d="${starPath(100, 104, 98, 70, 14)}" fill="${c1}"/><circle cx="100" cy="104" r="64" fill="${c2}"/>`;

  const CHEF = {
    gatherer: () => frame("#E7F3DA", burst("#D3EAC0", "#E7F3DA") +
      chefCoat("#4CAF50") + head(SKIN[0]) + hair("#7A4A2B", "short") + toque(-6) + face(100, 112, 1, { eyes: "happy", mouth: "open" }) +
      `<path d="M126 196 L132 160 L190 160 L196 196 Z" fill="#D9A15B" ${st(4)}/>` +
      `<path d="M136 170 L188 170 M134 182 L192 182" stroke="#B07A33" stroke-width="3"/>` +
      `<path d="M138 162 Q160 126 184 162" fill="none" stroke="#B07A33" stroke-width="6"/>` +
      `<circle cx="150" cy="156" r="10" fill="#E2523B" ${st(3.5)}/><path d="M166 160 L176 138 L184 160 Z" fill="#F59B2B" ${st(3.5)}/><path d="M176 138 l-4 -8 M176 138 l4 -9" stroke="#4CAF50" stroke-width="3.5" stroke-linecap="round"/>`),
    vendor: () => frame("#FFF1D6", burst("#FCE1AE", "#FFF1D6") +
      `<path d="M0 0 H200 V24 Q190 34 180 24 Q170 34 160 24 Q150 34 140 24 Q130 34 120 24 Q110 34 100 24 Q90 34 80 24 Q70 34 60 24 Q50 34 40 24 Q30 34 20 24 Q10 34 0 24 Z" fill="#E2523B" ${st(3)}/>` +
      [20, 60, 100, 140, 180].map((x) => `<rect x="${x - 10}" y="0" width="20" height="24" fill="#fff" opacity="0.9"/>`).join("") +
      chefCoat("#F5A623") + head(SKIN[2]) + hair("#2E1E14", "short") + toque(4) + face(100, 112, 1, { mouth: "smirk", brows: "raised" }) +
      `<ellipse cx="160" cy="180" rx="22" ry="20" fill="#C98E3E" ${st(4)}/><path d="M146 164 Q160 154 174 164" fill="none" ${st(4)}/><text x="160" y="188" font-family="Fredoka, sans-serif" font-weight="700" font-size="20" text-anchor="middle" fill="#FFF1D6">$</text>` +
      `<circle cx="34" cy="176" r="10" fill="#FFD84A" ${st(3)}/><circle cx="46" cy="188" r="10" fill="#FFD84A" ${st(3)}/>`),
    silent: () => frame("#E4E6EE", burst("#D3D7E4", "#E4E6EE") +
      chefCoat("#5B6178") + head(SKIN[1]) + hair("#1E1E28", "bob") + toque(0) + face(100, 112, 1, { eyes: "closed", mouth: "zip", blush: false }) +
      `<path d="M140 50 Q140 36 156 36 L180 36 Q194 36 194 50 Q194 64 180 64 L162 64 L152 74 L154 64 Q140 64 140 50 Z" fill="#fff" ${st(3.5)}/>` +
      `<circle cx="156" cy="50" r="3.5" fill="${O}"/><circle cx="167" cy="50" r="3.5" fill="${O}"/><circle cx="178" cy="50" r="3.5" fill="${O}"/>`),
    chaotic: () => frame("#EEE0F7", burst("#DCC6EF", "#EEE0F7") +
      chefCoat("#9466CF") + head(SKIN[4]) + hair("#E2523B", "messy") + toque(-18) + face(100, 114, 1, { eyes: "swirl", mouth: "grin" }) +
      `<path d="M168 76 L154 102 L166 102 L156 130 L182 96 L170 96 L180 76 Z" fill="#FFD84A" ${st(3.5)}/>` +
      `<path d="M28 120 L18 140 L27 140 L20 160 L40 134 L31 134 L38 120 Z" fill="#FFD84A" ${st(3.5)}/>`),
    linecook: () => frame("#FDE3DC", burst("#F9CCC0", "#FDE3DC") +
      chefCoat(null) + head(SKIN[3]) +
      `<path d="M54 100 Q54 60 100 58 Q146 60 146 100 Q124 86 100 88 Q76 86 54 100 Z" fill="#E2523B" ${st()}/>` +
      [[74, 76], [96, 70], [120, 76], [86, 86], [110, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join("") +
      `<path d="M144 92 L166 84 L160 104 Z" fill="#E2523B" ${st(4)}/>` +
      face(100, 116, 1, { mouth: "smile" }) +
      `<rect x="150" y="128" width="12" height="62" rx="5" fill="#7A4A2B" ${st(4)} transform="rotate(18 156 160)"/>` +
      `<rect x="150" y="96" width="34" height="34" rx="6" fill="#B7C5D3" ${st(4)} transform="rotate(18 167 113)"/>` +
      `<path d="M160 104 L174 108 M157 114 L171 118" stroke="#8EA1B4" stroke-width="3" transform="rotate(18 167 113)"/>`),
    souschef: () => frame("#DCEBFA", burst("#C5DDF5", "#DCEBFA") +
      `<path d="M8 90 H40 M14 110 H46 M6 130 H38 M18 150 H44" stroke="#4F9BE0" stroke-width="6" stroke-linecap="round"/>` +
      chefCoat("#4F9BE0") + head(SKIN[5]) + hair("#2E1E14", "short") + toque(10) + face(102, 112, 1, { mouth: "open", brows: "angry" }) +
      `<path d="M150 82 Q158 94 150 100 Q142 94 150 82 Z" fill="#9FD3F7" ${st(3)}/>`),
    critic: () => frame("#F5E3E6", burst("#ECCDD2", "#F5E3E6") +
      shirt("#7A2E3A", true) + `<path d="M92 152 L100 166 L108 152" fill="#fff" ${st(3)}/>` +
      head(SKIN[0]) + hair("#9A8F86", "short") +
      `<ellipse cx="100" cy="66" rx="50" ry="14" fill="#7A2E3A" ${st()}/><path d="M96 54 Q100 44 106 52" fill="none" ${st(4)}/>` +
      face(100, 110, 1, { eyes: "default", mouth: "flat", brows: "raised", blush: false }) +
      `<circle cx="115" cy="110" r="13" fill="none" stroke="#C8970F" stroke-width="4"/><path d="M128 112 Q140 130 132 150" fill="none" stroke="#C8970F" stroke-width="2.5"/>` +
      `<path d="M82 128 Q92 120 100 128 Q108 120 118 128 Q110 136 100 130 Q90 136 82 128 Z" fill="#9A8F86" ${st(3)}/>` +
      `<rect x="138" y="150" width="40" height="48" rx="4" fill="#fff" ${st(4)} transform="rotate(-10 158 174)"/>` +
      `<path d="M146 164 L170 160 M147 174 L171 170 M148 184 L164 181" stroke="#B9AEA5" stroke-width="3" transform="rotate(-10 158 174)"/>` +
      `<path d="M176 140 L150 186" stroke="#4A2C1D" stroke-width="5" stroke-linecap="round"/>`),
    hoarder: () => frame("#FFE9D2", burst("#FDD5AC", "#FFE9D2") +
      `<rect x="10" y="132" width="34" height="44" rx="8" fill="#EAF6FB" ${st(4)}/><rect x="12" y="122" width="30" height="12" rx="3" fill="#E2523B" ${st(3.5)}/><rect x="14" y="150" width="26" height="22" fill="#F5A623" opacity="0.7"/>` +
      `<rect x="20" y="88" width="28" height="36" rx="7" fill="#EAF6FB" ${st(4)}/><rect x="22" y="80" width="24" height="10" rx="3" fill="#4CAF50" ${st(3.5)}/><rect x="24" y="102" width="20" height="18" fill="#9466CF" opacity="0.6"/>` +
      `<rect x="156" y="136" width="34" height="40" rx="8" fill="#EAF6FB" ${st(4)}/><rect x="158" y="126" width="30" height="12" rx="3" fill="#4F9BE0" ${st(3.5)}/><rect x="160" y="152" width="26" height="20" fill="#E2523B" opacity="0.6"/>` +
      chefCoat("#F59B2B") + `<path d="M70 160 L64 204 M130 160 L136 204" stroke="#7A4A2B" stroke-width="9" stroke-linecap="round"/>` +
      head(SKIN[2], 100, 112, 50) + hair("#2E1E14", "short") + toque(0) +
      `<ellipse cx="68" cy="124" rx="16" ry="13" fill="${SKIN[2]}"/><ellipse cx="132" cy="124" rx="16" ry="13" fill="${SKIN[2]}"/>` +
      face(100, 110, 1, { eyes: "happy", mouth: "stuffed" })),
    sushichef: () => frame("#DDF3EE", burst("#C7EAE2", "#DDF3EE") +
      chefCoat("#E2523B") + head(SKIN[0]) + hair("#1E1E28", "short") +
      `<path d="M54 92 Q100 78 146 92 L146 104 Q100 90 54 104 Z" fill="#fff" ${st(4)}/>` +
      `<circle cx="100" cy="90" r="7" fill="#E2523B" ${st(2.5)}/>` +
      `<path d="M146 96 L166 86 L160 104 Z M146 100 L168 108 L152 112 Z" fill="#fff" ${st(3.5)}/>` +
      face(100, 118, 1, { eyes: "closed", mouth: "smile" }) +
      `<ellipse cx="156" cy="178" rx="28" ry="13" fill="#fff" ${st(4)}/>` +
      `<path d="M128 172 Q156 150 186 170 Q160 162 128 172 Z" fill="#F59B6B" ${st(3.5)}/>` +
      `<path d="M140 166 L150 160 M156 162 L166 158 M170 166 L178 162" stroke="#FFD2B8" stroke-width="2.5" stroke-linecap="round"/>` +
      `<path d="M20 150 L74 124 M24 162 L78 132" stroke="#7A4A2B" stroke-width="5" stroke-linecap="round"/>`),
    investor: () => frame("#E6F2E4", burst("#D1EACD", "#E6F2E4") +
      `<rect x="134" y="40" width="58" height="48" rx="6" fill="#fff" ${st(4)}/>` +
      `<path d="M142 78 L156 66 L166 72 L184 50" fill="none" stroke="#4CAF50" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M176 48 L186 48 L186 58" fill="none" stroke="#4CAF50" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      shirt("#2F3E6B", true) + `<path d="M92 156 L100 152 L108 156 L104 166 L108 196 L100 204 L92 196 L96 166 Z" fill="#E2523B" ${st(3)}/>` +
      head(SKIN[3]) + hair("#1E1E28", "slick") +
      face(100, 112, 1, { mouth: "smirk", brows: "raised" }) +
      `<circle cx="34" cy="178" r="12" fill="#FFD84A" ${st(3)}/><circle cx="34" cy="166" r="12" fill="#FFD84A" ${st(3)}/><circle cx="34" cy="154" r="12" fill="#FFD84A" ${st(3)}/>` +
      `<text x="34" y="159" font-family="Fredoka, sans-serif" font-weight="700" font-size="13" text-anchor="middle" fill="#B9730A">$</text>`)
  };

  const CUST = {
    dessertdiner: () => frame("#FCE4EE", burst("#F8CFE0", "#FCE4EE") +
      shirt("#EE7FAA") + head(SKIN[4]) + hair("#7A4A2B", "pigtails") + face(100, 114, 1, { eyes: "heart", mouth: "open" }) +
      `<path d="M140 170 L156 120 L172 170 Z" fill="#E8B365" ${st(4)}/><path d="M146 150 L166 150 M150 140 L162 140" stroke="#C98E3E" stroke-width="2.5"/>` +
      `<circle cx="156" cy="112" r="17" fill="#F8C7DA" ${st(4)}/><circle cx="156" cy="94" r="5" fill="#E2523B" ${st(3)}/>` +
      sparkle(36, 60, 0.9, "#EE7FAA") + sparkle(170, 40, 0.7, "#FFD84A")),
    deepfried: () => frame("#FFEBD0", burst("#FCD9A8", "#FFEBD0") +
      shirt("#E2523B", true) + head(SKIN[1]) + hair("#1E1E28", "slick") +
      `<path d="M62 102 H96 Q96 120 80 120 Q62 120 62 102 Z M104 102 H138 Q138 120 122 120 Q104 120 104 102 Z" fill="#1E1E28" ${st(3.5)}/><path d="M96 106 H104" ${st(3.5)}/><path d="M70 106 L78 106" stroke="#fff" stroke-width="3" opacity="0.7"/>` +
      mouth(100, 132, 1, "grin") + `<ellipse cx="74" cy="128" rx="6" ry="3.5" fill="${BLUSH}"/><ellipse cx="126" cy="128" rx="6" ry="3.5" fill="${BLUSH}"/>` +
      `<path d="M150 120 C170 100 196 116 186 140 C178 158 158 156 150 146 L140 164" fill="#C9792C" ${st(4)}/><path d="M140 164 L132 172 M140 164 L134 158" ${st(5)}/>` +
      `<path d="M160 126 q4 4 10 2 M166 140 q4 2 8 -2" fill="none" stroke="#A3561A" stroke-width="3"/>` +
      `<path d="M50 70 q4 -6 0 -12 M60 66 q4 -6 0 -12" fill="none" stroke="#C9792C" stroke-width="3" stroke-linecap="round"/>`),
    seafood: () => frame("#DDF0F5", burst("#C3E4EC", "#DDF0F5") +
      shirt("#3B7DA8") + `<path d="M70 156 L130 156 L126 204 L74 204 Z" fill="#fff" ${st(4)}/>` +
      `<path d="M92 176 Q100 168 108 176 Q108 188 100 190 Q92 188 92 176 Z" fill="#E2523B" ${st(3)}/><path d="M92 176 L84 168 M108 176 L116 168" ${st(3)}/>` +
      head(SKIN[3]) + `<path d="M48 86 Q52 56 100 54 Q148 56 152 86 Q100 74 48 86 Z" fill="#F7D64A" ${st()}/><path d="M40 90 Q100 70 160 90 Q160 98 150 98 Q100 84 50 98 Q40 98 40 90 Z" fill="#E9B923" ${st(4)}/>` +
      face(100, 114, 1, { mouth: "open" }) +
      `<path d="M160 120 C176 112 190 122 186 136 C178 132 172 136 168 142 C160 140 156 130 160 120 Z" fill="#E2523B" ${st(3.5)}/>`),
    unicorn: () => frame("#F1E6FA", burst("#E3D2F5", "#F1E6FA") +
      shirt("#BFA8F0") + head("#FFF6FB") + hair(null, "rainbow") +
      `<path d="M92 62 L100 14 L108 62 Z" fill="#FFD84A" ${st(4)}/><path d="M94 52 L106 46 M96 40 L104 34" stroke="#E9B923" stroke-width="3"/>` +
      `<path d="M66 70 L58 44 L82 62 Z M134 70 L142 44 L118 62 Z" fill="#FFF6FB" ${st(4)}/>` +
      face(100, 116, 1, { eyes: "happy", mouth: "smile", blushColor: "#F3A6D0" }) +
      sparkle(34, 50, 1, "#F3A6D0") + sparkle(170, 70, 0.9, "#9FD3F7") + sparkle(160, 170, 0.8, "#FFD84A")),
    sourpatch: () => frame("#EFF8D8", burst("#E0F0B8", "#EFF8D8") +
      shirt("#7CC242") + head(SKIN[2]) + hair("#2E1E14", "short") +
      `<path d="M56 86 Q56 60 100 58 Q144 60 144 86 Z" fill="#4F9BE0" ${st()}/><path d="M56 86 L30 92 Q28 82 56 78" fill="#4F9BE0" ${st(4)}/>` +
      face(100, 114, 1, { eyes: "pinch", mouth: "pucker", brows: "worried" }) +
      [[36, 120], [170, 110], [160, 160], [44, 170]].map(([x, y]) => `<rect x="${x}" y="${y}" width="8" height="8" fill="#fff" ${st(2)} transform="rotate(20 ${x + 4} ${y + 4})"/>`).join("")),
    unc: () => frame("#ECE6DA", burst("#DDD3C2", "#ECE6DA") +
      shirt("#6B8E9E", true) + head(SKIN[5]) + hair("#9A8F86", "sides") +
      `<path d="M50 88 Q54 58 100 56 Q146 58 150 88 Z" fill="#8C9A6B" ${st()}/><path d="M38 92 Q100 76 162 92 L156 100 Q100 88 44 100 Z" fill="#76845A" ${st(4)}/>` +
      face(100, 114, 1, { eyes: "squint", mouth: "flat", blush: false }) +
      `<path d="M78 124 Q90 116 100 124 Q110 116 122 124 Q118 134 100 128 Q82 134 78 124 Z" fill="#9A8F86" ${st(3)}/>` +
      `<rect x="146" y="140" width="32" height="38" rx="5" fill="#fff" ${st(4)}/><path d="M178 148 Q192 150 190 160 Q188 170 178 168" fill="none" ${st(4)}/><rect x="149" y="146" width="26" height="8" fill="#5C3A22"/>` +
      `<path d="M154 132 q4 -6 0 -12 M166 132 q4 -6 0 -12" fill="none" stroke="#9A8F86" stroke-width="3" stroke-linecap="round"/>`),
    challenger: () => frame("#FDE0D6", `<path d="M100 200 C40 200 26 150 46 100 C50 120 62 124 64 112 C60 80 76 50 96 30 C96 60 120 64 124 40 C146 70 160 100 154 130 C164 124 168 116 168 104 C184 140 170 200 100 200 Z" fill="#F59B2B" ${st(4)}/>` +
      `<path d="M100 200 C60 200 52 166 64 132 C70 146 78 146 80 136 C80 110 90 90 104 76 C104 100 120 102 124 86 C138 108 146 130 140 152 C148 148 152 140 152 132 C160 160 150 200 100 200 Z" fill="#FFD84A"/>` +
      shirt("#1E1E28") + head(SKIN[3]) + hair("#1E1E28", "short") +
      `<rect x="54" y="82" width="92" height="14" rx="6" fill="#E2523B" ${st(4)}/><path d="M146 88 L166 80 L162 96 Z" fill="#E2523B" ${st(3.5)}/>` +
      face(100, 116, 1, { mouth: "grin", brows: "angry", blush: false }) +
      `<ellipse cx="160" cy="170" rx="22" ry="20" fill="#E2523B" ${st(4)}/><path d="M146 178 Q160 186 174 178" fill="none" stroke="#B23A3A" stroke-width="3"/>`),
    olivegardener: () => frame("#E8F0D6", burst("#D7E4B6", "#E8F0D6") +
      shirt("#F3E9D2") + `<path d="M72 160 L128 160 L132 204 L68 204 Z" fill="#5E8C3A" ${st(4)}/>` +
      head(SKIN[0]) + hair("#7A4A2B", "short") +
      `<ellipse cx="100" cy="76" rx="64" ry="16" fill="#E8C77A" ${st()}/><path d="M66 74 Q68 44 100 42 Q132 44 134 74 Z" fill="#E8C77A" ${st()}/><path d="M66 70 Q100 80 134 70" fill="none" stroke="#5E8C3A" stroke-width="7"/>` +
      `<path d="M122 60 Q140 48 154 50" fill="none" stroke="#5E8C3A" stroke-width="3"/><ellipse cx="140" cy="52" rx="7" ry="4" fill="#7CA850" ${st(2)}/><ellipse cx="152" cy="46" rx="6" ry="4" fill="#4A6B2E" ${st(2)}/>` +
      face(100, 116, 1, { eyes: "happy", mouth: "smile" }) +
      `<path d="M160 196 L160 132" stroke="#B7C5D3" stroke-width="6" stroke-linecap="round"/><path d="M152 132 L152 116 M160 132 L160 114 M168 132 L168 116" stroke="#B7C5D3" stroke-width="4" stroke-linecap="round"/>` +
      `<ellipse cx="160" cy="136" rx="20" ry="14" fill="#F2D27A" ${st(3.5)}/><path d="M144 134 Q160 126 176 134 M146 140 Q160 134 174 140" fill="none" stroke="#D9B04E" stroke-width="2.5"/><circle cx="154" cy="130" r="5" fill="#E2523B" ${st(2)}/>`),
    warhead: () => frame("#FFF6CF", `<path d="${starPath(100, 106, 100, 66, 12)}" fill="#F7D64A" ${st(4)}/><path d="${starPath(100, 106, 76, 56, 12)}" fill="#FFEC95"/>` +
      shirt("#4CAF50") + head("#F6E27A") +
      face(100, 110, 1.05, { eyes: "pinch", mouth: "pucker", brows: "worried", blush: false }) +
      `<path d="M58 90 q-8 -4 -12 -12 M142 90 q8 -4 12 -12 M60 140 q-10 2 -16 -2 M140 140 q10 2 16 -2" fill="none" ${st(3.5)}/>` +
      `<path d="M150 64 Q158 76 150 82 Q142 76 150 64 Z" fill="#9FD3F7" ${st(3)}/>`),
    bulker: () => frame("#E3E7F3", burst("#CDD4EA", "#E3E7F3") +
      `<path d="M10 204 C10 160 50 144 100 144 C150 144 190 160 190 204 Z" fill="${SKIN[1]}" ${st()}/>` +
      `<path d="M58 204 L64 150 Q100 162 136 150 L142 204 Z" fill="#3D6FD9" ${st(4)}/>` +
      `<path d="M38 176 Q50 160 62 172 M162 176 Q150 160 138 172" fill="none" ${st(3.5)}/>` +
      head(SKIN[1], 100, 104, 42) + hair("#2E1E14", "short") +
      `<rect x="62" y="78" width="76" height="11" rx="5" fill="#E2523B" ${st(3.5)}/>` +
      face(100, 106, 0.95, { eyes: "happy", mouth: "grin" }) +
      `<rect x="14" y="92" width="16" height="36" rx="4" fill="#4A4A55" ${st(3.5)}/><rect x="30" y="106" width="30" height="8" fill="#9AA0AA" ${st(3)}/><rect x="60" y="92" width="16" height="36" rx="4" fill="#4A4A55" ${st(3.5)}/>`),
    fraud: () => frame("#EDE3F3", burst("#DECDEA", "#EDE3F3") +
      `<path d="M30 204 C34 168 62 150 100 150 C138 150 166 168 170 204 Z" fill="#C9A26B" ${st()}/>` +
      `<path d="M70 150 L100 186 L130 150 L120 204 L80 204 Z" fill="#B08650" ${st(4)}/><path d="M86 160 L100 176 L114 160" fill="#fff" ${st(3)}/>` +
      head(SKIN[4]) +
      `<path d="M44 82 Q100 62 156 82 L150 92 Q100 78 50 92 Z" fill="#3B2F2A" ${st(4)}/><path d="M64 82 Q64 46 100 44 Q136 46 136 82 Z" fill="#4A3B33" ${st()}/><path d="M66 74 Q100 66 134 74" fill="none" stroke="#E2523B" stroke-width="6"/>` +
      `<path d="M66 106 H96 Q96 124 81 124 Q66 124 66 106 Z M104 106 H134 Q134 124 119 124 Q104 124 104 106 Z" fill="#1E1E28" ${st(3.5)}/><path d="M96 110 H104" ${st(3.5)}/>` +
      `<path d="M78 136 Q90 128 100 136 Q110 128 122 136 Q114 146 100 141 Q86 146 78 136 Z" fill="#1E1E28"/>` +
      `<g transform="rotate(-28 160 168)"><rect x="132" y="158" width="58" height="22" rx="11" fill="#FFF6F0" ${st(3.5)}/><path d="M144 160 H178 A10 10 0 0 1 188 168 H134 A10 10 0 0 1 144 160 Z" fill="#E8735C"/><rect x="132" y="158" width="58" height="22" rx="11" fill="none" ${st(3.5)}/></g>`),
    tacotrucker: () => frame("#FFE5CC", burst("#FBCDA2", "#FFE5CC") +
      shirt("#4F9BE0", true) + `<path d="M66 162 L72 204 M134 162 L128 204" stroke="#2F6FA8" stroke-width="6" stroke-linecap="round"/>` +
      head(SKIN[3]) + hair("#2E1E14", "sides") +
      `<path d="M58 92 Q56 52 100 50 Q144 52 142 92 Z" fill="#fff" ${st()}/>` +
      `<path d="M66 60 L134 86 M62 74 L120 94 M80 52 L142 76 M98 50 L140 64 M134 62 L66 88 M140 74 L84 94 M118 52 L60 76" stroke="#D9D2C7" stroke-width="2"/>` +
      `<path d="M58 92 Q56 52 100 50 Q144 52 142 92 Z" fill="none" ${st()}/>` +
      `<path d="M68 90 Q66 56 100 54 Q120 55 126 64 L128 90 Z" fill="#E2523B" ${st(4)}/>` +
      `<path d="M84 66 Q98 58 112 66 L108 78 Q98 74 88 78 Z" fill="#FFD84A" ${st(3)}/>` +
      `<path d="M54 92 Q100 80 146 92 Q148 100 138 100 Q100 90 62 100 Q50 100 54 92 Z" fill="#B83A2C" ${st(4)}/>` +
      face(100, 116, 1, { eyes: "happy", mouth: "grin" }) +
      `<path d="M74 126 Q87 116 100 124 Q113 116 126 126 Q120 136 100 130 Q80 136 74 126 Z" fill="#5C3A22" ${st(3)}/>` +
      `<g transform="rotate(-12 160 160)">` +
      `<path d="M130 160 q5 -12 11 -3 q5 -12 11 -3 q5 -12 11 -3 q5 -12 11 -3 q5 -10 10 0 Z" fill="#7CC242" ${st(3)}/>` +
      `<circle cx="142" cy="152" r="5" fill="#E2523B" ${st(2)}/><circle cx="162" cy="150" r="5" fill="#E2523B" ${st(2)}/><circle cx="176" cy="154" r="4" fill="#F7D64A" ${st(2)}/>` +
      `<path d="M130 160 A30 30 0 0 0 190 160 Z" fill="#F2C14E" ${st(4)}/><path d="M140 166 q4 4 8 0 M156 172 q4 4 8 0 M170 166 q4 4 8 0" fill="none" stroke="#D9A03B" stroke-width="2.5"/></g>` +
      `<path d="M42 64 q4 -6 0 -12 M52 60 q4 -6 0 -12" fill="none" stroke="#E2523B" stroke-width="3" stroke-linecap="round"/>` +
      sparkle(170, 56, 0.8, "#F59B2B")),
    flavorexplorer: () => frame("#FFF0D6", burst("#FCE0AE", "#FFF0D6") +
      shirt("#8C9A6B", true) + `<path d="M70 156 L86 204 M130 156 L114 204" stroke="#7A4A2B" stroke-width="7" stroke-linecap="round"/>` +
      head(SKIN[2]) + hair("#2E1E14", "short") +
      `<path d="M50 88 Q52 50 100 48 Q148 50 150 88 Z" fill="#E8D3A0" ${st()}/><path d="M36 92 Q100 74 164 92 Q164 100 150 100 Q100 88 50 100 Q36 100 36 92 Z" fill="#D9BF84" ${st(4)}/><path d="M56 80 Q100 70 144 80" fill="none" stroke="#7A4A2B" stroke-width="5"/>` +
      face(100, 116, 1, { eyes: "star", mouth: "open" }) +
      `<circle cx="158" cy="160" r="20" fill="#DCEBFA" fill-opacity="0.7" stroke="${O}" stroke-width="5"/><path d="M144 176 L126 196" stroke="${O}" stroke-width="10" stroke-linecap="round"/><path d="M144 176 L126 196" stroke="#C98E3E" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="152" cy="156" r="5" fill="#E2523B"/><circle cx="163" cy="164" r="4" fill="#4F9BE0"/><circle cx="160" cy="150" r="3.5" fill="#E9B923"/>` +
      sparkle(34, 70, 0.9) + sparkle(40, 150, 0.7, "#EE7FAA"))
  };

  /* ---------- quick-time icons (drawn for a dark card) ---------- */
  const QUICK = {
    rps: () => svg(
      `<circle cx="100" cy="56" r="34" fill="#FFF1D6" ${st()}/><circle cx="52" cy="136" r="34" fill="#FFF1D6" ${st()}/><circle cx="148" cy="136" r="34" fill="#FFF1D6" ${st()}/>` +
      `<path d="M84 60 Q82 40 100 38 Q118 40 116 58 Q120 72 100 74 Q82 74 84 60 Z" fill="#9AA0AA" ${st(4)}/><path d="M92 50 L100 46 M104 62 L110 58" stroke="#7B818C" stroke-width="3"/>` +
      `<path d="M36 118 L64 114 L70 152 L42 156 Z" fill="#fff" ${st(4)}/><path d="M44 126 L62 123 M46 136 L64 133 M47 146 L60 144" stroke="#C9C2B6" stroke-width="2.5"/>` +
      `<circle cx="136" cy="150" r="8" fill="none" ${st(4)}/><circle cx="160" cy="150" r="8" fill="none" ${st(4)}/><path d="M140 143 L162 118 M156 143 L134 118" ${st(5)}/>` +
      `<path d="M126 70 Q144 84 148 98 M76 172 Q100 182 124 172 M52 98 Q56 84 74 70" fill="none" stroke="#FFD84A" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 10"/>`),
    narwhal: () => svg(
      `<path d="M30 130 Q28 84 82 76 Q140 70 162 108 Q172 128 186 116 Q190 140 172 144 Q166 162 138 164 L66 166 Q32 164 30 130 Z" fill="#6FA8DC" ${st()}/>` +
      `<path d="M40 136 Q70 156 130 150 Q150 148 164 140" fill="none" stroke="#DCEBFA" stroke-width="10" stroke-linecap="round"/>` +
      `<path d="M58 88 L14 36" stroke="#FFF1D6" stroke-width="9" stroke-linecap="round"/><path d="M58 88 L14 36" ${st(2.5)}/><path d="M24 48 L32 44 M34 60 L42 56 M44 72 L52 68" stroke="${O}" stroke-width="2.5"/>` +
      `<path d="M96 90 Q112 52 132 40 Q132 70 116 98 Z" fill="#6FA8DC" ${st(4)}/>` +
      face(74, 112, 0.85, { eyes: "happy", mouth: "open" }) +
      sparkle(150, 40, 0.9) + sparkle(176, 76, 0.6, "#fff")),
    groundhog: () => svg(
      `<ellipse cx="100" cy="168" rx="80" ry="18" fill="#6B4A2E" ${st()}/><ellipse cx="100" cy="166" rx="60" ry="10" fill="#3A2718"/>` +
      `<path d="M52 166 Q46 92 100 80 Q154 92 148 166 Z" fill="#B07A4B" ${st()}/>` +
      `<circle cx="72" cy="88" r="11" fill="#B07A4B" ${st(4)}/><circle cx="128" cy="88" r="11" fill="#B07A4B" ${st(4)}/>` +
      `<ellipse cx="100" cy="128" rx="30" ry="22" fill="#E9C9A0"/>` +
      face(100, 112, 0.9, { mouth: "smile" }) + `<ellipse cx="100" cy="120" rx="6" ry="4.5" fill="${O}"/>` +
      `<rect x="94" y="128" width="12" height="9" rx="2" fill="#fff" ${st(2.5)}/>` +
      `<ellipse cx="66" cy="160" rx="14" ry="9" fill="#B07A4B" ${st(4)}/><ellipse cx="134" cy="160" rx="14" ry="9" fill="#B07A4B" ${st(4)}/>`),
    coupon: () => svg(
      `<path d="M24 60 H176 V86 Q162 92 162 100 Q162 108 176 114 V140 H24 V114 Q38 108 38 100 Q38 92 24 86 Z" fill="#FFD84A" ${st()} transform="rotate(-8 100 100)"/>` +
      `<g transform="rotate(-8 100 100)"><path d="M60 70 V130" stroke="${O}" stroke-width="3" stroke-dasharray="6 6"/>` +
      `<text x="114" y="114" font-family="Fredoka, sans-serif" font-weight="700" font-size="40" text-anchor="middle" fill="${O}">%</text>` +
      `<path d="M38 84 L50 94 M38 116 L50 106" ${st(3)}/></g>` +
      `<circle cx="42" cy="176" r="10" fill="none" stroke="#FFF1D6" stroke-width="5"/><circle cx="66" cy="170" r="10" fill="none" stroke="#FFF1D6" stroke-width="5"/><path d="M50 168 L92 140 M58 162 L96 152" stroke="#FFF1D6" stroke-width="5" stroke-linecap="round"/>`),
    cultivate: () => svg(
      `<path d="M58 120 H142 L132 176 H68 Z" fill="#D9774A" ${st()}/><rect x="52" y="108" width="96" height="18" rx="6" fill="#E88F62" ${st()}/>` +
      `<path d="M100 110 Q98 80 100 56" fill="none" stroke="#4CAF50" stroke-width="7" stroke-linecap="round"/>` +
      `<path d="M100 76 C78 82 62 68 60 50 C80 48 96 58 100 76 Z" fill="#7CC242" ${st(4)}/><path d="M100 64 C122 70 140 56 142 38 C122 36 104 46 100 64 Z" fill="#7CC242" ${st(4)}/>` +
      face(100, 144, 0.7, { eyes: "happy" }) +
      sparkle(40, 90, 1) + sparkle(164, 96, 0.8, "#fff") + sparkle(150, 20, 0.7)),
    buck: () => buckArt(),
    robber: () => svg(
      `<path d="M42 70 L50 30 L82 56 Z M158 70 L150 30 L118 56 Z" fill="#9AA0AA" ${st()}/><path d="M52 58 L56 40 L72 54 Z M148 58 L144 40 L128 54 Z" fill="#4A4A55"/>` +
      `<ellipse cx="100" cy="104" rx="66" ry="56" fill="#B9BEC7" ${st()}/>` +
      `<path d="M38 102 Q100 64 162 102 Q156 124 130 120 Q116 112 100 116 Q84 112 70 120 Q44 124 38 102 Z" fill="#2E2E38" ${st(4)}/>` +
      `<circle cx="78" cy="104" r="7" fill="#fff"/><circle cx="122" cy="104" r="7" fill="#fff"/><circle cx="80" cy="105" r="3.5" fill="${O}"/><circle cx="124" cy="105" r="3.5" fill="${O}"/>` +
      `<ellipse cx="100" cy="140" rx="30" ry="18" fill="#EDEFF3"/><ellipse cx="100" cy="132" rx="8" ry="5.5" fill="${O}"/>` + mouth(100, 142, 0.8, "smirk") +
      `<path d="M150 150 Q178 140 186 168 Q190 192 162 194 Q138 194 142 170 Q144 156 150 150 Z" fill="#C9A26B" ${st(4)}/><path d="M150 152 L170 146" ${st(4)}/><text x="165" y="184" font-family="Fredoka, sans-serif" font-weight="700" font-size="22" text-anchor="middle" fill="${O}">$</text>`),
    categories: () => svg(
      `<rect x="44" y="34" width="112" height="146" rx="12" fill="#C9A26B" ${st()}/><rect x="56" y="50" width="88" height="120" rx="6" fill="#fff" ${st(4)}/>` +
      `<rect x="78" y="26" width="44" height="18" rx="6" fill="#9AA0AA" ${st(4)}/>` +
      [72, 100, 128, 156].map((y, i) => `<rect x="66" y="${y - 8}" width="14" height="14" rx="3" fill="${i < 2 ? "#7CC242" : "#fff"}" ${st(3)}/>` +
        (i < 2 ? `<path d="M69 ${y} L72 ${y + 3} L78 ${y - 4}" fill="none" ${st(2.5)}/>` : "") +
        `<path d="M88 ${y - 1} H${i % 2 ? 120 : 132}" stroke="#C9C2B6" stroke-width="5" stroke-linecap="round"/>`).join("") +
      `<circle cx="160" cy="160" r="22" fill="#FFF1D6" ${st(4)}/><path d="M160 146 V160 L170 166" fill="none" ${st(4)}/>`),
    nhie: () => svg(
      `<path d="M24 50 Q24 28 48 28 H110 Q134 28 134 50 V84 Q134 106 110 106 H72 L48 128 L52 106 Q24 106 24 84 Z" fill="#FFF1D6" ${st()}/>` +
      `<text x="79" y="84" font-family="Fredoka, sans-serif" font-weight="700" font-size="54" text-anchor="middle" fill="${O}">?</text>` +
      `<path d="M176 108 Q176 88 154 88 H104 Q82 88 82 108 V136 Q82 156 104 156 H138 L160 176 L158 156 Q176 156 176 136 Z" fill="#F59B2B" ${st()}/>` +
      `<text x="129" y="144" font-family="Fredoka, sans-serif" font-weight="700" font-size="48" text-anchor="middle" fill="#fff" stroke="${O}" stroke-width="2">!</text>`),
    inspection: () => svg(
      `<rect x="34" y="34" width="100" height="136" rx="10" fill="#9FD3F7" ${st()}/><rect x="46" y="48" width="76" height="110" rx="5" fill="#fff" ${st(4)}/>` +
      `<rect x="64" y="26" width="40" height="16" rx="6" fill="#9AA0AA" ${st(4)}/>` +
      `<path d="M58 72 H108 M58 90 H100 M58 108 H106 M58 126 H92" stroke="#C9C2B6" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="136" cy="124" r="30" fill="#DCEBFA" fill-opacity="0.6" ${st(6)}/><path d="M158 146 L184 172" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M158 146 L184 172" stroke="#C98E3E" stroke-width="7" stroke-linecap="round"/>` +
      hl("M120 112 Q126 102 136 100")),
    fire: () => svg(
      `<path d="M60 96 C40 70 66 46 70 24 C80 44 92 46 92 62 C100 50 106 36 104 20 C126 40 140 64 132 92 C142 84 146 74 146 64 C164 88 156 108 140 116 Z" fill="#F59B2B" ${st(4)}/>` +
      `<path d="M74 104 C64 86 80 72 82 58 C88 70 96 72 96 82 C102 74 106 66 106 56 C120 70 126 86 118 104 Z" fill="#FFD84A"/>` +
      `<ellipse cx="96" cy="128" rx="68" ry="22" fill="#4A4A55" ${st()}/><ellipse cx="96" cy="122" rx="56" ry="13" fill="#2E2E38"/>` +
      `<path d="M160 132 L196 150" stroke="${O}" stroke-width="16" stroke-linecap="round"/><path d="M160 132 L196 150" stroke="#7A4A2B" stroke-width="9" stroke-linecap="round"/>` +
      `<path d="M50 170 q-6 -10 2 -18 M150 172 q6 -10 -2 -18" fill="none" stroke="#9AA0AA" stroke-width="5" stroke-linecap="round"/>`),
    tastetest: () => svg(
      `<ellipse cx="80" cy="76" rx="40" ry="30" fill="#DCE3EA" ${st()} transform="rotate(-35 80 76)"/><ellipse cx="80" cy="76" rx="28" ry="19" fill="#F59B2B" transform="rotate(-35 80 76)"/>` +
      `<path d="M104 100 L170 176" stroke="${O}" stroke-width="18" stroke-linecap="round"/><path d="M104 100 L170 176" stroke="#DCE3EA" stroke-width="10" stroke-linecap="round"/>` +
      `<path d="M74 68 q6 -6 12 0" fill="none" stroke="#FFD84A" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M60 22 q-6 -8 0 -16 M78 24 q-6 -8 0 -16 M96 30 q-6 -8 0 -16" fill="none" stroke="#FFF1D6" stroke-width="4" stroke-linecap="round"/>` +
      sparkle(150, 60, 1.2) + sparkle(40, 150, 0.9, "#fff") + sparkle(172, 110, 0.7)),
    shadowboxing: () => svg(
      `<path d="M14 120 q20 -4 34 4 M10 100 q22 -2 36 8" fill="none" stroke="#FFF1D6" stroke-width="4" stroke-linecap="round" opacity="0.7"/>` +
      `<path d="M150 120 q20 -4 36 4 M154 100 q22 -2 36 8" fill="none" stroke="#FFF1D6" stroke-width="4" stroke-linecap="round" opacity="0.7"/>` +
      `<path d="M40 82 Q40 52 72 52 L88 52 Q108 52 108 74 L108 112 Q108 134 86 134 L66 134 Q40 134 40 108 Z" fill="#E2523B" ${st()}/>` +
      `<path d="M50 132 L50 156 L92 156 L92 132" fill="#fff" ${st(4)}/><path d="M60 64 Q76 58 92 66" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.7"/>` +
      `<path d="M160 82 Q160 52 128 52 L112 52 Q92 52 92 74 L92 112 Q92 134 114 134 L134 134 Q160 134 160 108 Z" fill="#3D6FD9" ${st()}/>` +
      `<path d="M150 132 L150 156 L108 156 L108 132" fill="#fff" ${st(4)}/><path d="M108 66 Q124 58 140 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.7"/>` +
      `<path d="${starPath(100, 40, 22, 10, 8)}" fill="#FFD84A" ${st(3)}/>`),
    heartdie: () => svg(
      `<rect x="38" y="38" width="124" height="124" rx="26" fill="#FFF7E8" ${st(6)} transform="rotate(-8 100 100)"/>` +
      `<g transform="rotate(-8 100 100)">` +
      [[66, 66], [134, 66], [66, 134], [134, 134]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${O}"/>`).join("") +
      `<path d="M100 122 C70 104 78 76 100 90 C122 76 130 104 100 122 Z" fill="#E2523B" ${st(4)}/></g>` +
      sparkle(170, 34, 1) + sparkle(30, 168, 0.8, "#fff")),
    coinflip: () => svg(
      `<path d="M40 150 Q60 40 150 60" fill="none" stroke="#FFF1D6" stroke-width="4" stroke-dasharray="4 10" stroke-linecap="round"/>` +
      `<ellipse cx="128" cy="86" rx="50" ry="50" fill="#FFD84A" ${st(6)}/><ellipse cx="128" cy="86" rx="36" ry="36" fill="none" stroke="#E9B923" stroke-width="5"/>` +
      `<circle cx="116" cy="80" r="9" fill="#fff" ${st(3)}/><circle cx="140" cy="80" r="9" fill="#fff" ${st(3)}/><circle cx="128" cy="72" r="11" fill="#fff" ${st(3)}/><rect x="114" y="82" width="28" height="16" rx="3" fill="#fff" ${st(3)}/>` +
      `<ellipse cx="54" cy="160" rx="30" ry="9" fill="#E9B923" ${st(4)}/><rect x="24" y="146" width="60" height="14" fill="#E9B923"/><ellipse cx="54" cy="146" rx="30" ry="9" fill="#FFD84A" ${st(4)}/><path d="M24 146 V160 M84 146 V160" ${st(4)}/>`),
    kitchensweep: () => svg(
      `<path d="M150 20 L86 132" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M150 20 L86 132" stroke="#C98E3E" stroke-width="7" stroke-linecap="round"/>` +
      `<path d="M74 124 L104 140 L88 182 Q60 184 44 168 Z" fill="#E8C77A" ${st(5)}/><path d="M60 150 L84 162 M54 160 L80 174" stroke="#C9A24E" stroke-width="3"/>` +
      `<path d="M74 124 L104 140" stroke="#E2523B" stroke-width="7"/>` +
      [[132, 140, -14, "#EE7FAA"], [160, 118, 12, "#4F9BE0"], [154, 166, 24, "#4F9550"]].map(([x, y, r, c]) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 13}" y="${y - 18}" width="26" height="36" rx="5" fill="#FFF7E8" ${st(3.5)}/><text x="${x}" y="${y + 7}" font-family="Fredoka, sans-serif" font-weight="700" font-size="18" text-anchor="middle" fill="${c}">+1</text></g>`).join("") +
      `<circle cx="30" cy="186" r="4" fill="#FFF1D6"/><circle cx="20" cy="172" r="3" fill="#FFF1D6"/><circle cx="114" cy="186" r="3" fill="#FFF1D6"/>`),
    lifeline: () => svg(
      `<circle cx="100" cy="100" r="64" fill="#fff" ${st(6)}/><circle cx="100" cy="100" r="30" fill="#3B2340" ${st(6)}/>` +
      [0, 90, 180, 270].map((a) => `<path d="M${100 + 64 * Math.cos((a - 22) * Math.PI / 180)} ${100 + 64 * Math.sin((a - 22) * Math.PI / 180)} A64 64 0 0 1 ${100 + 64 * Math.cos((a + 22) * Math.PI / 180)} ${100 + 64 * Math.sin((a + 22) * Math.PI / 180)} L${100 + 30 * Math.cos((a + 22) * Math.PI / 180)} ${100 + 30 * Math.sin((a + 22) * Math.PI / 180)} A30 30 0 0 0 ${100 + 30 * Math.cos((a - 22) * Math.PI / 180)} ${100 + 30 * Math.sin((a - 22) * Math.PI / 180)} Z" fill="#E2523B"/>`).join("") +
      `<circle cx="100" cy="100" r="64" fill="none" ${st(6)}/><circle cx="100" cy="100" r="30" fill="none" ${st(6)}/>` +
      `<path d="M54 54 Q30 30 20 46 M146 146 Q170 170 182 154" fill="none" stroke="#E8C77A" stroke-width="6" stroke-linecap="round"/>` +
      sparkle(168, 40, 1) + sparkle(36, 160, 0.8, "#fff"))
  };

  function buckArt() {
    return svg(
      `<rect x="20" y="52" width="160" height="96" rx="12" fill="#7CC27A" ${st()} transform="rotate(-6 100 100)"/>` +
      `<g transform="rotate(-6 100 100)"><rect x="32" y="64" width="136" height="72" rx="8" fill="none" stroke="#3E8A3C" stroke-width="3"/>` +
      `<circle cx="100" cy="100" r="26" fill="#BDE6BB" ${st(4)}/>` +
      `<text x="100" y="113" font-family="Fredoka, sans-serif" font-weight="700" font-size="38" text-anchor="middle" fill="#2F6E2E">$</text>` +
      `<path d="${starPath(48, 80, 9, 4, 5)}" fill="#FFD84A" ${st(2)}/><path d="${starPath(152, 120, 9, 4, 5)}" fill="#FFD84A" ${st(2)}/></g>` +
      sparkle(170, 40, 1) + sparkle(30, 160, 0.8, "#fff"));
  }
  function buck() {
    return svg(`<rect x="2" y="9" width="36" height="22" rx="4" fill="#7CC27A" ${st(2.5)}/><circle cx="20" cy="20" r="6.5" fill="#BDE6BB" ${st(1.8)}/><text x="20" y="24" font-family="Fredoka, sans-serif" font-weight="700" font-size="10" text-anchor="middle" fill="#2F6E2E">$</text>`, "0 0 40 40");
  }

  /* ---------- board tile icons (100 x 100) ---------- */
  const s2 = (w) => st(w);
  const TILE = {
    start: () => svg(`<path d="M30 88 V14" ${s2(6)}/><path d="M32 16 H80 L68 32 L80 48 H32 Z" fill="#E2523B" ${s2(4.5)}/><path d="M44 24 h8 v8 h-8z M60 24 h8 v8 h-8z M52 32 h8 v8 h-8z M44 40 h8 v6 h-8z M60 40 h8 v6 h-8z" fill="#fff"/>`, "0 0 100 100"),
    ingredient: () => svg(`<path d="M14 44 H86 L78 86 H22 Z" fill="#D9A15B" ${s2(4.5)}/><path d="M18 58 H82 M20 72 H80" stroke="#B07A33" stroke-width="3"/><path d="M28 44 Q50 6 72 44" fill="none" stroke="${O}" stroke-width="4.5"/><circle cx="38" cy="40" r="10" fill="#E2523B" ${s2(3.5)}/><path d="M54 42 L62 20 L70 42 Z" fill="#F59B2B" ${s2(3.5)}/><circle cx="74" cy="38" r="7" fill="#7CC242" ${s2(3)}/>`, "0 0 100 100"),
    quick: () => svg(`<circle cx="50" cy="56" r="34" fill="#FFF1D6" ${s2(4.5)}/><rect x="42" y="10" width="16" height="10" rx="3" fill="#9AA0AA" ${s2(3.5)}/><path d="M56 30 L40 58 H52 L44 82 L64 50 H52 L60 30 Z" fill="#FFD84A" ${s2(3.5)}/>`, "0 0 100 100"),
    market: () => svg(`<rect x="16" y="44" width="68" height="44" fill="#FFF1D6" ${s2(4.5)}/><path d="M10 44 L18 16 H82 L90 44 Q84 54 77 44 Q70 54 63 44 Q57 54 50 44 Q43 54 37 44 Q30 54 23 44 Q17 54 10 44 Z" fill="#E2523B" ${s2(4.5)}/><path d="M30 16 L26 44 M50 16 V44 M70 16 L74 44" stroke="#fff" stroke-width="6"/><rect x="38" y="62" width="24" height="26" fill="#C98E3E" ${s2(3.5)}/>`, "0 0 100 100"),
    kitchen: () => svg(`<rect x="22" y="40" width="56" height="40" rx="6" fill="#9AA0AA" ${s2(4.5)}/><rect x="14" y="34" width="72" height="12" rx="4" fill="#B9BEC7" ${s2(4)}/><path d="M22 52 H8 M78 52 H92" ${s2(6)}/><path d="M38 26 q-5 -7 0 -14 M50 26 q-5 -7 0 -14 M62 26 q-5 -7 0 -14" fill="none" stroke="${O}" stroke-width="3.5" stroke-linecap="round"/><path d="M28 86 Q50 96 72 86" fill="none" stroke="#F59B2B" stroke-width="5" stroke-linecap="round"/>`, "0 0 100 100"),
    customer: () => svg(`<path d="M16 72 Q16 34 50 34 Q84 34 84 72 Z" fill="#E7EAEE" ${s2(4.5)}/><circle cx="50" cy="28" r="6" fill="#E7EAEE" ${s2(3.5)}/><rect x="8" y="72" width="84" height="10" rx="5" fill="#C9A26B" ${s2(4)}/><path d="M30 52 Q34 44 42 42" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`, "0 0 100 100")
  };

  /* ---------- chef avatar token ---------- */
  function token(color, dark, label) {
    return svg(
      `<ellipse cx="50" cy="90" rx="34" ry="7" fill="#000" opacity="0.18"/>` +
      `<path d="M22 86 L28 52 H72 L78 86 Z" fill="${color}" ${st(4)}/>` +
      `<circle cx="32" cy="38" r="14" fill="#fff" ${st(4)}/><circle cx="68" cy="38" r="14" fill="#fff" ${st(4)}/><circle cx="50" cy="28" r="18" fill="#fff" ${st(4)}/>` +
      `<rect x="28" y="40" width="44" height="16" rx="4" fill="#fff" ${st(4)}/>` +
      `<path d="M32 44 Q50 34 68 44" fill="#fff"/>` +
      `<text x="50" y="80" font-family="Fredoka, sans-serif" font-weight="700" font-size="22" text-anchor="middle" fill="#fff" stroke="${dark}" stroke-width="1">${label}</text>`,
      "0 0 100 100");
  }

  window.ART = {
    ingredient: (id) => (ING[id] ? ING[id]() : ""),
    attr, wild, buck, token,
    chef: (id) => (CHEF[id] ? CHEF[id]() : ""),
    customer: (id) => (CUST[id] ? CUST[id]() : ""),
    quick: (icon) => (QUICK[icon] ? QUICK[icon]() : ""),
    tile: (type) => (TILE[type] ? TILE[type]() : ""),
    buckArt,
    starPath
  };
})();
