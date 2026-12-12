import Link from "next/link";
import type { PublicInstance, PublicService, ServiceCriticality } from "@/lib/publicApi";
import PerimetreTag from "./PerimetreTag";
import AttentionNote from "./AttentionNote";
import CountrySynthesis from "./CountrySynthesis";
import { hasPreproduction } from "./environments";
import {
  CRITICALITIES,
  CRITICALITY_STYLE,
  isInService,
  plural,
  serviceTypeIcon,
} from "./serviceMeta";
import styles from "./Overview.module.scss";

type OverviewViewProps = {
  services: PublicService[];
  instances: PublicInstance[];
  loadError: boolean;
};

const UNCATEGORIZED_LABEL = "Non catégorisé";

function countCriticalities(services: PublicService[]): Record<ServiceCriticality, number> {
  const counts: Record<ServiceCriticality, number> = { HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const service of services) counts[service.criticality] += 1;
  return counts;
}

function CriticalityBreakdown({ services }: { services: PublicService[] }) {
  const counts = countCriticalities(services);
  const total = services.length;

  return (
    <div className="d-flex flex-column gap-2">
      {total === 0 ? (
        <div className={styles.stackEmpty} />
      ) : (
        <div className={styles.stack} role="img" aria-label={CRITICALITIES.map((c) => `${c} : ${counts[c]}`).join(", ")}>
          {CRITICALITIES.filter((c) => counts[c] > 0).map((c) => (
            <span
              key={c}
              title={`${c} : ${plural(counts[c], "service")}`}
              style={{ flex: counts[c], backgroundColor: CRITICALITY_STYLE[c].background }}
            />
          ))}
        </div>
      )}
      <ul className="list-unstyled d-flex flex-wrap gap-3 mb-0 small">
        {CRITICALITIES.map((c) => (
          <li key={c} className="d-flex align-items-center gap-2">
            <span
              className="sh-status-dot"
              style={{ backgroundColor: CRITICALITY_STYLE[c].background }}
              aria-hidden="true"
            />
            {c} <strong>{counts[c]}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Vue d'ensemble (page d'accueil) : recherche, chiffres clés, répartition
 * par périmètre d'exploitation et par criticité, types de service,
 * instances par POD et points d'attention. Tout est calculé à partir des
 * listes publiques des services et des instances.
 */
export default function OverviewView({ services, instances, loadError }: OverviewViewProps) {
  const inService = instances.filter((instance) => isInService(instance.statutInstance?.name));
  const countries = new Set(inService.map((instance) => instance.country?.id).filter(Boolean));
  const pods = new Set(inService.map((instance) => instance.pod?.id).filter(Boolean));

  // Périmètres présents dans le catalogue, dans l'ordre du référentiel (id).
  const perimetres = Array.from(
    new Map(
      services
        .map((service) => service.perimetreExploitation)
        .filter((perimetre) => perimetre !== null)
        .map((perimetre) => [perimetre.id, perimetre])
    ).values()
  ).sort((a, b) => a.id - b.id);
  const withoutPerimetre = services.filter((service) => !service.perimetreExploitation).length;

  const typeCounts = new Map<string, number>();
  for (const service of services) {
    const name = service.serviceType?.name ?? UNCATEGORIZED_LABEL;
    typeCounts.set(name, (typeCounts.get(name) ?? 0) + 1);
  }
  const types = Array.from(typeCounts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));


  const highServices = services.filter((service) => service.criticality === "HIGH").length;
  const withoutPreprod = inService.filter((instance) => !hasPreproduction(instance.environments)).length;

  return (
    <main className="flex-fill">
      <section className={styles.hero}>
        <div className="sh-container py-5 d-flex flex-column gap-4">
          <p className="mb-0 fw-bold" style={{ color: "var(--sh-orange)" }}>
            Groupement Orange Services
          </p>
          <h1 className={styles.heroTitle}>
            Les services exploités par le GOS<span className={styles.heroAccent}>.</span>
          </h1>
          <p className="mb-0 fs-5" style={{ color: "#ddd", maxWidth: "44rem" }}>
            Retrouvez chaque service, son périmètre d&apos;exploitation, sa criticité et les pays où il est déployé.
          </p>

          <form action="/catalogue" method="get" role="search" className={styles.searchForm}>
            <label htmlFor="home-search" className="visually-hidden">
              Rechercher un service
            </label>
            <input id="home-search" name="q" type="search" placeholder="Rechercher un service : MAXIT, SIEM…" />
            <button type="submit">Rechercher</button>
          </form>

          {!loadError && (
            <div className={styles.kpis}>
              <div>
                <span className={styles.kpiValue}>{services.length}</span>
                <span className={styles.kpiLabel}>services au catalogue</span>
              </div>
              <div>
                <span className={styles.kpiValue}>{inService.length}</span>
                <span className={styles.kpiLabel}>instances en service</span>
              </div>
              <div>
                <span className={styles.kpiValue}>{countries.size}</span>
                <span className={styles.kpiLabel}>pays couverts</span>
              </div>
              <div>
                <span className={styles.kpiValue}>{pods.size}</span>
                <span className={styles.kpiLabel}>POD</span>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="sh-container py-5 d-flex flex-column gap-5">
        {loadError ? (
          <div className="alert alert-danger" role="alert">
            Les données du catalogue sont momentanément indisponibles. Merci de réessayer plus tard.
          </div>
        ) : (
          <>
            <section className="d-flex flex-column gap-3">
              <h2 className="sh-section-title">Périmètres d&apos;exploitation</h2>
              <p className="mb-0 text-body-secondary">Ce que le GOS prend en charge pour chaque service.</p>
              <div className={styles.grid2}>
                {perimetres.map((perimetre) => {
                  const perimetreServices = services.filter(
                    (service) => service.perimetreExploitation?.id === perimetre.id
                  );
                  return (
                    <article key={perimetre.id} className="sh-tile p-4 d-flex flex-column gap-3">
                      <div>
                        <PerimetreTag perimetre={perimetre} />
                      </div>
                      <h3 className="h4 fw-bold mb-0">{perimetre.name}</h3>
                      <p className="mb-0">
                        <span className={styles.bigNumber}>{perimetreServices.length}</span>{" "}
                        <span className="fw-bold">{perimetreServices.length > 1 ? "services" : "service"}</span>
                      </p>
                      <CriticalityBreakdown services={perimetreServices} />
                      <Link
                        href={`/catalogue?perimetre=${encodeURIComponent(perimetre.name)}`}
                        className="fw-bold mt-auto"
                      >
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
            </section>

            <section className="d-flex flex-column gap-3">
              <div className="d-flex flex-wrap align-items-end justify-content-between gap-2">
                <h2 className="sh-section-title">Types de service</h2>
                <Link href="/catalogue" className="fw-bold">
                  Tout le catalogue →
                </Link>
              </div>
              <div className={styles.typesGrid}>
                {types.map(([name, count]) => (
                  <Link key={name} href={`/catalogue?type=${encodeURIComponent(name)}`} className={styles.tileLink}>
                    <span className="sh-icon-square" aria-hidden="true">
                      <i className={`bi ${serviceTypeIcon(name)}`} />
                    </span>
                    <span className="d-flex flex-column" style={{ minWidth: 0 }}>
                      <span className="fw-bold text-truncate">{name}</span>
                      <span className="small text-body-secondary">{plural(count, "service")}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            <CountrySynthesis instances={inService} services={services} />

            <div className={styles.grid2}>
              <section className="d-flex flex-column gap-3">
                <h2 className="sh-section-title">Points d&apos;attention</h2>
                <div className="d-flex flex-column gap-3">
                  <div className="sh-tile p-3 d-flex align-items-center gap-3">
                    <span className={styles.bigNumber}>{highServices}</span>
                    <span>
                      <strong>{highServices > 1 ? "services" : "service"} de criticité HIGH</strong>
                      <br />
                      <Link href="/catalogue?criticite=HIGH" className="small fw-bold">
                        Voir la liste →
                      </Link>
                    </span>
                  </div>
                  {withoutPreprod > 0 && (
                    <AttentionNote>
                      <strong>{plural(withoutPreprod, "instance")} en service</strong> sans environnement de
                      préproduction déclaré.
                    </AttentionNote>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
