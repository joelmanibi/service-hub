import { statusColor, UNKNOWN_LABEL } from "./serviceMeta";

type StatusLabelProps = {
  status: string | null | undefined;
  className?: string;
};

// Statut d'une instance : point carré coloré + libellé (jamais la couleur seule).
export default function StatusLabel({ status, className = "" }: StatusLabelProps) {
  return (
    <span className={`d-inline-flex align-items-center gap-2 fw-bold text-nowrap ${className}`}>
      <span className="sh-status-dot" style={{ backgroundColor: statusColor(status) }} aria-hidden="true" />
      {status ?? UNKNOWN_LABEL}
    </span>
  );
}
