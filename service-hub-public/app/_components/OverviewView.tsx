import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { PublicInstance, PublicService, PublicUnivers } from "@/lib/publicApi";
import CountUp from "./CountUp";
import CountrySynthesis from "./CountrySynthesis";
import CatalogKeyFigures from "./CatalogKeyFigures";
import SectionNav from "./SectionNav";
import ServiceBreakdown from "./ServiceBreakdown";
import { CSP_B2B_LABEL, computeKeyFigures, percent } from "./keyFigures";
import { isInService, normalize, plural } from "./serviceMeta";
import { universAcronym, universTitle } from "./universMeta";
import styles from "./Overview.module.scss";

type OverviewViewProps = {
  services: PublicService[];
  instances: PublicInstance[];
  loadError: boolean;
  universList: PublicUnivers[];
  // Univers sur lequel la vue est restreinte (`?univers=<id>`), sinon null.
  selectedUnivers: PublicUnivers | null;
  // Date de la dernière modification du catalogue (ISO), si connue.
  lastUpdatedAt: string | null;
};

const SECTIONS = [
  { id: "surveiller", label: "À surveiller" },
  { id: "repartition", label: "Répartition" },
  { id: "geographie", label: "Géographie" },
  { id: "exploitation", label: "Exploitation" },
];

type WatchItem = {
  key: string;
  // Niveau d'alerte : couleur de la bordure et de l'icône.
  tone: "critical" | "warning" | "info" | "quality";
  icon: string;
  value: number;
  label: ReactNode;
  href: string;
  cta: string;
};

