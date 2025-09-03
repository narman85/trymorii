import { createClient } from '@libsql/client';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '.env') });

const turso = createClient({
  url: process.env.VITE_TURSO_DATABASE_URL,
  authToken: process.env.VITE_TURSO_AUTH_TOKEN
});

async function runMigration() {
  try {
    console.log('Starting migration to rename category to weight...');
    
    // Check if weight column already exists
    const checkResult = await turso.execute(`
      SELECT sql FROM sqlite_master 
      WHERE type='table' AND name='products'
    `);
    
    if (checkResult.rows.length > 0) {
      const tableSchema = checkResult.rows[0].sql;
      console.log('Current table schema:', tableSchema);
      
      if (tableSchema.includes('weight')) {
        console.log('Weight column already exists! Migration may have already been applied.');
        return;
      }
    }
    
    // Step 1: Create temporary table with new schema
    console.log('Creating new table with weight column...');
    await turso.execute(`
      CREATE TABLE IF NOT EXISTS products_new (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        short_description TEXT,
        price REAL NOT NULL,
        sale_price REAL,
        stock INTEGER DEFAULT 0,
        image_url TEXT,
        hover_image_url TEXT,
        weight TEXT,
        is_featured INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        display_order INTEGER DEFAULT 0,
        created_at TEXT,
        updated_at TEXT
      )
    `);
    
    // Step 2: Copy data from old table to new table
    console.log('Copying data to new table...');
    await turso.execute(`
      INSERT INTO products_new (
        id, name, description, short_description, price, sale_price, stock,
        image_url, hover_image_url, weight, is_featured, is_active,
        display_order, created_at, updated_at
      )
      SELECT 
        id, name, description, short_description, price, sale_price, stock,
        image_url, hover_image_url, category, is_featured, is_active,
        display_order, created_at, updated_at
      FROM products
    `);
    
    // Step 3: Drop old table
    console.log('Dropping old table...');
    await turso.execute('DROP TABLE products');
    
    // Step 4: Rename new table to original name
    console.log('Renaming new table...');
    await turso.execute('ALTER TABLE products_new RENAME TO products');
    
    // Step 5: Recreate indexes
    console.log('Creating indexes...');
    await turso.execute('CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active)');
    await turso.execute('CREATE INDEX IF NOT EXISTS idx_products_display_order ON products(display_order)');
    
    console.log('Migration completed successfully!');
    
    // Verify the migration
    const verifyResult = await turso.execute(`
      SELECT sql FROM sqlite_master 
      WHERE type='table' AND name='products'
    `);
    
    if (verifyResult.rows.length > 0) {
      console.log('New table schema:', verifyResult.rows[0].sql);
    }
    
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigration();