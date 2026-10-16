import { API_SERVER_URL } from "@/lib/publicApi";
import { getSession } from "@/lib/session";

/**
 * Export Excel/PDF des instances affichées par le catalogue (composants et
 * serveurs/IP compris) — réservé aux utilisateurs connectés. Le navigateur
 * n'a jamais accès au jeton de session (cookie httpOnly) : cette route le
 * lit côté serveur et relaie la demande au backend
 * (POST /public/instances/export, protégé par authGuard), puis renvoie le
 * fichier tel quel.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return Response.json({ message: "Votre session a expiré : reconnectez-vous." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Requête d'export invalide." }, { status: 400 });
  }

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${API_SERVER_URL}/public/instances/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.accessToken}` },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return Response.json({ message: "Export momentanément indisponible." }, { status: 502 });
  }

  if (!backendResponse.ok) {
    const error = (await backendResponse.json().catch(() => null)) as { message?: string } | null;
    return Response.json(
      { message: error?.message ?? "L'export a échoué." },
      { status: backendResponse.status === 401 ? 401 : backendResponse.status }
    );
  }

  return new Response(backendResponse.body, {
    status: 200,
    headers: {
      "Content-Type": backendResponse.headers.get("Content-Type") ?? "application/octet-stream",
      "Content-Disposition": backendResponse.headers.get("Content-Disposition") ?? "attachment",
      "Cache-Control": "no-store",
    },
  });
}
