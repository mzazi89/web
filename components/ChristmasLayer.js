// MZAZI TECH — Christmas decorations.
//
// Rendered on every page, hidden by CSS unless <html> carries
// data-season="christmas" (see lib/season.js). No images, no JS, no state:
// one backdrop and one strand of lights, both fixed and pointer-events:none,
// so nothing shifts, nothing is unclickable, and there is nothing to 404.
//
// The snow is two repeating gradient tiles — not 200 absolutely positioned
// divs — so a low-end phone animates two composited transforms and stops.

const BULB_COLOURS = ['#e11d48', '#f59e0b', '#22c55e', '#38bdf8', '#facc15', '#f472b6'];
const BULBS = 26;

export default function ChristmasLayer() {
  return (
    <>
      {/* Behind the content: festive wash + falling snow. */}
      <div className="xmas-backdrop" aria-hidden="true">
        <span className="xmas-glow xmas-glow--green" />
        <span className="xmas-glow xmas-glow--red" />
        <div className="xmas-snow xmas-snow--far" />
        <div className="xmas-snow xmas-snow--near" />
      </div>

      {/* Above the sticky header: the strand pinned to the top edge. */}
      <div className="xmas-lights" aria-hidden="true">
        <span className="xmas-wire" />
        <div className="xmas-bulbs">
          {Array.from({ length: BULBS }).map((_, i) => (
            <span
              key={i}
              className="xmas-bulb"
              style={{
                '--bulb': BULB_COLOURS[i % BULB_COLOURS.length],
                animationDelay: `${(i % 6) * 0.32}s, ${(i % 4) * 0.45}s`,
              }}
            />
          ))}
        </div>
      </div>
    </>
  );
}

/** Slim greeting strip above the navbar. Scrolls away; the nav stays sticky. */
export function ChristmasRibbon() {
  return (
    <div className="xmas-ribbon" role="note">
      <span aria-hidden="true">🎄</span>
      <span>Merry Christmas &amp; Happy New Year — MZAZI TECH</span>
      <span aria-hidden="true">🎁</span>
    </div>
  );
}
