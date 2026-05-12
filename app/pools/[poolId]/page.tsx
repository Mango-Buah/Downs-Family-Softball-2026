import { PoolClient } from "@/app/pools/[poolId]/PoolClient";

export default async function PoolPage({ params }: { params: Promise<{ poolId: string }> }) {
  const { poolId } = await params;
  return <PoolClient poolId={poolId} />;
}
