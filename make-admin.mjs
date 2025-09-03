// Script to make a user admin in Supabase
// Usage: node make-admin.js email@example.com

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://loiucmtjqudohzbmazyh.supabase.co';
const supabaseServiceKey = 'YOUR_SERVICE_ROLE_KEY'; // You need to add service role key here

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function makeUserAdmin(email) {
  try {
    // Get user by email
    const { data: users, error: getUserError } = await supabase.auth.admin.listUsers();
    
    if (getUserError) {
      console.error('Error getting users:', getUserError);
      return;
    }

    const user = users.users.find(u => u.email === email);
    
    if (!user) {
      console.error('User not found with email:', email);
      return;
    }

    // Update user metadata to include admin role
    const { data, error } = await supabase.auth.admin.updateUserById(
      user.id,
      { 
        user_metadata: { 
          ...user.user_metadata,
          role: 'admin' 
        } 
      }
    );

    if (error) {
      console.error('Error updating user:', error);
      return;
    }

    console.log('✅ User made admin successfully!');
    console.log('User ID:', user.id);
    console.log('Email:', email);
    console.log('Updated metadata:', data.user.user_metadata);
  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

// Get email from command line argument
const email = process.argv[2];

if (!email) {
  console.log('Please provide an email address');
  console.log('Usage: node make-admin.js email@example.com');
  process.exit(1);
}

console.log('Making user admin:', email);
makeUserAdmin(email);
