import { algoliasearch } from 'algoliasearch';

// Algolia configuration from environment variables
export const ALGOLIA_APP_ID = import.meta.env.VITE_ALGOLIA_APP_ID || 'YourAlgoliaAppId';
export const ALGOLIA_SEARCH_API_KEY = import.meta.env.VITE_ALGOLIA_SEARCH_API_KEY || 'YourSearchOnlyApiKey';
export const ALGOLIA_INDEX_NAME = import.meta.env.VITE_ALGOLIA_INDEX_NAME || 'tea_products';

// Create Algolia client (v5 syntax)
export const searchClient = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY);

// Product interface for search results
export interface SearchProduct {
  objectID: string;
  name: string;
  description: string;
  price: number;
  sale_price?: number;
  category: string;
  image_url: string[];
  in_stock: boolean;
  stock: number;
  preparation_amount?: string;
  preparation_temperature?: string;
  preparation_steep_time?: string;
  preparation_taste?: string;
}

// Search configuration
export const searchConfig = {
  hitsPerPage: 10,
  attributesToRetrieve: [
    'name',
    'description', 
    'price',
    'sale_price',
    'category',
    'image_url',
    'in_stock',
    'stock',
    'preparation_amount',
    'preparation_temperature', 
    'preparation_steep_time',
    'preparation_taste'
  ],
  attributesToHighlight: ['name', 'description'],
  attributesToSnippet: ['description:20'],
  filters: 'in_stock:true', // Only show in-stock products
};