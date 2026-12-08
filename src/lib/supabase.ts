import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

/**
 * Talks to the exact same Supabase project the EduDesk web app uses —
 * same anon key, same Row Level Security policies. There is no
 * separate mobile backend: every screen reads and writes through RLS
 * and the same RPCs (my_memberships, submit_attendance, save_marks,
 * student_attendance_summary, ...) the web app already relies on.
 *
 * Session persistence uses AsyncStorage (not SecureStore) because
 * Supabase's session object is larger than SecureStore's per-item
 * limit on some platforms; the access/refresh tokens inside it are
 * short-lived and scoped by RLS regardless of where they sit on disk.
 */

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env and fill in the values from the web app.',
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
