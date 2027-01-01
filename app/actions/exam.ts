'use server';

import { createClient } from '@/lib/supabase/server';
import type { Attempt, Value } from '@/lib/model';

export async function saveAttempt(attempt: Attempt) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Non authentifié' };

  const { error } = await supabase.from('attempts').upsert({
    id: attempt.id,
    profile_id: user.id,
    exam_id: attempt.examId,
    mode: attempt.mode,
    position: attempt.position,
    elapsed_seconds: attempt.elapsed,
    started_at: attempt.started,
    submitted_at: attempt.submitted ?? null,
  }, { onConflict: 'id' });

  if (error) return { error: error.message };

  // Save answers
  const answers = Object.entries(attempt.answers).map(([qId, value]) => ({
    attempt_id: attempt.id,
    question_id: `${attempt.examId}-${qId}`,
    value: value as import('@/lib/database.types').Json,
    flagged: attempt.flags.includes(parseInt(qId)),
  }));

  if (answers.length) {
    await supabase.from('attempt_answers').upsert(answers as typeof answers, {
      onConflict: 'attempt_id,question_id',
    });
  }

  return { ok: true };
}

export async function submitAttempt(attempt: Attempt, earnedPoints: number, possiblePoints: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Non authentifié' };

  const { error } = await supabase.from('attempts').update({
    submitted_at: attempt.submitted,
    earned_points: earnedPoints,
    possible_points: possiblePoints,
    position: attempt.position,
    elapsed_seconds: attempt.elapsed,
  }).eq('id', attempt.id).eq('profile_id', user.id);

  if (error) return { error: error.message };

  // Record daily activity
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date());
  await supabase.from('daily_activity').upsert({
    profile_id: user.id,
    activity_date: today,
  }, { onConflict: 'profile_id,activity_date' });

  return { ok: true };
}

export async function recordActivity() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date());
  await supabase.from('daily_activity').upsert({
    profile_id: user.id,
    activity_date: today,
  }, { onConflict: 'profile_id,activity_date' });
}