// Bloc « À surveiller » : une carte cliquable par alerte, vers la liste
// déjà filtrée. Les alertes à zéro ne sont pas affichées.
function WatchList({ items }: { items: WatchItem[] }) {
  const visible = items.filter((item) => item.value > 0);
  return (
    <section id="surveiller" className={`d-flex flex-column gap-3 ${styles.anchor}`} aria-labelledby="surveiller-title">
      <div>
        <p className={styles.eyebrow}>À surveiller</p>
        <h2 id="surveiller-title" className="sh-section-title">
          Ce qui demande de l&apos;attention
        </h2>
      </div>
      {visible.length === 0 ? (
        <p className="sh-tile p-3 mb-0">
          <i className="bi bi-check-circle me-2" aria-hidden="true" />
          Rien à signaler.
        </p>
      ) : (
        <ul className={styles.watchGrid}>
          {visible.map((item) => (
            <li key={item.key}>
              <Link href={item.href} className={`${styles.watchCard} ${styles[`tone_${item.tone}`]}`}>
                <span className={styles.watchIcon} aria-hidden="true">
                  <i className={`bi ${item.icon}`} />
                </span>
                <span className={styles.watchValue}>{item.value}</span>
                <span className={styles.watchLabel}>{item.label}</span>
                <span className={styles.watchCta}>
                  {item.cta} <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const decimalFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 1,
});
const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Abidjan",
});

function UniversSwitcher({ universList, selected }: { universList: PublicUnivers[]; selected: PublicUnivers | null }) {
  if (universList.length === 0) return null;

  return (
    <nav aria-label="Univers" className={styles.universSwitcher}>
      <Link href="/vue-ensemble" aria-current={selected ? undefined : "page"}>
        Tous les univers
      </Link>
      {universList.map((univers) => {
        const label = universAcronym(univers.name) ?? universTitle(univers.name);
        if (univers.serviceCount === 0) {
          return (
            <span key={univers.id} className={styles.universDisabled} title="Bientôt disponible">
              {label}
            </span>
          );
        }
        return (
          <Link
            key={univers.id}
            href={`/vue-ensemble?univers=${univers.id}`}
            aria-current={selected?.id === univers.id ? "page" : undefined}
            title={universTitle(univers.name)}
          >
            {label} <span className={styles.universCount}>{univers.serviceCount}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function Kpi({
  value,
  suffix,
  label,
  detail,
  index,
}: {
  value: number;
  suffix?: string;
  label: string;
  detail: ReactNode;
  index: number;
}) {
  return (
    <div className={`sh-enter ${styles.kpi}`} style={{ "--i": index } as CSSProperties}>
      <span className={styles.kpiValue}>
        <CountUp value={value} delay={index * 70} />
        {suffix}
      </span>
      <span className={styles.kpiLabel}>{label}</span>
      <span className={styles.kpiDetail}>{detail}</span>
    </div>
  );
}

/**
 * Vue d'ensemble (/vue-ensemble), éventuellement restreinte à un univers
 * (lien depuis la page d'accueil). Bandeau : recherche, sélecteur
 * d'univers et les 6 chiffres clés (seule source de ces chiffres sur la
 * page), date des données et définitions. Puis, via un sous-menu fixe :
 * répartition des services (périmètre / catégorie / criticité),
 * géographie (pays, POD), exploitation (criticité par POD, hébergement)
 * et points d'attention. Tout est calculé à partir des listes publiques
 * des services et des instances.
 */
export default function OverviewView({
  services,
  instances,
  loadError,
  universList,
  selectedUnivers,
  lastUpdatedAt,
}: OverviewViewProps) {
  // Liens vers le catalogue : conservent le filtre d'univers en cours.
  const catalogueHref = (params: Record<string, string> = {}) => {
    const query = new URLSearchParams(params);
    if (selectedUnivers) query.set("univers", selectedUnivers.name);
    const search = query.toString();
    return search ? `/catalogue?${search}` : "/catalogue";
  };

  const figures = computeKeyFigures(services, instances);
  const inService = instances.filter((instance) => isInService(instance.statutInstance?.name));
  // Liens vers les instances : filtres pré-appliqués (cf. app/instances/page.tsx).
  const instancesHref = (params: Record<string, string>) => {
    const query = new URLSearchParams(params);
    if (selectedUnivers) query.set("univers", selectedUnivers.name);
    return `/instances?${query.toString()}`;
  };
  // Libellés de statut tels qu'en base (référentiel en texte libre).
  const statusName = (prefix: string, fallback: string) =>
    instances.find((instance) => normalize(instance.statutInstance?.name ?? "").startsWith(prefix))?.statutInstance
      ?.name ?? fallback;
  const withoutHosting = services.filter((service) => service.hostings.length === 0);

  const watchItems: WatchItem[] = [
    {
      key: "high",
      tone: "critical",
      icon: "bi-exclamation-octagon",
      value: figures.highServiceCount,
      label: (
        <>
          {figures.highServiceCount > 1 ? "services" : "service"} de criticité <strong>HIGH</strong>
        </>
      ),
      href: catalogueHref({ criticite: "HIGH" }),
      cta: "Voir les services",
    },
    {
      key: "preprod",
      tone: "warning",
      icon: "bi-layers-half",
      value: figures.inServiceWithoutPreprodCount,
      label: <>instances en service sans environnement de préproduction</>,
      href: instancesHref({ statut: statusName("en service", "EN SERVICE"), preprod: "Sans préproduction" }),
      cta: "Voir les instances",
    },
    {
      key: "en-cours",
      tone: "info",
      icon: "bi-hourglass-split",
      value: figures.inProgressCount,
      label: <>instances en cours de déploiement</>,
      href: instancesHref({ statut: statusName("en cours", "EN COURS") }),
      cta: "Suivre les déploiements",
    },
    {
      key: "hebergement",
      tone: "quality",
      icon: "bi-question-diamond",
      value: withoutHosting.length,
      label:
        withoutHosting.length === 1 ? (
          <>
            service sans hébergement renseigné : <strong>{withoutHosting[0].name}</strong>
          </>
        ) : (
          <>services sans hébergement renseigné</>
        ),
      href: withoutHosting.length === 1 ? `/services/${withoutHosting[0].id}` : catalogueHref(),
      cta: withoutHosting.length === 1 ? "Ouvrir la fiche" : "Voir le catalogue",
    },
  ];

  const updatedLabel = lastUpdatedAt ? dateFormatter.format(new Date(lastUpdatedAt)) : null;

  return (
    <main className="flex-fill sh-smooth">
      <section className={styles.hero}>
        <div className={styles.heroDecor} aria-hidden="true" />
        <div className={`sh-container py-5 d-flex flex-column gap-4 ${styles.heroInner}`}>
          {selectedUnivers ? (
            <>
              <p className="mb-0 fw-bold d-flex flex-wrap gap-2" style={{ color: "var(--sh-orange)" }}>
                <Link href="/" className={styles.heroBack}>
                  ← Accueil
                </Link>
                <span aria-hidden="true">·</span>
                <span>Univers {universAcronym(selectedUnivers.name)}</span>
              </p>
              <h1 className={styles.heroTitle}>
                {universTitle(selectedUnivers.name)}
                <span className={styles.heroAccent}>.</span>
              </h1>
              <p className="mb-0 fs-5" style={{ color: "#ddd", maxWidth: "44rem" }}>
                {selectedUnivers.summary ??
                  "Retrouvez chaque service de cet univers, son périmètre d'exploitation, sa criticité et les pays où il est déployé."}
              </p>
            </>
          ) : (
            <>
              <p className="mb-0 fw-bold" style={{ color: "var(--sh-orange)" }}>
                Groupement Orange Services
              </p>
              <h1 className={styles.heroTitle}>
                Les services exploités par le GOS
                <span className={styles.heroAccent}>.</span>
              </h1>
              <p className="mb-0 fs-5" style={{ color: "#ddd", maxWidth: "44rem" }}>
                Retrouvez chaque service, son périmètre d&apos;exploitation, sa criticité et les pays où il est déployé.
              </p>
            </>
          )}

          <form action="/catalogue" method="get" role="search" className={styles.searchForm}>
            <label htmlFor="home-search" className="visually-hidden">
              Rechercher un service
            </label>
            <input id="home-search" name="q" type="search" placeholder="Rechercher un service : MAXIT, SIEM…" />
            {selectedUnivers && <input type="hidden" name="univers" value={selectedUnivers.name} />}
            <button type="submit">Rechercher</button>
          </form>

          <UniversSwitcher universList={universList} selected={selectedUnivers} />

          {!loadError && (
            <>
              <div className={styles.kpis}>
                <Kpi
                  index={0}
                  value={figures.serviceCount}
                  label="services au catalogue"
                  detail={`${figures.appServiceCount} en L1/L2 application · ${figures.infraServiceCount} en infrastructure`}
                />
                <Kpi
                  index={1}
                  value={figures.inServiceCount}
                  label="instances en service"
                  detail={`${decimalFormatter.format(figures.instancesPerService)} par service`}
                />
                <Kpi
                  index={2}
                  value={figures.countryCount}
                  label="pays couverts"
                  detail={
                    figures.podNames.length > 0
                      ? `${plural(figures.podNames.length, "POD")} : ${figures.podNames.join(", ")}${
                          figures.cspB2bInstanceCount > 0 ? ` + ${CSP_B2B_LABEL}` : ""
                        }`
                      : "aucun POD renseigné"
                  }
                />
                <Kpi
                  index={3}
                  value={figures.highServiceCount}
                  label="services critiques"
                  detail={`criticité HIGH · ${percent(figures.highServiceCount, figures.serviceCount)} % du catalogue`}
                />
                <Kpi
                  index={4}
                  value={figures.inProgressCount}
                  label="instances en cours"
                  detail={`de déploiement · ${plural(figures.stoppedCount, "arrêtée", "arrêtées")}`}
                />
                <Kpi
                  index={5}
                  value={percent(figures.servicesWithPreprodCount, figures.serviceCount)}
                  suffix=" %"
                  label="avec préproduction"
                  detail={`${figures.servicesWithPreprodCount} services sur ${figures.serviceCount}`}
                />
              </div>

              <div className={styles.heroMeta}>
                {updatedLabel && (
                  <span>
                    <i className="bi bi-clock-history me-2" aria-hidden="true" />
                    Données au {updatedLabel}
                  </span>
                )}
                <details className={styles.definitions}>
                  <summary>
                    <i className="bi bi-info-circle me-2" aria-hidden="true" />
                    Comment lire ces chiffres ?
                  </summary>
                  <dl>
                    <dt>Instance en service</dt>
                    <dd>
                      Déploiement d&apos;un service chez un client au statut « en service ». Les instances « en cours »
                      et « arrêtées » sont comptées à part.
                    </dd>
                    <dt>POD et {CSP_B2B_LABEL}</dt>
                    <dd>
                      Les POD sont les zones géographiques d&apos;exploitation. Le {CSP_B2B_LABEL} regroupe les services
                      internes et partenaires : il est compté dans les totaux mais exclu des analyses par POD.
                    </dd>
                    <dt>L1/L2 et INFRA</dt>
                    <dd>
                      L1/L2 : le GOS exploite l&apos;application et l&apos;infrastructure. INFRA : le GOS exploite
                      uniquement l&apos;infrastructure.
                    </dd>
                    <dt>Avec préproduction</dt>
                    <dd>
                      Services dont au moins une instance en service dispose d&apos;un environnement de préproduction.
                    </dd>
                  </dl>
                </details>
              </div>
            </>
          )}
        </div>
      </section>

      {!loadError && <SectionNav sections={SECTIONS} />}

      <div className={`sh-container ${styles.sections}`}>
        {loadError ? (
          <div className="alert alert-danger" role="alert">
            Les données du catalogue sont momentanément indisponibles. Merci de réessayer plus tard.
          </div>
        ) : (
          <>
            <div className="sh-reveal">
              <WatchList items={watchItems} />
            </div>

            <div className="sh-reveal">
              <ServiceBreakdown id="repartition" services={services} universName={selectedUnivers?.name ?? null} />
            </div>

            <div className="sh-reveal">
              <CountrySynthesis
                id="geographie"
                instances={inService}
                services={services}
                countryHref={(name) => instancesHref({ statut: statusName("en service", "EN SERVICE"), pays: name })}
              />
            </div>

            <div className="sh-reveal">
              <CatalogKeyFigures id="exploitation" services={services} instances={instances} />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
