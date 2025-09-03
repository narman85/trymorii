import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useCart } from '@/context/CartContext';
import { tursoDb } from '@/integrations/turso/client';
import type { Product } from '@/components/ProductCardSimple';

const fetchProducts = async (): Promise<Product[]> => {
  const tursoProducts = await tursoDb.getProducts();
  
  const formattedProducts: Product[] = tursoProducts.map(product => ({
    id: product.id,
    name: product.name,
    description: product.description || '',
    short_description: product.short_description,
    price: product.price,
    sale_price: product.sale_price,
    stock: product.stock,
    weight: product.weight || '',
    images: [],
    image: product.image_url ? [product.image_url] : [],
    hover_image: product.hover_image_url,
    originalPrice: undefined
  }));
  
  return formattedProducts;
};

export const CartPriceUpdater = () => {
  const { cart, updateProductInCart } = useCart();
  
  // Fetch latest product data to check for price changes
  const { data: latestProducts } = useQuery({
    queryKey: ['products-for-cart-update'],
    queryFn: fetchProducts,
    refetchInterval: 5000, // Check for price updates every 5 seconds
    staleTime: 0,
    enabled: cart.length > 0 // Only run if there are items in cart
  });

  useEffect(() => {
    if (!latestProducts || cart.length === 0) {
      console.log('🔍 CartPriceUpdater: No products or empty cart', { latestProducts: !!latestProducts, cartLength: cart.length });
      return;
    }

    console.log('🔍 CartPriceUpdater: Checking prices for cart items', { cartItemsCount: cart.length, latestProductsCount: latestProducts.length });

    // Check each cart item for price updates
    cart.forEach(cartItem => {
      const latestProduct = latestProducts.find(p => p.id === cartItem.id);
      
      if (latestProduct) {
        // Check if prices have changed
        const priceChanged = latestProduct.price !== cartItem.price;
        const salePriceChanged = latestProduct.sale_price !== cartItem.sale_price;
        
        console.log(`🔍 Checking ${cartItem.name}:`, {
          currentPrice: cartItem.price,
          latestPrice: latestProduct.price,
          currentSalePrice: cartItem.sale_price,
          latestSalePrice: latestProduct.sale_price,
          priceChanged,
          salePriceChanged
        });
        
        if (priceChanged || salePriceChanged) {
          console.log(`💰 Price update detected for ${cartItem.name}:`, {
            oldPrice: cartItem.price,
            newPrice: latestProduct.price,
            oldSalePrice: cartItem.sale_price,
            newSalePrice: latestProduct.sale_price
          });
          
          // Update the product in cart with new prices
          updateProductInCart(latestProduct);
        }
      } else {
        console.log(`⚠️ Product not found in latest products: ${cartItem.name} (${cartItem.id})`);
      }
    });
  }, [latestProducts, cart, updateProductInCart]);

  // This component doesn't render anything, it just handles price updates
  return null;
};