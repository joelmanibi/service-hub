"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "./SessionProvider";

export type ExportFilter = { label: string; values: string[] };

type ExportFormat = "xlsx" | "pdf";

type ExportInstancesButtonProps = {
  // Instances actuellement affichées (après recherche et filtres).
  instanceIds: number[];
  search: string;
  filters: ExportFilter[];
};

function filenameFrom(disposition: string | null, fallback: string): string {
  const match = disposition?.match(/filename="?([^"]+)"?/i);
  return match?.[1] ?? fallback;
}

/**
 * Export Excel/PDF des instances affichées, avec leurs composants et
 * serveurs (IP) : réservé aux utilisateurs connectés — un visiteur anonyme
 * voit un bouton qui ouvre la fenêtre de connexion. Le fichier est généré
 * par le backend via la route serveur /api/export/instances, qui porte le
 * jeton de session.
 */
export default function ExportInstancesButton({ instanceIds, search, filters }: ExportInstancesButtonProps) {
  const { user, openLogin } = useSession();
  const router = useRouter();
  const [pendingFormat, setPendingFormat] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <button
        type="button"
        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-2"
        onClick={openLogin}
        title="Connectez-vous pour exporter les instances avec leurs composants et adresses IP"
      >
        <i className="bi bi-lock" aria-hidden="true" />
        Exporter
      </button>
    );
  }

  const runExport = async (format: ExportFormat) => {
    setPendingFormat(format);
    setError(null);
    try {
      const response = await fetch("/api/export/instances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, instanceIds, search, filters }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        if (response.status === 401) {
          setError("Votre session a expiré : reconnectez-vous pour exporter.");
          router.refresh();
          openLogin();
          return;
        }
        setError(body?.message ?? "L'export a échoué.");
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filenameFrom(response.headers.get("Content-Disposition"), `instances.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("Export momentanément indisponible.");
    } finally {
      setPendingFormat(null);
    }
  };

  const disabled = instanceIds.length === 0 || pendingFormat !== null;

  return (
    <div className="d-flex flex-column align-items-sm-end gap-1">
      <div className="btn-group btn-group-sm" role="group" aria-label="Exporter les instances affichées">
        <span className="btn btn-outline-secondary disabled d-inline-flex align-items-center gap-2" aria-hidden="true">
          <i className="bi bi-download" />
          Exporter
        </span>
        {(["xlsx", "pdf"] as const).map((format) => (
          <button
            key={format}
            type="button"
            className="btn btn-outline-secondary d-inline-flex align-items-center gap-1"
            disabled={disabled}
            onClick={() => runExport(format)}
            title={`Exporter les ${instanceIds.length} instance(s) affichée(s) avec leurs composants et serveurs`}
          >
            {pendingFormat === format ? (
              <span className="spinner-border spinner-border-sm" aria-hidden="true" />
            ) : (
              <i className={`bi ${format === "xlsx" ? "bi-file-earmark-excel" : "bi-file-earmark-pdf"}`} aria-hidden="true" />
            )}
            {format === "xlsx" ? "Excel" : "PDF"}
          </button>
        ))}
      </div>
      {error && (
        <span className="small text-danger" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
