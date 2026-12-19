import type { PublicInstance, PublicService } from "@/lib/publicApi";
import MobileCollapse from "./MobileCollapse";
import { CRITICALITIES, CRITICALITY_STYLE, isInService, plural } from "./serviceMeta";
import { CSP_B2B_LABEL, comparePods, isCspB2bPod, percent, podStyle } from "./keyFigures";
import shared from "./CountrySynthesis.module.scss";
import styles from "./CatalogKeyFigures.module.scss";

type CatalogKeyFiguresProps = {
  id: string;
  services: PublicService[];
  // Toutes les instances (tous statuts) des services affichés.
  instances: PublicInstance[];
};

// En dessous de ces parts, le segment n'affiche que le pourcentage, puis
// plus rien (le détail reste au survol et dans le libellé accessible).
const MIN_NAMED_SHARE = 16;
const MIN_LABELLED_SHARE = 7;

/**
 * Section « Exploitation » de la vue d'ensemble (bas de la slide 6 du
 * catalogue GOS) : part des instances en service de chaque niveau de
 * criticité par POD (hors groupe CSP & B2B) et répartition des services
 * par site d'hébergement. Les chiffres clés de la slide sont, eux, dans
 * le bandeau de la page (une seule source par chiffre).
 */
export default function CatalogKeyFigures({ id, services, instances }: CatalogKeyFiguresProps) {
  const serviceById = new Map(services.map((service) => [service.id, service]));
  const inService = instances.filter((instance) => isInService(instance.statutInstance?.name));
  const podInstances = inService.filter((instance) => instance.pod && !isCspB2bPod(instance.pod.name));
  const podNames = Array.from(new Set(podInstances.map((instance) => instance.pod!.name))).sort(comparePods);

  const criticalityRows = CRITICALITIES.map((criticality) => {
    const ofCriticality = (instance: PublicInstance) =>
      !!instance.service && serviceById.get(instance.service.id)?.criticality === criticality;
    const rowInstances = podInstances.filter(ofCriticality);
    return {
      criticality,
      serviceCount: services.filter((service) => service.criticality === criticality).length,
      instanceCount: rowInstances.length,
      segments: podNames
        .map((pod) => ({
          pod,
          count: rowInstances.filter((instance) => instance.pod?.name === pod).length,
        }))
        .filter((segment) => segment.count > 0),
    };
  });

  // Hébergement : un service sur un seul site est compté pour ce site,
  // sur plusieurs sites en « Multi-sites ».
  const hostingCounts = new Map<string, number>();
  for (const service of services) {
    const label =
      service.hostings.length === 0
        ? "Non renseigné"
        : service.hostings.length === 1
          ? service.hostings[0].name
          : "Multi-sites";
    hostingCounts.set(label, (hostingCounts.get(label) ?? 0) + 1);
  }
  const hostingRows = Array.from(hostingCounts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  return (
    <section id={id} className={`d-flex flex-column gap-3 ${shared.anchor}`} aria-labelledby={`${id}-title`}>
      <div>
        <p className={shared.eyebrow}>Exploitation</p>
        <h2 id={`${id}-title`} className="sh-section-title">
          Criticité par POD et hébergement
        </h2>
      </div>

      <MobileCollapse>
        <div className={styles.bottom}>
          <div className={styles.podPanel}>
            <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
              <h3 className={`${shared.panelTitle} mb-0`}>Criticité par POD</h3>
              <ul className={`${shared.legend} mb-0`}>
                {podNames.map((pod) => (
                  <li key={pod}>
                    <span
                      className={shared.swatch}
                      style={{ backgroundColor: podStyle(pod).background }}
                      aria-hidden="true"
                    />
                    {pod}
                  </li>
                ))}
              </ul>
            </div>

            <div className="d-flex flex-column gap-3">
              {criticalityRows.map((row) => (
                <div key={row.criticality} className={styles.critRow}>
                  <span
                    className={styles.critBadge}
                    style={{
                      backgroundColor: CRITICALITY_STYLE[row.criticality].background,
                      color: CRITICALITY_STYLE[row.criticality].color,
                    }}
                  >
                    {row.criticality}
                  </span>
                  <span className={styles.critStats}>
                    <strong>
                      {plural(row.serviceCount, "service")} · {percent(row.serviceCount, services.length)} %
                    </strong>
                    <span>{plural(row.instanceCount, "instance")} en service</span>
                  </span>
                  {row.instanceCount > 0 ? (
                    <span
                      className={`sh-grow ${styles.stack}`}
                      role="img"
                      aria-label={`${row.criticality} : ${row.segments
                        .map((segment) => `${segment.pod} ${percent(segment.count, row.instanceCount)} %`)
                        .join(", ")}`}
                    >
                      {row.segments.map((segment) => {
                        const share = percent(segment.count, row.instanceCount);
                        const style = podStyle(segment.pod);
                        return (
                          <span
                            key={segment.pod}
                            style={{
                              flex: segment.count,
                              backgroundColor: style.background,
                              color: style.color,
                            }}
                            title={`${segment.pod} : ${plural(segment.count, "instance")} (${share} %)`}
                          >
                            {share >= MIN_NAMED_SHARE
                              ? `${segment.pod} ${share} %`
                              : share >= MIN_LABELLED_SHARE
                                ? `${share} %`
                                : ""}
                          </span>
                        );
                      })}
                    </span>
                  ) : (
                    <span className={styles.stackEmpty}>Aucune instance en service</span>
                  )}
                </div>
              ))}
            </div>
            <p className={styles.footnote}>
              Part des instances en service de chaque niveau de criticité, par POD (hors {CSP_B2B_LABEL}).
            </p>
          </div>

          <div className={styles.hostingPanel}>
            <h3 className={shared.panelTitle}>Hébergement</h3>
            <ul className="list-unstyled mb-0 d-flex flex-column">
              {hostingRows.map(([label, count]) => (
                <li key={label} className={styles.hostingRow}>
                  <span className={styles.hostingValue}>{count}</span>
                  <span className={styles.hostingLabel}>{label}</span>
                </li>
              ))}
            </ul>
            <p className={styles.footnote}>Services par site d&apos;hébergement de leurs instances.</p>
          </div>
        </div>
      </MobileCollapse>
    </section>
  );
}
