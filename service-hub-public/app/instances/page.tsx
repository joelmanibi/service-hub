import type { Metadata } from "next";
import { getPublicInstances, getPublicServices } from "@/lib/publicApi";
import InstanceListView from "../_components/InstanceListView";

export const metadata: Metadata = {
  title: "Instances — ServiceHub",
};

export default async function InstancesPage() {
  let instances: Awaited<ReturnType<typeof getPublicInstances>> = [];
  let services: Awaited<ReturnType<typeof getPublicServices>> = [];
  let loadError = false;

  try {
    [instances, services] = await Promise.all([getPublicInstances(), getPublicServices()]);
  } catch {
    loadError = true;
  }

  return <InstanceListView instances={instances} services={services} loadError={loadError} />;
}
