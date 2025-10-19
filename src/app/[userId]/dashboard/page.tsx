import { createClient } from '@/services/supabase/server';
import { redirect } from 'next/navigation';
import { getUserFlowersLimited } from '@/services/actions/flowerActions';
import DashboardClient from './DashboardClient';

interface DashboardStats {
  totalPlants: number;
  healthyPlants: number;
  needsAttention: number;
  totalSpecies: number;
}

export default async function DashboardPage({ params }: { params: { userId: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/auth');
  }

  const { userId } = params;
  if (user.id !== userId) {
    redirect('/auth');
  }

  const flowers = await getUserFlowersLimited(user.id, 2);
  const allFlowers = await getUserFlowersLimited(user.id, 100);

  const healthyCount = allFlowers.filter((f) => f.health_status === 'healthy').length;
  const needsAttentionCount = allFlowers.filter((f) => f.health_status === 'needs_attention').length;
  const uniqueSpecies = new Set(allFlowers.map((f) => f.name)).size;

  const stats: DashboardStats = {
    totalPlants: allFlowers.length,
    healthyPlants: healthyCount,
    needsAttention: needsAttentionCount,
    totalSpecies: uniqueSpecies,
  };

  return (
    <DashboardClient user={{ id: user.id, user_metadata: user.user_metadata as any }} flowers={flowers} stats={stats} />
  );
}
