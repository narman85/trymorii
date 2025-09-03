import { createClient } from '@supabase/supabase-js';

// Service role key needed for admin operations
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

// Service role key from environment variables
const supabaseServiceKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export interface SupabaseUser {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    firstName?: string;
    lastName?: string;
    avatar_url?: string;
    role?: string;
  };
  created_at?: string;
  last_sign_in_at?: string;
}

export const getUsersFromSupabase = async (): Promise<SupabaseUser[]> => {
  try {
    console.log('Fetching users from Supabase...');
    
    // Note: This would require service role key for actual user listing
    // For now, we'll return a demo structure showing what would be possible
    
    const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers();
    
    if (error) {
      console.error('Error fetching Supabase users:', error);
      return [];
    }
    
    console.log(`Found ${users?.length || 0} Supabase users`);
    return users || [];
  } catch (error) {
    console.error('Error in getUsersFromSupabase:', error);
    return [];
  }
};