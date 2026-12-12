import { notFound } from "next/navigation";
import { getPublicService, getPublicServiceInstances } from "@/lib/publicApi";
import ServiceDetailView from "../../_components/ServiceDetailView";

export default async function ServiceDetailPage({ params }: PageProps<"/services/[id]">) {
  const { id } = await params;
  const service = await getPublicService(id);

  if (!service) {
    notFound();
  }

  let instances: Awaited<ReturnType<typeof getPublicServiceInstances>> = [];
  let loadError = false;

  try {
    instances = await getPublicServiceInstances(id);
  } catch {
    loadError = true;
  }

  return <ServiceDetailView service={service} instances={instances} loadError={loadError} />;
}
