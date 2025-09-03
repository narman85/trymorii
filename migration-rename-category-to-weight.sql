-- Migration script to rename category column to weight in products table
-- For SQLite/Turso database

-- SQLite doesn't support direct column rename, so we need to recreate the table
-- Step 1: Create temporary table with new schema
CREATE TABLE products_new (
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
);

-- Step 2: Copy data from old table to new table
INSERT INTO products_new (
    id, name, description, short_description, price, sale_price, stock,
    image_url, hover_image_url, weight, is_featured, is_active,
    display_order, created_at, updated_at
)
SELECT 
    id, name, description, short_description, price, sale_price, stock,
    image_url, hover_image_url, category, is_featured, is_active,
    display_order, created_at, updated_at
FROM products;

-- Step 3: Drop old table
DROP TABLE products;

-- Step 4: Rename new table to original name
ALTER TABLE products_new RENAME TO products;

-- Step 5: Recreate any indexes if needed
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_display_order ON products(display_order);