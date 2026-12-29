export type LocalLayeredSound = {
  kind: "local";
  id: string;
  label: string;
  subtitle?: string;
  baseFile: string;
  effects?: string[];
  effectVolumeRatio?: number;
};

export type RemoteSound = {
  kind: "remote";
  id: string;
  label: string;
  subtitle?: string;
  path: string;
};

export type Sound = LocalLayeredSound | RemoteSound;
export type Category = { id: string; title: string; sounds: Sound[] };

export const BASE_URL = "https://moodist.mvze.net";
export const RAIN_SOUND_ID = "rain";
export const FIRE_SOUND_ID = "fire";

export const categories: Category[] = [
  {
    id: "featured",
    title: "Featured",
    sounds: [
      {
        kind: "local",
        id: RAIN_SOUND_ID,
        label: "Rain",
        subtitle: "Layered rain with distant thunder",
        baseFile: "rain_base.wav",
        effects: ["rain_thunder_1.wav", "rain_thunder_2.wav", "rain_heavy.wav"],
        effectVolumeRatio: 0.62,
      },
      {
        kind: "local",
        id: FIRE_SOUND_ID,
        label: "Fire",
        subtitle: "Layered fireplace with crackles and pops",
        baseFile: "fire_base.wav",
        effects: ["fire_crackle_1.wav", "fire_crackle_2.wav", "fire_pop.wav"],
        effectVolumeRatio: 0.62,
      },
    ],
  },
  {
    id: "rain",
    title: "Rain & Storms",
    sounds: [
      { kind: "remote", id: "light-rain", label: "Light Rain", path: "/sounds/rain/light-rain.mp3" },
      { kind: "remote", id: "heavy-rain", label: "Heavy Rain", path: "/sounds/rain/heavy-rain.mp3" },
      { kind: "remote", id: "thunder", label: "Thunder", path: "/sounds/rain/thunder.mp3" },
      { kind: "remote", id: "rain-on-window", label: "Rain on Window", path: "/sounds/rain/rain-on-window.mp3" },
      { kind: "remote", id: "rain-on-car-roof", label: "Rain on Car Roof", path: "/sounds/rain/rain-on-car-roof.mp3" },
      { kind: "remote", id: "rain-on-umbrella", label: "Rain on Umbrella", path: "/sounds/rain/rain-on-umbrella.mp3" },
      { kind: "remote", id: "rain-on-tent", label: "Rain on Tent", path: "/sounds/rain/rain-on-tent.mp3" },
      { kind: "remote", id: "rain-on-leaves", label: "Rain on Leaves", path: "/sounds/rain/rain-on-leaves.mp3" },
    ],
  },
  {
    id: "water",
    title: "Water & Coast",
    sounds: [
      { kind: "remote", id: "river", label: "River", path: "/sounds/nature/river.mp3" },
      { kind: "remote", id: "waves", label: "Waves", path: "/sounds/nature/waves.mp3" },
      { kind: "remote", id: "waterfall", label: "Waterfall", path: "/sounds/nature/waterfall.mp3" },
      { kind: "remote", id: "droplets", label: "Droplets", path: "/sounds/nature/droplets.mp3" },
      { kind: "remote", id: "underwater", label: "Underwater", path: "/sounds/places/underwater.mp3" },
      { kind: "remote", id: "sailboat", label: "Sailboat", path: "/sounds/transport/sailboat.mp3" },
      { kind: "remote", id: "rowing-boat", label: "Rowing Boat", path: "/sounds/transport/rowing-boat.mp3" },
    ],
  },
  {
    id: "fire-wind",
    title: "Fire & Wind",
    sounds: [
      { kind: "remote", id: "campfire", label: "Campfire", path: "/sounds/nature/campfire.mp3" },
      { kind: "remote", id: "wind", label: "Wind", path: "/sounds/nature/wind.mp3" },
      { kind: "remote", id: "howling-wind", label: "Howling Wind", path: "/sounds/nature/howling-wind.mp3" },
      { kind: "remote", id: "wind-in-trees", label: "Wind in Trees", path: "/sounds/nature/wind-in-trees.mp3" },
    ],
  },
  {
    id: "outdoors",
    title: "Forest & Outdoors",
    sounds: [
      { kind: "remote", id: "jungle", label: "Jungle", path: "/sounds/nature/jungle.mp3" },
      { kind: "remote", id: "night-village", label: "Night Village", path: "/sounds/places/night-village.mp3" },
      { kind: "remote", id: "walk-in-snow", label: "Walk in Snow", path: "/sounds/nature/walk-in-snow.mp3" },
      { kind: "remote", id: "walk-on-leaves", label: "Walk on Leaves", path: "/sounds/nature/walk-on-leaves.mp3" },
      { kind: "remote", id: "walk-on-gravel", label: "Walk on Gravel", path: "/sounds/nature/walk-on-gravel.mp3" },
    ],
  },
  {
    id: "noise",
    title: "Focus Noise",
    sounds: [
      { kind: "remote", id: "white-noise", label: "White Noise", path: "/sounds/noise/white-noise.wav" },
      { kind: "remote", id: "pink-noise", label: "Pink Noise", path: "/sounds/noise/pink-noise.wav" },
      { kind: "remote", id: "brown-noise", label: "Brown Noise", path: "/sounds/noise/brown-noise.wav" },
    ],
  },
  {
    id: "binaural",
    title: "Binaural Beats",
    sounds: [
      { kind: "remote", id: "binaural-delta", label: "Delta", path: "/sounds/binaural/binaural-delta.wav" },
      { kind: "remote", id: "binaural-theta", label: "Theta", path: "/sounds/binaural/binaural-theta.wav" },
      { kind: "remote", id: "binaural-alpha", label: "Alpha", path: "/sounds/binaural/binaural-alpha.wav" },
      { kind: "remote", id: "binaural-beta", label: "Beta", path: "/sounds/binaural/binaural-beta.wav" },
      { kind: "remote", id: "binaural-gamma", label: "Gamma", path: "/sounds/binaural/binaural-gamma.wav" },
    ],
  },
  {
    id: "indoors",
    title: "Cafes & Indoors",
    sounds: [
      { kind: "remote", id: "cafe", label: "Cafe", path: "/sounds/places/cafe.mp3" },
      { kind: "remote", id: "library", label: "Library", path: "/sounds/places/library.mp3" },
      { kind: "remote", id: "office", label: "Office", path: "/sounds/places/office.mp3" },
      { kind: "remote", id: "restaurant", label: "Restaurant", path: "/sounds/places/restaurant.mp3" },
      { kind: "remote", id: "crowded-bar", label: "Crowded Bar", path: "/sounds/places/crowded-bar.mp3" },
      { kind: "remote", id: "supermarket", label: "Supermarket", path: "/sounds/places/supermarket.mp3" },
      { kind: "remote", id: "laundry-room", label: "Laundry Room", path: "/sounds/places/laundry-room.mp3" },
    ],
  },
  {
    id: "spaces",
    title: "Ambient Spaces",
    sounds: [
      { kind: "remote", id: "church", label: "Church", path: "/sounds/places/church.mp3" },
      { kind: "remote", id: "temple", label: "Temple", path: "/sounds/places/temple.mp3" },
      { kind: "remote", id: "airport", label: "Airport", path: "/sounds/places/airport.mp3" },
      { kind: "remote", id: "subway-station", label: "Subway Station", path: "/sounds/places/subway-station.mp3" },
      { kind: "remote", id: "laboratory", label: "Laboratory", path: "/sounds/places/laboratory.mp3" },
      { kind: "remote", id: "carousel", label: "Carousel", path: "/sounds/places/carousel.mp3" },
      {
        kind: "remote",
        id: "construction-site",
        label: "Construction Site",
        path: "/sounds/places/construction-site.mp3",
      },
    ],
  },
  {
    id: "wildlife",
    title: "Wildlife & Birds",
    sounds: [
      { kind: "remote", id: "birds", label: "Birds", path: "/sounds/animals/birds.mp3" },
      { kind: "remote", id: "seagulls", label: "Seagulls", path: "/sounds/animals/seagulls.mp3" },
      { kind: "remote", id: "crows", label: "Crows", path: "/sounds/animals/crows.mp3" },
      { kind: "remote", id: "woodpecker", label: "Woodpecker", path: "/sounds/animals/woodpecker.mp3" },
      { kind: "remote", id: "owl", label: "Owl", path: "/sounds/animals/owl.mp3" },
      { kind: "remote", id: "wolf", label: "Wolf", path: "/sounds/animals/wolf.mp3" },
      { kind: "remote", id: "frog", label: "Frog", path: "/sounds/animals/frog.mp3" },
      { kind: "remote", id: "crickets", label: "Crickets", path: "/sounds/animals/crickets.mp3" },
      { kind: "remote", id: "beehive", label: "Beehive", path: "/sounds/animals/beehive.mp3" },
      { kind: "remote", id: "whale", label: "Whale", path: "/sounds/animals/whale.mp3" },
    ],
  },
  {
    id: "pets-farm",
    title: "Pets & Farm",
    sounds: [
      { kind: "remote", id: "cat-purring", label: "Cat Purring", path: "/sounds/animals/cat-purring.mp3" },
      { kind: "remote", id: "dog-barking", label: "Dog Barking", path: "/sounds/animals/dog-barking.mp3" },
      { kind: "remote", id: "horse-gallop", label: "Horse Gallop", path: "/sounds/animals/horse-gallop.mp3" },
      { kind: "remote", id: "chickens", label: "Chickens", path: "/sounds/animals/chickens.mp3" },
      { kind: "remote", id: "cows", label: "Cows", path: "/sounds/animals/cows.mp3" },
      { kind: "remote", id: "sheep", label: "Sheep", path: "/sounds/animals/sheep.mp3" },
    ],
  },
  {
    id: "city",
    title: "City & Traffic",
    sounds: [
      { kind: "remote", id: "highway", label: "Highway", path: "/sounds/urban/highway.mp3" },
      { kind: "remote", id: "road", label: "Road", path: "/sounds/urban/road.mp3" },
      { kind: "remote", id: "traffic", label: "Traffic", path: "/sounds/urban/traffic.mp3" },
      { kind: "remote", id: "busy-street", label: "Busy Street", path: "/sounds/urban/busy-street.mp3" },
      { kind: "remote", id: "crowd", label: "Crowd", path: "/sounds/urban/crowd.mp3" },
      { kind: "remote", id: "ambulance-siren", label: "Ambulance Siren", path: "/sounds/urban/ambulance-siren.mp3" },
      { kind: "remote", id: "fireworks", label: "Fireworks", path: "/sounds/urban/fireworks.mp3" },
    ],
  },
  {
    id: "travel",
    title: "Travel & Transit",
    sounds: [
      { kind: "remote", id: "train", label: "Train", path: "/sounds/transport/train.mp3" },
      { kind: "remote", id: "inside-a-train", label: "Inside a Train", path: "/sounds/transport/inside-a-train.mp3" },
      { kind: "remote", id: "airplane", label: "Airplane", path: "/sounds/transport/airplane.mp3" },
      { kind: "remote", id: "submarine", label: "Submarine", path: "/sounds/transport/submarine.mp3" },
      {
        kind: "remote",
        id: "windshield-wipers",
        label: "Windshield Wipers",
        path: "/sounds/things/windshield-wipers.mp3",
      },
    ],
  },
  {
    id: "desk-home",
    title: "Desk & Home",
    sounds: [
      { kind: "remote", id: "keyboard", label: "Keyboard", path: "/sounds/things/keyboard.mp3" },
      { kind: "remote", id: "typewriter", label: "Typewriter", path: "/sounds/things/typewriter.mp3" },
      { kind: "remote", id: "paper", label: "Paper", path: "/sounds/things/paper.mp3" },
      { kind: "remote", id: "clock", label: "Clock", path: "/sounds/things/clock.mp3" },
      { kind: "remote", id: "ceiling-fan", label: "Ceiling Fan", path: "/sounds/things/ceiling-fan.mp3" },
      { kind: "remote", id: "dryer", label: "Dryer", path: "/sounds/things/dryer.mp3" },
      { kind: "remote", id: "washing-machine", label: "Washing Machine", path: "/sounds/things/washing-machine.mp3" },
      { kind: "remote", id: "boiling-water", label: "Boiling Water", path: "/sounds/things/boiling-water.mp3" },
      { kind: "remote", id: "bubbles", label: "Bubbles", path: "/sounds/things/bubbles.mp3" },
    ],
  },
  {
    id: "tones",
    title: "Tones & Vintage",
    sounds: [
      { kind: "remote", id: "wind-chimes", label: "Wind Chimes", path: "/sounds/things/wind-chimes.mp3" },
      { kind: "remote", id: "singing-bowl", label: "Singing Bowl", path: "/sounds/things/singing-bowl.mp3" },
      { kind: "remote", id: "vinyl-effect", label: "Vinyl Effect", path: "/sounds/things/vinyl-effect.mp3" },
      { kind: "remote", id: "slide-projector", label: "Slide Projector", path: "/sounds/things/slide-projector.mp3" },
      { kind: "remote", id: "tuning-radio", label: "Tuning Radio", path: "/sounds/things/tuning-radio.mp3" },
      { kind: "remote", id: "morse-code", label: "Morse Code", path: "/sounds/things/morse-code.mp3" },
    ],
  },
];

export const allSounds: Sound[] = categories.flatMap((c) => c.sounds);

export function findSound(id: string): Sound | undefined {
  return allSounds.find((s) => s.id === id);
}

export function findCategoryForSound(id: string): Category | undefined {
  return categories.find((c) => c.sounds.some((s) => s.id === id));
}
