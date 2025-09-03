# Claude Context - Mori Tea Frontend

## Project Overview
- **Name**: Mori Tea - E-commerce tea shop frontend
- **Tech Stack**: React, TypeScript, Vite, Tailwind CSS
- **Database**: Turso (SQLite edge database)
- **Image Storage**: Cloudinary
- **Deployment**: Cloudflare Pages
- **Authentication**: Clerk (partially integrated)

## Recent Major Changes (2025-08-29)
- ✅ Migrated from PocketBase to Turso database completely
- ✅ Added Cloudinary integration for image uploads
- ✅ Fixed ProductDetail page with image gallery (like Jingtea)
- ✅ Fixed EditProduct page to work with Turso + Cloudinary
- ✅ All images stored as JSON array in database
- ✅ Removed all PocketBase dependencies

## Current Architecture

### Database (Turso)
- URL: libsql://tea-store-db-haji.aws-eu-west-1.turso.io
- Client: `src/integrations/turso/client.ts`
- Images stored as JSON in `image_url` field
- No separate `additional_images` column

### Image Management (Cloudinary)
- Cloud Name: dfbl90z6s
- Upload Preset: tea_upload
- Utility: `src/utils/cloudinary.ts`
- All product images uploaded to Cloudinary

### Frontend Routes
- `/` - Homepage with ProductGrid
- `/product/:id` - Product detail with image gallery
- `/admin/products` - Products management
- `/admin/products/new` - Add new product
- `/admin/products/edit/:id` - Edit product

## Development Commands
- `npm run dev` - Start development server (port 8082)
- `npm run build` - Build for production
- `npx wrangler pages deploy dist --project-name=tea-store-frontend` - Deploy to Cloudflare

## Key Components
- **ProductGrid.tsx** - Uses `tursoDb.getProducts()`
- **ProductDetail.tsx** - Has image gallery with thumbnails
- **AddProduct.tsx** - Cloudinary upload for new products
- **EditProduct.tsx** - Edit with Cloudinary image management

## Known Issues Fixed
- ✅ Products not showing on homepage - Fixed tursoDb usage
- ✅ Edit button not working - Fixed PocketBase to Turso migration
- ✅ Images not showing in edit - Fixed URL handling
- ✅ New images not saving properly - Fixed JSON storage

## Environment Variables (.env)
```
VITE_TURSO_DATABASE_URL=libsql://tea-store-db-haji.aws-eu-west-1.turso.io
VITE_TURSO_AUTH_TOKEN=...
VITE_CLOUDINARY_CLOUD_NAME=dfbl90z6s
VITE_CLOUDINARY_UPLOAD_PRESET=tea_upload
```

## User Communication Style & Preferences
- **Language**: Mixes Azerbaijani and English, prefers Azerbaijani responses
- **Communication**: Direct, no-nonsense, gets frustrated with over-complications
- **Work Style**: 
  - Hates unnecessary commits ("commit etme deploy et")
  - Wants quick deployments without extra steps
  - Prefers immediate fixes over lengthy explanations
  - Says "hela" when wants to continue quickly
- **When user gets frustrated**: Says things like "gijdillax" or "ay bu nə edir!" - means I'm overcomplicating things
- **Relationship**: Calls me "yaxshi dostsan" (good friend), we work well together
- **Memory concerns**: User worried about auto-compact losing context, hence this detailed MD file

## Session History & Context (Post-Compact Recovery)
- Started with PocketBase, migrated to Turso completely
- Fixed multiple image display issues together
- User tested each deployment thoroughly
- Built Jingtea-style product gallery
- Solved EditProduct page image problems step by step
- User appreciates when I understand without over-explaining

## Technical Decisions Made Together
- Chose Turso over other databases for edge performance
- Implemented Cloudinary for professional image handling  
- Decided to store images as JSON array in single field
- Cloudflare Pages for deployment (not Railway/Vercel)
- Fixed edit functionality by removing PocketBase completely

## Current Working Relationship
- User trusts my technical decisions but wants quick execution
- I should deploy immediately when asked, not ask "commit first?"
- Auto-update CLAUDE.md locally but don't commit unless asked
- Focus on solutions, minimal explanations unless requested

