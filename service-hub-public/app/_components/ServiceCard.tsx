import Link from "next/link";
import type { PublicService } from "@/lib/publicApi";
import { API_ORIGIN } from "@/lib/publicApi";
import CriticalityBadge from "./CriticalityBadge";
import PerimetreTag from "./PerimetreTag";
import { plural, serviceTypeIcon } from "./serviceMeta";
import styles from "./ServiceCard.module.scss";

type ServiceCardProps = {
  service: PublicService;
  instanceCount: number;
};

/**
 * Carte d'un service du catalogue : logo (ou icône du type), type,
 * criticité, nom, description, périmètre d'exploitation et nombre
 * d'instances. Toute la carte est cliquable (lien étiré sur le titre)
 * vers la fiche du service.
 */
export default function ServiceCard({ service, instanceCount }: ServiceCardProps) {
  const logoSrc = service.logoUrl ? `${API_ORIGIN}${service.logoUrl}` : null;

  return (
    <article className={styles.card}>
      <div className="d-flex align-items-center gap-2">
        {logoSrc ? (
          // eslint-disable-next-line @next/next/no-img-element -- logo externe servi par le backend, hors domaines statiques connus de next/image
          <img src={logoSrc} alt="" className={styles.logo} />
        ) : (
          <span className="sh-icon-square" aria-hidden="true">
            <i className={`bi ${serviceTypeIcon(service.serviceType?.name)}`} />
          </span>
        )}
        <span className="small text-body-secondary fw-bold text-truncate">{service.serviceType?.name ?? "Non catégorisé"}</span>
        <CriticalityBadge criticality={service.criticality} size="sm" className="ms-auto" />
      </div>

      <h2 className={styles.title}>
        <Link href={`/services/${service.id}`} className="stretched-link text-reset text-decoration-none">
          {service.name}
        </Link>
      </h2>

      <p className={`${styles.description} ${service.description ? "" : "fst-italic text-body-secondary"}`}>
        {service.description || "Aucune description disponible pour ce service."}
      </p>

      <div>
        <PerimetreTag perimetre={service.perimetreExploitation} size="sm" />
      </div>

      <div className={`d-flex align-items-center justify-content-between small ${styles.footer}`}>
        <span>
          <strong>{plural(instanceCount, "instance")}</strong>
        </span>
        <i className="bi bi-arrow-right fs-5" aria-hidden="true" />
      </div>
    </article>
  );
}
