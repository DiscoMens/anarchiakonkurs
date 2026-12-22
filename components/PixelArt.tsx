// Małe ikonki pixel-art rysowane z tekstu (każdy znak = 1 piksel)

const PALETTE: Record<string, string> = {
  y: "#f2c230", Y: "#ffe27a", o: "#b8860b",
  r: "#c8263a", R: "#ee4b5c", d: "#7d1a2c",
  g: "#2f9e44", G: "#5fd36f", t: "#7a4a1f",
  b: "#3d82f0", w: "#e7ecf2", W: "#ffffff",
  p: "#b05ad6", k: "#2b2b2b",
};

export const ICONS = {
  gift: [
    "....yy..yy..",
    "...y..yy..y.",
    "...y..yy..y.",
    "....yyyyyy..",
    "rrrrryyrrrrr",
    "rRRRRyyRRRRr",
    "dddddyydddd.",
    ".rrrryyrrrr.",
    ".rRRRyyRRRr.",
    ".rrrryyrrrr.",
    ".rrrryyrrrr.",
    ".dddddddddd.",
  ],
  sack: [
    "....rrrr....",
    ".....rr.....",
    "....oyyo....",
    "...oyYYyo...",
    "..oyYYYYyo..",
    ".oyYYyyyYyo.",
    ".oyYyyyyyyo.",
    "oyYyyryyyyyo",
    "oyyyrrryyyyo",
    "oyyyyryyyyyo",
    ".oyyyyyyyyo.",
    "..oooooooo..",
  ],
  crown: [
    "............",
    "y....y.....y",
    "yy..yYy...yy",
    "yYy.yYy..yYy",
    "yYyyyYyyyyYy",
    "yyyyyyyyyyyy",
    "yyrRyybbyyRr",
    "yyrryybbyyrr",
    "yyyyyyyyyyyy",
    "oooooooooooo",
    "............",
    "............",
  ],
  tree: [
    ".....Y......",
    ".....g......",
    "....ggg.....",
    "...gGgrg....",
    "....ggg.....",
    "...gggGg....",
    "..gyggggb...",
    "...ggggg....",
    "..gGgggrgg..",
    ".ggggyggGgg.",
    ".....tt.....",
    ".....tt.....",
  ],
  sword: [
    "..........WW",
    ".........WwW",
    "........WwW.",
    ".......WwW..",
    "......WwW...",
    ".t...WwW....",
    "..t.WwW.....",
    "...twW......",
    "...yt.......",
    "..y..t......",
    ".y..........",
    "y...........",
  ],
  heart: [
    "............",
    "..rr....rr..",
    ".rRRr..rRRr.",
    "rRWRRrrRRRRr",
    "rRRRRRRRRRRr",
    "rRRRRRRRRRRr",
    ".rRRRRRRRRr.",
    "..rRRRRRRr..",
    "...rRRRRr...",
    "....rRRr....",
    ".....rr.....",
    "............",
  ],
  star: [
    ".....yy.....",
    ".....yy.....",
    "....yYYy....",
    "yyyyyYYyyyyy",
    ".yYYYYYYYYy.",
    "..yYYYYYYy..",
    "...yYYYYy...",
    "...yYyyYy...",
    "..yYy..yYy..",
    "..yy....yy..",
    ".y........y.",
    "............",
  ],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof ICONS;

export default function PixelArt({ name, size = 48, className = "" }: { name: IconName; size?: number; className?: string }) {
  const rows = ICONS[name];
  const w = rows[0].length;
  const h = rows.length;
  return (
    <svg
      className={`pixel-art ${className}`}
      width={size}
      height={(size / w) * h}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rows.flatMap((row, y) =>
        row.split("").map((c, x) =>
          PALETTE[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={PALETTE[c]} /> : null
        )
      )}
    </svg>
  );
}
