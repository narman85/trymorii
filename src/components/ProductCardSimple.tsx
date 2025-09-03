import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { toast } from 'sonner';
import { useLanguage } from '@/context/LanguageContext';
import { SmartTranslationService } from '@/utils/smartTranslation';
import { LazyImage } from '@/components/LazyImage';

export interface Product {
  id: string;
  name: string;
  description: string;
  short_description?: string;
  price: number;
  sale_price?: number;
  originalPrice?: number;
  weight?: string;
  images?: string[];
  image?: string[];
  stock: number;
  quantity?: number;
}

interface ProductCardProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
  onCartOpen?: () => void;
  className?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({ 
  product, 
  onAddToCart, 
  onCartOpen,
  className = '' 
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const { addToCart, updateQuantity, cart } = useCart();
  const navigate = useNavigate();
  const { t, currentLanguage } = useLanguage();

  // Get current quantity in cart
  const cartItem = cart.find(item => item.id === product.id);
  const quantity = cartItem?.quantity || 0;

  const handleCardClick = () => {
    navigate(`/product/${product.id}`);
  };

  const handleAddToCart = async () => {
    // Check stock availability
    if (product.stock !== undefined && product.stock !== null) {
      const currentInCart = cartItem?.quantity || 0;
      if (product.stock <= 0) {
        toast.error(t('outOfStock'), {
          description: t('outOfStock'),
          position: "bottom-left",
          style: {
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '12px 16px',
            fontSize: '14px',
            fontWeight: '300',
            color: '#000'
          },
          className: 'custom-toast-error'
        });
        return;
      }
      if (currentInCart >= product.stock) {
        toast.error(t('stockLimitReached'), {
          description: t('onlyItemsAvailable').replace('{count}', product.stock.toString()),
          position: "bottom-left",
          style: {
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '12px 16px',
            fontSize: '14px',
            fontWeight: '300',
            color: '#000'
          },
          className: 'custom-toast-error'
        });
        return;
      }
    }

    setIsLoading(true);
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 500));
      addToCart(product);
      
      // Automatically open cart sidebar after adding item
      setTimeout(() => {
        onCartOpen?.();
      }, 600); // Small delay to show the toast first
      
      toast.success(`${product.name} ${t('addToCart').toLowerCase()}`, {
        position: "bottom-left",
        duration: 1500,
        style: {
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '8px',
          padding: '12px 16px',
          fontSize: '14px',
          fontWeight: '300',
          color: '#000'
        },
        className: 'custom-toast-success'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const hasDiscount = product.sale_price && product.sale_price > 0 && product.sale_price < product.price;
  
  // Format weight with 'g' if it's just a number
  const formatWeight = (weight?: string) => {
    if (!weight) return '';
    
    // Check if it's just a number (no letters)
    const isOnlyNumber = /^\d+$/.test(weight.trim());
    
    if (isOnlyNumber) {
      return `${weight}g`;
    }
    
    return weight;
  };
  
  // Get product images with proper URLs
  const getMainImage = () => {
    // First check image field
    if (product.image && product.image.length > 0) {
      const firstImage = product.image[0];
      
      // If it's external URL, return directly
      if (firstImage.startsWith('http')) {
        return firstImage;
      }
      
      // If it's base64, return directly
      if (firstImage.startsWith('data:')) {
        return firstImage;
      }
    }
    
    // Fallback to images array
    if (product.images && product.images.length > 0) {
      return product.images[0];
    }
    
    // Default fallback
    return 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=400&fit=crop&crop=center';
  };

  const getHoverImage = () => {
    // Check if product has hover_image property and it's a valid URL
    if ((product as any).hover_image && (product as any).hover_image.startsWith('http')) {
      return (product as any).hover_image;
    }
    
    // Fallback to hover_image_url property
    if (product.hover_image && product.hover_image.startsWith('http')) {
      return product.hover_image;
    }
    
    return null;
  };

  const mainImageUrl = getMainImage();
  const hoverImageUrl = getHoverImage();

  return (
    <article 
      className={`flex flex-col h-full bg-white shadow-sm hover:shadow-lg transition-all duration-300 group cursor-pointer ${className}`}
      onClick={handleCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Product Image */}
      <div className="w-full flex-shrink-0 relative overflow-hidden">
        {/* Main image with hover effect */}
        <img
          src={isHovered && hoverImageUrl ? hoverImageUrl : mainImageUrl}
          alt={product.name}
          className="h-[250px] sm:h-[300px] md:h-[380px] lg:h-[438px] object-cover w-full transition-opacity duration-300"
          loading="lazy"
        />
      </div>
      
      {/* Product Info - takes remaining space */}
      <div className="bg-[rgba(238,238,238,1)] flex flex-col justify-between p-4 sm:p-6 flex-grow" style={{ fontFamily: "'NectoMono', monospace" }}>
        <div className="flex flex-col">
          {/* Product Name and Price on same line */}
          <div className="flex justify-between items-start">
            <h3 className={`text-black font-light leading-tight flex-1 pr-3 ${
              product.name.length > 10 ? 'text-sm sm:text-base' : 'text-base'
            }`}>
              {product.name}
            </h3>
            
            {/* Price and weight on right - aligned with tea name */}
            <div className="flex flex-col items-end text-right flex-shrink-0">
              {hasDiscount ? (
                <>
                  <span className="text-black font-light" style={{ fontSize: '16px' }}>
                    {product.sale_price} EUR
                  </span>
                  <span className="text-gray-500 line-through font-light" style={{ fontSize: '16px' }}>
                    {product.price} EUR
                  </span>
                </>
              ) : (
                <span className="text-black font-light" style={{ fontSize: '16px' }}>
                  {product.price} EUR
                </span>
              )}
              {product.weight && (
                <span className="text-[rgba(173,29,24,1)] mt-1 font-light" style={{ fontSize: '16px' }}>
                  {formatWeight(product.weight)}
                </span>
              )}
            </div>
          </div>
          
          {/* Description below - hidden on mobile */}
          <div className="mt-[6px] hidden sm:block">
            <p className="text-[rgba(80,80,80,1)] text-sm sm:text-base leading-relaxed font-light" style={{ fontFamily: "'Inter', sans-serif" }}>
              {SmartTranslationService.translateDescription(product.short_description || product.description, currentLanguage)}
            </p>
          </div>
        </div>
      </div>
      
      {/* Add to Cart Button - always at bottom */}
      {quantity === 0 ? (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleAddToCart();
          }}
          disabled={isLoading || (product.stock !== undefined && product.stock <= 0)}
          className="bg-[rgba(226,226,226,1)] flex w-full items-center justify-center gap-2 text-base text-black font-light p-4 sm:p-6 border-[rgba(209,209,209,1)] border-t hover:bg-[rgba(216,216,216,1)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
          style={{ fontFamily: "'NectoMono', monospace" }}
        >
          <span>
            {isLoading 
              ? `${t('addToCart')}...` 
              : (product.stock !== undefined && product.stock <= 0)
                ? t('outOfStock')
                : t('addToCart')
            }
          </span>
        </button>
      ) : (
        <div className="bg-[rgba(226,226,226,1)] flex w-full items-center justify-between gap-2 text-base text-black font-light p-4 sm:p-6 border-[rgba(209,209,209,1)] border-t flex-shrink-0" style={{ fontFamily: "'NectoMono', monospace" }}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              updateQuantity(product.id, quantity - 1);
            }}
            className="flex items-center justify-center w-8 h-8 hover:bg-[rgba(216,216,216,1)] rounded-full transition-colors"
          >
            -
          </button>
          <span className="flex-1 text-center">
            {t('inCart')} ({quantity})
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              // Check stock limit before incrementing
              if (product.stock !== undefined && quantity >= product.stock) {
                toast.error(t('stockLimitReached'), {
                  description: t('onlyItemsAvailable').replace('{count}', product.stock.toString()),
                  position: "bottom-left",
                  style: {
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '12px 16px',
                    fontSize: '14px',
                    fontWeight: '300',
                    color: '#000'
                  },
                  className: 'custom-toast-error'
                });
                return;
              }
              updateQuantity(product.id, quantity + 1);
            }}
            disabled={product.stock !== undefined && quantity >= product.stock}
            className="flex items-center justify-center w-8 h-8 hover:bg-[rgba(216,216,216,1)] rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            +
          </button>
        </div>
      )}
    </article>
  );
};