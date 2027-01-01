// Generated from the local SQL migration by scripts/database-types.mjs.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type Database = { public: { Tables: {
profiles: {
Row: { id: string; google_identity: string | null; full_name: string; email: string | null; avatar_url: string | null; year: number | null; filiere: string | null; student_group: string | null; role: string; cohort_start: number | null; promoted_at: string | null; first_name: string | null; last_name: string | null; xp: number; current_streak: number; is_active: boolean };
Insert: { id?: string; google_identity?: string | null; full_name: string; email?: string | null; avatar_url?: string | null; year?: number | null; filiere?: string | null; student_group?: string | null; role?: string; cohort_start?: number | null; promoted_at?: string | null; first_name?: string | null; last_name?: string | null; xp?: number; current_streak?: number; is_active?: boolean };
Update: { id?: string; google_identity?: string | null; full_name?: string; email?: string | null; avatar_url?: string | null; year?: number | null; filiere?: string | null; student_group?: string | null; role?: string; cohort_start?: number | null; promoted_at?: string | null; first_name?: string | null; last_name?: string | null; xp?: number; current_streak?: number; is_active?: boolean };
Relationships: [];
};
subjects: {
Row: { id: string; name: string };
Insert: { id: string; name: string };
Update: { id?: string; name?: string };
Relationships: [];
};
exams: {
Row: { id: string; title: string; source: string; groups: Json; published: boolean; duration_minutes: number | null; module_id: string };
Insert: { id: string; title: string; source: string; groups?: Json; published?: boolean; duration_minutes?: number | null; module_id: string };
Update: { id?: string; title?: string; source?: string; groups?: Json; published?: boolean; duration_minutes?: number | null; module_id?: string };
Relationships: [];
};
questions: {
Row: { id: string; exam_id: string; position: number; kind: string; prompt: string; explanation: string | null; points: number | null; source_data: Json };
Insert: { id: string; exam_id: string; position: number; kind: string; prompt: string; explanation?: string | null; points?: number | null; source_data: Json };
Update: { id?: string; exam_id?: string; position?: number; kind?: string; prompt?: string; explanation?: string | null; points?: number | null; source_data?: Json };
Relationships: [];
};
question_options: {
Row: { question_id: string; position: number; content: string };
Insert: { question_id: string; position: number; content: string };
Update: { question_id?: string; position?: number; content?: string };
Relationships: [];
};
attempts: {
Row: { id: string; profile_id: string; exam_id: string; mode: string; position: number; elapsed_seconds: number; started_at: string; submitted_at: string | null; earned_points: number | null; possible_points: number | null };
Insert: { id?: string; profile_id: string; exam_id: string; mode: string; position?: number; elapsed_seconds?: number; started_at?: string; submitted_at?: string | null; earned_points?: number | null; possible_points?: number | null };
Update: { id?: string; profile_id?: string; exam_id?: string; mode?: string; position?: number; elapsed_seconds?: number; started_at?: string; submitted_at?: string | null; earned_points?: number | null; possible_points?: number | null };
Relationships: [];
};
attempt_answers: {
Row: { attempt_id: string; question_id: string; value: Json | null; flagged: boolean };
Insert: { attempt_id: string; question_id: string; value?: Json | null; flagged?: boolean };
Update: { attempt_id?: string; question_id?: string; value?: Json | null; flagged?: boolean };
Relationships: [];
};
daily_activity: {
Row: { profile_id: string; activity_date: string };
Insert: { profile_id: string; activity_date: string };
Update: { profile_id?: string; activity_date?: string };
Relationships: [];
};
achievements: {
Row: { id: string; title: string; description: string };
Insert: { id: string; title: string; description: string };
Update: { id?: string; title?: string; description?: string };
Relationships: [];
};
student_achievements: {
Row: { profile_id: string; achievement_id: string; earned_at: string };
Insert: { profile_id: string; achievement_id: string; earned_at?: string };
Update: { profile_id?: string; achievement_id?: string; earned_at?: string };
Relationships: [];
};
academic_years: {
Row: { id: number; slug: string; name: string };
Insert: { id: number; slug: string; name: string };
Update: { id?: number; slug?: string; name?: string };
Relationships: [];
};
semesters: {
Row: { id: number; academic_year: number; name: string };
Insert: { id: number; academic_year: number; name: string };
Update: { id?: number; academic_year?: number; name?: string };
Relationships: [];
};
modules: {
Row: { slug: string; semester_id: number; name: string; display_order: number; icon: string; published: boolean };
Insert: { slug: string; semester_id: number; name: string; display_order: number; icon: string; published?: boolean };
Update: { slug?: string; semester_id?: number; name?: string; display_order?: number; icon?: string; published?: boolean };
Relationships: [];
};
audit_logs: {
Row: { id: string; admin_id: string; action: string; target_type: string; target_id: string | null; reason: string | null; metadata: Json | null; ip: string | null; user_agent: string | null; created_at: string };
Insert: { id?: string; admin_id: string; action: string; target_type: string; target_id?: string | null; reason?: string | null; metadata?: Json | null; ip?: string | null; user_agent?: string | null; created_at?: string };
Update: { id?: string; admin_id?: string; action?: string; target_type?: string; target_id?: string | null; reason?: string | null; metadata?: Json | null; ip?: string | null; user_agent?: string | null; created_at?: string };
Relationships: [];
};
email_logs: {
Row: { id: string; recipient_email: string; subject: string; status: string; resend_id: string | null; error: string | null; sent_at: string };
Insert: { id?: string; recipient_email: string; subject: string; status?: string; resend_id?: string | null; error?: string | null; sent_at?: string };
Update: { id?: string; recipient_email?: string; subject?: string; status?: string; resend_id?: string | null; error?: string | null; sent_at?: string };
Relationships: [];
};
}; Views: Record<string, never>; Functions: Record<string, never>; Enums: Record<string, never>; CompositeTypes: Record<string, never> } };
