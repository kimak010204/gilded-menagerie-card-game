// cards.js — the menagerie's roster: four families told apart by colour AND
// shape, twenty clockwork beasts, and the drawn SVG art for every card.
"use strict";

const FAMILIES = {
  gear:   { label: "GEAR",   suit: "\u2699", color: "#e9b64f", deep: "#5c3a08" },
  bloom:  { label: "BLOOM",  suit: "\u273F", color: "#4fe0a5", deep: "#0f4d33" },
  velvet: { label: "VELVET", suit: "\u2666", color: "#ff8fa0", deep: "#6e1730" },
  star:   { label: "STAR",   suit: "\u2605", color: "#b79cff", deep: "#3a2a6e" },
};

// keyword: guard | swift | siphon | echo | none. art: silhouette kind.
const CARD_POOL = [
  { id: "tin-fox",      name: "Tin Fox",        family: "gear",   cost: 1, power: 2, keyword: "swift",  art: "fox",
    rules: "Swift: +2 damage when its lane wins." },
  { id: "cog-turtle",   name: "Cog Turtle",     family: "gear",   cost: 2, power: 3, keyword: "guard",  art: "turtle",
    rules: "Guard: its lane takes 2 less damage." },
  { id: "brass-owl",    name: "Brass Owl",      family: "gear",   cost: 3, power: 4, keyword: "echo",   art: "owl",
    rules: "Echo: +1 power per other Gear beast here." },
  { id: "iron-stag",    name: "Iron Stag",      family: "gear",   cost: 4, power: 6, keyword: "none",   art: "stag",
    rules: "Antlers of wound mainspring steel." },
  { id: "grand-orrery", name: "Grand Orrery",   family: "gear",   cost: 5, power: 8, keyword: "guard",  art: "orrery",
    rules: "Guard: its lane takes 2 less damage." },
  { id: "petal-moth",   name: "Petal Moth",     family: "bloom",  cost: 1, power: 2, keyword: "siphon", art: "moth",
    rules: "Siphon: heal 2 when its lane wins." },
  { id: "fern-cat",     name: "Fern Cat",       family: "bloom",  cost: 2, power: 4, keyword: "none",   art: "cat",
    rules: "It naps in the conservatory sun." },
  { id: "briar-boar",   name: "Briar Boar",     family: "bloom",  cost: 3, power: 5, keyword: "guard",  art: "boar",
    rules: "Guard: its lane takes 2 less damage." },
  { id: "orchid-serpent", name: "Orchid Serpent", family: "bloom", cost: 4, power: 6, keyword: "siphon", art: "serpent",
    rules: "Siphon: heal 2 when its lane wins." },
  { id: "elder-willow", name: "Elder Willow",   family: "bloom",  cost: 5, power: 9, keyword: "none",   art: "willow",
    rules: "Older than the theatre itself." },
  { id: "velvet-bat",   name: "Velvet Bat",     family: "velvet", cost: 1, power: 3, keyword: "swift",  art: "bat",
    rules: "Swift: +2 damage when its lane wins." },
  { id: "masquerade-cat", name: "Masquerade Cat", family: "velvet", cost: 2, power: 3, keyword: "echo", art: "maskcat",
    rules: "Echo: +1 power per other Velvet beast here." },
  { id: "crimson-wolf", name: "Crimson Wolf",   family: "velvet", cost: 3, power: 5, keyword: "none",   art: "wolf",
    rules: "It howls in perfect pitch." },
  { id: "duchess-viper", name: "Duchess Viper", family: "velvet", cost: 4, power: 6, keyword: "siphon", art: "viper",
    rules: "Siphon: heal 2 when its lane wins." },
  { id: "scarlet-lion", name: "Scarlet Lion",   family: "velvet", cost: 5, power: 9, keyword: "swift",  art: "lion",
    rules: "Swift: +2 damage when its lane wins." },
  { id: "comet-hare",   name: "Comet Hare",     family: "star",   cost: 1, power: 2, keyword: "swift",  art: "hare",
    rules: "Swift: +2 damage when its lane wins." },
  { id: "moon-raven",   name: "Moon Raven",     family: "star",   cost: 2, power: 4, keyword: "echo",   art: "raven",
    rules: "Echo: +1 power per other Star beast here." },
  { id: "astral-lynx",  name: "Astral Lynx",    family: "star",   cost: 3, power: 5, keyword: "none",   art: "lynx",
    rules: "Its spots are a star chart." },
  { id: "nebula-whale", name: "Nebula Whale",   family: "star",   cost: 4, power: 7, keyword: "guard",  art: "whale",
    rules: "Guard: its lane takes 2 less damage." },
  { id: "eclipse-dragon", name: "Eclipse Dragon", family: "star", cost: 6, power: 11, keyword: "none",  art: "dragon",
    rules: "When it wakes, the house lights dim." },
];

