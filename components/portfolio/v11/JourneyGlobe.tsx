import { useState } from "react";
import { Button } from "@/components/portfolio/Button";
const places: [string, number, number, string][] = [
  ["Keonjhar", 21.6289, 85.5817, "Engineering education"],
  ["Chandipur", 21.435, 87.018, "DRDO computer vision internship"],
  ["Chatrapur", 19.36, 84.98, "Higher secondary education"],
  ["Bhanjanagar", 19.93, 84.58, "School education"],
];
export function JourneyGlobe() {
  const [angle, setAngle] = useState(85),
    [selected, setSelected] = useState(0);
  function project(lat: number, lon: number): [number, number, number] {
    const a = (lat * Math.PI) / 180,
      b = ((lon - angle) * Math.PI) / 180;
    return [
      160 + 105 * Math.cos(a) * Math.sin(b),
      130 - 105 * Math.sin(a),
      Math.cos(a) * Math.cos(b),
    ];
  }
  return (
    <div className="v11-globe">
      <svg
        viewBox="0 0 320 260"
        role="img"
        aria-label="Rotating orthographic globe showing educational locations"
      >
        <circle cx="160" cy="130" r="105" fill="var(--p-surface)" stroke="var(--p-accent)" />
        <defs>
          <clipPath id="globeclip">
            <circle cx="160" cy="130" r="105" />
          </clipPath>
        </defs>
        <g clipPath="url(#globeclip)" stroke="currentColor" opacity=".22" fill="none">
          {[-60, -30, 0, 30, 60].map((lat) => (
            <path
              key={lat}
              d={Array.from({ length: 91 }, (_, i) => {
                const [x, y] = project(lat, angle - 90 + i * 2);
                return `${i ? "L" : "M"}${x},${y}`;
              }).join(" ")}
            />
          ))}
          {Array.from({ length: 12 }, (_, i) => i * 30).map(
            (lon) =>
              Math.cos(((lon - angle) * Math.PI) / 180) >= 0 && (
                <path
                  key={lon}
                  d={Array.from({ length: 91 }, (_, i) => {
                    const [x, y] = project(-90 + i * 2, lon);
                    return `${i ? "L" : "M"}${x},${y}`;
                  }).join(" ")}
                />
              ),
          )}
        </g>
        {places.map(([name, lat, lon], i) => {
          const [x, y, z] = project(lat, lon);
          return (
            z >= 0 && (
              <circle
                key={name}
                cx={x}
                cy={y}
                r={selected === i ? 6 : 3}
                fill="var(--p-accent)"
                stroke="var(--p-text)"
              />
            )
          );
        })}
      </svg>
      <label>
        Longitude rotation: {angle}°
        <input
          type="range"
          min="-180"
          max="180"
          value={angle}
          onChange={(e) => setAngle(+e.target.value)}
        />
      </label>
      <div className="tags">
        {places.map(([name, lat, lon], i) => (
          <Button
            variant="ghost"
            key={name}
            aria-pressed={selected === i}
            onClick={() => {
              setSelected(i);
              setAngle(lon);
            }}
          >
            {name}
          </Button>
        ))}
      </div>
      <p>
        {places[selected]?.[0]} — {places[selected]?.[3]}. Approximate city coordinates; schematic
        globe, not a street map.
      </p>
    </div>
  );
}

