import React from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useCart } from '@/context/CartContext';
import { ShoppingCart, Plus, Minus, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CartSidebar: React.FC<CartSidebarProps> = ({ isOpen, onClose }) => {
  const { cart, updateQuantity, removeFromCart, getTotalPrice, getTotalItems } = useCart();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleCheckout = () => {
    // Simply redirect to checkout page where user can fill shipping info properly
    onClose();
    navigate('/checkout');
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-full sm:w-96 p-0 flex flex-col h-full bg-white" style={{ fontFamily: "'NectoMono', monospace" }}>
        <SheetHeader className="px-6 py-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-xl font-light text-black flex items-center gap-3">
              <ShoppingCart className="w-4 h-4 stroke-1" />
              {t('cart')}
              {getTotalItems() > 0 && (
                <span className="text-sm bg-gray-200 text-black px-2 py-1 rounded-full font-light">
                  {getTotalItems()}
                </span>
              )}
            </SheetTitle>
          </div>
        </SheetHeader>

        {/* Cart Items */}
        <div className="flex-1 overflow-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500" style={{ fontFamily: "'Inter', sans-serif" }}>{t('emptyCart')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => {
                const imageUrl = item.image?.[0] || item.images?.[0] || 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=150';
                const displayPrice = item.sale_price || item.price;

                return (
                  <div key={item.id} className="bg-gray-100 p-4 flex items-start gap-4">
                    {/* Product Image */}
                    <img 
                      src={imageUrl} 
                      alt={item.name}
                      className="w-16 h-16 object-cover rounded"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=150';
                      }}
                    />
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="font-light text-sm text-black mb-2 line-clamp-2" style={{ fontFamily: "'Inter', sans-serif" }}>
                        {item.name}
                      </h3>
                      
                      <div className="flex items-center justify-between">
                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQuantity(item.id, Math.max(0, item.quantity - 1))}
                            className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="w-3 h-3 stroke-2" />
                          </button>
                          
                          <span className="text-sm font-light px-3 py-1 bg-white rounded border min-w-[2rem] text-center" style={{ fontFamily: "'Inter', sans-serif" }}>
                            {item.quantity}
                          </span>
                          
                          <button
                            onClick={() => {
                              if (item.quantity < item.stock) {
                                updateQuantity(item.id, item.quantity + 1);
                              }
                            }}
                            className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50"
                            disabled={item.quantity >= item.stock}
                          >
                            <Plus className="w-3 h-3 stroke-2" />
                          </button>
                        </div>

                        {/* Price and Remove */}
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="text-sm font-light text-red-600" style={{ fontFamily: "'Inter', sans-serif" }}>
                              €{displayPrice.toFixed(2)}
                            </div>
                            {item.sale_price && item.sale_price < item.price && (
                              <div className="text-xs text-gray-400 line-through" style={{ fontFamily: "'Inter', sans-serif" }}>
                                €{item.price.toFixed(2)}
                              </div>
                            )}
                          </div>
                          
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center hover:bg-red-100 hover:text-red-600 transition-colors"
                          >
                            <X className="w-3 h-3 stroke-2" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer with Total and Checkout */}
        {cart.length > 0 && (
          <div className="border-t bg-white px-6 py-4 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-lg font-light text-black" style={{ fontFamily: "'Inter', sans-serif" }}>{t('total')}:</span>
              <span className="text-lg font-light text-red-600" style={{ fontFamily: "'Inter', sans-serif" }}>
                €{getTotalPrice().toFixed(2)}
              </span>
            </div>
            
            <Button
              onClick={handleCheckout}
              className="w-full bg-gray-200 text-black hover:bg-gray-300 border border-gray-300 rounded-lg py-3 font-light"
              variant="outline"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              {t('continueToCheckout')}
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};