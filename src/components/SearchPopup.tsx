import React, { useState, useEffect, useRef } from 'react';
import { X, Search, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { searchClient, SearchProduct, ALGOLIA_INDEX_NAME } from '@/config/algolia';
import { useLanguage } from '@/context/LanguageContext';
import { SmartTranslationService } from '@/utils/smartTranslation';

interface SearchPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchPopup: React.FC<SearchPopupProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { t, currentLanguage } = useLanguage();

  // Focus input when popup opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Clear results when popup closes
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
      setError(null);
    }
  }, [isOpen]);


  // Search function with debounce
  useEffect(() => {
    const delayedSearch = setTimeout(async () => {
      if (query.trim().length < 2) {
        setResults([]);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        // Search with Algolia (v5 syntax)
        const { results } = await searchClient.search({
          requests: [
            {
              indexName: ALGOLIA_INDEX_NAME,
              query: query,
              hitsPerPage: 10,
              attributesToRetrieve: [
                'objectID',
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
              filters: 'in_stock:true'
            }
          ]
        });
        
        const searchResults = results[0]?.hits as SearchProduct[] || [];
        setResults(searchResults);
        
      } catch (err: any) {
        console.error('Algolia search error:', err);
        if (err?.message?.includes('does not exist')) {
          setError(t('searchIndexNotReady'));
        } else {
          setError(t('searchUnavailable'));
        }
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300); // 300ms debounce

    return () => clearTimeout(delayedSearch);
  }, [query]);

  const handleProductClick = (product: SearchProduct) => {
    navigate(`/product/${product.objectID}`);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  const formatPrice = (product: SearchProduct) => {
    const hasDiscount = product.sale_price && product.sale_price > 0 && product.sale_price < product.price;
    
    if (hasDiscount) {
      return (
        <div className="text-right">
          <div className="text-sm text-gray-500 line-through">
            €{product.price.toFixed(2)}
          </div>
          <div className="text-lg font-semibold text-green-600">
            €{product.sale_price!.toFixed(2)}
          </div>
        </div>
      );
    }

    return (
      <div className="text-lg font-semibold text-gray-900">
        €{product.price.toFixed(2)}
      </div>
    );
  };

  const getMainImage = (imageUrl: string[] | string) => {
    if (Array.isArray(imageUrl)) {
      return imageUrl[0] || '/placeholder-product.jpg';
    }
    
    try {
      const parsed = JSON.parse(imageUrl);
      return parsed[0] || '/placeholder-product.jpg';
    } catch {
      return imageUrl || '/placeholder-product.jpg';
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-lg w-full max-w-2xl mt-20 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ fontFamily: "'NectoMono', monospace" }}
      >
        {/* Header */}
        <div className="flex items-center border-b px-4 py-3">
          <Search className="w-5 h-5 text-gray-400 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('searchPlaceholder')}
            className="flex-1 text-lg outline-none placeholder-gray-400"
          />
          <button
            onClick={onClose}
            className="ml-3 p-1 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
              <span className="ml-3 text-gray-600">{t('loading')}</span>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center py-8 text-red-600">
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && query.trim().length >= 2 && results.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-gray-500">
              <Package className="w-12 h-12 mb-2" />
              <span>{t('noResults')} "{query}"</span>
            </div>
          )}

          {!loading && !error && results.length > 0 && (
            <div className="divide-y divide-gray-100">
              {results.map((product) => (
                <button
                  key={product.objectID}
                  onClick={() => handleProductClick(product)}
                  className="w-full p-4 hover:bg-gray-50 transition-colors text-left flex items-center gap-4"
                >
                  <img
                    src={getMainImage(product.image_url)}
                    alt={product.name}
                    className="w-12 h-12 object-cover rounded"
                  />
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">
                      {product.name}
                    </h3>
                    <p className="text-sm text-gray-500 truncate">
                      {SmartTranslationService.translateDescription(product.description, currentLanguage)}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                        {product.category}
                      </span>
                      {!product.in_stock && (
                        <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                          {t('outOfStock')}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex-shrink-0">
                    {formatPrice(product)}
                  </div>
                </button>
              ))}
            </div>
          )}

          {!query.trim() && (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <Search className="w-16 h-16 mb-4" />
              <span className="text-lg">{t('startTypingToSearch')}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};