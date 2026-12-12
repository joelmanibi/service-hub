import Link from "next/link";

// Pied de page commun (fond noir).
export default function Footer() {
  return (
    <footer className="mt-auto" style={{ backgroundColor: "var(--sh-black)", color: "#b3b3b3" }}>
      <div className="sh-container d-flex flex-wrap align-items-center gap-3 py-4 small">
        <span className="fw-bold text-white">ServiceHub · Groupement Orange Services</span>
        <span>Catalogue des services exploités par le GOS</span>
        <nav aria-label="Liens de pied de page" className="ms-lg-auto d-flex flex-wrap gap-3">
          <Link href="/catalogue" className="text-white">
            Catalogue
          </Link>
          <Link href="/instances" className="text-white">
            Instances
          </Link>
          <Link href="/documentation" className="text-white">
            Documentation API
          </Link>
        </nav>
      </div>
    </footer>
  );
}