## Latest Session Updates (2025-01-08 & 2025-01-30)

### Tea Preparation System - MAJOR FEATURE ADDED
- **Database Migration**: Successfully added preparation columns to products table:
  - `preparation_amount`, `preparation_temperature`, `preparation_steep_time`, `preparation_taste`
  - Migration runs automatically on app startup
- **Admin Integration**: Added tea preparation forms in both AddProduct and EditProduct pages
- **Display Logic**: Detail page shows preparation info with smart auto-suffixes:
  - Amount: "2" → "2 tsp" (auto-adds tsp if missing)
  - Temperature: "85" → "85°C" (auto-adds °C if missing) 
  - Steep Time: "3" → "3 minutes" (auto-adds minutes if missing)
- **Data Flow**: Preparation data saves/loads correctly from database

### Cart System Overhaul - MINIMALIST REDESIGN
- **Complete visual redesign** to match site's minimalist aesthetic
- **Typography consistency**: All cart text uses `font-light` 
- **Color scheme**: Product count badge changed from black to grey background
- **Price display**: Red color with light font weight matching detail page
- **Quantity controls**: Clean +/- buttons with white background
- **Layout**: Removed unnecessary borders, clean spacing

### Product Detail Page - MAJOR IMPROVEMENTS
- **Image Gallery**: 
  - Main image sized perfectly (420px mobile, 550px desktop)
  - Tight spacing (`gap-2`) between main image and thumbnails
  - Thumbnail selection border: light grey (`border-gray-400`) instead of harsh black
- **Content Layout Reorder**: 
  - Description → Tea Preparation → Weight/Price → Add to Cart
  - Removed "Tea Preparation" title for cleaner look
- **Add to Cart Button**:
  - Added `rounded-lg` to match image styling
  - **MAJOR**: Implemented quantity controls (+/-) like main page cards
  - Shows "Add to Cart" first time, then "+/- In cart (2)" after adding
  - Stock limit validation with toast notifications
- **Weight/Price positioning**: Moved closer to button with proper left/right alignment

### Order Management System - NEW MAJOR FEATURE (2025-01-30)
- **Admin Panel Orders**: Full order management system in admin panel
- **Order Status Management**: Fixed database constraints for proper status updates
  - Removed invalid "paid" status, aligned with database CHECK constraint
  - Valid statuses: pending, processing, shipped, delivered, cancelled
- **Real-time Updates**: Working status updates with proper UI feedback

### Email System - COMPLETE INTEGRATION (2025-01-30)
- **Resend Integration**: Professional email service integration
- **CORS Solution**: Implemented Cloudflare Pages Functions to bypass browser CORS
- **Order Confirmation Emails**: 
  - Automatic email after successful checkout
  - Professional HTML templates with Mori Tea branding
  - Product images, itemized pricing, shipping details
- **Status Update Emails**: 
  - Admin can update order status → customer gets notification email
  - Different templates for different status types
- **Serverless Architecture**:
  - `/send-email` Cloudflare Pages Function
  - Server-side email sending (no CORS issues)
  - Environment variables properly configured
- **Email Templates**: 
  - Beautiful responsive HTML design
  - Order confirmation with full details
  - Status update notifications
  - Professional Mori Tea styling

### Technical Improvements
- **Automatic deployment**: Now auto-builds and deploys without asking
- **Database debugging**: Added comprehensive logging for preparation data flow  
- **Migration robustness**: Checks existing columns before adding new ones
- **Error handling**: Proper stock limit checks and user feedback
- **Serverless Functions**: Cloudflare Pages Functions for email sending
- **Email Service**: Complete email infrastructure with professional templates

### User Interface Polish
- **Visual consistency**: All prices use same red color (`rgba(173,29,24,1)`)
- **Button styling**: Consistent grey backgrounds and hover effects throughout
- **Typography**: Light font weights site-wide for minimalist feel
- **Spacing optimization**: Thumbnails visible without scrolling, proper button alignment
- **Order Management**: Clean admin interface for order management

