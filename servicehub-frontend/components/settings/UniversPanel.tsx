"use client";

import { useEffect, useState } from "react";
import UniversTable from "./UniversTable";
import UniversFormModal, { splitOffers, type UniversFormValues } from "./UniversFormModal";
import ConfirmDeleteUniversModal from "./ConfirmDeleteUniversModal";
import Pagination from "@/components/common/Pagination";
import { listUnivers, createUnivers, updateUnivers, deleteUnivers, type Univers } from "@/services/univers.service";
import { getApiErrorMessage } from "@/lib/apiError";

const PAGE_SIZE = 10;

type ModalState =
  | { type: "create" }
  | { type: "edit"; univers: Univers }
  | { type: "delete"; univers: Univers };

/**
 * Panneau "Univers" de l'onglet Paramètres : charge la liste (paginée
 * côté serveur) au montage et gère les 3 actions CRUD (créer, modifier,
 * supprimer) contre l'API réelle (services/univers.service.ts). Même
 * logique que ServiceTypesPanel, sans champ `code`.
 */
export default function UniversPanel() {
  const [universList, setUniversList] = useState<Univers[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const result = await listUnivers({ page, limit: PAGE_SIZE });
      setUniversList(result.items);
      setTotalPages(result.totalPages);
    } catch (error) {
      setLoadError(getApiErrorMessage(error, "Impossible de charger la liste des univers."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const showNotice = (message: string) => {
    setNotice(message);
    setTimeout(() => setNotice(null), 4000);
  };

  const closeModal = () => setModal(null);

  const handleCreate = async (values: UniversFormValues) => {
    const created = await createUnivers({
      name: values.name,
      description: values.description || undefined,
      summary: values.summary ?? "",
      offers: splitOffers(values.offers),
    });

    closeModal();
    showNotice(`Univers ${created.name} créé.`);
    await loadData();
  };

  const handleEdit = async (values: UniversFormValues, univers: Univers) => {
    const updated = await updateUnivers(univers.id, {
      name: values.name,
      description: values.description || undefined,
      summary: values.summary ?? "",
      offers: splitOffers(values.offers),
    });

    closeModal();
    showNotice(`Univers ${updated.name} mis à jour.`);
    await loadData();
  };

  const handleDelete = async (univers: Univers) => {
    await deleteUnivers(univers.id);
    closeModal();
    showNotice(`Univers ${univers.name} supprimé.`);
    await loadData();
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <p className="text-body-secondary mb-0">Regroupement des services du catalogue : chaque service appartient à un seul univers.</p>
        <button type="button" className="btn btn-primary" onClick={() => setModal({ type: "create" })}>
          <i className="bi bi-plus-lg me-2" aria-hidden="true" />
          Nouvel univers
        </button>
      </div>

      {notice && (
        <div className="alert alert-success alert-dismissible" role="status">
          {notice}
          <button type="button" className="btn-close" aria-label="Fermer" onClick={() => setNotice(null)} />
        </div>
      )}

      {loadError && (
        <div className="alert alert-danger d-flex align-items-center justify-content-between" role="alert">
          <span>{loadError}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={loadData}>
            Réessayer
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="d-flex justify-content-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Chargement...</span>
          </div>
        </div>
      ) : (
        <>
          <UniversTable
            universList={universList}
            onEdit={(univers) => setModal({ type: "edit", univers })}
            onDelete={(univers) => setModal({ type: "delete", univers })}
          />
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      {modal?.type === "create" && (
        <UniversFormModal mode="create" onClose={closeModal} onSubmit={handleCreate} />
      )}

      {modal?.type === "edit" && (
        <UniversFormModal
          mode="edit"
          univers={modal.univers}
          onClose={closeModal}
          onSubmit={(values) => handleEdit(values, modal.univers)}
        />
      )}

      {modal?.type === "delete" && (
        <ConfirmDeleteUniversModal
          univers={modal.univers}
          onClose={closeModal}
          onConfirm={() => handleDelete(modal.univers)}
        />
      )}
    </div>
  );
}
