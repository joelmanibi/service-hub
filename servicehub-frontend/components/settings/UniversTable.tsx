import type { Univers } from "@/services/univers.service";

type UniversTableProps = {
  universList: Univers[];
  onEdit: (univers: Univers) => void;
  onDelete: (univers: Univers) => void;
};

/**
 * Table Bootstrap des univers (nom + description, pas de code).
 */
export default function UniversTable({ universList, onEdit, onDelete }: UniversTableProps) {
  return (
    <div className="card border-0 shadow-sm">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Nom</th>
              <th scope="col" className="d-none d-md-table-cell">
                Description
              </th>
              <th scope="col" className="text-end">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {universList.map((univers) => (
              <tr key={univers.id}>
                <td className="fw-semibold">{univers.name}</td>
                <td className="d-none d-md-table-cell">{univers.description ?? "—"}</td>
                <td className="text-end">
                  <div className="d-inline-flex gap-1">
                    <button
                      type="button"
                      className="btn btn-icon btn-sm"
                      aria-label={`Modifier ${univers.name}`}
                      onClick={() => onEdit(univers)}
                    >
                      <i className="bi bi-pencil" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon btn-sm text-danger"
                      aria-label={`Supprimer ${univers.name}`}
                      onClick={() => onDelete(univers)}
                    >
                      <i className="bi bi-trash" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {universList.length === 0 && (
              <tr>
                <td colSpan={3} className="text-center text-body-secondary py-4">
                  Aucun univers.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
