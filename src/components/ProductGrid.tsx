import React, { useState } from 'react';
import { ProductCard, Product } from './ProductCardSimple';
import { CartSidebar } from './CartSidebarSimple';
import { tursoDb } from '@/integrations/turso/client';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/context/LanguageContext';

interface ProductGridProps {
  className?: string;
}

const fetchProducts = async (): Promise<Product[]> => {
  console.log('🔍 Fetching products from Turso...');
  const tursoProducts = await tursoDb.getProducts();
  console.log('📦 Raw products from Turso:', tursoProducts);
  console.log('📦 Number of products:', tursoProducts.length);
  
  const formattedProducts: Product[] = tursoProducts.map(product => ({
    id: product.id,
    name: product.name,
    description: product.description || '',
    short_description: product.short_description,
    price: product.price,
    sale_price: product.sale_price,
    stock: product.stock,
    weight: product.weight || '', // Use actual weight from database
    images: [], // Not used
    image: product.image_url ? [product.image_url] : [],
    hover_image: product.hover_image_url,
    originalPrice: undefined
  }));
  
  console.log('✨ Formatted products for display:', formattedProducts);
  return formattedProducts;
};

export const ProductGrid: React.FC<ProductGridProps> = ({ className = '' }) => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { t } = useLanguage();

  const { 
    data: products = [], 
    isLoading: loading, 
    error,
    refetch 
  } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
    refetchInterval: 5000, // Refetch every 5 seconds
    staleTime: 0 // Always consider data stale
  });

  if (loading) {
    return (
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-3 gap-3 sm:gap-4 md:gap-5 lg:gap-6 ${className}`}>
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="h-48 md:h-64 lg:h-80 w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-8 max-w-[1428px] mx-auto ${className}`}>
        <p className="text-red-600">{t('error')}: {error instanceof Error ? error.message : 'Failed to fetch products'}</p>
        <button 
          onClick={() => refetch()} 
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-3 gap-3 sm:gap-4 md:gap-5 lg:gap-6 ${className}`}>
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={() => {}}
              onCartOpen={() => setIsCartOpen(true)}
            />
          ))}
        </div>
      </div>
      <CartSidebar isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  );
};