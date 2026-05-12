import { AdminClient } from "@/app/pools/[poolId]/admin/AdminClient";

export default async function AdminPage({ params }: { params: Promise<{ poolId: string }> }) {
  const { poolId } = await params;
  return <AdminClient poolId={poolId} />;
}
