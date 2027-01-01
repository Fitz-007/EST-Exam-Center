'use server';

import { createClient, createServiceClient } from '@/lib/supabase/server';
import { isAdmin } from '@/lib/supabase/config';
import { headers } from 'next/headers';

type ActionResult = { error?: string; message?: string };

async function requireAdmin(): Promise<{ userId: string; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { userId: '', error: 'Non authentifié' };
  if (!(await isAdmin(user.email))) return { userId: '', error: 'Non autorisé' };
  return { userId: user.id };
}

async function auditLog(adminId: string, action: string, targetType: string, targetId: string, reason: string, details: Record<string, unknown> = {}) {
  const service = await createServiceClient();
  const h = await headers();
  await service.from('audit_logs').insert({
    admin_id: adminId,
    action,
    target_type: targetType,
    target_id: targetId,
    reason,
    metadata: details as unknown as import('@/lib/database.types').Json,
    ip: h.get('x-forwarded-for') ?? h.get('x-real-ip'),
    user_agent: h.get('user-agent'),
  });
}

export async function adminDisableStudent(studentId: string, reason: string): Promise<ActionResult> {
  const { userId, error } = await requireAdmin();
  if (error) return { error };
  if (!reason.trim()) return { error: 'Une raison est requise.' };

  const service = await createServiceClient();

  const { data: student } = await service.from('profiles').select('is_active, email').eq('id', studentId).single();
  if (!student) return { error: 'Étudiant introuvable.' };

  const newStatus = student.is_active === false ? true : false;

  const { error: updateError } = await service.from('profiles').update({ is_active: newStatus }).eq('id', studentId);
  if (updateError) return { error: updateError.message };

  await auditLog(userId, newStatus ? 'enable_student' : 'disable_student', 'profile', studentId, reason, { email: student.email });

  return { message: newStatus ? 'Compte réactivé.' : 'Compte désactivé.' };
}

