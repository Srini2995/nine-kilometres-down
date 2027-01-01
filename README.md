# Nine Kilometres Down

![A field of red tubeworms on a dark sea floor](public/social.jpg)

**[Dive in](https://nine-kilometres-down.vercel.app)**

You are under a boat with a lamp and a foam cup. You sink from the surface to 9,533 metres, and meet fourteen stops of real animals on the way. You can touch all of them, and each one tells you something true about itself when you do. At the bottom is the deepest garden on Earth, and there isn't a plant in it.

## Things to try

- Draw on the cup before you let go of it. It gets smaller all the way down, and you can save a picture of it at the end.
- Shine your lamp on the grey rock at 268 metres.
- Touch the red jelly at 760 metres, then wait.
- Send out a click in the dark at 1,200 metres.
- Switch on the floodlights at the bottom.
- Turn on the sound.

## What is in it

| | |
|---|---|
| The dive | One page. The sea is behind it, and the words are ordinary HTML in front |
| [Field guide](https://nine-kilometres-down.vercel.app/guide) | Fourteen animals and algae, each with a model you can turn, a depth chart, and a source for every fact |
| [What's real, and what isn't](https://nine-kilometres-down.vercel.app/made) | Which parts are facts, which are liberties, and all the sources |

## How it works

**The animals** come from two places. Solid bodies (the anglerfish, the barreleye, the snailfish, the rocks) are signed distance fields in Python, in [`sculpt/`](sculpt). They are turned into meshes of 7,000 to 25,000 triangles and packed into 16 bytes a point. All eleven files together are 1.8 MB, and each is loaded shortly before it is needed. Soft bodies (jellies, tentacles, kelp, worms, the squid's arms) have no model at all. They are formulas in vertex shaders, worked out again for every frame.

**The light** follows a few rules in [`engine/water.ts`](engine/water.ts) that everything shares: the sea takes red first, then green, then blue, and below about 200 metres your lamp is the main light.

**The page** is built ahead of time with Next.js and served as plain files. The 3D code is loaded after the words, so you can read before the sea has started. Each headline is set at the width and weight of its depth: letters near the surface are wide and light, and letters in the trench are crushed.

**Without 3D**, or when your device asks for less motion, every stop is a still picture with all of its text. There are separate pictures for phones, tablets and wide screens, in AVIF with WebP as a fallback. Without JavaScript the page still works.

**If a device is slow**, the sea is drawn with fewer pixels until it runs smoothly, and goes back up when it can.

**Every interaction** also has a button, so the whole dive can be done with a keyboard.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run build` | Builds the site |
| `npm test` | Checks the facts, the pressure formula and the scrolling |
| `npm run test:e2e` | Plays the whole dive in a browser. Also checks accessibility, phone layouts, links, and that words can be read on what is really behind them |
| `npm run pictures` | Draws all the still pictures again (needs about 10 minutes) |
| `npm run sculpt` | Sculpts the animals again (needs Python with numpy, scipy, scikit-image and fast-simplification) |

## Where things are

```
app/         pages, styles, sitemap
components/  the dive, the drawing board, the field guide viewer
content/     every word and every source
engine/      the sea: light, animals, sound, camera
lib/         depths, pressure, scrolling
sculpt/      the animals, in Python
tests/       unit and browser tests
```

Nobody is tracked. Your cup and the animals you have met stay in your browser.

Code under the [MIT licence](LICENSE). The fonts are [Anybody](https://github.com/Etcetera-Type-Co/Anybody) and [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), both under the SIL Open Font License.
