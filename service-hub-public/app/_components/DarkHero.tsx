import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./DarkHero.module.scss";

export type Crumb = { label: string; href?: string };
export type HeroFact = { label: string; value: ReactNode };

type DarkHeroProps = {
  breadcrumb: Crumb[];
  labels?: ReactNode;
  title: ReactNode;
  logoSrc?: string | null;
  description?: ReactNode;
  aside?: ReactNode;
  facts: HeroFact[];
};

/**
 * Bandeau noir des fiches (service, instance) : fil d'Ariane,
 * étiquettes, titre, description, élément à droite (statut) et faits clés.
 */
export default function DarkHero({ breadcrumb, labels, title, logoSrc, description, aside, facts }: DarkHeroProps) {
  return (
    <section className={styles.hero}>
      <div className="sh-container pt-4 pb-5 d-flex flex-column gap-4">
        <nav aria-label="Fil d'Ariane">
          <ol className={styles.breadcrumb}>
            {breadcrumb.map((crumb, index) =>
              crumb.href ? (
                <li key={index}>
                  <Link href={crumb.href}>{crumb.label}</Link>
                </li>
              ) : (
                <li key={index} aria-current="page">
                  {crumb.label}
                </li>
              )
            )}
          </ol>
        </nav>

        <div className="d-flex flex-wrap align-items-end justify-content-between gap-4">
          <div className="d-flex flex-column gap-3" style={{ minWidth: 0 }}>
            {labels && <div className="d-flex flex-wrap gap-2">{labels}</div>}
            <div className="d-flex align-items-center gap-3">
              {logoSrc && (
                // eslint-disable-next-line @next/next/no-img-element -- logo externe servi par le backend, hors domaines statiques connus de next/image
                <img src={logoSrc} alt="" className={styles.logo} />
              )}
              <h1 className={styles.title}>{title}</h1>
            </div>
            {description && <p className={styles.description}>{description}</p>}
          </div>
          {aside}
        </div>

        <dl className={styles.facts}>
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
