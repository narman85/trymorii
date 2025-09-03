import { turso } from './src/integrations/turso/client.js';

async function checkProducts() {
  try {
    const result = await turso.execute('SELECT id, name, description, short_description FROM products LIMIT 5');
    console.log('📦 Products in database:');
    result.rows.forEach(row => {
      console.log(`ID: ${row.id}`);
      console.log(`Name: ${row.name}`);
      console.log(`Description: ${row.description}`);
      console.log(`Short Description: ${row.short_description}`);
      console.log('---');
    });
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkProducts();