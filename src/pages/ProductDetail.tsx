import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { SmartTranslationService } from '@/utils/smartTranslation';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/Header';
import { toast } from 'sonner';
import { tursoDb } from '@/integrations/turso/client';
import { useQuery } from '@tanstack/react-query';
import type { Product } from '@/lib/database';
import UserOrdersSection from '@/components/UserOrdersSection';
// import { Helmet } from 'react-helmet-async';

const fetchProduct = async (productId: string): Promise<Product | null> => {
  console.log('🔍 Fetching product from Turso...', productId);
  const tursoProduct = await tursoDb.getProduct(productId);
  
  if (tursoProduct) {
    console.log('📦 Product fetched successfully:', {
      id: tursoProduct.id,
      name: tursoProduct.name,
      price: tursoProduct.price,
      sale_price: tursoProduct.sale_price,
      additional_images: tursoProduct.additional_images
    });
    return tursoProduct;
  }
  
  return null;
};

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart, updateQuantity, cart } = useCart();
  const { t, currentLanguage } = useLanguage();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right' | null>(null);
  const [isOrdersVisible, setIsOrdersVisible] = useState(false);

  // Use React Query for real-time product data
  const { 
    data: product, 
    isLoading: loading, 
    error,
    refetch 
  } = useQuery({
    queryKey: ['product', id],
    queryFn: () => fetchProduct(id!),
    enabled: !!id,
    refetchInterval: 5000, // Refetch every 5 seconds for real-time updates
    staleTime: 0, // Always consider data stale
    retry: 1
  });

  // Handle navigation on error or missing product
  useEffect(() => {
    if (error) {
      console.error('Error fetching product:', error);
      toast.error(t('error'));
      navigate('/');
    } else if (!loading && !product && id) {
      navigate('/404');
    }
  }, [error, loading, product, navigate, id]);

  // Get all product images (main + additional)
  const getProductImages = () => {
    if (!product) return [];
    
    const images = [];
    
    console.log('DEBUG DETAIL - Full product data:', product);
    console.log('DEBUG DETAIL - image_url:', product.image_url);
    console.log('DEBUG DETAIL - additional_images:', (product as any).additional_images);
    
    // Add main image
    if (product.image_url) {
      images.push(product.image_url);
    }
    
    // Add additional images if available (these are all the extra images)
    if ((product as any).additional_images) {
      const additionalImages = (product as any).additional_images.split(',').filter((img: string) => img.trim());
      console.log('DEBUG DETAIL - Parsed additional images:', additionalImages);
      images.push(...additionalImages);
    }
    
    console.log('DEBUG DETAIL - Final images array:', images);
    
    // If no images, add default
    if (images.length === 0) {
      images.push('https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&h=600&fit=crop&crop=center');
    }
    
    return images;
  };

  // Navigation functions with smooth animation
  const goToPrevImage = () => {
    const images = getProductImages();
    if (images.length <= 1 || isTransitioning) return;
    
    setIsTransitioning(true);
    setSlideDirection('left'); // Slide to left
    
    setTimeout(() => {
      setSelectedImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
      setSlideDirection(null);
      setIsTransitioning(false);
    }, 300);
  };

  const goToNextImage = () => {
    const images = getProductImages();
    if (images.length <= 1 || isTransitioning) return;
    
    setIsTransitioning(true);
    setSlideDirection('right'); // Slide to right
    
    setTimeout(() => {
      setSelectedImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
      setSlideDirection(null);
      setIsTransitioning(false);
    }, 300);
  };

  // Mouse drag functions
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStartX(e.clientX);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    // Optional: Add visual feedback during drag
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    
    const dragDistance = e.clientX - dragStartX;
    const threshold = 50; // minimum pixels to trigger navigation
    
    if (Math.abs(dragDistance) > threshold) {
      if (dragDistance > 0) {
        goToPrevImage(); // drag right = previous image
      } else {
        goToNextImage(); // drag left = next image
      }
    }
    setDragStartX(0);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    setDragStartX(0);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        goToPrevImage();
      } else if (e.key === 'ArrowRight') {
        goToNextImage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleAddToCart = () => {
    if (!product) return;
    
    if (product.stock <= 0) {
      toast.error(t('outOfStock'));
      return;
    }
    
    const cartProduct = {
      id: product.id,
      name: product.name,
      description: product.description || '',
      short_description: product.short_description,
      price: product.price,
      sale_price: product.sale_price,
      stock: product.stock,
      weight: product.weight || '',
      image: product.image_url ? [product.image_url] : []
    };
    
    addToCart(cartProduct);
    
    // Auto-open cart after adding product
    const cartButton = document.querySelector('button[onclick*="setIsCartOpen"]') as HTMLButtonElement;
    if (cartButton) {
      cartButton.click();
    } else {
      // Fallback: Find cart button by checking for cart icon image
      const cartButtons = Array.from(document.querySelectorAll('button')).filter(btn => {
        const img = btn.querySelector('img');
        return img && img.alt && img.alt.toLowerCase().includes('cart');
      });
      if (cartButtons.length > 0) {
        (cartButtons[0] as HTMLButtonElement).click();
      }
    }
    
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
  };

  if (loading) {
    return (
      <div className="bg-white flex flex-col overflow-hidden items-center">
        <Header />
        <div className="flex items-center justify-center flex-1 min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p>{t('loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white flex flex-col overflow-hidden items-center">
        <Header />
        <div className="flex items-center justify-center flex-1 min-h-[400px]">
          <div className="text-center">
            <p className="text-red-600 mb-4">{t('error')}: {error instanceof Error ? error.message : t('error')}</p>
            <div className="flex gap-4">
              <Button onClick={() => refetch()}>{t('loading')}</Button>
              <Button variant="outline" onClick={() => navigate('/')}>{t('home')}</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-white flex flex-col overflow-hidden items-center">
        <Header />
        <div className="flex items-center justify-center flex-1 min-h-[400px]">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">{t('noResults')}</h1>
            <Button onClick={() => navigate('/')}>{t('home')}</Button>
          </div>
        </div>
      </div>
    );
  }

  const hasDiscount = product.sale_price && product.sale_price > 0 && product.sale_price < product.price;
  
  // Get current quantity in cart
  const cartItem = cart.find(item => item.id === product.id);
  const quantity = cartItem?.quantity || 0;

  // TODO: Add structured data for SEO later

  return (
    <div className="bg-white flex flex-col overflow-hidden items-center">
      <Header onOrdersClick={() => setIsOrdersVisible(true)} />
      
      <main className="w-full bg-gray-100 min-h-screen">
        {/* Back button */}
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-3 sm:pb-4">
          <button 
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('back')}</span>
          </button>
        </div>

        {/* Product content */}
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-6 md:pb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 lg:gap-12">
              
              {/* Left side - Product images with gallery */}
              <div className="flex flex-col gap-2">
                {/* Main image with navigation */}
                <div className="relative flex justify-center group">
                  <img
                    src={getProductImages()[selectedImageIndex] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=800&fit=crop&crop=center'}
                    alt={product.name}
                    className={`w-full h-[300px] sm:h-[350px] md:h-[550px] object-cover rounded-lg select-none transition-opacity duration-300 ease-in-out ${
                      isDragging ? 'cursor-grabbing' : 'cursor-grab'
                    } ${isTransitioning ? 'opacity-0' : 'opacity-100'}`}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseLeave}
                    draggable={false}
                  />
                  
                  {/* Navigation arrows - only show if multiple images */}
                  {getProductImages().length > 1 && (
                    <>
                      {/* Previous button */}
                      <button
                        onClick={goToPrevImage}
                        className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-all duration-200 z-10"
                        aria-label={t('previous')}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      
                      {/* Next button */}
                      <button
                        onClick={goToNextImage}
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-all duration-200 z-10"
                        aria-label={t('next')}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      
                      {/* Image counter */}
                      <div className="absolute bottom-2 right-2 bg-black/50 text-white px-2 py-1 rounded text-sm opacity-0 group-hover:opacity-100 transition-opacity">
                        {selectedImageIndex + 1} / {getProductImages().length}
                      </div>
                    </>
                  )}
                </div>
                
                {/* Thumbnail gallery */}
                {getProductImages().length > 1 && (
                  <div className="flex gap-2 justify-center">
                    {getProductImages().map((image, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          if (!isTransitioning && index !== selectedImageIndex) {
                            setIsTransitioning(true);
                            
                            setTimeout(() => {
                              setSelectedImageIndex(index);
                              setIsTransitioning(false);
                            }, 300);
                          }
                        }}
                        className={`border-2 rounded-md overflow-hidden transition-all duration-200 ${
                          selectedImageIndex === index ? 'border-gray-400' : 'border-gray-300 hover:border-gray-500'
                        }`}
                      >
                        <img
                          src={image}
                          alt={`${product.name} thumbnail ${index + 1}`}
                          className="w-20 h-20 object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right side - Product info */}
              <div className="flex flex-col gap-4" style={{ fontFamily: "'NectoMono', monospace" }}>
                {/* Product info container - responsive height */}
                <div className="flex flex-col min-h-[300px] md:h-[550px]">
                  {/* Product info section */}
                  <div className="flex-1 flex flex-col justify-between pt-2 sm:pt-4">
                    {/* Top section - Name and Description */}
                    <div className="space-y-4 sm:space-y-6">
                      {/* Product name */}
                      <h1 className="text-xl sm:text-2xl font-medium text-black" style={{ fontFamily: "'Junge', serif" }}>
                        {product.name}
                      </h1>

                      {/* Description */}
                      <div>
                        <p className="text-sm text-gray-700 leading-relaxed" style={{ fontFamily: "'Inter', sans-serif" }}>
                          {SmartTranslationService.translateDescription(product.description || product.short_description, currentLanguage)}
                        </p>
                      </div>
                    </div>

                    {/* Middle section - Tea Preparation */}
                    <div className="space-y-2 sm:space-y-3 py-8">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-black">{t('amount')}:</span>
                          <span className="text-sm text-gray-700">
                            {(product as any).preparation_amount || '1-2'} 
                            {(product as any).preparation_amount && !((product as any).preparation_amount).toLowerCase().includes('tsp') && !((product as any).preparation_amount).toLowerCase().includes('tbsp') && !((product as any).preparation_amount).toLowerCase().includes('teaspoon') && !((product as any).preparation_amount).toLowerCase().includes('tablespoon') ? ' tsp' : ''}
                            {!(product as any).preparation_amount ? ' tsp' : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-black">{t('temperature')}:</span>
                          <span className="text-sm text-gray-700">
                            {(product as any).preparation_temperature || '80-85'}
                            {(product as any).preparation_temperature && !((product as any).preparation_temperature).includes('°') ? '°C' : ''}
                            {!(product as any).preparation_temperature ? '°C' : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-black">{t('steepTime')}:</span>
                          <span className="text-sm text-gray-700">
                            {(product as any).preparation_steep_time || '2-3'}
                            {(product as any).preparation_steep_time && !((product as any).preparation_steep_time).toLowerCase().includes('min') && !((product as any).preparation_steep_time).toLowerCase().includes('sec') && !((product as any).preparation_steep_time).toLowerCase().includes('hour') ? ' minutes' : ''}
                            {!(product as any).preparation_steep_time ? ' minutes' : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-black">{t('taste')}:</span>
                          <span className="text-sm text-gray-700">{(product as any).preparation_taste || 'Delicate and refreshing'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Spacer for bottom section */}
                    <div></div>
                  </div>

                  {/* Weight and Price side by side - closer to button */}
                  <div className="flex items-center justify-between mb-4">
                    {/* Weight */}
                    {product.weight && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-black">{t('weight')}:</span>
                        <span className="text-sm text-[rgba(173,29,24,1)]">{product.weight}g</span>
                      </div>
                    )}

                    {/* Price */}
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-black">{t('price')}:</span>
                      <div className="flex items-center gap-2">
                        {hasDiscount && (
                          <span className="text-gray-500 line-through text-sm">
                            {product.price} EUR
                          </span>
                        )}
                        <span className="text-lg text-[rgba(173,29,24,1)] font-light">
                          {hasDiscount ? product.sale_price : product.price} EUR
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Add to Cart Button - at bottom */}
                  {quantity === 0 ? (
                    <button
                      onClick={handleAddToCart}
                      disabled={product.stock <= 0}
                      className="w-full bg-[rgba(226,226,226,1)] hover:bg-[rgba(216,216,216,1)] text-black font-normal py-4 sm:py-6 transition-colors disabled:opacity-50 disabled:cursor-not-allowed rounded-lg"
                    >
                      {product.stock <= 0 ? t('outOfStock') : t('addToCart')}
                    </button>
                  ) : (
                    <div className="w-full bg-[rgba(226,226,226,1)] flex items-center text-base text-black font-normal py-4 sm:py-6 rounded-lg">
                      <button
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        className="flex items-center justify-center w-10 h-10 hover:bg-[rgba(216,216,216,1)] rounded-full transition-colors ml-4"
                      >
                        -
                      </button>
                      <span className="flex-1 text-center">
                        {t('inCart')} ({quantity})
                      </span>
                      <button
                        onClick={() => {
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
                        className="flex items-center justify-center w-10 h-10 hover:bg-[rgba(216,216,216,1)] rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed mr-4"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
        </div>
      </main>
      
      <UserOrdersSection 
        isVisible={isOrdersVisible} 
        onClose={() => setIsOrdersVisible(false)} 
      />
    </div>
  );
};

export default ProductDetail;