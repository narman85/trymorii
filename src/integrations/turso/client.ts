import { createClient } from '@libsql/client';

// Turso database client
export const turso = createClient({
  url: import.meta.env.VITE_TURSO_DATABASE_URL || '',
  authToken: import.meta.env.VITE_TURSO_AUTH_TOKEN || ''
});

// Database operations using Turso
export const tursoDb = {
  // Migration function to add preparation columns if they don't exist
  async migratePreparationColumns() {
    try {
      console.log('Starting preparation columns migration...');
      
      // Check if columns exist first
      const tableInfo = await turso.execute(`PRAGMA table_info(products);`);
      console.log('Current table structure:', tableInfo.rows);
      
      const columnNames = tableInfo.rows.map(row => row.name);
      console.log('Existing columns:', columnNames);
      
      if (!columnNames.includes('preparation_amount')) {
        console.log('Adding preparation_amount column...');
        await turso.execute(`ALTER TABLE products ADD COLUMN preparation_amount TEXT DEFAULT '';`);
        console.log('preparation_amount column added');
      }
      
      if (!columnNames.includes('preparation_temperature')) {
        console.log('Adding preparation_temperature column...');
        await turso.execute(`ALTER TABLE products ADD COLUMN preparation_temperature TEXT DEFAULT '';`);
        console.log('preparation_temperature column added');
      }
      
      if (!columnNames.includes('preparation_steep_time')) {
        console.log('Adding preparation_steep_time column...');
        await turso.execute(`ALTER TABLE products ADD COLUMN preparation_steep_time TEXT DEFAULT '';`);
        console.log('preparation_steep_time column added');
      }
      
      if (!columnNames.includes('preparation_taste')) {
        console.log('Adding preparation_taste column...');
        await turso.execute(`ALTER TABLE products ADD COLUMN preparation_taste TEXT DEFAULT '';`);
        console.log('preparation_taste column added');
      }
      
      if (!columnNames.includes('sale_price')) {
        console.log('Adding sale_price column...');
        await turso.execute(`ALTER TABLE products ADD COLUMN sale_price REAL DEFAULT 0;`);
        console.log('sale_price column added');
      }
      
      console.log('Preparation columns migration completed successfully');
    } catch (error) {
      console.error('Migration error:', error);
    }
  },
  // Products
  async getProducts() {
    const result = await turso.execute(`
      SELECT * FROM products 
      WHERE is_active = 1 
      ORDER BY display_order DESC, created_at DESC
    `);
    
    // Parse JSON image_url field for each product
    return result.rows.map(row => {
      const product = { ...row };
      try {
        if (product.image_url && product.image_url.startsWith('[')) {
          const images = JSON.parse(product.image_url);
          product.image_url = images[0] || '';
          // Keep hover_image_url as stored in database
          product.additional_images = images.slice(1).join(','); // All images after first
        }
      } catch (e) {
        // If not JSON, keep as is
      }
      return product;
    });
  },

  async getProduct(id: string) {
    const result = await turso.execute({
      sql: `SELECT * FROM products WHERE id = ? AND is_active = 1`,
      args: [id]
    });
    
    const product = result.rows[0];
    if (!product) return null;
    
    console.log('GET PRODUCT DEBUG - Raw from database:', {
      id: product.id,
      image_url: product.image_url,
      image_url_type: typeof product.image_url,
      image_url_starts_with_bracket: product.image_url?.startsWith('['),
      preparation_amount: (product as any).preparation_amount,
      preparation_temperature: (product as any).preparation_temperature,
      preparation_steep_time: (product as any).preparation_steep_time,
      preparation_taste: (product as any).preparation_taste
    });
    
    // Parse JSON image_url field
    try {
      if (product.image_url && product.image_url.startsWith('[')) {
        const images = JSON.parse(product.image_url);
        console.log('GET PRODUCT DEBUG - Parsed images array:', images);
        
        product.image_url = images[0] || '';
        // Keep hover_image_url as stored in database
        product.additional_images = images.slice(1).join(','); // Include all images after first
        
        console.log('GET PRODUCT DEBUG - After parsing:', {
          image_url: product.image_url,
          additional_images: product.additional_images
        });
      } else {
        console.log('GET PRODUCT DEBUG - No JSON array found, image_url is single URL');
      }
    } catch (e) {
      console.warn('Could not parse product images:', e);
    }
    
    return product;
  },

  async createProduct(productData: any) {
    // Store all images as JSON string in image_url field
    const allImages = [];
    if (productData.image_url) allImages.push(productData.image_url);
    
    if (productData.additional_images) {
      const additionalImages = productData.additional_images.split(',').filter(img => img.trim());
      allImages.push(...additionalImages);
    }
    
    console.log('CREATE DEBUG - Final allImages for database:', allImages);
    
    return await turso.execute({
      sql: `INSERT INTO products (
        id, name, description, short_description, price, sale_price, stock,
        image_url, hover_image_url, weight, is_featured, is_active,
        display_order, preparation_amount, preparation_temperature, preparation_steep_time, preparation_taste,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        productData.id,
        productData.name,
        productData.description,
        productData.short_description,
        productData.price,
        productData.sale_price,
        productData.stock,
        JSON.stringify(allImages), // Store all images as JSON
        productData.hover_image_url || '',
        productData.weight,
        productData.is_featured ? 1 : 0,
        productData.is_active ? 1 : 0,
        productData.display_order,
        productData.preparation_amount || '',
        productData.preparation_temperature || '',
        productData.preparation_steep_time || '',
        productData.preparation_taste || '',
        productData.created_at,
        productData.updated_at
      ]
    });
  },

  async updateProduct(id: string, productData: any) {
    // Store all images as JSON string in image_url field - NO AUTOMATIC HOVER ASSIGNMENT
    const allImages = [];
    if (productData.image_url) allImages.push(productData.image_url);
    
    // Add all additional images sequentially
    if (productData.additional_images) {
      const additionalImages = productData.additional_images.split(',').filter(img => img.trim());
      allImages.push(...additionalImages);
    }
    
    console.log('UPDATE PRODUCT DEBUG - Preparation data:', {
      preparation_amount: productData.preparation_amount,
      preparation_temperature: productData.preparation_temperature,
      preparation_steep_time: productData.preparation_steep_time,
      preparation_taste: productData.preparation_taste
    });
    
    const result = await turso.execute({
      sql: `UPDATE products SET 
        name = ?, description = ?, short_description = ?, 
        price = ?, sale_price = ?, stock = ?, 
        image_url = ?, hover_image_url = ?,
        weight = ?, is_featured = ?, is_active = ?,
        preparation_amount = ?, preparation_temperature = ?, preparation_steep_time = ?, preparation_taste = ?,
        updated_at = ?
        WHERE id = ?`,
      args: [
        productData.name,
        productData.description,
        productData.short_description,
        productData.price,
        productData.sale_price,
        productData.stock,
        JSON.stringify(allImages), // Store all images as JSON
        productData.hover_image_url || '',
        productData.weight,
        productData.is_featured ? 1 : 0,
        productData.is_active ? 1 : 0,
        productData.preparation_amount || '',
        productData.preparation_temperature || '',
        productData.preparation_steep_time || '',
        productData.preparation_taste || '',
        productData.updated_at || new Date().toISOString(),
        id
      ]
    });
    
    console.log('UPDATE PRODUCT RESULT:', result);
    return result;
  },

  async deleteProduct(id: string, permanent: boolean = false) {
    if (permanent) {
      // Permanent delete - removes from database completely
      return await turso.execute({
        sql: `DELETE FROM products WHERE id = ?`,
        args: [id]
      });
    } else {
      // Soft delete - marks as inactive
      return await turso.execute({
        sql: `UPDATE products SET is_active = 0, updated_at = ? WHERE id = ?`,
        args: [new Date().toISOString(), id]
      });
    }
  },

  async toggleProductVisibility(id: string) {
    // First get current status
    const result = await turso.execute({
      sql: `SELECT is_active FROM products WHERE id = ?`,
      args: [id]
    });
    
    if (result.rows.length === 0) {
      throw new Error('Product not found');
    }
    
    const currentStatus = result.rows[0].is_active;
    const newStatus = currentStatus === 1 ? 0 : 1;
    
    // Update status
    return await turso.execute({
      sql: `UPDATE products SET is_active = ?, updated_at = ? WHERE id = ?`,
      args: [newStatus, new Date().toISOString(), id]
    });
  },

  async updateProductStock(id: string, newStock: number) {
    return await turso.execute({
      sql: `UPDATE products SET stock = ?, updated_at = ? WHERE id = ?`,
      args: [newStock, new Date().toISOString(), id]
    });
  },

  // Orders
  async createOrder(orderData: any) {
    const orderId = crypto.randomUUID();
    await turso.execute({
      sql: `INSERT INTO orders (
        id, user_id, guest_email, guest_name, total_amount, 
        status, shipping_address, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        orderId,
        orderData.user_id,
        orderData.guest_email,
        orderData.guest_name,
        orderData.total_amount,
        orderData.status || 'pending',
        orderData.shipping_address,
        new Date().toISOString(),
        new Date().toISOString()
      ]
    });
    return orderId;
  },

  async getOrders() {
    const result = await turso.execute(`
      SELECT * FROM orders 
      ORDER BY created_at DESC
    `);
    return result.rows;
  },

  async migrateOrderItems() {
    try {
      console.log('Checking order_items table structure...');
      
      // Check if price column exists
      const tableInfo = await turso.execute(`PRAGMA table_info(order_items);`);
      console.log('Order items table structure:', tableInfo.rows);
      
      const columnNames = tableInfo.rows.map(row => row.name);
      
      if (!columnNames.includes('price')) {
        console.log('Adding price column to order_items...');
        await turso.execute(`ALTER TABLE order_items ADD COLUMN price REAL DEFAULT 0;`);
        console.log('Price column added successfully');
      }
      
      return true;
    } catch (error) {
      console.error('Migration error:', error);
      return false;
    }
  },

  async migratePaymentIntents() {
    try {
      console.log('Checking payment_intents table...');
      
      // Check if table exists
      const tablesResult = await turso.execute(`SELECT name FROM sqlite_master WHERE type='table' AND name='payment_intents';`);
      
      if (tablesResult.rows.length === 0) {
        console.log('Creating payment_intents table...');
        await turso.execute(`
          CREATE TABLE payment_intents (
            id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
            stripe_payment_intent_id TEXT UNIQUE NOT NULL,
            order_id TEXT NOT NULL,
            amount INTEGER NOT NULL,
            status TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id)
          )
        `);
        console.log('Payment intents table created successfully');
      }
      
      return true;
    } catch (error) {
      console.error('Payment intents migration error:', error);
      return false;
    }
  },

  async createOrderItem(orderItemData: any) {
    const totalPrice = orderItemData.price * orderItemData.quantity;
    
    // First check if product exists to prevent foreign key constraint error
    const productCheck = await turso.execute({
      sql: `SELECT id FROM products WHERE id = ?`,
      args: [orderItemData.product_id]
    });
    
    if (productCheck.rows.length === 0) {
      console.error(`Product with ID ${orderItemData.product_id} not found, skipping order item creation`);
      throw new Error(`Product not found: ${orderItemData.product_id}`);
    }
    
    // Also check if order exists
    const orderCheck = await turso.execute({
      sql: `SELECT id FROM orders WHERE id = ?`,
      args: [orderItemData.order_id]
    });
    
    if (orderCheck.rows.length === 0) {
      console.error(`Order with ID ${orderItemData.order_id} not found`);
      throw new Error(`Order not found: ${orderItemData.order_id}`);
    }
    
    return await turso.execute({
      sql: `INSERT INTO order_items (
        id, order_id, product_id, quantity, unit_price, total_price, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        crypto.randomUUID(),
        orderItemData.order_id,
        orderItemData.product_id,
        orderItemData.quantity,
        orderItemData.price,
        totalPrice,
        new Date().toISOString()
      ]
    });
  },

  async getOrderItems(orderId: string) {
    try {
      // First, let's see what tables exist
      const tablesResult = await turso.execute(`SELECT name FROM sqlite_master WHERE type='table';`);
      console.log('Available tables:', tablesResult.rows);
      
      // Check if order_items table exists and its structure
      const orderItemsSchema = await turso.execute(`PRAGMA table_info(order_items);`);
      console.log('Order items table schema:', orderItemsSchema.rows);
      
      // Try to get all order items first
      const allOrderItems = await turso.execute(`SELECT * FROM order_items LIMIT 5;`);
      console.log('Sample order items:', allOrderItems.rows);
      
      // Now try the specific query
      const result = await turso.execute({
        sql: `
          SELECT oi.*, p.name as product_name, p.image_url as product_image,
                 oi.unit_price as price, p.sale_price, p.price as original_price
          FROM order_items oi
          LEFT JOIN products p ON oi.product_id = p.id
          WHERE oi.order_id = ?
        `,
        args: [orderId]
      });
      console.log('Order items for order', orderId, ':', result.rows);
      return result.rows;
    } catch (error) {
      console.error('Error in getOrderItems:', error);
      return [];
    }
  },

  // User management functions
  async migrateUsers() {
    try {
      console.log('Starting users table migration...');
      
      // Check if users table exists
      const tablesResult = await turso.execute(`SELECT name FROM sqlite_master WHERE type='table' AND name='users';`);
      
      if (tablesResult.rows.length === 0) {
        console.log('Creating users table...');
        // Create users table if it doesn't exist
        await turso.execute(`
          CREATE TABLE users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            firstName TEXT NOT NULL,
            lastName TEXT NOT NULL,
            created_at TEXT NOT NULL
          );
        `);
        console.log('Users table created successfully');
      } else {
        console.log('Users table already exists, checking columns...');
        
        // Check table structure
        const tableInfo = await turso.execute(`PRAGMA table_info(users);`);
        console.log('Users table structure:', tableInfo.rows);
        
        const columnNames = tableInfo.rows.map(row => row.name);
        
        // Add missing columns if needed
        if (!columnNames.includes('password')) {
          console.log('Adding password column...');
          await turso.execute(`ALTER TABLE users ADD COLUMN password TEXT DEFAULT '';`);
        }
        
        if (!columnNames.includes('firstName')) {
          console.log('Adding firstName column...');
          await turso.execute(`ALTER TABLE users ADD COLUMN firstName TEXT DEFAULT '';`);
        }
        
        if (!columnNames.includes('lastName')) {
          console.log('Adding lastName column...');
          await turso.execute(`ALTER TABLE users ADD COLUMN lastName TEXT DEFAULT '';`);
        }
        
        if (!columnNames.includes('role')) {
          console.log('Adding role column...');
          await turso.execute(`ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user';`);
        }
      }
      
      console.log('Users table migration completed');
    } catch (error) {
      console.error('Error migrating users table:', error);
      throw error;
    }
  },

  async createUser(userData: { email: string; password: string; firstName: string; lastName: string }) {
    await this.migrateUsers();
    
    const userId = crypto.randomUUID();
    await turso.execute({
      sql: `INSERT INTO users (id, email, password, firstName, lastName, created_at) 
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [
        userId,
        userData.email,
        userData.password,
        userData.firstName,
        userData.lastName,
        new Date().toISOString()
      ]
    });
    
    return userId;
  },

  async getUserByEmail(email: string) {
    await this.migrateUsers();
    
    const result = await turso.execute({
      sql: `SELECT * FROM users WHERE email = ?`,
      args: [email]
    });
    
    return result.rows[0] || null;
  },

  async getUserById(id: string) {
    await this.migrateUsers();
    
    const result = await turso.execute({
      sql: `SELECT id, email, firstName, lastName, role, created_at FROM users WHERE id = ?`,
      args: [id]
    });
    
    return result.rows[0] || null;
  },

  async makeUserAdmin(email: string) {
    await this.migrateUsers();
    
    const result = await turso.execute({
      sql: `UPDATE users SET role = 'admin' WHERE email = ?`,
      args: [email]
    });
    
    return result.rowsAffected > 0;
  },

  async getAllUsers() {
    await this.migrateUsers();
    
    const result = await turso.execute({
      sql: `SELECT id, email, firstName, lastName, role, created_at FROM users ORDER BY created_at DESC`
    });
    
    return result.rows;
  }
};

// Legacy exports for backward compatibility
export const pb = null; // Deprecated - use tursoDb
export const supabase = null; // Deprecated - use tursoDb