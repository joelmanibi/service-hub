"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import ModalShell from "@/components/users/ModalShell";
import type { Univers } from "@/services/univers.service";
import { getApiErrorMessage } from "@/lib/apiError";

// Aligné sur les validators Joi du backend
// (modules/settings/validator.js — createUniversSchema/updateUniversSchema).
// Les offres sont saisies une par ligne et envoyées en tableau.
const universFormSchema = z.object({
  name: z.string().trim().min(1, "Le nom est requis.").max(150),
  description: z.string().trim().max(255).optional().or(z.literal("")),
  summary: z.string().trim().max(255).optional().or(z.literal("")),
  offers: z
    .string()
    .refine((value) => splitOffers(value).length <= 50, "50 offres au maximum.")
    .refine((value) => splitOffers(value).every((offer) => offer.length <= 150), "150 caractères au maximum par offre."),
});

export function splitOffers(value: string | undefined): string[] {
  return (value ?? "")
    .split("\n")
    .map((offer) => offer.trim())
    .filter((offer) => offer !== "");
}

export type UniversFormValues = z.infer<typeof universFormSchema>;

type UniversFormModalProps = {
  mode: "create" | "edit";
  univers?: Univers;
  onClose: () => void;
  onSubmit: (values: UniversFormValues) => Promise<void>;
};

/**
 * Modale de création/modification d'un univers (Bootstrap Modal
 * + Bootstrap Form). `onSubmit` doit résoudre en cas de succès (le
 * parent ferme la modale) ou rejeter en cas d'échec API (affiché ici,
 * modale conservée ouverte).
 */
export default function UniversFormModal({ mode, univers, onClose, onSubmit }: UniversFormModalProps) {
  const titleId = "univers-form-modal-title";
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<UniversFormValues>({
    resolver: zodResolver(universFormSchema),
    defaultValues: {
      name: univers?.name ?? "",
      description: univers?.description ?? "",
      summary: univers?.summary ?? "",
      offers: (univers?.offers ?? []).join("\n"),
    },
    mode: "onChange",
  });

  useEffect(() => {
    setFocus("name");
  }, [setFocus]);

  const formId = "univers-form";

  return (
    <ModalShell
      titleId={titleId}
      title={mode === "create" ? "Créer un univers" : "Modifier l'univers"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
            {mode === "create" ? "Créer" : "Enregistrer"}
          </button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit(async (values) => {
          setFormError(null);
          try {
            await onSubmit(values);
          } catch (error) {
            setFormError(getApiErrorMessage(error));
          }
        })}
      >
        {formError && (
          <div className="alert alert-danger" role="alert">
            {formError}
          </div>
        )}

        <div className="row g-3">
          <div className="col-12">
            <label htmlFor="name" className="form-label">
              Nom
            </label>
            <input
              id="name"
              type="text"
              className={`form-control${errors.name ? " is-invalid" : ""}`}
              aria-invalid={errors.name ? "true" : "false"}
              {...register("name")}
            />
            {errors.name && (
              <div className="invalid-feedback" role="alert">
                {errors.name.message}
              </div>
            )}
          </div>

          <div className="col-12">
            <label htmlFor="description" className="form-label">
              Description <span className="text-body-secondary">(optionnel)</span>
            </label>
            <textarea
              id="description"
              className={`form-control${errors.description ? " is-invalid" : ""}`}
              aria-invalid={errors.description ? "true" : "false"}
              rows={2}
              {...register("description")}
            />
            {errors.description && (
              <div className="invalid-feedback" role="alert">
                {errors.description.message}
              </div>
            )}
          </div>

          <div className="col-12">
            <label htmlFor="summary" className="form-label">
              Description courte <span className="text-body-secondary">(page d&apos;accueil du site public)</span>
            </label>
            <textarea
              id="summary"
              className={`form-control${errors.summary ? " is-invalid" : ""}`}
              aria-invalid={errors.summary ? "true" : "false"}
              rows={2}
              {...register("summary")}
            />
            {errors.summary && (
              <div className="invalid-feedback" role="alert">
                {errors.summary.message}
              </div>
            )}
          </div>

          <div className="col-12">
            <label htmlFor="offers" className="form-label">
              Offres <span className="text-body-secondary">(une par ligne)</span>
            </label>
            <textarea
              id="offers"
              className={`form-control${errors.offers ? " is-invalid" : ""}`}
              aria-invalid={errors.offers ? "true" : "false"}
              aria-describedby="offers-help"
              rows={6}
              {...register("offers")}
            />
            <div id="offers-help" className="form-text">
              Affichées sous forme d&apos;étiquettes sur la page d&apos;accueil, dans cet ordre.
            </div>
            {errors.offers && (
              <div className="invalid-feedback" role="alert">
                {errors.offers.message}
              </div>
            )}
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
