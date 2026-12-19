"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import IpSearchModal from "./IpSearchModal";
import ThemeToggle from "./ThemeToggle";
import { logoutAction } from "../_actions/auth";
import { useSession } from "./SessionProvider";
import styles from "./Header.module.scss";

type NavLink = { href: string; label: string; isActive: (path: string) => boolean; authOnly?: boolean };

// "Catalogue" couvre aussi les pages d'un service (/services/[id]) ;
// "Instances" la liste globale et les fiches d'instance
// (/services/[id]/instances/[instanceId]) ; "Mes clés d'API" n'apparaît
// qu'une fois connecté.
const NAV_LINKS: NavLink[] = [
  { href: "/", label: "Accueil", isActive: (path) => path === "/" },
  { href: "/vue-ensemble", label: "Vue d'ensemble", isActive: (path) => path.startsWith("/vue-ensemble") },
  {
    href: "/catalogue",
    label: "Catalogue",
    isActive: (path) => path.startsWith("/catalogue") || (path.startsWith("/services") && !path.includes("/instances")),
  },
  {
    href: "/instances",
    label: "Instances",
    isActive: (path) => path.startsWith("/instances") || /^\/services\/[^/]+\/instances/.test(path),
  },
  { href: "/documentation", label: "Documentation API", isActive: (path) => path.startsWith("/documentation") },
  { href: "/mes-cles-api", label: "Mes clés d'API", isActive: (path) => path.startsWith("/mes-cles-api"), authOnly: true },
];

/**
 * En-tête du site public (fond noir, marque GOS) — catalogue consultable
 * sans authentification ; la connexion donne accès aux informations
 * sensibles des fiches d'instance, à la recherche par IP, aux exports et
 * aux clés d'API.
 */
export default function Header() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const { user, openLogin } = useSession();
  const [isLoggingOut, startLogout] = useTransition();
  const [isIpSearchOpen, setIsIpSearchOpen] = useState(false);

  const handleLogout = () => {
    startLogout(async () => {
      await logoutAction();
      router.refresh();
    });
  };

  return (
    <header className={styles.header}>
      <div className={`sh-container ${styles.inner}`}>
        <Link href="/" className={styles.brand} aria-label="ServiceHub — accueil">
          <span className={styles.brandMark} aria-hidden="true">
            GOS
          </span>
          ServiceHub
        </Link>

        <nav aria-label="Navigation principale" className="flex-fill">
          <ul className={styles.nav}>
            {NAV_LINKS.filter((link) => !link.authOnly || user).map(({ href, label, isActive }) => {
              const active = isActive(pathname);

              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="d-flex align-items-center gap-2 py-2">
          <ThemeToggle className={styles.ghostButton} />
          {user ? (
            <>
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => setIsIpSearchOpen(true)}
                title="Rechercher une instance par adresse IP"
              >
                <i className="bi bi-hdd-network" aria-hidden="true" />
                <span className="d-none d-lg-inline">Recherche IP</span>
              </button>
              <span className={`d-none d-xl-inline-flex align-items-center gap-1 text-truncate ${styles.user}`}>
                <i className="bi bi-person-check" aria-hidden="true" />
                {user.email}
              </span>
              <button type="button" className={styles.ghostButton} onClick={handleLogout} disabled={isLoggingOut}>
                {isLoggingOut ? (
                  <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                ) : (
                  <i className="bi bi-box-arrow-right" aria-hidden="true" />
                )}
                <span className="d-none d-sm-inline">Se déconnecter</span>
              </button>
            </>
          ) : (
            <button type="button" className={styles.ghostButton} onClick={openLogin}>
              <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
              Se connecter
            </button>
          )}
        </div>
      </div>

      {user && isIpSearchOpen && <IpSearchModal onClose={() => setIsIpSearchOpen(false)} />}
    </header>
  );
}
