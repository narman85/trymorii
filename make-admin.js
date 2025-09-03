// Script to make a user admin
// Run: node make-admin.js your@email.com

import { createClient } from '@libsql/client';
import { config } from 'dotenv';

// Load environment variables
config();

const turso = createClient({
  url: process.env.VITE_TURSO_DATABASE_URL,
  authToken: process.env.VITE_TURSO_AUTH_TOKEN
});

async function makeUserAdmin(email) {
  try {
    console.log(`Making user ${email} an admin...`);
    
    // First check if user exists
    const userResult = await turso.execute({
      sql: `SELECT * FROM users WHERE email = ?`,
      args: [email]
    });
    
    if (userResult.rows.length === 0) {
      console.error(`❌ User with email ${email} not found!`);
      process.exit(1);
    }
    
    console.log('✅ User found:', userResult.rows[0]);
    
    // Update user role to admin
    const updateResult = await turso.execute({
      sql: `UPDATE users SET role = 'admin' WHERE email = ?`,
      args: [email]
    });
    
    if (updateResult.rowsAffected > 0) {
      console.log(`🎉 Successfully made ${email} an admin!`);
      
      // Verify the change
      const verifyResult = await turso.execute({
        sql: `SELECT email, role FROM users WHERE email = ?`,
        args: [email]
      });
      console.log('✅ Verified:', verifyResult.rows[0]);
    } else {
      console.error('❌ Failed to update user role');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Get email from command line argument
const email = process.argv[2];

if (!email) {
  console.error('❌ Please provide an email address');
  console.log('Usage: node make-admin.js your@email.com');
  process.exit(1);
}

makeUserAdmin(email);