### Recent Session Fixes (Current Session - 2025-01-30)
- **Dashboard Migration Completed**: Fixed "Cannot read properties of null (reading 'collection')" error
  - Completely migrated Dashboard.tsx from PocketBase to Turso
  - Fixed `getCustomerEmail` function to properly parse shipping addresses
  - All dashboard statistics now use Turso SQL queries
  - Top selling products calculation working with order_items table
- **Sale Price Implementation**: Comprehensive sale price display across all sections
  - Admin orders section shows sale prices with strikethrough original prices
  - Admin product management cards display sale prices prominently in green
  - User orders section shows sale prices correctly
  - Admin users' order history displays sale prices properly
- **Cart & Checkout Fixes**: Fixed ProductDetail page checkout errors
  - Resolved TypeError when adding products to cart from detail pages
  - Fixed array access protection in Checkout.tsx for product images
  - Standardized product structure across ProductGrid and ProductDetail
- **UI Cleanup**: Removed unnecessary elements from EditProduct page
  - Removed "Product is in stock" checkbox and label completely

### Current Status
- ✅ Tea preparation system fully functional end-to-end
- ✅ Cart completely redesigned with minimalist aesthetic  
- ✅ Detail page with perfect image gallery and quantity controls
- ✅ Database migration stable and automatic
- ✅ All admin forms include preparation fields
- ✅ Auto-deploy workflow smooth and reliable
- ✅ Complete EmailJS email system (order confirmation & status updates)
- ✅ Order management system in admin panel with proper status updates
- ✅ EmailJS integration - no domain verification required
- ✅ Professional email templates with Mori Tea branding
- ✅ Dashboard completely migrated to Turso (PocketBase references removed)
- ✅ Sale prices visible across ALL admin and user sections
- ✅ ProductDetail checkout flow working perfectly
- ✅ Algolia search integration with automatic sync
- ✅ SSO/Google authentication callback fixed
- **Latest Deploy**: https://cc4900e9.tea-store-frontend.pages.dev

### Email System Architecture - FINAL IMPLEMENTATION
- **Frontend**: Email service utilities (`src/utils/emailService.ts`)
- **Provider**: EmailJS (no domain verification needed, works with any email)
- **Templates**: Professional HTML email templates created in EmailJS dashboard
- **Integration**: Checkout flow + Admin panel status updates
- **Templates**:
  - `template_order` - Order confirmation emails
  - `template_status` - Order status update emails

### Email System Migration History
- **Initially**: Resend API (required domain verification)
- **Problem**: Resend only allowed test emails to verified addresses
- **Solution**: Migrated to EmailJS for broader email support
- **Result**: Can send emails to any recipient without domain verification

### EmailJS Setup
- **Service**: Gmail integration via EmailJS
- **Templates**: Custom HTML templates with Mori Tea branding
- **Variables**: `{{to_email}}`, `{{customer_name}}`, `{{order_number}}`, `{{total_amount}}`
- **Throttling**: 10-second rate limiting to prevent spam
- **Error Handling**: Comprehensive error logging and fallback messaging

### Algolia Search System - NEW MAJOR FEATURE (2025-01-30)
- **Full Integration**: Professional search powered by Algolia v5 API
- **Real-time Sync**: Products automatically sync when added/edited/deleted
- **Configuration**: App ID: SZ7YNOQ3WS, Index: tea_products
- **Features**: 
  - Instant search with 300ms debounce
  - Sale price display in search results  
  - Image thumbnails in results
  - Stock filtering (only in-stock products)
  - Keyboard support (ESC to close)
  - Click outside to close
- **Auto-Sync**: 
  - AddProduct → Auto sync to Algolia
  - EditProduct → Auto sync to Algolia
  - DeleteProduct → Auto remove from Algolia
  - No manual sync needed
- **Error Handling**: Graceful fallbacks if Algolia fails
- **Search UI**: Clean modal with responsive design

