/**
 * Criticité d'un service (module catalog côté backend — ENUM
 * `services.criticality`, cf. backend/src/shared/constants.js#CRITICALITIES).
 * Liste fixe et fermée, pas de référentiel à charger.
 */
export const CRITICALITIES = ["HIGH", "MEDIUM", "LOW"] as const;

export type Criticality = (typeof CRITICALITIES)[number];

export const CRITICALITY_VARIANT: Record<Criticality, string> = {
  HIGH: "danger",
  MEDIUM: "warning",
  LOW: "success",
};

export function isCriticality(value: string): value is Criticality {
  return (CRITICALITIES as readonly string[]).includes(value);
}
