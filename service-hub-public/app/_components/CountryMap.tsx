"use client";

import Link from "next/link";
import { useState } from "react";
import { MAP_COUNTRIES, MAP_VIEWBOX } from "./africaMap";
import styles from "./CountryMap.module.scss";

export type MapPoint = {
  iso2: string | null;
  name: string;
  total: number;
  high: number;
  pod: string | null;
  podColor: string | null;
  href: string;
};

type CountryMapProps = {
  points: MapPoint[];
  legend: { name: string; color: string }[];
};

const MAX_RADIUS = 42;
const MIN_RADIUS = 15;
const GAP = 3;
const [VB_X, VB_Y, VB_W, VB_H] = MAP_VIEWBOX.split(" ").map(Number);

type Bubble = { x: number; y: number; ox: number; oy: number; r: number };

/**
 * Écarte les cercles qui se chevauchent (pays voisins d'Afrique de l'Ouest)
 * tout en les rappelant vers leur pays : relaxation simple, déterministe.
 */
function separate(bubbles: Bubble[]): void {
  for (let step = 0; step < 300; step += 1) {
    for (let i = 0; i < bubbles.length; i += 1) {
      for (let j = i + 1; j < bubbles.length; j += 1) {
        const a = bubbles[i];
        const b = bubbles[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist === 0) {
          dx = 1;
          dy = 0;
          dist = 1;
        }
        const overlap = a.r + b.r + GAP - dist;
        if (overlap > 0) {
          // le plus petit cercle bouge davantage
          const share = b.r / (a.r + b.r);
          a.x -= (dx / dist) * overlap * share;
          a.y -= (dy / dist) * overlap * share;
          b.x += (dx / dist) * overlap * (1 - share);
          b.y += (dy / dist) * overlap * (1 - share);
        }
      }
    }
    for (const bubble of bubbles) {
      bubble.x += (bubble.ox - bubble.x) * 0.02;
      bubble.y += (bubble.oy - bubble.y) * 0.02;
      // rester dans le cadre de la carte
      bubble.x = Math.min(VB_X + VB_W - bubble.r - 2, Math.max(VB_X + bubble.r + 2, bubble.x));
      bubble.y = Math.min(VB_Y + VB_H - bubble.r - 2, Math.max(VB_Y + bubble.r + 2, bubble.y));
    }
  }
}

/**
 * Carte des pays (Afrique et Proche-Orient) : pays couverts colorés selon
 * leur POD, cercle proportionnel (en surface) au nombre d'instances en
 * service. Survol / focus : info-bulle ; clic : instances du pays.
 */
export default function CountryMap({ points, legend }: CountryMapProps) {
  const [active, setActive] = useState<string | null>(null);

  const byIso = new Map(points.filter((p) => p.iso2).map((p) => [p.iso2!, p]));
  const shapeByIso = new Map(MAP_COUNTRIES.filter((c) => c.iso2).map((c) => [c.iso2!, c]));
  const maxTotal = Math.max(1, ...points.map((p) => p.total));
  const radius = (total: number) => Math.max(MIN_RADIUS, Math.sqrt(total / maxTotal) * MAX_RADIUS);

  // Les plus gros cercles d'abord, pour que les petits restent visibles.
  const bubbles = points
    .filter((p) => p.iso2 && shapeByIso.has(p.iso2))
    .sort((a, b) => b.total - a.total)
    .map((p) => {
      const shape = shapeByIso.get(p.iso2!)!;
      return { point: p, x: shape.cx, y: shape.cy, ox: shape.cx, oy: shape.cy, r: radius(p.total) };
    });
  separate(bubbles);
  const unplaced = points.filter((p) => !p.iso2 || !shapeByIso.has(p.iso2));

  const activeBubble = bubbles.find((b) => b.point.name === active);

  return (
    <div className={styles.wrapper}>
      <ul className={styles.legend}>
        {legend.map((item) => (
          <li key={item.name}>
            <span className={styles.swatch} style={{ background: item.color }} aria-hidden="true" />
            POD {item.name}
          </li>
        ))}
        <li>
          <span className={styles.circleSwatch} aria-hidden="true" />
          Taille du cercle : nombre d&apos;instances
        </li>
      </ul>

      <div className={`sh-map-timeline ${styles.stage}`}>
        <svg viewBox={MAP_VIEWBOX} className={styles.map} role="img" aria-label="Carte des pays par nombre d'instances">
          <g>
            {MAP_COUNTRIES.map((country, index) => {
              const point = country.iso2 ? byIso.get(country.iso2) : undefined;
              return (
                <path
                  key={country.iso2 ?? `x${index}`}
                  d={country.d}
                  className={
                    point ? `${styles.covered} ${active === point.name ? styles.coveredActive : ""}` : styles.land
                  }
                  style={point?.podColor ? { fill: point.podColor } : undefined}
                />
              );
            })}
          </g>
          <g>
            {bubbles.map(({ point, x, y, ox, oy, r }) => {
              const isActive = active === point.name;
              return (
                <Link
                  key={point.name}
                  href={point.href}
                  className={`sh-pop ${styles.bubbleLink}`}
                  aria-label={`${point.name} : ${point.total} instances en service, dont ${point.high} high${
                    point.pod ? `, POD ${point.pod}` : ""
                  }`}
                  onMouseEnter={() => setActive(point.name)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(point.name)}
                  onBlur={() => setActive(null)}
                >
                  {/* zone de survol plus large que le cercle */}
                  {Math.hypot(x - ox, y - oy) > r * 0.6 && (
                    <>
                      <line x1={ox} y1={oy} x2={x} y2={y} className={styles.leader} />
                      <circle cx={ox} cy={oy} r={3} className={styles.anchorDot} />
                    </>
                  )}
                  <circle cx={x} cy={y} r={r + 4} className={styles.hit} />
                  <circle cx={x} cy={y} r={r} className={`${styles.bubble} ${isActive ? styles.bubbleActive : ""}`} />
                  <text x={x} y={y} className={styles.bubbleLabel} dy="0.35em">
                    {point.total}
                  </text>
                </Link>
              );
            })}
          </g>
        </svg>

        {activeBubble && (
          <div
            className={styles.tooltip}
            role="status"
            style={{
              left: `${((activeBubble.x - VB_X) / VB_W) * 100}%`,
              top: `${((activeBubble.y - activeBubble.r - VB_Y) / VB_H) * 100}%`,
            }}
          >
            <strong>{activeBubble.point.name}</strong>
            {activeBubble.point.pod && <span className={styles.tooltipPod}>POD {activeBubble.point.pod}</span>}
            <span>
              <strong>{activeBubble.point.total}</strong> instances en service
            </span>
            <span>dont {activeBubble.point.high} high</span>
          </div>
        )}
      </div>

      <p className={styles.note}>
        Survolez un cercle pour le détail, cliquez pour voir les instances du pays.
        {unplaced.length > 0 &&
          ` Non placés sur la carte : ${unplaced.map((p) => `${p.name} (${p.total})`).join(", ")}.`}
      </p>
    </div>
  );
}