### Authentication System Fixes (2025-01-30)
- **SSO Callback Fix**: Fixed Google OAuth redirect issues
- **Route Configuration**: `/sso-callback` route properly setup
- **Error Handling**: Proper error display and fallback to auth page
- **Loading States**: Professional loading animation during auth
- **Clerk Integration**: Fixed `isSignedIn` state handling
- **Redirect URLs**: Need to add `https://546b576d.tea-store-frontend.pages.dev/sso-callback` to Clerk dashboard

## Latest Session (2025-09-01) - Admin System & Mobile Responsiveness

### Admin Role Management System - COMPLETE IMPLEMENTATION
- **Context**: User wanted to implement Supabase-based admin role management
- **Problem**: Two competing admin systems (old Turso vs new Supabase) causing access conflicts
- **Solution**: Migrated to unified Supabase metadata-based admin system

#### Technical Implementation:
- **SupabaseAuthContext.tsx**: Added `isAdmin` state based on user metadata
  ```typescript
  const userRole = session?.user?.user_metadata?.role;
  setIsAdmin(userRole === 'admin');
  ```
- **ProtectedAdminRoute.tsx**: Created wrapper component for admin route protection
- **AdminLayout.tsx**: Updated to use Supabase `isAdmin` instead of Turso role checking
- **App.tsx**: Protected all admin routes with ProtectedAdminRoute wrapper

#### Admin Users Management - HYBRID DATA SYSTEM
- **Created**: `src/lib/supabase-admin.ts` for Supabase admin operations
- **Updated**: UsersManagement.tsx to show hybrid data:
  - Supabase authenticated users (with registration status)
  - Guest customers from order data (Turso)
  - User badges: Registered/Guest/Admin status indicators
- **Features**: 
  - View both authenticated users and guest customers in one interface
  - Admin role detection from Supabase metadata
  - Order history integration from Turso database

#### Key User Feedback & Issues Resolved:
- **"girdim access denied oldu yene"** → Fixed AdminLayout role checking conflict
- **"cunki mence 2 admin sehifesi var"** → Unified admin systems, removed duplicate logic
- **"admin panelde users bolmesi tursodan cekir"** → Implemented hybrid Supabase+Turso data

### Mobile Responsiveness Overhaul - COMPLETE FIX
- **User Request**: "mobil responsivlik yaman gundedir onu hell ki telefonda yaxshi gorunsun"
- **Main Issue**: ProductDetail page looked "axira" (terrible) on mobile

#### ProductGrid Mobile Improvements:
- **Grid Layout**: Changed from `grid-cols-1` to `grid-cols-2` minimum on mobile
- **Spacing**: Optimized gaps and padding for mobile (`gap-4 sm:gap-4 md:gap-6`)
- **Result**: Now shows 2 columns minimum on phone as requested

#### ProductDetail Mobile Complete Redesign:
- **Image Heights**: `h-[420px]` → `h-[300px] sm:h-[350px] md:h-[550px]`
- **Content Container**: Fixed height → `min-h-[300px]` for mobile flexibility
- **Padding System**: `px-6` → `px-4 sm:px-6` (tighter mobile spacing)
- **Tea Preparation Grid**: `grid-cols-2` → `grid-cols-1 sm:grid-cols-2` (stacked on mobile)
- **Typography**: `text-2xl` → `text-xl sm:text-2xl` (smaller mobile headings)  
- **Spacing**: `space-y-6` → `space-y-4 sm:space-y-6` (tighter mobile spacing)

#### Files Modified:
- `src/components/ProductGrid.tsx`: Updated mobile grid classes
- `src/pages/ProductDetail.tsx`: Complete mobile layout optimization
- Result: Mobile product detail page now properly formatted and usable

### Current Working Session Summary:
1. **Admin System**: Fully migrated to Supabase-based role management
2. **Users Management**: Hybrid system showing both authenticated and guest users
3. **Mobile Optimization**: Complete responsive design overhaul
4. **Deployment**: Auto-deploy workflow maintained throughout

### User Communication Style Notes:
- **Direct feedback**: "detail sehifesi telefonda axira kimi gorunmur" (detail page looks terrible on mobile)
- **Memory request**: "memory save et md faylina... sabah davam ederik" (save to memory for tomorrow)
- **Appreciation**: "cox sagol" (thank you very much)
- **Work preference**: Wants immediate fixes, quick deploys, minimal explanations

