import React, { useState, useRef, useEffect } from 'react';
import { Menu, X, ChevronDown } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { useSupabaseAuth } from '@/context/SupabaseAuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { CartSidebar } from './CartSidebarSimple';
import { SearchPopup } from './SearchPopup';

interface HeaderProps {
  className?: string;
  onOrdersClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ className = '', onOrdersClick }) => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const { getTotalItems } = useCart();
  const { user, signOut } = useSupabaseAuth();
  const { currentLanguage, setCurrentLanguage, t } = useLanguage();
  const isSignedIn = !!user;
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  const languageOptions = [
    { code: 'EN' as const, label: 'English' },
    { code: 'EST' as const, label: 'Estonian' },
    { code: 'RU' as const, label: 'Russian' }
  ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsLanguageDropdownOpen(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const navigationItems: { label: string; href: string }[] = [
    { label: 'About', href: '/about' }
  ];

  return (
    <>
      <header className={`self-stretch flex w-full items-center justify-between text-sm font-normal leading-none py-3 border-[rgba(239,239,239,1)] border-b ${className}`} style={{ fontFamily: "'NectoMono', monospace" }}>
        <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Logo */}
        <button onClick={() => navigate('/')} className="hover:opacity-80 transition-opacity">
          <img
            src="https://api.builder.io/api/v1/image/assets/TEMP/7d22d1b387c53084b9023edc3e88327476f862b4?placeholderIfAbsent=true"
            alt="Tea Company Logo"
            className="aspect-[4.37] object-contain w-20 md:w-[90px] lg:w-[105px] flex-shrink-0"
          />
        </button>
        
        {/* Desktop Navigation - Hidden */}
        <div className="hidden"></div>

        {/* Right Side - Icons */}
        <div className="flex items-center gap-2 md:gap-3 text-[rgba(76,76,76,1)]">
          
          {/* About Button - Show on tablet+ */}
          <Link
            to="/about"
            className="hidden md:block px-3 py-1.5 text-xs md:text-sm text-[rgba(76,76,76,1)] hover:bg-gray-50 transition-colors rounded whitespace-nowrap"
          >
            {t('about')}
          </Link>
          
          {/* Language Dropdown - Show on tablet+ */}
          <div ref={dropdownRef} className="hidden md:relative md:flex items-center">
            <button 
              onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
              className="flex items-center gap-[3px] pl-2 md:pl-3 pr-1 md:pr-1.5 py-1.5 hover:bg-gray-50 transition-colors rounded"
            >
              <span className="text-xs md:text-sm">{currentLanguage}</span>
              <ChevronDown className="w-2.5 md:w-3 h-2.5 md:h-3" />
            </button>
            
            {isLanguageDropdownOpen && (
              <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[120px]">
                {languageOptions.map((option) => (
                  <button
                    key={option.code}
                    onClick={() => {
                      console.log('🔄 Desktop language button clicked:', option.code);
                      setCurrentLanguage(option.code);
                      setIsLanguageDropdownOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg transition-colors"
                  >
                    {option.code}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Search Icon - Show on tablet+ */}
          <button 
            onClick={() => setIsSearchOpen(true)}
            className="hidden md:block aspect-[1] object-contain w-5 md:w-6 hover:opacity-70 transition-opacity"
          >
            <img
              src="https://api.builder.io/api/v1/image/assets/TEMP/dbe42f7a2a6777f499b0c6e0cb6e210b255341e3?placeholderIfAbsent=true"
              alt="Search"
              className="w-full h-full"
            />
          </button>
          
          {/* User Account - Show on tablet+ */}
          <div ref={userDropdownRef} className="hidden md:relative md:block">
            {isSignedIn ? (
              <>
                <button 
                  onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                  className="aspect-[1] object-contain w-5 md:w-6 hover:opacity-70 transition-opacity"
                  title={`Welcome, ${user?.firstName || 'User'}`}
                >
                  <img
                    src="https://api.builder.io/api/v1/image/assets/TEMP/f6d00f3370ac259b02aa149455d071c73852c30a?placeholderIfAbsent=true"
                    alt="User account"
                    className="w-full h-full"
                  />
                </button>
                
                {isUserDropdownOpen && (
                  <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[140px]">
                    <button
                      onClick={() => {
                        onOrdersClick?.();
                        setIsUserDropdownOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 rounded-t-lg transition-colors"
                    >
                      {t('myOrders')}
                    </button>
                    <button
                      onClick={() => {
                        signOut();
                        setIsUserDropdownOpen(false);
                        navigate('/');
                      }}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 rounded-b-lg transition-colors text-red-600"
                    >
                      {t('signOut')}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button 
                onClick={() => navigate('/auth')}
                className="aspect-[1] object-contain w-5 md:w-6 hover:opacity-70 transition-opacity"
              >
                <img
                  src="https://api.builder.io/api/v1/image/assets/TEMP/f6d00f3370ac259b02aa149455d071c73852c30a?placeholderIfAbsent=true"
                  alt="User account"
                  className="w-full h-full"
                />
              </button>
            )}
          </div>
          
          {/* Cart Button */}
          <button 
            onClick={() => setIsCartOpen(true)}
            className="relative aspect-[1] object-contain w-5 md:w-6 hover:opacity-70 transition-opacity"
          >
            <img
              src="https://api.builder.io/api/v1/image/assets/TEMP/98f20a3e4542a7e60e90d13193239cb2efd2290d?placeholderIfAbsent=true"
              alt="Shopping cart"
              className="w-full h-full"
            />
            {getTotalItems() > 0 && (
              <span className="absolute -top-1.5 md:-top-2 -right-1.5 md:-right-2 bg-[rgba(173,29,24,1)] text-white text-xs rounded-full w-4 h-4 md:w-5 md:h-5 flex items-center justify-center font-medium">
                {getTotalItems()}
              </span>
            )}
          </button>

          {/* Mobile & Tablet Menu Button */}
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="xl:hidden p-1.5 md:p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
        </div>
      </header>

      {/* Mobile & Tablet Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="xl:hidden fixed inset-0 z-50 bg-white">
          <div className="flex flex-col h-full">
            {/* Mobile Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <button onClick={() => navigate('/')} className="hover:opacity-80 transition-opacity">
                <img
                  src="https://api.builder.io/api/v1/image/assets/TEMP/7d22d1b387c53084b9023edc3e88327476f862b4?placeholderIfAbsent=true"
                  alt="Tea Company Logo"
                  className="aspect-[4.37] object-contain w-20"
                />
              </button>
              <button 
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Navigation */}
            <nav className="flex-1 flex flex-col p-4 space-y-2">
              {/* Search */}
              <button 
                onClick={() => {
                  setIsSearchOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center gap-3 p-4 text-lg hover:bg-gray-50 rounded-lg transition-colors text-left"
              >
                <img
                  src="https://api.builder.io/api/v1/image/assets/TEMP/dbe42f7a2a6777f499b0c6e0cb6e210b255341e3?placeholderIfAbsent=true"
                  alt="Search"
                  className="w-5 h-5"
                />
                <span>{t('search')}</span>
              </button>

              {/* Account */}
              {isSignedIn ? (
                <>
                  <button 
                    onClick={() => {
                      onOrdersClick?.();
                      setIsMobileMenuOpen(false);
                    }}
                    className="flex items-center gap-3 p-4 text-lg hover:bg-gray-50 rounded-lg transition-colors text-left"
                  >
                    <img
                      src="https://api.builder.io/api/v1/image/assets/TEMP/f6d00f3370ac259b02aa149455d071c73852c30a?placeholderIfAbsent=true"
                      alt="User orders"
                      className="w-5 h-5"
                    />
                    <span>{t('myOrders')}</span>
                  </button>
                  <button 
                    onClick={() => {
                      signOut();
                      setIsMobileMenuOpen(false);
                      navigate('/');
                    }}
                    className="flex items-center gap-3 p-4 text-lg hover:bg-gray-50 rounded-lg transition-colors text-left text-red-600"
                  >
                    <span>{t('signOut')} ({user?.firstName || 'User'})</span>
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => {
                    navigate('/auth');
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-3 p-4 text-lg hover:bg-gray-50 rounded-lg transition-colors text-left"
                >
                  <img
                    src="https://api.builder.io/api/v1/image/assets/TEMP/f6d00f3370ac259b02aa149455d071c73852c30a?placeholderIfAbsent=true"
                    alt="User account"
                    className="w-5 h-5"
                  />
                  <span>{t('signIn')}</span>
                </button>
              )}

              {/* Navigation Items */}
              {navigationItems.map((item, index) => (
                <Link
                  key={index}
                  to={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center p-4 text-lg hover:bg-gray-50 rounded-lg transition-colors"
                >
                  {item.label}
                </Link>
              ))}

              {/* Language Selection - Direct Buttons */}
              <div className="border-t border-gray-200 pt-4">
                <div className="px-4 py-2 text-sm text-gray-500 font-medium">Select Language</div>
                {languageOptions.map((option) => (
                  <div
                    key={option.code}
                    onClick={() => {
                      console.log('🔄 Mobile language button clicked:', option.code);
                      setCurrentLanguage(option.code);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`flex items-center justify-between p-4 text-lg hover:bg-gray-50 rounded-lg transition-colors cursor-pointer mx-2 my-1 ${
                      currentLanguage === option.code ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                    }`}
                    style={{ touchAction: 'manipulation' }}
                  >
                    <span>{option.label}</span>
                    <span className="text-sm text-gray-500">{option.code}</span>
                  </div>
                ))}
              </div>
            </nav>
          </div>
        </div>
      )}

      {/* Cart Sidebar */}
      <CartSidebar 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
      />

      {/* Search Popup */}
      <SearchPopup 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
      />
    </>
  );
};
