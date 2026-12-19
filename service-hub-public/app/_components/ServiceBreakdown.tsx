"use client";

import Link from "next/link";
import { useId, useState, type KeyboardEvent } from "react";
import type { PublicReferenceItem, PublicService, ServiceCriticality } from "@/lib/publicApi";
import {
  CRITICALITIES,
  CRITICALITY_STYLE,
  PERIMETRE_STYLE,
  perimetreKind,
  plural,
  serviceTypeIcon,
} from "./serviceMeta";
import PerimetreTag from "./PerimetreTag";
import shared from "./CountrySynthesis.module.scss";
import styles from "./ServiceBreakdown.module.scss";

type ServiceBreakdownProps = {
  id: string;
  services: PublicService[];
  // Univers en cours : conservé dans les liens vers le catalogue.
  universName?: string | null;
};

type View = "perimetre" | "type" | "criticite";

const VIEWS: { key: View; label: string; title: string }[] = [
  {
    key: "perimetre",
    label: "Par périmètre",
    title: "périmètre d'exploitation",
  },
  { key: "type", label: "Par catégorie", title: "catégorie" },
  { key: "criticite", label: "Par criticité", title: "niveau de criticité" },
];

const UNCATEGORIZED_LABEL = "Non catégorisé";
// Au-delà, la liste d'une carte passe sur deux colonnes (comme sur la
// slide) et la carte occupe deux colonnes de la grille.
const WIDE_LIST_THRESHOLD = 9;
// Une catégorie d'au moins ce nombre de services a sa propre carte ; les
// autres sont regroupées dans « Autres catégories ».
const LARGE_CATEGORY_MIN = 4;

const PERIMETRE_COMPACT_LABEL = { app: "L1/L2", infra: "INFRA" } as const;

function typeName(service: PublicService): string {
  return service.serviceType?.name ?? UNCATEGORIZED_LABEL;
}

function catalogueHref(params: Record<string, string>, universName?: string | null): string {
  const query = new URLSearchParams(params);
  if (universName) query.set("univers", universName);
  return `/catalogue?${query.toString()}`;
}

const byName = (a: PublicService, b: PublicService) => a.name.localeCompare(b.name, "fr");

// Étiquette de périmètre compacte (L1/L2 / INFRA), libellé complet au survol.
function PerimetreMini({ perimetre }: { perimetre: PublicReferenceItem | null }) {
  const kind = perimetreKind(perimetre);
  if (!perimetre || !kind) return null;
  return (
    <span className={styles.perimetre} style={PERIMETRE_STYLE[kind]} title={perimetre.name}>
      {PERIMETRE_COMPACT_LABEL[kind]}
    </span>
  );
}

function CriticalityDot({ criticality }: { criticality: ServiceCriticality }) {
  return (
    <span
      className="sh-status-dot flex-shrink-0"
      style={{ backgroundColor: CRITICALITY_STYLE[criticality].background }}
      title={`Criticité ${criticality}`}
      aria-label={`Criticité ${criticality}`}
      role="img"
    />
  );
}

function TypeIcon({ name }: { name: string }) {
  return (
    <span className={styles.typeIcon} title={name} aria-label={name} role="img">
      <i className={`bi ${serviceTypeIcon(name)}`} aria-hidden="true" />
    </span>
  );
}

function ServiceRow({ service, lead }: { service: PublicService; lead: React.ReactNode }) {
  return (
    <li className={styles.row}>
      {lead}
      <Link href={`/services/${service.id}`} className={styles.name} title={service.name}>
        {service.name}
      </Link>
      <PerimetreMini perimetre={service.perimetreExploitation} />
    </li>
  );
}