export async function adminResetPassword(studentId: string, reason: string): Promise<ActionResult> {
  const { userId, error } = await requireAdmin();
  if (error) return { error };
  if (!reason.trim()) return { error: 'Une raison est requise.' };

  const service = await createServiceClient();
  const { data: student } = await service.from('profiles').select('email').eq('id', studentId).single();
  if (!student?.email) return { error: 'Email introuvable.' };

  // Send password reset via Supabase Auth (admin never sees/sets the password)
  const { error: resetError } = await service.auth.admin.generateLink({
    type: 'recovery',
    email: student.email,
    options: { redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/confirm?type=recovery&next=/update-password` },
  });
  if (resetError) return { error: resetError.message };

  await auditLog(userId, 'reset_password', 'profile', studentId, reason, { email: student.email });

  return { message: 'Email de réinitialisation envoyé.' };
}

export async function adminResetProgress(studentId: string, reason: string): Promise<ActionResult> {
  const { userId, error } = await requireAdmin();
  if (error) return { error };
  if (!reason.trim()) return { error: 'Une raison est requise.' };

  const service = await createServiceClient();

  // Delete attempt answers first (FK constraint)
  const { data: attempts } = await service.from('attempts').select('id').eq('profile_id', studentId);
  if (attempts?.length) {
    const attemptIds = attempts.map(a => a.id);
    await service.from('attempt_answers').delete().in('attempt_id', attemptIds);
  }

  await service.from('attempts').delete().eq('profile_id', studentId);
  await service.from('daily_activity').delete().eq('profile_id', studentId);
  await service.from('student_achievements').delete().eq('profile_id', studentId);
  await service.from('profiles').update({ xp: 0, current_streak: 0 }).eq('id', studentId);

  await auditLog(userId, 'reset_progress', 'profile', studentId, reason);

  return { message: 'Progression réinitialisée.' };
}

export async function adminUpdateStudent(studentId: string, updates: { first_name?: string; last_name?: string; year?: number; filiere?: string }, reason: string): Promise<ActionResult> {
  const { userId, error } = await requireAdmin();
  if (error) return { error };
  if (!reason.trim()) return { error: 'Une raison est requise.' };

  const service = await createServiceClient();

  const updateData: Partial<import('@/lib/database.types').Database['public']['Tables']['profiles']['Update']> = {};
  if (updates.first_name) updateData.first_name = updates.first_name;
  if (updates.last_name) updateData.last_name = updates.last_name;
  if (updates.year) {
    updateData.year = updates.year;
    updateData.filiere = updates.year === 1 ? 'GI' : 'GIIA2';
  }
  if (updates.first_name || updates.last_name) {
    updateData.full_name = `${updates.first_name ?? ''} ${updates.last_name ?? ''}`.trim();
  }

  const { error: updateError } = await service.from('profiles').update(updateData as import('@/lib/database.types').Database['public']['Tables']['profiles']['Update']).eq('id', studentId);
  if (updateError) return { error: updateError.message };

  await auditLog(userId, 'update_student', 'profile', studentId, reason, updates);

  return { message: 'Profil mis à jour.' };
}

export async function adminDeleteStudent(studentId: string, reason: string, confirmEmail: string): Promise<ActionResult> {
  const { userId, error } = await requireAdmin();
  if (error) return { error };
  if (!reason.trim()) return { error: 'Une raison est requise.' };

  const service = await createServiceClient();
  const { data: student } = await service.from('profiles').select('email').eq('id', studentId).single();
  if (!student) return { error: 'Étudiant introuvable.' };
  if (student.email !== confirmEmail) return { error: 'L\'email de confirmation ne correspond pas.' };

  // Soft delete first
  await service.from('profiles').update({ is_active: false }).eq('id', studentId);

  // Delete attempt data
  const { data: attempts } = await service.from('attempts').select('id').eq('profile_id', studentId);
  if (attempts?.length) {
    const attemptIds = attempts.map(a => a.id);
    await service.from('attempt_answers').delete().in('attempt_id', attemptIds);
  }
  await service.from('attempts').delete().eq('profile_id', studentId);
  await service.from('daily_activity').delete().eq('profile_id', studentId);
  await service.from('student_achievements').delete().eq('profile_id', studentId);

  // Delete auth user
  await service.auth.admin.deleteUser(studentId);

  await auditLog(userId, 'delete_student', 'profile', studentId, reason, { email: student.email });

  return { message: 'Étudiant supprimé.' };
}

export async function adminBroadcastEmail(subject: string, message: string, audience: 'all' | '1' | '2' | string): Promise<ActionResult> {
  const { userId, error } = await requireAdmin();
  if (error) return { error };
  if (!subject.trim() || !message.trim()) return { error: 'Sujet et message sont requis.' };

  const service = await createServiceClient();

  // Get recipients
  let query = service.from('profiles').select('id, email, first_name').eq('role', 'student').eq('is_active', true);
  if (audience === '1') query = query.eq('year', 1);
  else if (audience === '2') query = query.eq('year', 2);
  else if (audience !== 'all') query = query.eq('id', audience);

  const { data: recipients } = await query;
  if (!recipients?.length) return { error: 'Aucun destinataire trouvé.' };

  // Send via Resend
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL ?? 'noreply@example.com';
  const fromName = process.env.RESEND_FROM_NAME ?? 'Centre d\'examens EST Safi';

  if (!resendKey) return { error: 'Clé API Resend non configurée.' };

  let sent = 0;
  let failed = 0;

  for (const recipient of recipients) {
    if (!recipient.email) { failed++; continue; }
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: `${fromName} <${fromEmail}>`,
          to: [recipient.email],
          subject,
          html: `
            <div style="font-family: 'Nunito', system-ui, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px;">
              <div style="text-align: center; margin-bottom: 24px;">
                <h2 style="color: #58cc02; font-size: 22px; margin: 0;">Centre d'examens EST Safi</h2>
              </div>
              <p>Bonjour ${recipient.first_name ?? 'Étudiant'},</p>
              <div style="margin: 16px 0; line-height: 1.6;">${message.replace(/\n/g, '<br/>')}</div>
              <hr style="border: none; border-top: 2px solid #e5e5e5; margin: 24px 0;" />
              <p style="font-size: 12px; color: #777;">
                Centre d'examens EST Safi · Cet email a été envoyé par un administrateur.
              </p>
            </div>
          `,
        }),
      });
      const data = await res.json();

      await service.from('email_logs').insert({
        recipient_email: recipient.email,
        subject,
        status: res.ok ? 'sent' : 'failed',
        resend_id: data.id ?? null,
        error: !res.ok ? JSON.stringify(data) : null,
      });

      if (res.ok) sent++; else failed++;
    } catch {
      failed++;
    }
  }

  await auditLog(userId, 'broadcast_email', 'email', '', `Broadcast to ${audience}`, { subject, sent, failed, total: recipients.length });

  return { message: `${sent} email(s) envoyé(s) sur ${recipients.length}.${failed ? ` ${failed} en erreur.` : ''}` };
}

export async function adminBroadcastReload(message: string, seconds: number): Promise<ActionResult> {
  const { userId, error } = await requireAdmin();
  if (error) return { error };

  const secs = Math.min(120, Math.max(5, Math.round(seconds) || 20));
  const text = message.trim() || 'Le site a été mis à jour. La page va se recharger automatiquement.';

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { error: 'Configuration Supabase manquante.' };

  try {
    const res = await fetch(`${url}/realtime/v1/api/broadcast`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ topic: 'site-control', event: 'force-reload', payload: { message: text, seconds: secs, at: Date.now() } }] }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      await auditLog(userId, 'force_reload', 'broadcast', '', 'Rechargement forcé (échec)', { status: res.status, body: body.slice(0, 200), seconds: secs });
      return { error: `Échec de la diffusion (HTTP ${res.status}).` };
    }
  } catch {
    return { error: 'Impossible de contacter le service temps réel.' };
  }

  await auditLog(userId, 'force_reload', 'broadcast', '', 'Rechargement forcé', { seconds: secs, message: text });
  return { message: `Diffusion envoyée : les étudiants connectés rechargeront dans ${secs} s.` };
}

export async function adminPublishExam(examId: string, published: boolean): Promise<ActionResult> {
  const { userId, error } = await requireAdmin();
  if (error) return { error };

  const service = await createServiceClient();
  const { error: updateError } = await service.from('exams').update({ published }).eq('id', examId);
  if (updateError) return { error: updateError.message };

  await auditLog(userId, published ? 'publish_exam' : 'unpublish_exam', 'exam', examId, published ? 'Publication' : 'Dépublication');

  return { message: published ? 'Examen publié.' : 'Examen dépublié.' };
}
