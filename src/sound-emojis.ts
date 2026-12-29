export const categoryEmojis: Record<string, string> = {
  featured: "✨",
  rain: "🌧️",
  nature: "🌿",
  noise: "〰️",
  places: "🏠",
  animals: "🐾",
  urban: "🌆",
  transport: "🚆",
  things: "🎧",
  binaural: "🧠",
};

export const soundEmojis: Record<string, string> = {
  // Featured (built-in)
  rain: "🌧️",
  fire: "🔥",

  // Rain
  "light-rain": "🌦️",
  "heavy-rain": "⛈️",
  thunder: "⚡",
  "rain-on-window": "🪟",
  "rain-on-car-roof": "🚗",
  "rain-on-umbrella": "☂️",
  "rain-on-tent": "⛺",
  "rain-on-leaves": "🍃",

  // Nature
  campfire: "🏕️",
  river: "🏞️",
  waves: "🌊",
  wind: "💨",
  "howling-wind": "🌬️",
  "wind-in-trees": "🌲",
  waterfall: "💧",
  "walk-in-snow": "❄️",
  "walk-on-leaves": "🍂",
  "walk-on-gravel": "🥾",
  droplets: "💦",
  jungle: "🌴",

  // Noise
  "white-noise": "⚪",
  "pink-noise": "🩷",
  "brown-noise": "🟤",

  // Places
  cafe: "☕",
  library: "📚",
  airport: "🛫",
  church: "⛪",
  temple: "🛕",
  "construction-site": "🏗️",
  underwater: "🫧",
  "crowded-bar": "🍻",
  "night-village": "🌙",
  "subway-station": "🚇",
  office: "💼",
  supermarket: "🛒",
  carousel: "🎠",
  laboratory: "🧪",
  "laundry-room": "🧺",
  restaurant: "🍽️",

  // Animals
  birds: "🐦",
  seagulls: "🕊️",
  crickets: "🦗",
  wolf: "🐺",
  owl: "🦉",
  frog: "🐸",
  "dog-barking": "🐕",
  "horse-gallop": "🐎",
  "cat-purring": "🐱",
  crows: "🪶",
  whale: "🐋",
  beehive: "🐝",
  woodpecker: "🪵",
  chickens: "🐔",
  cows: "🐄",
  sheep: "🐑",

  // Urban
  highway: "🛣️",
  road: "🚦",
  "ambulance-siren": "🚑",
  "busy-street": "🚶",
  crowd: "👥",
  traffic: "🚙",
  fireworks: "🎆",

  // Transport
  train: "🚂",
  "inside-a-train": "🚃",
  airplane: "✈️",
  submarine: "⚓",
  sailboat: "⛵",
  "rowing-boat": "🚣",

  // Things
  keyboard: "⌨️",
  typewriter: "🖨️",
  paper: "📄",
  clock: "🕰️",
  "wind-chimes": "🎐",
  "singing-bowl": "🥣",
  "ceiling-fan": "🌀",
  dryer: "♨️",
  "slide-projector": "📽️",
  "boiling-water": "🫖",
  bubbles: "🧼",
  "tuning-radio": "📻",
  "morse-code": "📡",
  "washing-machine": "👕",
  "vinyl-effect": "💿",
  "windshield-wipers": "🚘",

  // Binaural Beats
  "binaural-delta": "🌑",
  "binaural-theta": "🌒",
  "binaural-alpha": "🌓",
  "binaural-beta": "🌔",
  "binaural-gamma": "🌕",
};

const categoryTints: Record<string, string> = {
  featured: "#2c3e50",
  rain: "#1e3a5f",
  nature: "#1e3d2f",
  noise: "#3b3530",
  places: "#3d2f24",
  animals: "#3a2e25",
  urban: "#2d3240",
  transport: "#2e2842",
  things: "#382a33",
  binaural: "#1f3240",
};

export function getSoundEmoji(id: string): string {
  return soundEmojis[id] ?? "🎵";
}

export function getCategoryEmoji(id: string): string {
  return categoryEmojis[id] ?? "🎵";
}

export function emojiCardDataUri(id: string, categoryId: string, active: boolean): string {
  const emoji = getSoundEmoji(id);
  const bg = active ? "#1b4332" : (categoryTints[categoryId] ?? "#2c2c2e");
  const border = active ? "#34d399" : "rgba(255,255,255,0.08)";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <rect x="8" y="8" width="240" height="240" rx="52" fill="${bg}" stroke="${border}" stroke-width="${active ? 6 : 2}"/>
    <text x="128" y="158" font-size="112" text-anchor="middle" font-family="Apple Color Emoji, sans-serif">${emoji}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export function volumeBar(volume: number, width = 10): string {
  const clamped = Math.max(0, Math.min(1, volume));
  const filled = Math.round(clamped * width);
  return `${"▰".repeat(filled)}${"▱".repeat(width - filled)}`;
}
