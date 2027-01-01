import type { StopId } from "@/lib/stops";

export interface Scene {
  id: Exclude<StopId, "surface">;
  title: string;
  text: string;
  /** What to do, for a mouse and for a finger. */
  ask: string;
  askTouch?: string;
  /** The button that does the same thing. */
  button: string;
  /** What you find out by doing it. */
  answer: string;
  /** What is on the screen, for people who cannot see it. */
  alt: string;
}

export const SCENES: Scene[] = [
  {
    id: "kelp", title: "This is not a plant", button: "Shake the kelp",
    text: "It looks like a forest, but giant kelp is an alga. It uses sunlight to make its food, as plants do. That is about where the family resemblance ends.",
    ask: "Brush through it.", askTouch: "Drag a finger through it.",
    answer: "On a good day it grows 60 centimetres. Come back tomorrow and it will have grown by the length of your arm.",
    alt: "Golden fronds of giant kelp swaying in blue water, with shafts of sunlight behind them.",
  },
  {
    id: "crystal", title: "Clear as glass, until you touch it", button: "Touch the jelly",
    text: "Crystal jellies hide by being almost nothing at all. You are looking through them more than at them.",
    ask: "Or touch any of them.",
    answer: "That ring is a green protein. Scientists learned to attach it to living cells, so that they could watch what had always been invisible. It won a Nobel Prize in 2008.",
    alt: "Transparent jellyfish with long fine tentacles. The edge of each bell glows green.",
  },
  {
    id: "sardines", title: "One is a snack, ten million are a problem", button: "Rush the school",
    text: "Sardines stay alive by staying together. A school can hold ten million of them and still turn like one animal.",
    ask: "Chase them.", askTouch: "Chase them with a finger.",
    answer: "There's always a hole exactly where you are. That is the trick: you can see thousands of fish and not catch one.",
    alt: "Thousands of silver sardines swimming in a great ring.",
  },
  {
    id: "ledge", title: "The colour you can't see", button: "Light the rock",
    text: "You have a lamp now. You need it: sea water takes red light first, and this rock looks as grey as everything else. Something is growing on it, 268 metres down.",
    ask: "Move your lamp over the rock.", askTouch: "Drag your lamp over the rock.",
    answer: "Crimson. It's an alga that lives on the last scraps of sunlight. When it was found in 1984, nothing that lives on the sun had ever been seen so deep.",
    alt: "A wall of rock in deep blue water. Where a lamp shines on it, it is covered in crimson crust.",
  },
  {
    id: "comb", title: "It makes the rainbow, you bring the light", button: "Circle the jelly",
    text: "This is a comb jelly. It has no sting. Eight rows of tiny hairs beat in waves and row it along.",
    ask: "Move your lamp around it.", askTouch: "Drag your lamp around it.",
    answer: "None of those colours are its own. The beating hairs take the white light from your lamp and scatter it. Take the lamp away and the rainbow goes too.",
    alt: "A clear, egg-shaped comb jelly. Rainbow colours run along the eight rows of combs on its body.",
  },
  {
    id: "barreleye", title: "Its eyes are inside its head", button: "Shine from above",
    text: "The two dark dots above its mouth are nostrils. The eyes are the green domes, under a clear shield full of fluid.",
    ask: "Move your lamp above it, and watch the eyes.", askTouch: "Drag your lamp above it, and watch the eyes.",
    answer: "They turn. The barreleye looks straight up through its own forehead until it spots food. Then it swings its eyes forward, so that it can see what it's about to eat.",
    alt: "A brown fish with a transparent dome for a forehead. Inside the dome are two round green eyes.",
  },
  {
    id: "alarm", title: "A call for something bigger", button: "Touch the jelly",
    text: "Atolla is deep red. Down here that is as good as black, because there is no red light left to show it up.",
    ask: "Then wait.",
    answer: "It's a burglar alarm. The blue wheel calls in a bigger hunter to chase off whatever bit it. In 2012 scientists copied it with a ring of lights, and the first giant squid ever filmed in the deep came to see.",
    alt: "A red jellyfish with a wheel of blue light running round its rim. A giant squid reaches towards it out of the dark.",
  },
  {
    id: "whale", title: "You are not alone down here", button: "Send a click",
    text: "The last sunlight ran out 200 metres ago. Your lamp is no use, because what is in front of you is too big for it. Find it the way it has already found you.",
    ask: "Click anywhere to send out a sound.", askTouch: "Tap anywhere to send out a sound.",
    answer: "A sperm whale. It hunts by clicking and listening for the echo. Its clicks are the loudest sound any animal is known to make.",
    alt: "A sperm whale made of thousands of points of blue light, as if drawn by the echo of a sound.",
  },
  {
    id: "angler", title: "Don't follow the light", button: "Touch the lure",
    text: "It's the only light for a long way in any direction. That is the whole idea.",
    ask: "You may touch it.",
    answer: "A female humpback anglerfish, 18 centimetres long at the most. Her lamp is a bag of glowing bacteria on a rod. Males have no lamp, and would fit on your thumb.",
    alt: "An anglerfish with long uneven teeth, lit by the small glowing lure that hangs in front of its mouth.",
  },
  {
    id: "vent", title: "No mouth, no stomach, no sun", button: "Reach for the worms",
    text: "These aren't flowers either. They are giant tubeworms, taller than most people, beside a chimney of hot black water on the floor of the Pacific.",
    ask: "Move your lamp into them.", askTouch: "Drag your lamp into them.",
    answer: "They pull in when touched. Each worm is full of bacteria that turn chemicals from the vent into food. Nobody knew that animals could live like this until 1977.",
    alt: "Giant tubeworms with white tubes and feathery red plumes, next to a smoking chimney on the sea floor.",
  },
  {
    id: "living", title: "Now switch off your lamp", button: "Stir the water",
    text: "3,800 metres is how deep the ocean is on average. You could stop here. Before you go on, see what the dark looks like without you.",
    ask: "Move. That's all.", askTouch: "Drag a finger. That's all.",
    answer: "Off California, scientists counted the animals between the surface and 4,000 metres. Three out of four could make their own light.",
    alt: "A long spiral chain of blue light in complete darkness, with sparks around it.",
  },
  {
    id: "octopus", title: "It flies with its ears", button: "Say hello",
    text: "They're fins, but nobody calls it the fin octopus. This is a dumbo octopus, filmed here in the Java Trench in 2019. No octopus has ever been seen deeper.",
    ask: "Go on.",
    answer: "Hello. The two in the film were about as long as your forearm. The water presses on them about 700 times as hard as the air presses on you, and they don't seem to mind.",
    alt: "A small pale octopus with two large fins on its head that look like ears, and a skirt of webbed arms.",
  },
  {
    id: "snailfish", title: "The last fish", button: "Call it over",
    text: "8,336 metres, in a trench south of Japan, August 2022. Nobody has ever filmed a fish deeper than this one. It isn't an armoured monster. It's small, pink and soft.",
    ask: "Lead it with your lamp.", askTouch: "Drag your lamp, and it will follow.",
    answer: "The water presses on it about 800 times as hard as the air presses on you. The people who found it think that fish can't go much further. Below here, you won't meet any.",
    alt: "A soft pale pink fish with a round head and a long tail fin, swimming calmly in the dark.",
  },
  {
    id: "garden", title: "And then, a garden", button: "Switch on the floodlights",
    text: "Mount Everest would fit above your head with room to spare. There has never been any sunlight here. Your lamp touches something red.",
    ask: "Shine your lamp along the sea floor. Then switch on the submarine's lights.", askTouch: "Drag your lamp along the sea floor. Then switch on the submarine's lights.",
    answer: "Worms and clams, up to 5,000 in a square metre, living on gas that seeps out of the sea floor. People in a submarine found them, and told the world in July 2025. Nobody had ever seen a place like this so deep.",
    alt: "A field of thousands of tubeworms with open red tentacles and white clams between them, stretching away into the dark.",
  },
];

/** Lines that go by between the stops, each at its true depth. */
export const MARKS = [
  { depth: 200, say: "The twilight zone begins." },
  { depth: 1000, say: "The last trace of sunlight is gone." },
  { depth: 6000, say: "From here on there are only trenches." },
  { depth: 8849, say: "Turn Mount Everest upside down at the surface, and its summit would reach here." },
];
