import type { StopId } from "@/lib/stops";

/** Where each fact comes from. Every one of these pages was read while this site was made. */
export const SOURCES = {
  gardens: { by: "Peng and others, Nature, 2025", url: "https://doi.org/10.1038/s41586-025-09317-z" },
  gardensSdu: { by: "University of Southern Denmark, on the same discovery", url: "https://www.sdu.dk/en/om-sdu/fakulteterne/naturvidenskab/nyheder/deep-chemosynthesis" },
  fish: { by: "University of Western Australia, 2023", url: "https://uwa.edu.au/news/Article/2023/April/Scientists-break-new-record-after-finding-worlds-deepest-fish" },
  barreleye: { by: "Monterey Bay Aquarium Research Institute, barreleye fish", url: "https://www.mbari.org/animal/barreleye/" },
  atolla: { by: "NOAA Ocean Exploration, alarm jellies and the giant squid", url: "https://oceanexplorer.noaa.gov/?p=5860" },
  cups: { by: "NOAA Ocean Exploration, a cup sent down 5,000 metres", url: "https://oceanexplorer.noaa.gov/explorations/18ccz/logs/june9/june9.html" },
  living: { by: "Martini and Haddock, Scientific Reports, 2017", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5379559/" },
  loudest: { by: "Guinness World Records, loudest animal sound", url: "https://www.guinnessworldrecords.com/world-records/70669-loudest-animal-sound" },
  clicks: { by: "NOAA Fisheries, sperm whale clicks", url: "https://www.fisheries.noaa.gov/science-blog/diving-deep-sperm-whale-clicks" },
  octopus: { by: "Jamieson and Vecchione, Marine Biology, 2020", url: "https://link.springer.com/article/10.1007/s00227-020-03701-1" },
  alga: { by: "Littler and others, Science, 1985", url: "https://www.mesophotic.org/publications/196" },
  light: { by: "NOAA Ocean Exploration, light in the deep sea", url: "https://www.oceanexplorer.noaa.gov/explorations/04deepscope/background/deeplight/deeplight.html" },
  comb: { by: "NOAA Ocean Exploration, comb jellies", url: "https://oceanexplorer.noaa.gov/?p=15209" },
  gfp: { by: "The Nobel Prize in Chemistry 2008", url: "https://www.nobelprize.org/prizes/chemistry/2008/popular-information/" },
  riftia: { by: "Woods Hole Oceanographic Institution, tubeworms", url: "https://www.whoi.edu/oceanus/feature/deep-sea-tubeworms-get-versatile-inside-help" },
  kelp: { by: "US National Park Service, giant kelp", url: "https://www.nps.gov/subjects/islandofthebluedolphins/giant-kelp.htm" },
  angler: { by: "Monterey Bay Aquarium Research Institute, deep-sea anglerfish", url: "https://www.mbari.org/animal/deep-sea-anglerfish" },
  sardine: { by: "Oceana, Pacific sardine", url: "https://oceana.org/marine-life/pacific-sardine/" },
  sardineSg: { by: "California Sea Grant, Pacific sardine", url: "https://caseagrant.ucsd.edu/seafood-profiles/pacific-sardine" },
} as const;
export type SourceId = keyof typeof SOURCES;

export interface Animal {
  slug: string;
  name: string;
  latin: string;
  stop: StopId;
  /** What it really is, in one word or two. */
  kind: string;
  /** The depths it is known from, in metres, or the single depth of a record. */
  range: [number, number];
  size: string;
  line: string;
  facts: { say: string; from: SourceId[] }[];
  /** Where the drawing on this site takes a liberty. */
  drawn: string;
  /** A hint for people who have not met it yet. */
  hint: string;
}

export const ANIMALS: Animal[] = [
  {
    slug: "giant-kelp", name: "Giant kelp", latin: "Macrocystis pyrifera", stop: "kelp", kind: "An alga", range: [2, 30], size: "Grows up to 60 cm in a day",
    line: "It looks like a forest. It isn't made of plants.",
    facts: [
      { say: "Kelp is an alga. It makes its food from sunlight, as plants do, but it belongs to a different branch of life.", from: ["kelp"] },
      { say: "In good conditions it grows up to two feet, about 60 centimetres, in a single day.", from: ["kelp"] },
    ],
    drawn: "The fronds are spaced wider than in a real kelp bed, so that there is room to look between them.", hint: "Brush through the kelp near the surface.",
  },
  {
    slug: "crystal-jelly", name: "Crystal jelly", latin: "Aequorea victoria", stop: "crystal", kind: "A jellyfish", range: [0, 60], size: "About as wide as a hand",
    line: "You can hardly see it. Biology would be lost without it.",
    facts: [
      { say: "When something disturbs it, the edge of its bell glows green.", from: ["gfp"] },
      { say: "The green comes from a protein. Scientists learned to attach that protein to parts of living cells, so that they could watch things that had been invisible. The work won the Nobel Prize in Chemistry in 2008.", from: ["gfp"] },
    ],
    drawn: "The glow is much brighter here than in the sea. Its depths on the chart are an estimate.", hint: "Touch the clear jellies at 30 metres.",
  },
  {
    slug: "pacific-sardine", name: "Pacific sardine", latin: "Sardinops sagax", stop: "sardines", kind: "A fish", range: [0, 200], size: "Usually under 30 cm",
    line: "One is a snack. Ten million are a problem.",
    facts: [
      { say: "A school can hold up to 10 million fish, and it moves almost as if it were one.", from: ["sardine", "sardineSg"] },
      { say: "Swimming together helps sardines find food and mates, save energy and get away from hunters.", from: ["sardine"] },
      { say: "They live from the surface to about 200 metres.", from: ["sardine"] },
    ],
    drawn: "There are about 3,000 fish in this school, not 10 million. The ring is a shape real schools do make.", hint: "Chase the school at 60 metres.",
  },
  {
    slug: "coralline-alga", name: "Crustose coralline alga", latin: "Order Corallinales", stop: "ledge", kind: "An alga", range: [0, 268], size: "A crust on the rock",
    line: "It lives on light that you would call darkness.",
    facts: [
      { say: "In October 1984 people in a submersible found this crust growing 268 metres down, on an uncharted underwater mountain off San Salvador in the Bahamas.", from: ["alga"] },
      { say: "Nobody had seen anything that lives on sunlight so deep before.", from: ["alga"] },
      { say: "Sea water takes red light first. Without a lamp, red things down here look grey or black.", from: ["light"] },
    ],
    drawn: "The shape of the rock is invented. Guinness World Records gives a slightly deeper figure for the same find, 295 metres. This site uses the one in the scientific paper.", hint: "Shine your lamp on the grey rock at 268 metres.",
  },
  {
    slug: "comb-jelly", name: "Comb jelly", latin: "Phylum Ctenophora", stop: "comb", kind: "Not a jellyfish", range: [0, 3000], size: "Most would fit in your hand",
    line: "It makes the rainbow. You bring the light.",
    facts: [
      { say: "Eight rows of tiny hairs, called combs, beat in waves and push it along.", from: ["comb"] },
      { say: "The running colours are not its own light. The beating combs scatter whatever light falls on them.", from: ["comb"] },
      { say: "Comb jellies do not sting.", from: ["comb"] },
    ],
    drawn: "This is a typical comb jelly with two fishing tentacles, not one exact species. Its depths on the chart are an estimate for the whole group.", hint: "Move your lamp around the clear egg at 400 metres.",
  },
  {
    slug: "barreleye", name: "Barreleye", latin: "Macropinna microstoma", stop: "barreleye", kind: "A fish", range: [460, 800], size: "Up to 15 cm",
    line: "The holes above its mouth are nostrils. The eyes are inside its head.",
    facts: [
      { say: "Its head is a clear shield full of fluid, and its eyes turn inside it.", from: ["barreleye"] },
      { say: "It hangs level and looks straight up for food, then turns its eyes forward to keep the meal in sight while it swims up to eat.", from: ["barreleye"] },
      { say: "The green lenses help it tell sunlight from the light that its prey makes to hide.", from: ["barreleye"] },
    ],
    drawn: "A lamp like yours would probably bother a real one. Here it follows the light so that you can see how the eyes turn.", hint: "Move your lamp above the fish at 650 metres.",
  },
  {
    slug: "atolla", name: "Atolla jelly", latin: "Atolla wyvillei", stop: "alarm", kind: "A jellyfish", range: [500, 4500], size: "As wide as a dinner plate, or less",
    line: "When it is in trouble, it calls for something bigger.",
    facts: [
      { say: "It is deep red. Almost no red light reaches this depth, so red is as good as black.", from: ["atolla", "light"] },
      { say: "When it is attacked it sends a wheel of blue light round its rim. The idea is that the light brings in a larger hunter, which goes after the attacker.", from: ["atolla"] },
    ],
    drawn: "The flash runs a little slower than the real one, so that it never flickers fast enough to harm anyone.", hint: "Touch the red jelly at 760 metres.",
  },
  {
    slug: "giant-squid", name: "Giant squid", latin: "Architeuthis dux", stop: "alarm", kind: "A mollusc", range: [500, 1000], size: "Up to about 13 m with its tentacles",
    line: "It was filmed in its own world because of a fake jellyfish.",
    facts: [
      { say: "In 2012 a team hung a ring of blue lights in the deep. The lights copied the alarm of an Atolla jelly. A giant squid came to look, and for the first time one was filmed in the deep sea.", from: ["atolla"] },
      { say: "The same trick worked again in the Gulf of Mexico in 2019.", from: ["atolla"] },
    ],
    drawn: "It is far too small next to the jelly. At true scale you would only see one eye. Its depths on the chart are an estimate.", hint: "Set off the alarm at 760 metres, then wait.",
  },
  {
    slug: "sperm-whale", name: "Sperm whale", latin: "Physeter macrocephalus", stop: "whale", kind: "A mammal", range: [0, 2000], size: "Up to about 16 m",
    line: "It holds its breath, dives a kilometre and hunts with sound.",
    facts: [
      { say: "It finds food by clicking and listening for the echo.", from: ["clicks"] },
      { say: "Its clicks are the loudest sound that any animal is known to make: up to 236 decibels, measured under water.", from: ["loudest"] },
      { say: "It regularly dives deeper than 1,000 metres.", from: ["clicks"] },
    ],
    drawn: "You are seeing an echo: 52,000 points that light up when the sound gets to them. Decibels under water can't be compared with decibels in air. Its size and lower limit on the chart are common estimates.", hint: "Send out a click in the dark at 1,200 metres.",
  },
  {
    slug: "humpback-anglerfish", name: "Humpback anglerfish", latin: "Melanocetus johnsonii", stop: "angler", kind: "A fish", range: [100, 4500], size: "Females to 18 cm, males to 2.9 cm",
    line: "The light is bait.",
    facts: [
      { say: "Only the female has the rod. Its tip is full of bacteria that glow.", from: ["angler"] },
      { say: "She grows up to 18 centimetres long. Males stop at 2.9 centimetres.", from: ["angler"] },
      { say: "They live anywhere from 100 to 4,500 metres down.", from: ["angler"] },
    ],
    drawn: "The lure is bright enough here to light up the whole face. A real one is dimmer.", hint: "Follow the small light at 2,000 metres.",
  },
  {
    slug: "giant-tubeworm", name: "Giant tubeworm", latin: "Riftia pachyptila", stop: "vent", kind: "A worm", range: [2000, 2700], size: "Over 1.8 m",
    line: "No mouth. No stomach. Taller than most people.",
    facts: [
      { say: "It has no mouth and no gut. Bacteria living inside it make its food from chemicals in the vent water.", from: ["riftia"] },
      { say: "It was discovered in 1977, when people first visited a hot vent on the sea floor.", from: ["riftia"] },
      { say: "It can be over six feet tall, and pulls its red plume back into its tube when something touches it.", from: ["riftia"] },
    ],
    drawn: "The chimney is nearer to the worms than it would be in life. Its depths on the chart are rounded around the 2,500 metres where it was first studied.", hint: "Reach for the red plumes at 2,500 metres.",
  },
  {
    slug: "dumbo-octopus", name: "Dumbo octopus", latin: "Grimpoteuthis", stop: "octopus", kind: "A mollusc", range: [1000, 6957], size: "The two that were filmed were 43 and 35 cm",
    line: "The deepest octopus anyone has seen, and it flies with its ears.",
    facts: [
      { say: "In April 2019 a camera in the Java Trench filmed two of them. One was 6,957 metres down, deeper than any octopus seen before.", from: ["octopus"] },
      { say: "The ears are fins. It flaps them to swim.", from: ["octopus"] },
    ],
    drawn: "The blush when you say hello is our idea. Its upper limit on the chart is an estimate for the whole group.", hint: "Say hello at 6,957 metres.",
  },
  {
    slug: "deepest-snailfish", name: "Snailfish", latin: "Pseudoliparis", stop: "snailfish", kind: "A fish", range: [6000, 8336], size: "The one that was filmed was young and small",
    line: "The deepest fish ever filmed. It looks perfectly calm.",
    facts: [
      { say: "It was filmed in August 2022, 8,336 metres down in the Izu-Ogasawara Trench, south of Japan.", from: ["fish"] },
      { say: "The pressure there is about 800 times the pressure at the surface. The team thinks this is close to the deepest that any fish can live.", from: ["fish"] },
      { say: "In snailfish it is often the young ones that live deepest.", from: ["fish"] },
    ],
    drawn: "The fish in the film could not be caught, so its exact species is unknown. This one is shaped like its close relatives. Its upper limit on the chart is rounded.", hint: "Lead the pale fish with your lamp at 8,336 metres.",
  },
  {
    slug: "trench-tubeworm", name: "Trench tubeworms", latin: "Family Siboglinidae", stop: "garden", kind: "Worms, with clams", range: [5800, 9533], size: "Up to 5,000 in one square metre",
    line: "The deepest gardens on Earth, and there isn't a plant in them.",
    facts: [
      { say: "People in the submersible Fendouzhe found whole communities of tubeworms and clams along 2,500 kilometres of the Kuril-Kamchatka Trench and the western Aleutian Trench. The deepest was at 9,533 metres.", from: ["gardens"] },
      { say: "They live on methane and hydrogen sulfide that seep out of the sea floor. Sunlight has nothing to do with it.", from: ["gardens"] },
      { say: "In places there are up to 5,000 animals in a square metre. Their tentacles are red because they are full of haemoglobin, like our blood.", from: ["gardensSdu"] },
    ],
    drawn: "Real ones do not open because a lamp shines on them. That part is a present from us.", hint: "Shine your lamp along the sea floor at 9,533 metres.",
  },
];
export const animal = (slug: string) => ANIMALS.find((a) => a.slug === slug);
/** Which animals you meet at a stop. */
export const at = (stop: string) => ANIMALS.filter((a) => a.stop === stop);
