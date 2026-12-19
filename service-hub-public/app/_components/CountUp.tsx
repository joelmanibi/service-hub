"use client";

import { useEffect, useState } from "react";

type CountUpProps = {
  value: number;
  // Délai avant le départ (ms), pour suivre l'apparition de la tuile.
  delay?: number;
  duration?: number;
};

/**
 * Nombre qui défile de 0 à `value` à l'affichage. Rendu côté serveur avec
 * la valeur finale (lisible sans JavaScript) ; aucune animation si
 * l'utilisateur a demandé à réduire les animations.
 */
export default function CountUp({ value, delay = 0, duration = 900 }: CountUpProps) {
  const [displayed, setDisplayed] = useState(value);

  useEffect(() => {
    if (value <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let start: number | null = null;
    const step = (now: number) => {
      if (start === null) start = now + delay;
      const progress = Math.min(Math.max((now - start) / duration, 0), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * value));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame);
  }, [value, delay, duration]);

  return <>{displayed}</>;
}
