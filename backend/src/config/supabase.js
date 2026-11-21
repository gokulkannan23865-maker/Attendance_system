import { createClient } from '@supabase/supabase-js';
import { ENV } from './env.js';

let supabase = null;
let isConfigured = false;

if (
  ENV.SUPABASE_URL &&
  ENV.SUPABASE_SERVICE_ROLE_KEY &&
  !ENV.SUPABASE_URL.includes('your-project') &&
  !ENV.SUPABASE_SERVICE_ROLE_KEY.includes('your-supabase')
) {
  try {
    supabase = createClient(ENV.SUPABASE_URL, ENV.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
    isConfigured = true;
    console.log('[Database] Supabase client initialized with provided credentials.');
  } catch (error) {
    console.error('[Database] Failed to initialize Supabase client:', error.message);
  }
} else {
  console.log('[Database] Supabase credentials not set or using placeholders. Using intelligent local file-backed storage.');
}

export const isSupabaseConfigured = () => isConfigured;
export const getSupabase = () => supabase;
