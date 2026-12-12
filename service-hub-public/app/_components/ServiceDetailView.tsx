import type { PublicInstance, PublicService } from "@/lib/publicApi";
import { API_ORIGIN } from "@/lib/publicApi";
import DarkHero from "./DarkHero";
import CriticalityBadge from "./CriticalityBadge";
import PerimetreTag from "./PerimetreTag";
import AttentionNote from "./AttentionNote";
import InstanceListView from "./InstanceListView";
import { hasPreproduction } from "./environments";
import { isInService, plural } from "./serviceMeta";

type ServiceDetailViewProps = {
  service: PublicService;
  instances: PublicInstance[];
  loadError: boolean;
};

/**
 * Fiche d'un service : bandeau noir (type, criticité, périmètre,
 * description, chiffres clés), point d'attention éventuel, puis la liste
 * de ses instances par pays.
 */
export default function ServiceDetailView({ service, instances, loadError }: ServiceDetailViewProps) {
  const logoSrc = service.logoUrl ? `${API_ORIGIN}${service.logoUrl}` : null;
  const inService = instances.filter((instance) => isInService(instance.statutInstance?.name));
  const countries = new Set(instances.map((instance) => instance.country?.id).filter(Boolean));
  const pods = Array.from(new Set(instances.map((instance) => instance.pod?.name).filter(Boolean))).sort();
  const withoutPreprod = inService.filter((instance) => !hasPreproduction(instance.environments));

  return (
    <main className="flex-fill">
      <DarkHero
        breadcrumb={[{ label: "Catalogue", href: "/catalogue" }, { label: service.name }]}
        labels={
          <>
            {service.serviceType && (
              <span className="sh-label" style={{ border: "1px solid #fff" }}>
                {service.serviceType.name}
              </span>
            )}
            <CriticalityBadge criticality={service.criticality} withPrefix />
            <PerimetreTag perimetre={service.perimetreExploitation} full />
          </>
        }
        title={service.name}
        logoSrc={logoSrc}
        description={service.description || undefined}
        facts={[
          { label: "Instances", value: instances.length },
          { label: "En service", value: inService.length },
          { label: "Pays", value: countries.size },
          { label: "POD", value: pods.length > 0 ? pods.join(", ") : "—" },
          ...(service.univers ? [{ label: "Univers", value: service.univers.name }] : []),
        ]}
      />

      <div className="sh-container py-4 py-lg-5 d-flex flex-column gap-4">
        {!loadError && withoutPreprod.length > 0 && (
          <AttentionNote>
            <strong>{plural(withoutPreprod.length, "instance")} en service sans préproduction déclarée.</strong>
          </AttentionNote>
        )}

        <h2 className="sh-section-title">Instances par pays</h2>

        <InstanceListView instances={instances} services={[service]} service={service} loadError={loadError} />
      </div>
    </main>
  );
}
