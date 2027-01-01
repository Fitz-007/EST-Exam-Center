import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

// Toujours dynamique : jamais mis en cache, pour que le dernier signal soit vu immédiatement.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const noStore = { 'Cache-Control': 'no-store, max-age=0' };

// Renvoie le dernier signal « rechargement forcé » (stocké dans audit_logs par un administrateur).
// Les pages des étudiants l'interrogent périodiquement. Ne contient aucune donnée sensible :
// seulement le message de l'admin, la durée et l'horodatage.
export async function GET() {
  // Identifiant du déploiement actuellement en ligne : sert à détecter une nouvelle version côté client.
  const build = process.env.NEXT_PUBLIC_BUILD_ID || '';
  try {
    const service = await createServiceClient();
    const { data } = await service
      .from('audit_logs')
      .select('metadata, created_at')
      .eq('action', 'force_reload')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!data?.created_at) return NextResponse.json({ fired: false, build }, { headers: noStore });

    const meta = (data.metadata ?? {}) as { seconds?: number; message?: string };
    const seconds = Math.min(120, Math.max(1, Math.round(Number(meta.seconds)) || 20));
    const elapsed = Math.floor((Date.now() - new Date(data.created_at).getTime()) / 1000);
    const remaining = Math.max(0, seconds - elapsed);

    return NextResponse.json({
      fired: true,
      id: data.created_at,
      message: meta.message || 'Le site a été mis à jour.',
      seconds,
      remaining,
      build,
    }, { headers: noStore });
  } catch {
    return NextResponse.json({ fired: false, build }, { headers: noStore });
  }
}
