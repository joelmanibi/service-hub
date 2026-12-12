import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import SessionProvider from "./_components/SessionProvider";
import Header from "./_components/Header";
import Footer from "./_components/Footer";
import { THEME_INIT_SCRIPT } from "./_components/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "ServiceHub — Catalogue des services GOS",
  description: "Découvrez l'ensemble des services exploités par le GOS",
};

// En-tête et pied de page communs à toutes les pages ; chaque page ne
// rend que son contenu (<main>).
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getSession();

  return (
    // data-bs-theme : thème clair par défaut côté serveur, corrigé avant
    // l'affichage par le script inline (choix mémorisé ou thème système).
    <html lang="fr" data-bs-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="d-flex flex-column min-vh-100">
        <SessionProvider user={session?.user ?? null}>
          <Header />
          <div className="d-flex flex-column flex-fill">{children}</div>
          <Footer />
        </SessionProvider>
      </body>
    </html>
  );
}
