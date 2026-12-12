import { CRITICALITY_VARIANT, type Criticality } from "@/lib/criticality";

export default function CriticalityBadge({ criticality }: { criticality: Criticality }) {
  return <span className={`badge text-bg-${CRITICALITY_VARIANT[criticality]}`}>{criticality}</span>;
}
