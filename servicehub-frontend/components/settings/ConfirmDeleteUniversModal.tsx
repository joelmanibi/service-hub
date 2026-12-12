"use client";

import { useState } from "react";
import ModalShell from "@/components/users/ModalShell";
import type { Univers } from "@/services/univers.service";
import { getApiErrorMessage } from "@/lib/apiError";

type ConfirmDeleteUniversModalProps = {
  univers: Univers;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

/**
 * Modale de confirmation de suppression d'un univers (soft delete côté
 * backend — `Univers` est `paranoid` ; refusée tant que des services y
 * sont rattachés, l'erreur API est alors affichée ici). `onConfirm` doit
 * résoudre en cas de succès (le parent ferme la modale) ou rejeter en
 * cas d'échec API (affiché ici, modale conservée ouverte).
 */
export default function ConfirmDeleteUniversModal({
  univers,
  onClose,
  onConfirm,
}: ConfirmDeleteUniversModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const titleId = "confirm-delete-univers-modal-title";

  const handleConfirm = async () => {
    setIsSubmitting(true);
    setFormError(null);

    try {
      await onConfirm();
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalShell
      titleId={titleId}
      title="Supprimer l'univers"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="button" className="btn btn-danger" disabled={isSubmitting} onClick={handleConfirm}>
            {isSubmitting && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
            Supprimer
          </button>
        </>
      }
    >
      {formError && (
        <div className="alert alert-danger" role="alert">
          {formError}
        </div>
      )}

      <p className="mb-0">
        Supprimer {univers.name} ? Il ne sera plus disponible dans les listes et sélections.
      </p>
    </ModalShell>
  );
}
