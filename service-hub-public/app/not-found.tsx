import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex-fill d-flex flex-column align-items-center justify-content-center text-center py-5 sh-container">
      <span className="sh-icon-square mb-4" aria-hidden="true">
        <i className="bi bi-question-lg" />
      </span>
      <h1 className="fw-bold mb-2">Page introuvable</h1>
      <p className="text-body-secondary mb-4">Ce service ou cette instance n&apos;existe pas ou n&apos;est plus disponible.</p>
      <div className="d-flex gap-2">
        <Link href="/catalogue" className="btn btn-primary">
          Voir le catalogue
        </Link>
        <Link href="/instances" className="btn btn-outline-secondary">
          Voir les instances
        </Link>
      </div>
    </main>
  );
}