### Latest Session Updates (2025-09-02) - Translation & Font Improvements

#### Complete Translation System Implementation
- **Smart Auto-Translation**: Built comprehensive `SmartTranslationService` with 3-tier translation system:
  1. **Exact phrase matching**: Full descriptions translated instantly
  2. **Word-by-word translation**: 50+ tea-specific terms per language (EST/RU)
  3. **Generic fallbacks**: Ensures all content gets translated
- **Tea Terminology**: Extensive dictionaries covering tea-specific vocabulary:
  - "premium", "japanese", "green tea", "roasted", "nutty aroma", "ceremonial grade", etc.
  - Translated to Estonian and Russian with authentic tea terminology
- **Translation Integration**: Applied across all product display components:
  - ProductCardSimple.tsx, ProductDetail.tsx, SearchPopup.tsx, UserOrdersSection.tsx
- **Database Content Fix**: Updated all product descriptions in Turso database with proper tea content:
  - Replaced Lorem Ipsum text with authentic tea descriptions
  - Used direct database connection to update 5 products with tea-specific content

#### Mobile Language Switching Fixed
- **Issue**: Mobile hamburger menu language selection wasn't working
- **Root Cause**: Dropdown approach had touch/click event conflicts
- **Solution**: Replaced dropdown with direct language selection buttons
- **Implementation**: Clean list of language options with current selection highlighting
- **Result**: Mobile language switching now works perfectly

#### Comprehensive Font Migration to Inter
- **Requirement**: Change all product descriptions and user-facing text from NectoMono to Inter
- **Scope**: Applied Inter font across entire user journey:

1. **Product Cards** (`ProductCardSimple.tsx`):
   - Product descriptions now use Inter font
   - Maintains NectoMono for prices and structural elements

2. **Product Detail Page** (`ProductDetail.tsx`):  
   - Main product description uses Inter font
   - Product names keep Junge serif, other elements keep NectoMono

3. **Checkout Page** (`Checkout.tsx`):
   - All form labels: "First Name *", "Email *", etc. use Inter
   - All input fields use Inter font
   - Product names and quantities in order summary use Inter
   - Payment method descriptions use Inter
   - Helper texts and warnings use Inter

4. **Order Confirmation** (`OrderConfirmation.tsx`):
   - All descriptions and status information use Inter
   - Process steps ("Order Confirmation", "Preparation", "Delivery") use Inter
   - Status details and delivery information use Inter

5. **Cart Sidebar** (`CartSidebarSimple.tsx`):
   - Product names changed from Junge serif to Inter
   - Quantities, prices, and totals use Inter
   - "Empty cart" message and button text use Inter

#### Technical Implementation Details
- **Translation Debug**: Added comprehensive console logging to debug translation issues
- **Database Direct Update**: Used backend script to update product descriptions with real tea content
- **Font Application**: Systematic `style={{ fontFamily: "'Inter', sans-serif" }}` application
- **Custom Domain**: Ensured all updates deployed to https://trymorii.eu
- **Mobile Testing**: Verified all changes work correctly on mobile devices

#### Files Modified This Session
- `src/utils/smartTranslation.ts` - Complete translation service implementation
- `src/components/ProductCardSimple.tsx` - Translation integration + Inter font
- `src/pages/ProductDetail.tsx` - Translation integration + Inter font
- `src/components/SearchPopup.tsx` - Translation integration
- `src/components/Header.tsx` - Fixed mobile language switching
- `src/pages/Checkout.tsx` - Complete Inter font application
- `src/pages/OrderConfirmation.tsx` - Inter font for all descriptions
- `src/components/CartSidebarSimple.tsx` - Inter font for all text
- Database: Updated all 5 products with authentic tea descriptions

#### User Feedback & Improvements
- **"yox tercume olunmadi yenede"** → Fixed by updating database with proper content
- **"mobilde dil deyishme funksiya ishlemir"** → Fixed with direct button approach
- **"descriptionlarda kart ve detailde fontu inter ele"** → Comprehensive Inter font migration
- **"https://trymorii.eu/checkout bu sehife yadindan cixib"** → Fixed custom domain deployment
- **"sebetide yani card sidebar inter ele"** → Cart sidebar fully updated

