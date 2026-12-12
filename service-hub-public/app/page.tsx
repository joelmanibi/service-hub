import { getPublicInstances, getPublicServices } from "@/lib/publicApi";
import OverviewView from "./_components/OverviewView";

export default async function Home() {
  let services: Awaited<ReturnType<typeof getPublicServices>> = [];
  let instances: Awaited<ReturnType<typeof getPublicInstances>> = [];
  let loadError = false;

  try {
    [services, instances] = await Promise.all([getPublicServices(), getPublicInstances()]);
  } catch {
    loadError = true;
  }

  return <OverviewView services={services} instances={instances} loadError={loadError} />;
}
