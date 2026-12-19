import { getPublicUnivers, type PublicUnivers } from "@/lib/publicApi";
import UniversHome from "./_components/UniversHome";

export default async function Home() {
  let univers: PublicUnivers[] = [];
  let loadError = false;

  try {
    univers = await getPublicUnivers();
  } catch {
    loadError = true;
  }

  return <UniversHome univers={univers} loadError={loadError} />;
}