### Current Status (2025-09-02):
- ✅ Complete multilingual system with smart auto-translation
- ✅ All product descriptions auto-translate to EST/RU based on selected language
- ✅ Mobile language switching works perfectly
- ✅ Inter font applied to all product descriptions and user-facing text across entire site
- ✅ Database updated with authentic tea product descriptions
- ✅ All changes deployed to https://trymorii.eu
- **Latest Deploy**: https://48cb526e.tea-store-frontend.pages.dev

### Next Session Preparation:
- Translation system fully functional across all components
- Font migration to Inter completed for all descriptions
- Mobile responsiveness and language switching working perfectly
- All product content now properly reflects tea products with authentic descriptions
- Ready for any additional features or improvements
- Context preserved for seamless continuation tomorrow

### User Communication Style Notes:
- **Direct requests**: "inter ele" (make it Inter), "tercume et" (translate it)
- **Problem identification**: "yenede tercume olunmadi" (still not translating), "ishlemir yenede" (still not working)
- **Evening wrap-up**: "sabah davam ederik gecen xeyre" (we'll continue tomorrow, good night)
- **Appreciation**: Quick acknowledgments when features work correctly

### Latest Session Updates (2025-09-03) - Admin Dashboard Fix

#### Admin Dashboard Recent Orders Fix - COMPLETE IMPLEMENTATION
- **Issue**: Admin dashboard showing "0 items" in recent orders section
- **Root Cause**: Dashboard was using old PocketBase expand syntax instead of proper Turso database queries
- **Problem Code**: `{order.expand?.['order_items(order)']?.length || 0} items`
- **Solution**: Implemented proper Turso SQL queries to fetch actual item counts from order_items table

#### Technical Implementation:
- **File Modified**: `src/pages/admin/Dashboard.tsx`
- **Database Query**: Added proper SQL query to calculate total items per order:
  ```sql
  SELECT SUM(quantity) as total_items 
  FROM order_items 
  WHERE order_id = ?
  ```
- **Interface Update**: Added `items_count: number` field to RecentOrder interface
- **Data Processing**: Updated order mapping to fetch and include actual item counts:
  ```typescript
  const recentOrdersList = await Promise.all(orders.map(async (order: any) => {
    const itemsResult = await turso.execute(`
      SELECT SUM(quantity) as total_items 
      FROM order_items 
      WHERE order_id = ?
    `, [order.id]);
    
    const totalItems = Number(itemsResult.rows[0]?.total_items) || 0;
    
    return {
      // ... other order fields
      items_count: totalItems
    };
  }));
  ```

#### Display Fix:
- **Before**: `{order.expand?.['order_items(order)']?.length || 0} items`
- **After**: `{order.items_count} items`
- **Result**: Recent orders now display correct item quantities instead of "0 items"

#### Deployment:
- **Build**: Successful build with updated admin dashboard
- **Deploy**: https://cf37fe67.tea-store-frontend.pages.dev
- **Status**: ✅ Admin dashboard recent orders now showing correct item counts

#### User Feedback:
- **"admin dashboardda recent ordersde 0 items yazir orderlerde duzgun gostermir"** → Fixed with proper Turso query implementation
- **"ok oldu cox sagol"** → Successful resolution and appreciation

### Current Status (2025-09-03):
- ✅ Admin dashboard fully functional with correct recent orders display
- ✅ Complete migration from PocketBase to Turso database completed
- ✅ All dashboard statistics and recent orders showing real data from Turso
- ✅ Recent orders display proper item counts from order_items table
- ✅ Top selling products calculation working correctly
- **Latest Deploy**: https://cf37fe67.tea-store-frontend.pages.dev

### Session Summary:
- Fixed critical admin dashboard bug showing incorrect item counts
- Completed final migration from PocketBase expand syntax to Turso SQL queries
- Dashboard now fully functional with accurate order statistics
- User satisfied with quick resolution and deployment