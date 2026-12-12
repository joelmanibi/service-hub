import Link from "next/link";
import type { PublicInstance, PublicService } from "@/lib/publicApi";
import CriticalityBadge from "./CriticalityBadge";
import StatusLabel from "./StatusLabel";
import styles from "./ServiceCard.module.scss";

type InstanceCardProps = {
  instance: PublicInstance;
  // Service de l'instance (criticité) — affiché sur la liste globale,
  // redondant sur la page d'un service.
  service?: PublicService;
  showService?: boolean;
};

function joinNames(items: { name: string }[]): string {
  return items.length > 0 ? items.map((item) => item.name).join(", ") : "—";
}

/**
 * Carte d'instance (résumé anonymisé) : statut, nom, service, pays, POD,
 * environnements et hébergement. Cliquable vers la fiche de l'instance.
 */
export default function InstanceCard({ instance, service, showService = false }: InstanceCardProps) {
  const href = instance.service ? `/services/${instance.service.id}/instances/${instance.id}` : null;

  return (
    <article className={styles.card}>
      <div className="d-flex align-items-center gap-2">
        <span className="sh-icon-square" aria-hidden="true">
          <i className="bi bi-hdd-network" />
        </span>
        <StatusLabel status={instance.statutInstance?.name} className="small ms-auto" />
      </div>

      <h2 className={styles.title}>
        {href ? (
          <Link href={href} className="stretched-link text-reset text-decoration-none">
            {instance.name}
          </Link>
        ) : (
          instance.name
        )}
      </h2>

      <dl className="small mb-0 d-grid gap-1" style={{ gridTemplateColumns: "auto 1fr", columnGap: "0.75rem" }}>
        {showService && (
          <>
            <dt className="fw-normal text-body-secondary">Service</dt>
            <dd className="mb-0 fw-bold d-flex align-items-center gap-2 flex-wrap">
              {instance.service?.name ?? "—"}
              {service && <CriticalityBadge criticality={service.criticality} size="sm" />}
            </dd>
          </>
        )}
        <dt className="fw-normal text-body-secondary">Pays</dt>
        <dd className="mb-0 fw-bold">{instance.country?.name ?? "—"}</dd>
        <dt className="fw-normal text-body-secondary">POD</dt>
        <dd className="mb-0 fw-bold">{instance.pod?.name ?? "—"}</dd>
        <dt className="fw-normal text-body-secondary">Environnements</dt>
        <dd className="mb-0 text-truncate">{joinNames(instance.environments)}</dd>
        <dt className="fw-normal text-body-secondary">Hébergement</dt>
        <dd className="mb-0 text-truncate">{joinNames(instance.hostings)}</dd>
      </dl>

      <div className={`d-flex align-items-center justify-content-between small ${styles.footer}`}>
        <span className="fw-bold">Voir la fiche</span>
        <i className="bi bi-arrow-right fs-5" aria-hidden="true" />
      </div>
    </article>
  );
}