const KEYWORD_LABEL = { guard: "\u26E8 GUARD", swift: "\u26A1 SWIFT",
                        siphon: "\u2766 SIPHON", echo: "\u223C ECHO", none: "" };

function cardById(id) { return CARD_POOL.find((c) => c.id === id); }

// One deck: every beast once, the cheap ones twice — 26 cards, chains possible.
function buildDeckIds() {
  const ids = [];
  for (const card of CARD_POOL) { ids.push(card.id); if (card.cost <= 2) ids.push(card.id); }
  return ids;
}

// --- drawn art: layered SVG silhouettes, one shape language per beast kind ---
const ART_SHAPES = {
  fox:    '<path d="M28 78 L20 34 L44 52 L72 30 L78 66 Q96 84 84 104 L34 104 Q18 96 28 78Z"/><path d="M78 66 Q104 60 106 88 Q92 96 84 104Z" fill-opacity=".55"/>',
  turtle: '<ellipse cx="60" cy="82" rx="42" ry="26"/><circle cx="104" cy="74" r="11"/><path d="M30 82 a30 20 0 0 1 60 0Z" fill-opacity=".5"/>',
  owl:    '<ellipse cx="60" cy="70" rx="34" ry="42"/><circle cx="46" cy="56" r="10" fill="#fff3d6"/><circle cx="74" cy="56" r="10" fill="#fff3d6"/><circle cx="46" cy="56" r="4.5" fill="#241a12"/><circle cx="74" cy="56" r="4.5" fill="#241a12"/><path d="M54 68 L66 68 L60 78Z" fill="#e9b64f"/>',
  stag:   '<path d="M38 108 L44 62 Q30 44 18 40 M44 62 Q58 44 74 42 M44 62 L84 58 L96 74 L88 108 L76 108 L72 82 L52 84 L50 108Z"/><path d="M20 40 L8 18 M20 40 L26 14 M74 42 L84 16 M74 42 L62 18" stroke-width="6" fill="none"/>',
  orrery: '<circle cx="60" cy="62" r="16"/><ellipse cx="60" cy="62" rx="46" ry="17" fill="none" stroke-width="5"/><ellipse cx="60" cy="62" rx="17" ry="44" fill="none" stroke-width="5"/><circle cx="104" cy="52" r="8"/><circle cx="60" cy="18" r="7"/><path d="M52 108 L60 80 L68 108Z"/>',
  moth:   '<path d="M58 58 Q16 22 12 58 Q14 88 56 78Z"/><path d="M62 58 Q104 22 108 58 Q106 88 64 78Z"/><ellipse cx="60" cy="72" rx="8" ry="30"/><circle cx="60" cy="40" r="9"/>',
  cat:    '<path d="M30 104 Q24 66 44 58 L38 34 L58 48 L82 34 L78 58 Q98 68 92 104Z"/><circle cx="50" cy="72" r="4" fill="#fff3d6"/><circle cx="72" cy="72" r="4" fill="#fff3d6"/>',
  boar:   '<ellipse cx="58" cy="80" rx="42" ry="27"/><circle cx="98" cy="76" r="16"/><path d="M104 88 Q116 84 112 70" stroke-width="6" fill="none"/><path d="M40 52 L48 34 L58 50Z"/>',
  serpent:'<path d="M24 104 Q60 78 44 58 Q30 40 56 34 Q88 28 84 52 Q82 70 96 66 L92 84 Q66 88 66 62 Q66 48 54 52 Q40 57 50 72 Q62 90 96 104Z"/>',
  willow: '<path d="M52 110 L56 66 L64 66 L68 110Z"/><path d="M60 66 Q20 60 16 26 Q44 8 60 34 Q76 8 104 26 Q100 60 60 66Z" fill-opacity=".8"/><path d="M28 40 Q26 76 34 96 M92 40 Q94 76 86 96" stroke-width="5" fill="none"/>',
  bat:    '<path d="M60 52 Q34 24 8 34 Q20 52 12 70 Q34 62 44 80 L52 66 L60 76 L68 66 L76 80 Q86 62 108 70 Q100 52 112 34 Q86 24 60 52Z"/><circle cx="60" cy="50" r="10"/>',
  maskcat:'<path d="M30 104 Q24 66 44 58 L38 34 L58 48 L82 34 L78 58 Q98 68 92 104Z"/><path d="M34 66 Q60 52 86 66 Q84 80 60 78 Q36 80 34 66Z" fill="#fff3d6"/><circle cx="50" cy="67" r="3.6" fill="#241a12"/><circle cx="70" cy="67" r="3.6" fill="#241a12"/>',
  wolf:   '<path d="M22 108 L34 66 L26 38 L48 52 L74 40 L78 62 L102 78 L92 92 L70 84 L66 108 L52 108 L48 88 L36 108Z"/>',
  viper:  '<path d="M20 106 Q64 92 52 68 Q42 48 70 44 L98 30 L104 48 L78 62 Q58 72 70 88 Q82 102 104 106Z"/><circle cx="94" cy="40" r="3.4" fill="#fff3d6"/>',
  lion:   '<circle cx="60" cy="64" r="40" fill-opacity=".75"/><circle cx="60" cy="64" r="26" fill="#fff3d6" fill-opacity=".9"/><circle cx="51" cy="60" r="3.6" fill="#241a12"/><circle cx="69" cy="60" r="3.6" fill="#241a12"/><path d="M52 74 Q60 80 68 74" stroke="#8a4b2a" stroke-width="3.4" fill="none"/>',
  hare:   '<ellipse cx="60" cy="86" rx="30" ry="24"/><circle cx="84" cy="62" r="15"/><path d="M78 50 Q66 12 80 8 Q92 14 88 48Z"/><path d="M90 52 Q96 16 108 20 Q112 36 98 54Z"/><path d="M14 96 Q34 84 44 92" stroke-width="6" fill="none"/>',
  raven:  '<path d="M34 106 Q28 62 56 48 L48 30 L72 42 L102 34 L84 54 Q96 84 78 106Z"/><circle cx="72" cy="50" r="3.6" fill="#fff3d6"/>',
  lynx:   '<path d="M28 106 Q22 64 44 56 L36 26 L56 44 L80 26 L76 56 Q98 66 94 106Z"/><circle cx="50" cy="70" r="4" fill="#fff3d6"/><circle cx="72" cy="70" r="4" fill="#fff3d6"/>',
  whale:  '<path d="M10 78 Q30 44 74 46 Q104 48 110 66 L118 50 Q124 76 104 88 Q60 108 26 94 Q10 88 10 78Z"/><circle cx="34" cy="72" r="4" fill="#fff3d6"/>',
  dragon: '<path d="M30 108 Q24 66 52 56 Q40 30 12 24 Q34 12 56 34 Q74 12 104 20 Q82 34 80 56 Q100 70 94 108 L78 108 L74 84 L48 84 L44 108Z"/><circle cx="62" cy="62" r="4" fill="#ffe9a8"/>',
};

function beastArtSvg(card) {
  const fam = FAMILIES[card.family];
  const shape = ART_SHAPES[card.art] || ART_SHAPES.cat;
  return `<svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="glow-${card.id}" cx="50%" cy="38%" r="75%">
      <stop offset="0%" stop-color="${fam.color}" stop-opacity=".85"/>
      <stop offset="55%" stop-color="${fam.deep}" stop-opacity=".9"/>
      <stop offset="100%" stop-color="#120a20"/>
    </radialGradient></defs>
    <rect width="120" height="120" fill="url(#glow-${card.id})"/>
    <circle cx="60" cy="66" r="47" fill="none" stroke="${fam.color}" stroke-width="2.4" stroke-dasharray="5 6" opacity=".75"/>
    <g fill="#1d1226" stroke="${fam.color}" stroke-width="2.6" stroke-linejoin="round">${shape}</g>
    <text x="60" y="24" text-anchor="middle" font-size="19" fill="${fam.color}">${fam.suit}</text>
  </svg>`;
}
