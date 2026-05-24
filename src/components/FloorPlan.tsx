type Room = { id: number; name: string; x: number; y: number; w: number; h: number };

const ROOMS: Room[] = [
  { id: 1, name: "Drawing room", x: 20, y: 20, w: 180, h: 120 },
  { id: 2, name: "Library", x: 220, y: 20, w: 160, h: 120 },
  { id: 3, name: "Dining hall", x: 20, y: 160, w: 220, h: 130 },
  { id: 4, name: "Conservatory", x: 260, y: 160, w: 140, h: 130 },
];

export function FloorPlan({ activeRoom = 1 }: { activeRoom?: number }) {
  return (
    <svg
      viewBox="0 0 420 320"
      role="img"
      aria-label="Coillemore House floor plan"
      className="w-full max-w-md rounded-md border border-ink/20 bg-cream"
    >
      <rect
        x="10"
        y="10"
        width="400"
        height="300"
        fill="none"
        stroke="#0b0b0c"
        strokeWidth="3"
      />
      {ROOMS.map((r) => {
        const active = r.id === activeRoom;
        return (
          <g key={r.id}>
            <rect
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              fill={active ? "#a8202a" : "transparent"}
              fillOpacity={active ? 0.15 : 0}
              stroke="#0b0b0c"
              strokeWidth="2"
            />
            <text
              x={r.x + r.w / 2}
              y={r.y + r.h / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="14"
              fontFamily="Georgia, serif"
              fill="#0b0b0c"
            >
              {r.id}. {r.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
