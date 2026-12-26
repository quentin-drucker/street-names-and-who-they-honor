# Street Names and Who They Honor

[![A flame sweeps across an enamel map of downtown Seattle, and each street it touches melts into a glossy color](docs/sweep.webp)](https://quentin-drucker.github.io/street-names-and-who-they-honor/)

Downtown Seattle as a tabletop enamel map. Every street is a channel of powdered glass between brass wires. Sweep a flame along it and it melts into the color of who, or what, its name honors.

**[Open the map](https://quentin-drucker.github.io/street-names-and-who-they-honor/)**

61 streets have a researched story with a source. 37 of them are named for people, and 5 of those honor a woman on her own. 16 origins are uncertain, and the map says so.

## What you can do

- **Sweep** the flame over the streets. Each one rings like a glass bar, long streets low and short ones high.
- **Click a street** to read who it honors, when it got the name, and where that comes from.
- **Pick a color** in the list to see only settlers, only presidents, only places, and so on, or only streets **named for a woman** or of **uncertain origin**.
- **Play the years** from 1853 to today and watch the names arrive.
- **Start over** turns the map back to powder, and can be undone.

![King Street selected: it honors William Rufus King, vice president for 45 days](docs/story.webp)

A guide to the controls opens on every visit. **Controls**, or `?`, brings it back.

| Control | Mouse | Keyboard | Touch |
|---|---|---|---|
| Fire streets | move over them | choose a name in the list | slide one finger |
| Read a story | click | choose a name in the list | tap |
| Slide the map | left-drag | arrows | drag two fingers |
| Turn | right-drag, or Shift + left-drag | Shift + left or right arrow | twist two fingers |
| Tilt | right-drag, or Shift + left-drag | Shift + up or down arrow | |
| Zoom | scroll, or middle-drag | `+` `-` | pinch |
| Whole map | | `0` | |

Every street is also in the list of names, which works from the keyboard.

## How sure is it?

- Solid glass: a source states the origin.
- Speckled glass: likely or disputed. Seattle's founders filed street names without giving reasons, so some origins are a granddaughter's best guess, written down 80 years later.
- Bare copper: I found no source, so the map makes no claim.

Most stories rest on Benjamin Lukoff's [Writes of Way](https://www.writesofway.org/), with [Wedgwood in Seattle History](https://wedgwoodinseattlehistory.com/2015/10/10/seattle-street-names/) and the [Queen Anne Historical Society](https://www.qahistory.org/articles/from-aetna-to-warren). The wording here is my own, and any mistakes in it are too. Each card links to its source.

A year means when the street first got this name. Where I could not find it, the street appears on the timeline only at "Today".

## How it works

- [`src/names.js`](src/names.js) holds every story, source and level of certainty. The totals on the page are counted from it.
- [`tools/build_map.py`](tools/build_map.py) turns OpenStreetMap data into `public/map.json`. Streets are cut where they cross, so no two pieces of glass overlap.
- [`src/enamel.js`](src/enamel.js) has the glass, metal and water, written as shader code on top of Three.js. The sound is synthesized in [`src/sound.js`](src/sound.js).

Building heights are partly estimated and drawn at about half scale. A few very large buildings, such as the stadiums, are missing.

```
npm install
npm run dev
npm test
```

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the Open Database License. Fonts: Overpass and Newsreader, both under the SIL Open Font License.
