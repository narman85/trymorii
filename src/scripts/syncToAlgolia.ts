import { algoliasearch } from 'algoliasearch';
import { tursoDb } from '../integrations/turso/client';

// Get Algolia configuration
const ALGOLIA_APP_ID = import.meta.env.VITE_ALGOLIA_APP_ID || 'SZ7YNOQ3WS';
const ALGOLIA_ADMIN_API_KEY = import.meta.env.VITE_ALGOLIA_ADMIN_API_KEY || '62f155c2c8c0e6b0f1ed48cf2460a3a4';
const ALGOLIA_INDEX_NAME = import.meta.env.VITE_ALGOLIA_INDEX_NAME || 'tea_products';

// Initialize Algolia client with admin key for writing (v5 syntax)
const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_ADMIN_API_KEY);

export async function syncProductsToAlgolia() {
  try {
    console.log('🔄 Starting Algolia sync...');
    
    // First, try to create index if it doesn't exist
    console.log('📝 Checking/Creating Algolia index...');
    
    // Get all products from Turso
    const products = await tursoDb.getProducts();
    console.log(`📦 Found ${products.length} products to sync`);
    
    // Transform products for Algolia
    const algoliaProducts = products.map(product => {
      let imageUrl = [];
      try {
        imageUrl = product.image_url ? JSON.parse(product.image_url) : [];
      } catch {
        imageUrl = product.image_url ? [product.image_url] : [];
      }
      
      return {
        objectID: product.id,
        name: product.name,
        description: product.description || '',
        price: product.price,
        sale_price: product.sale_price,
        category: product.category || 'tea',
        image_url: imageUrl,
        in_stock: product.stock > 0,
        stock: product.stock,
        is_active: product.is_active,
        preparation_amount: product.preparation_amount,
        preparation_temperature: product.preparation_temperature,
        preparation_steep_time: product.preparation_steep_time,
        preparation_taste: product.preparation_taste,
        created_at: product.created_at,
        updated_at: product.updated_at,
      };
    });
    
    // Upload data to Algolia (v5 syntax) - saveObjects will create index if it doesn't exist
    console.log('📤 Uploading products to Algolia...');
    
    if (algoliaProducts.length === 0) {
      console.log('⚠️ No products to sync');
      return { success: true, count: 0 };
    }
    
    const saveResult = await client.saveObjects({
      indexName: ALGOLIA_INDEX_NAME,
      objects: algoliaProducts
    });
    
    console.log('Save result:', saveResult);
    
    // Configure index settings for better search (v5 syntax)
    console.log('⚙️ Configuring index settings...');
    await client.setSettings({
      indexName: ALGOLIA_INDEX_NAME,
      indexSettings: {
        searchableAttributes: [
          'name',
          'description',
          'category',
          'preparation_taste'
        ],
        attributesForFaceting: [
          'category',
          'in_stock',
          'price'
        ],
        customRanking: [
          'desc(in_stock)',
          'desc(is_active)',
          'asc(price)'
        ],
        attributesToHighlight: [
          'name',
          'description'
        ],
        attributesToSnippet: [
          'description:20'
        ],
        hitsPerPage: 10,
        distinct: true,
        attributeForDistinct: 'objectID'
      }
    });
    
    console.log(`✅ Successfully synced ${algoliaProducts.length} products to Algolia!`);
    return { success: true, count: algoliaProducts.length };
    
  } catch (error) {
    console.error('❌ Error syncing to Algolia:', error);
    return { success: false, error };
  }
}

// Function to sync a single product (for real-time updates)
export async function syncSingleProductToAlgolia(productId: string) {
  try {
    const products = await tursoDb.getProducts();
    const product = products.find(p => p.id === productId);
    
    if (!product) {
      console.log(`Product ${productId} not found, removing from Algolia...`);
      await client.deleteObject({
        indexName: ALGOLIA_INDEX_NAME,
        objectID: productId
      });
      return { success: true, action: 'deleted' };
    }
    
    let imageUrl = [];
    try {
      imageUrl = product.image_url ? JSON.parse(product.image_url) : [];
    } catch {
      imageUrl = product.image_url ? [product.image_url] : [];
    }
    
    const algoliaProduct = {
      objectID: product.id,
      name: product.name,
      description: product.description || '',
      price: product.price,
      sale_price: product.sale_price,
      category: product.category || 'tea',
      image_url: imageUrl,
      in_stock: product.stock > 0,
      stock: product.stock,
      is_active: product.is_active,
      preparation_amount: product.preparation_amount,
      preparation_temperature: product.preparation_temperature,
      preparation_steep_time: product.preparation_steep_time,
      preparation_taste: product.preparation_taste,
      created_at: product.created_at,
      updated_at: product.updated_at,
    };
    
    await client.saveObject({
      indexName: ALGOLIA_INDEX_NAME,
      body: algoliaProduct
    });
    console.log(`✅ Product ${productId} synced to Algolia`);
    return { success: true, action: 'updated' };
    
  } catch (error) {
    console.error(`❌ Error syncing product ${productId} to Algolia:`, error);
    return { success: false, error };
  }
}