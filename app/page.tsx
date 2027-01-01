import { createClient, createServiceClient } from '@/lib/supabase/server';
import { isConfigured, getAdminEmails } from '@/lib/supabase/config';
import { redirect } from 'next/navigation';
import exams from '../data/exams.json';
import type { Exam } from '../lib/model';
import Center from './center';

export default async function Page() {
  if (!isConfigured()) redirect('/setup');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile || !profile.year) redirect('/complete-profile');

  // Auto-fix: promote admin emails that are still marked as student
  if (profile.role !== 'admin' && getAdminEmails().includes((user.email ?? '').toLowerCase())) {
    const service = await createServiceClient();
    await service.from('profiles').update({ role: 'admin' }).eq('id', user.id);
    profile.role = 'admin';
  }

  // Check if student is active
  if (profile.role === 'disabled' || profile.role === 'suspended') {
    redirect('/login?error=account_disabled');
  }

  const serverProfile = {
    firstName: profile.first_name ?? '',
    lastName: profile.last_name ?? '',
    year: String(profile.year) as '1' | '2',
    cohortStart: profile.cohort_start,
    promotedAt: profile.promoted_at,
  };

  // Load attempts from Supabase
  const { data: attempts } = await supabase
    .from('attempts')
    .select('id, exam_id, mode, position, elapsed_seconds, started_at, submitted_at')
    .eq('profile_id', user.id);

  const attemptIds = (attempts ?? []).map(a => a.id);
  const { data: allAnswers } = attemptIds.length
    ? await supabase.from('attempt_answers').select('attempt_id, question_id, value, flagged').in('attempt_id', attemptIds)
    : { data: [] as { attempt_id: string; question_id: string; value: import('@/lib/database.types').Json | null; flagged: boolean }[] };

  const answersByAttempt = new Map<string, typeof allAnswers>();
  for (const ans of allAnswers ?? []) {
    const list = answersByAttempt.get(ans.attempt_id) ?? [];
    list.push(ans);
    answersByAttempt.set(ans.attempt_id, list);
  }

  const { data: dailyActivity } = await supabase
    .from('daily_activity')
    .select('activity_date')
    .eq('profile_id', user.id);

  const clientAttempts = (attempts ?? []).map(a => {
    const answers = answersByAttempt.get(a.id) ?? [];
    return {
      id: a.id,
      examId: a.exam_id,
      mode: a.mode as 'practice' | 'exam',
      answers: Object.fromEntries(
        answers.map(ans => [parseInt(ans.question_id.split('-').pop() ?? '0'), ans.value])
      ) as Record<number, import('@/lib/model').Value>,
      checked: [] as number[],
      flags: answers.filter(ans => ans.flagged).map(ans => parseInt(ans.question_id.split('-').pop() ?? '0')),
      position: a.position,
      elapsed: a.elapsed_seconds,
      started: a.started_at,
      submitted: a.submitted_at ?? undefined,
    };
  });

  const days = (dailyActivity ?? []).map(d => d.activity_date);

  return (
    <Center
      exams={exams as Exam[]}
      serverProfile={serverProfile}
      serverAttempts={clientAttempts}
      serverDays={days}
      userId={user.id}
      isAdmin={profile.role === 'admin'}
    />
  );
}
