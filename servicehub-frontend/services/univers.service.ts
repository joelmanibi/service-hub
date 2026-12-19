import apiClient from "@/lib/axios";

/**
 * Service Univers (référentiel `Univers`, module settings côté backend —
 * GET/POST/PUT sous /settings/univers, ADMIN/VALIDATOR ; DELETE réservé
 * ADMIN). Un univers regroupe un ou plusieurs services ; un service
 * appartient à un seul univers. Nom, description, description courte
 * et offres (affichées sur la page d'accueil du site public), pas de
 * `code`. Soft delete, refusé par le backend tant que des services y
 * sont rattachés.
 */

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface Univers {
  id: number;
  name: string;
  description: string | null;
  // Description courte (français) et offres affichées sur la page
  // d'accueil du site public.
  summary: string | null;
  offers: string[];
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UniversPayload {
  name: string;
  description?: string;
  summary?: string;
  offers?: string[];
}

export interface ListUniversParams {
  page?: number;
  limit?: number;
  search?: string;
}

// GET /settings/univers
export async function listUnivers(params: ListUniversParams = {}): Promise<PaginatedResult<Univers>> {
  const { data } = await apiClient.get<ApiEnvelope<PaginatedResult<Univers>>>("/settings/univers", { params });
  return data.data;
}

// POST /settings/univers
export async function createUnivers(payload: UniversPayload): Promise<Univers> {
  const { data } = await apiClient.post<ApiEnvelope<Univers>>("/settings/univers", payload);
  return data.data;
}

// PUT /settings/univers/:id
export async function updateUnivers(id: number, payload: UniversPayload): Promise<Univers> {
  const { data } = await apiClient.put<ApiEnvelope<Univers>>(`/settings/univers/${id}`, payload);
  return data.data;
}

// DELETE /settings/univers/:id
export async function deleteUnivers(id: number): Promise<void> {
  await apiClient.delete(`/settings/univers/${id}`);
}
