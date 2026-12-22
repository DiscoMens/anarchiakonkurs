// Pikselowa czapka Mikołaja (SVG) – kołysze się, a pompon podskakuje (animacje w globals.css)

// [y, xOd, xDo] – wiersze czerwonej części czapki
const BODY: [number, number, number][] = [
  [2, 10, 14],
  [3, 8, 15],
  [4, 6, 16],
  [5, 5, 13],
  [6, 4, 12],
  [7, 3, 12],
  [8, 3, 13],
  [9, 2, 13],
  [10, 2, 13],
];

const POMPOM: [number, number][] = [
  [16, 4], [17, 4],
  [15, 5], [16, 5], [17, 5], [18, 5],
  [15, 6], [16, 6], [17, 6], [18, 6],
  [16, 7], [17, 7],
];

export default function SantaHat({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`santa-hat ${className}`}
      viewBox="0 0 20 14"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g className="santa-hat__body">
        {BODY.map(([y, a, b]) => (
          <g key={y}>
            <rect x={a} y={y} width={b - a + 1} height={1} fill="#d42a3c" />
            <rect x={a} y={y} width={1} height={1} fill="#9c1626" />
            {y >= 5 && <rect x={a + 2} y={y} width={1} height={1} fill="#f05566" />}
          </g>
        ))}
        {/* cień przy rondzie */}
        <rect x={2} y={10} width={12} height={1} fill="#a81d2d" />
        {/* białe rondo */}
        <rect x={1} y={11} width={14} height={2} fill="#ffffff" />
        <rect x={1} y={13} width={14} height={1} fill="#d8dde3" />
        <rect x={0} y={11} width={1} height={3} fill="#d8dde3" />
        <rect x={3} y={11} width={1} height={1} fill="#e9edf1" />
        <rect x={8} y={12} width={1} height={1} fill="#e9edf1" />
        <rect x={12} y={11} width={1} height={1} fill="#e9edf1" />
      </g>
      <g className="santa-hat__pompom">
        {POMPOM.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={x === 15 || y === 7 ? "#d8dde3" : "#ffffff"} />
        ))}
      </g>
    </svg>
  );
}