function CriticalityStack({ services }: { services: PublicService[] }) {
  const counts = CRITICALITIES.map((criticality) => ({
    criticality,
    count: services.filter((service) => service.criticality === criticality).length,
  }));
  return (
    <div className="d-flex flex-column gap-2">
      <div
        className={`sh-grow ${styles.critStack}`}
        role="img"
        aria-label={counts.map(({ criticality, count }) => `${criticality} : ${count}`).join(", ")}
      >
        {counts
          .filter(({ count }) => count > 0)
          .map(({ criticality, count }) => (
            <span
              key={criticality}
              title={`${criticality} : ${plural(count, "service")}`}
              style={{
                flex: count,
                backgroundColor: CRITICALITY_STYLE[criticality].background,
              }}
            />
          ))}
      </div>
      <ul className="list-unstyled d-flex flex-wrap gap-3 mb-0 small">
        {counts.map(({ criticality, count }) => (
          <li key={criticality} className="d-flex align-items-center gap-2">
            <CriticalityDot criticality={criticality} />
            {criticality} <strong>{count}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ByPerimetre({ services, universName }: { services: PublicService[]; universName?: string | null }) {
  const perimetres = Array.from(
    new Map(
      services
        .map((service) => service.perimetreExploitation)
        .filter((perimetre): perimetre is PublicReferenceItem => perimetre !== null)
        .map((perimetre) => [perimetre.id, perimetre]),
    ).values(),
  ).sort((a, b) => a.id - b.id);
  const withoutPerimetre = services.filter((service) => !service.perimetreExploitation).length;

  return (
    <div className="d-flex flex-column gap-2">
      <div className={styles.perimetreGrid}>
        {perimetres.map((perimetre) => {
          const items = services.filter((service) => service.perimetreExploitation?.id === perimetre.id);
          return (
            <article key={perimetre.id} className={`${styles.card} d-flex flex-column gap-3 p-4`}>
              <div>
                <PerimetreTag perimetre={perimetre} />
              </div>
              <h3 className="h4 fw-bold mb-0">{perimetre.name}</h3>
              <p className="mb-0">
                <span className={styles.bigNumber}>{items.length}</span>{" "}
                <span className="fw-bold">{items.length > 1 ? "services" : "service"}</span>
              </p>
              <CriticalityStack services={items} />
              <Link href={catalogueHref({ perimetre: perimetre.name }, universName)} className="fw-bold mt-auto">
                Voir ces services →
              </Link>
            </article>
          );
        })}
      </div>
      {withoutPerimetre > 0 && (
        <p className="small text-body-secondary mb-0">
          {plural(withoutPerimetre, "service")} sans périmètre d&apos;exploitation renseigné.
        </p>
      )}
    </div>
  );
}

// Ordre dans une catégorie : services L1/L2 d'abord, puis infra, par nom.
const byPerimetreThenName = (a: PublicService, b: PublicService) =>
  (perimetreKind(a.perimetreExploitation) === "infra" ? 1 : 0) -
    (perimetreKind(b.perimetreExploitation) === "infra" ? 1 : 0) || byName(a, b);

function TypeHeader({ name, count, universName }: { name: string; count: number; universName?: string | null }) {
  return (
    <header className={styles.cardHeader}>
      <span className="sh-icon-square" aria-hidden="true">
        <i className={`bi ${serviceTypeIcon(name)}`} />
      </span>
      <Link href={catalogueHref({ type: name }, universName)} className={styles.cardTitle}>
        {name}
      </Link>
      <span className={styles.cardCount}>{count}</span>
    </header>
  );
}

function ByType({ services, universName }: { services: PublicService[]; universName?: string | null }) {
  const groups = new Map<string, PublicService[]>();
  for (const service of services) {
    const name = typeName(service);
    groups.set(name, [...(groups.get(name) ?? []), service]);
  }
  const sorted = Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  // Grandes catégories : une carte chacune, de largeur proportionnelle à
  // leur nombre de services. Petites : regroupées dans un même bloc.
  const large = sorted.filter(([, items]) => items.length >= LARGE_CATEGORY_MIN);
  const small = sorted.filter(([, items]) => items.length < LARGE_CATEGORY_MIN);

  return (
    <div className="d-flex flex-column gap-3">
      {large.length > 0 && (
        <div className={styles.largeRow}>
          {large.map(([name, items]) => (
            <article key={name} className={`${styles.card} ${styles.largeCard}`} style={{ flexGrow: items.length }}>
              <TypeHeader name={name} count={items.length} universName={universName} />
              <ul className={`${styles.list} ${styles.flowColumns}`}>
                {[...items].sort(byPerimetreThenName).map((service) => (
                  <ServiceRow
                    key={service.id}
                    service={service}
                    lead={<CriticalityDot criticality={service.criticality} />}
                  />
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {small.length > 0 && (
        <article className={styles.card}>
          <h3 className={styles.othersTitle}>
            {large.length > 0 ? "Autres catégories" : "Catégories"}
            <span className="fw-normal text-body-secondary">
              {" "}
              · {plural(small.length, "catégorie")},{" "}
              {plural(
                small.reduce((sum, [, items]) => sum + items.length, 0),
                "service",
              )}
            </span>
          </h3>
          <div className={styles.othersGrid}>
            {small.map(([name, items]) => (
              <section key={name} className={styles.othersGroup} aria-label={name}>
                <TypeHeader name={name} count={items.length} universName={universName} />
                <ul className={styles.list}>
                  {[...items].sort(byPerimetreThenName).map((service) => (
                    <ServiceRow
                      key={service.id}
                      service={service}
                      lead={<CriticalityDot criticality={service.criticality} />}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </article>
      )}
    </div>
  );
}

function ByCriticality({ services, universName }: { services: PublicService[]; universName?: string | null }) {
  return (
    <div className={styles.criticalityGrid}>
      {CRITICALITIES.map((criticality) => {
        const items = services
          .filter((service) => service.criticality === criticality)
          .sort((a, b) => typeName(a).localeCompare(typeName(b)) || byName(a, b));
        const wide = items.length >= WIDE_LIST_THRESHOLD;
        const style = CRITICALITY_STYLE[criticality];
        return (
          <article key={criticality} className={`${styles.card} ${styles.flush} ${wide ? styles.wideCriticality : ""}`}>
            <header
              className={styles.criticalityHeader}
              style={{ backgroundColor: style.background, color: style.color }}
            >
              <Link href={catalogueHref({ criticite: criticality }, universName)} className={styles.criticalityTitle}>
                {criticality}
              </Link>
              <span className="fw-bold">{plural(items.length, "service")}</span>
            </header>
            {items.length > 0 ? (
              <ul className={`${styles.list} ${styles.padded} ${wide ? styles.twoColumns : ""}`}>
                {items.map((service) => (
                  <ServiceRow key={service.id} service={service} lead={<TypeIcon name={typeName(service)} />} />
                ))}
              </ul>
            ) : (
              <p className={`${styles.padded} mb-0 text-body-secondary small`}>Aucun service.</p>
            )}
          </article>
        );
      })}
    </div>
  );
}

/**
 * Services regroupés par catégorie (type de service) ou par niveau de
 * criticité — slides 4 et 5 du catalogue GOS, dans un même bloc à deux
 * onglets. Chaque service mène à sa fiche ; les en-têtes au catalogue
 * filtré.
 */
export default function ServiceBreakdown({ id, services, universName = null }: ServiceBreakdownProps) {
  const [view, setView] = useState<View>("perimetre");
  const baseId = useId();
  const current = VIEWS.find((item) => item.key === view) ?? VIEWS[0];
  const types = Array.from(new Set(services.map(typeName))).sort();

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = VIEWS.findIndex((item) => item.key === view);
    const next = VIEWS[(index + (event.key === "ArrowRight" ? 1 : VIEWS.length - 1)) % VIEWS.length].key;
    setView(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  };

  return (
    <section id={id} className={`d-flex flex-column gap-3 ${shared.anchor}`} aria-labelledby={`${baseId}-title`}>
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
        <div>
          <p className={shared.eyebrow}>Répartition</p>
          <h2 id={`${baseId}-title`} className="sh-section-title">
            Les {plural(services.length, "service")} regroupés par {current.title}
          </h2>
        </div>
        <div role="tablist" aria-label="Regroupement des services" className={styles.tabs}>
          {VIEWS.map(({ key, label }) => (
            <button
              key={key}
              id={`${baseId}-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={view === key}
              aria-controls={`${baseId}-panel`}
              tabIndex={view === key ? 0 : -1}
              onClick={() => setView(key)}
              onKeyDown={onKeyDown}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${view}`}>
        <div key={view} className="sh-swap">
          {view === "perimetre" && <ByPerimetre services={services} universName={universName} />}
          {view === "type" && <ByType services={services} universName={universName} />}
          {view === "criticite" && <ByCriticality services={services} universName={universName} />}
        </div>
      </div>

      {/* Onglet « Par périmètre » : chaque carte porte déjà sa légende. */}
      {view !== "perimetre" && (
        <div className={styles.legendBar}>
          <span className={styles.legendTitle}>Légende</span>
          {view !== "criticite" ? (
            <span className={styles.legendGroup}>
              <span className="fw-bold">Criticité</span>
              {CRITICALITIES.map((criticality) => (
                <span key={criticality} className="d-inline-flex align-items-center gap-2">
                  <CriticalityDot criticality={criticality} />
                  {criticality}
                </span>
              ))}
            </span>
          ) : (
            <span className={styles.legendGroup}>
              <span className="fw-bold">Catégorie</span>
              {types.map((name) => (
                <span key={name} className="d-inline-flex align-items-center gap-2">
                  <TypeIcon name={name} />
                  {name}
                </span>
              ))}
            </span>
          )}
          <span className={styles.legendGroup}>
            <span className="fw-bold">Périmètre</span>
            <span className="d-inline-flex align-items-center gap-2">
              <span className={styles.perimetre} style={PERIMETRE_STYLE.app}>
                L1/L2
              </span>
              application et infrastructure
            </span>
            <span className="d-inline-flex align-items-center gap-2">
              <span className={styles.perimetre} style={PERIMETRE_STYLE.infra}>
                INFRA
              </span>
              infrastructure uniquement
            </span>
          </span>
        </div>
      )}
    </section>
  );
}
