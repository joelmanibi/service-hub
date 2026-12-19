import type { PublicInstance, PublicService } from "@/lib/publicApi";
import CountryMap, { type MapPoint } from "./CountryMap";
import { countryIso2, flagSrc } from "./countryFlags";
import GeoViewSwitch from "./GeoViewSwitch";
import MobileCollapse from "./MobileCollapse";
import { CSP_B2B_LABEL, comparePods, isCspB2bPod, podStyle } from "./keyFigures";
import styles from "./CountrySynthesis.module.scss";

type CountrySynthesisProps = {
  id: string;
  // Instances en service (déjà filtrées par l'appelant).
  instances: PublicInstance[];
  services: PublicService[];
  // Lien vers les instances en service d'un pays (carte).
  countryHref: (countryName: string) => string;
};

type CountryRow = { id: number; name: string; total: number; high: number; pods: Map<string, number> };
type PodRow = { name: string; countries: number; instances: number };

const decimalFormatter = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function initials(name: string): string {
  return name
    .split(/[\s'-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

/**
 * Section « Synthèse » de la vue d'ensemble, reprise de la slide 7 de la
 * présentation « Catalogue services GOS » : classement des pays par nombre
 * d'instances (part des services de criticité HIGH), concentration sur les
 * 3 premiers pays et répartition par POD. Calculée en direct à partir des
 * instances en service rattachées à un pays.
 */
export default function CountrySynthesis({ id, instances, services, countryHref }: CountrySynthesisProps) {
  const criticalityByService = new Map(services.map((service) => [service.id, service.criticality]));
  const located = instances.filter((instance) => instance.country);

  const byCountry = new Map<number, CountryRow>();
  for (const instance of located) {
    const country = instance.country!;
    const row = byCountry.get(country.id) ?? {
      id: country.id,
      name: country.name,
      total: 0,
      high: 0,
      pods: new Map<string, number>(),
    };
    row.total += 1;
    if (instance.pod && !isCspB2bPod(instance.pod.name)) {
      row.pods.set(instance.pod.name, (row.pods.get(instance.pod.name) ?? 0) + 1);
    }
    if (instance.service && criticalityByService.get(instance.service.id) === "HIGH") row.high += 1;
    byCountry.set(country.id, row);
  }
  const countries = Array.from(byCountry.values()).sort(
    (a, b) => b.total - a.total || b.high - a.high || a.name.localeCompare(b.name),
  );
  const maxTotal = Math.max(1, ...countries.map((row) => row.total));

  const top3 = countries.slice(0, 3);
  const top3Share =
    located.length > 0 ? Math.round((top3.reduce((sum, row) => sum + row.total, 0) / located.length) * 100) : 0;

  const byPod = new Map<string, { countries: Set<number>; instances: number }>();
  // POD géographiques uniquement : le groupe CSP & B2B est signalé à part.
  const cspB2bCount = located.filter((instance) => isCspB2bPod(instance.pod?.name)).length;
  for (const instance of located) {
    if (!instance.pod || isCspB2bPod(instance.pod.name)) continue;
    const entry = byPod.get(instance.pod.name) ?? {
      countries: new Set<number>(),
      instances: 0,
    };
    entry.countries.add(instance.country!.id);
    entry.instances += 1;
    byPod.set(instance.pod.name, entry);
  }
  const pods: PodRow[] = Array.from(byPod.entries())
    .map(([name, entry]) => ({
      name,
      countries: entry.countries.size,
      instances: entry.instances,
    }))
    .sort((a, b) => comparePods(a.name, b.name));

  // Carte : chaque pays prend la couleur de son POD majoritaire.
  const mapPoints: MapPoint[] = countries.map((row) => {
    const pod = Array.from(row.pods.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return {
      iso2: countryIso2(row.name),
      name: row.name,
      total: row.total,
      high: row.high,
      pod,
      podColor: pod ? podStyle(pod).background : null,
      href: countryHref(row.name),
    };
  });

  if (countries.length === 0) {
    return null;
  }

  return (
    <section id={id} className={`d-flex flex-column gap-3 ${styles.anchor}`} aria-labelledby={`${id}-title`}>
      <div>
        <p className={styles.eyebrow}>Géographie</p>
        <h2 id={`${id}-title`} className="sh-section-title">
          Classement des pays par nombre d&apos;instances
        </h2>
      </div>

      <MobileCollapse>
        <div className={styles.layout}>
          <GeoViewSwitch
            list={
              <>
                <ul className={styles.legend}>
                  <li>
                    <span className={`${styles.swatch} ${styles.high}`} aria-hidden="true" />
                    Services « high »
                  </li>
                  <li>
                    <span className={`${styles.swatch} ${styles.other}`} aria-hidden="true" />
                    Autres niveaux
                  </li>
                </ul>

                <ol className={styles.rows}>
                  {countries.map((row) => {
                    const src = flagSrc(row.name);
                    const others = row.total - row.high;
                    // La barre occupe au plus ~70 % de la cellule, pour laisser
                    // la valeur écrite juste après.
                    const width = (row.total / maxTotal) * 70;

                    return (
                      <li
                        key={row.id}
                        className={styles.row}
                        title={`${row.name} : ${row.total} instances, dont ${row.high} high`}
                      >
                        {src ? (
                          // eslint-disable-next-line @next/next/no-img-element -- petit drapeau statique, taille fixe
                          <img src={src} alt="" className={styles.flag} />
                        ) : (
                          <span className={styles.flagFallback} aria-hidden="true">
                            {initials(row.name)}
                          </span>
                        )}
                        <span className={styles.country}>{row.name}</span>
                        <span className={styles.barCell}>
                          <span className={`sh-grow ${styles.bar}`} style={{ width: `${width}%` }} aria-hidden="true">
                            {row.high > 0 && <span className={styles.high} style={{ flex: row.high }} />}
                            {others > 0 && <span className={styles.other} style={{ flex: others }} />}
                          </span>
                          <span className={styles.value}>
                            <strong>{row.total}</strong> (dont {row.high} high)
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </>
            }
            map={
              <CountryMap
                points={mapPoints}
                legend={pods.map((pod) => ({ name: pod.name, color: podStyle(pod.name).background }))}
              />
            }
          />

          <div className="d-flex flex-column gap-3">
            <div className={styles.panel}>
              <h3 className={styles.panelTitle}>Concentration</h3>
              <div className="d-flex align-items-start gap-3">
                <span className={styles.concentrationValue}>{top3Share} %</span>
                <p className="mb-0">
                  des instances dans {top3.length} pays :{" "}
                  {top3.map((row, index) => (
                    <span key={row.id}>
                      {index > 0 && ", "}
                      <strong>{row.name}</strong> ({row.total})
                    </span>
                  ))}
                </p>
              </div>
            </div>

            <div className={styles.panel}>
              <h3 className={styles.panelTitle}>Par POD</h3>
              <table className={styles.podTable}>
                <thead>
                  <tr>
                    <th scope="col">POD</th>
                    <th scope="col">pays</th>
                    <th scope="col">instances</th>
                    <th scope="col">moy./pays</th>
                  </tr>
                </thead>
                <tbody>
                  {pods.map((pod) => (
                    <tr key={pod.name}>
                      <td>{pod.name}</td>
                      <td>{pod.countries}</td>
                      <td>{pod.instances}</td>
                      <td>{decimalFormatter.format(pod.instances / pod.countries)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className={styles.footnote}>
              Instances au statut « en service » rattachées à un pays. Tableau par POD hors {CSP_B2B_LABEL}
              {cspB2bCount > 0 ? ` (${cspB2bCount} instance${cspB2bCount > 1 ? "s" : ""})` : ""}.
            </p>
          </div>
        </div>
      </MobileCollapse>
    </section>
  );
}
