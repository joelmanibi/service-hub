import Link from "next/link";
import type { CSSProperties } from "react";
import type { PublicUnivers } from "@/lib/publicApi";
import CountUp from "./CountUp";
import { plural } from "./serviceMeta";
import { universAcronym, universIcon, universTitle } from "./universMeta";
import overviewStyles from "./Overview.module.scss";
import styles from "./UniversHome.module.scss";

type UniversHomeProps = {
  univers: PublicUnivers[];
  loadError: boolean;
};

// Délai entre l'apparition de deux tuiles (ms), repris par le compteur.
const STAGGER_MS = 110;

function UniversTileContent({ univers, index }: { univers: PublicUnivers; index: number }) {
  const acronym = universAcronym(univers.name);
  const available = univers.serviceCount > 0;

  return (
    <>
      <div className="d-flex align-items-start justify-content-between gap-3">
        <span className={styles.icon} aria-hidden="true">
          <i className={`bi ${universIcon(univers.name)}`} />
        </span>
        <span className={styles.index} aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <div className="d-flex flex-column gap-1">
        {acronym && <span className={styles.acronym}>{acronym}</span>}
        <h3 className={styles.title}>{universTitle(univers.name)}</h3>
      </div>

      {univers.summary && <p className={styles.summary}>{univers.summary}</p>}

      {univers.offers.length > 0 && (
        <ul className={styles.offers} aria-label={`Offres ${acronym ?? universTitle(univers.name)}`}>
          {univers.offers.map((offer) => (
            <li key={offer}>{offer}</li>
          ))}
        </ul>
      )}

      <div className={styles.footer}>
        {available ? (
          <>
            <span>
              <span className={styles.count}>
                <CountUp value={univers.serviceCount} delay={300 + index * STAGGER_MS} />
              </span>{" "}
              <span className="fw-bold">{univers.serviceCount > 1 ? "services" : "service"}</span>
            </span>
            <span className={styles.cta}>
              Voir la vue d&apos;ensemble <span className={styles.arrow} aria-hidden="true">→</span>
            </span>
          </>
        ) : (
          <span className={styles.soon}>
            <i className="bi bi-hourglass-split" aria-hidden="true" /> Bientôt disponible
          </span>
        )}
      </div>
    </>
  );
}

/**
 * Page d'accueil : les 4 univers du modèle opérationnel GOS (slide 7 du
 * portfolio GOS-ICT), chacun avec ses offres et son nombre de services.
 * Un univers qui a des services mène à la vue d'ensemble filtrée sur lui ;
 * les autres sont affichés « Bientôt disponible », sans lien.
 */
export default function UniversHome({ univers, loadError }: UniversHomeProps) {
  const totalServices = univers.reduce((sum, item) => sum + item.serviceCount, 0);

  return (
    <main className="flex-fill">
      <section className={`${overviewStyles.hero} ${styles.hero}`}>
        <div className="sh-container py-5 d-flex flex-column gap-4 position-relative">
          <p className={`mb-0 fw-bold ${styles.reveal}`} style={{ color: "var(--sh-orange)" }}>
            Groupement Orange Services · Modèle opérationnel RaaB
          </p>
          <h1 className={`${overviewStyles.heroTitle} ${styles.reveal}`} style={{ "--delay": "80ms" } as CSSProperties}>
            {univers.length > 0 ? `${univers.length} univers` : "Nos univers"}, un seul catalogue
            <span className={overviewStyles.heroAccent}>.</span>
          </h1>
          <p
            className={`mb-0 fs-5 ${styles.reveal}`}
            style={{ color: "#ddd", maxWidth: "46rem", "--delay": "160ms" } as CSSProperties}
          >
            Le GOS organise ses services IT autour de domaines d&apos;activité. Choisissez un univers pour en découvrir
            les services, leur criticité et les pays où ils sont déployés.
          </p>

          <form
            action="/catalogue"
            method="get"
            role="search"
            className={`${overviewStyles.searchForm} ${styles.reveal}`}
            style={{ "--delay": "240ms" } as CSSProperties}
          >
            <label htmlFor="home-search" className="visually-hidden">
              Rechercher un service
            </label>
            <input id="home-search" name="q" type="search" placeholder="Rechercher un service : MAXIT, SIEM…" />
            <button type="submit">Rechercher</button>
          </form>
        </div>
      </section>

      <div className="sh-container py-5 d-flex flex-column gap-4">
        {loadError ? (
          <div className="alert alert-danger" role="alert">
            Les univers sont momentanément indisponibles. Merci de réessayer plus tard.
          </div>
        ) : (
          <>
            <div className="d-flex flex-wrap align-items-end justify-content-between gap-2">
              <div className="d-flex flex-column gap-1">
                <h2 className="sh-section-title">Nos univers</h2>
                <p className="mb-0 text-body-secondary">Un catalogue enrichi, porté par une équipe d&apos;ingénieurs dédiée.</p>
              </div>
              {totalServices > 0 && (
                <Link href="/vue-ensemble" className="fw-bold">
                  Vue d&apos;ensemble de tous les univers →
                </Link>
              )}
            </div>

            <div className={styles.grid}>
              {univers.map((item, index) => {
                const style = { "--delay": `${300 + index * STAGGER_MS}ms` } as CSSProperties;
                return item.serviceCount > 0 ? (
                  <Link
                    key={item.id}
                    href={`/vue-ensemble?univers=${item.id}`}
                    className={`${styles.tile} ${styles.tileLink}`}
                    style={style}
                    aria-label={`${universTitle(item.name)} : ${plural(item.serviceCount, "service")}, voir la vue d'ensemble`}
                  >
                    <UniversTileContent univers={item} index={index} />
                  </Link>
                ) : (
                  <article key={item.id} className={`${styles.tile} ${styles.tileMuted}`} style={style}>
                    <UniversTileContent univers={item} index={index} />
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
