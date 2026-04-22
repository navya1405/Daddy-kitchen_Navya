# Frontend Import Plan

**Branch:** `frontend-import`
**Goal:** Rebuild public-facing pages with improved design, responsive layouts, and proper shadcn foundation.

---

## Current State Analysis

### Main Tree (`apps/web`)
- **Framework:** Next.js 15 with App Router
- **UI Library:** shadcn/ui (radix-nova style) - 9 components installed
- **State:** React Query + localStorage cart
- **Auth:** better-auth (email/password)
- **Styling:** Tailwind CSS v4 with CSS variables

### Sasi-Initial Tree (Reference)
- **Framework:** React + Vite + React Router
- **UI Library:** Custom components + Framer Motion
- **State:** Redux Toolkit + React Query
- **Pages:** 21 customer pages, full e-commerce flow

### Key Differences
| Aspect | Main Tree | Sasi-Initial | Target |
|--------|-----------|--------------|--------|
| Routing | Next.js App Router | React Router | Keep Next.js |
| State | React Query + Context | Redux Toolkit | Keep React Query + Zustand |
| UI | shadcn primitives | Custom components | shadcn + custom extensions |
| Responsive | Basic | Mobile-only | Full responsive |
| Design | Generic | Swiggy-clone | Distinctive identity |

---

## Design Direction

### Problems with Current Design
1. **Generic food-app aesthetic** - Orange + cream is overused
2. **Mobile tunnel vision** - No tablet/desktop consideration
3. **No brand story** - What makes "Daddy's Kitchen" special?
4. **Inconsistent polish** - Some screens refined, others rushed

### Proposed Design Identity: "Home Kitchen Warmth"
Instead of copying Swiggy/Zomato's corporate delivery aesthetic, lean into the "Daddy's Kitchen" name:

**Color Evolution:**
```css
/* Current - Generic */
--primary: #ff6600;        /* Standard food-app orange */
--card: #fff6e9;           /* Cream */

/* Proposed - Warmer, More Distinct */
--primary: #c2410c;        /* Burnt orange / terracotta */
--primary-soft: #fdba74;   /* Soft peach */
--accent: #166534;         /* Deep green (herbs/fresh) */
--surface-warm: #fef3c7;   /* Warm cream */
--surface-cool: #f0fdf4;   /* Mint wash */
```

**Typography:**
- Headlines: Slightly more character (consider: DM Serif Display for headings, Inter for body)
- Less ALL-CAPS eyebrows, more natural hierarchy

**Visual Language:**
- Soft illustrations over stock photos
- Hand-drawn accents (not emojis)
- Texture: subtle grain, paper-like feel
- Rounded but not bubbly (sophisticated warmth)

---

## Phase 1: Foundation & Design System Preview

**Goal:** Establish design tokens, install components, AND build a visual showcase page so you can see and approve the design direction before proceeding.

### 1.1 Design Tokens Update
- [x] Update `globals.css` with new color palette
- [x] Add typography scale (heading sizes, line heights)
- [x] Define spacing scale
- [x] Add animation tokens (transitions, durations)
- [x] Create shadow scale (subtle, medium, elevated)

### 1.2 shadcn Components to Install
```bash
# Core UI
pnpm dlx shadcn@latest add avatar
pnpm dlx shadcn@latest add separator
pnpm dlx shadcn@latest add skeleton
pnpm dlx shadcn@latest add sheet
pnpm dlx shadcn@latest add drawer
pnpm dlx shadcn@latest add tabs
pnpm dlx shadcn@latest add scroll-area
pnpm dlx shadcn@latest add aspect-ratio

# Forms
pnpm dlx shadcn@latest add textarea
pnpm dlx shadcn@latest add checkbox
pnpm dlx shadcn@latest add radio-group
pnpm dlx shadcn@latest add switch

# Feedback
pnpm dlx shadcn@latest add toast
pnpm dlx shadcn@latest add alert
pnpm dlx shadcn@latest add progress

# Navigation
pnpm dlx shadcn@latest add navigation-menu
pnpm dlx shadcn@latest add breadcrumb
pnpm dlx shadcn@latest add dropdown-menu
```

### 1.3 Layout Components
- [x] `PublicLayout` - Responsive shell with header/footer
- [x] `MobileNav` - Bottom navigation (mobile only)
- [x] `DesktopNav` - Top navigation bar
- [x] `PageContainer` - Max-width wrapper with responsive padding
- [x] `SectionContainer` - Content sections with consistent spacing

### 1.4 Shared UI Extensions
- [x] `KitchenCard` - Restaurant/kitchen card component
- [x] `MenuItemCard` - Food item card with add-to-cart
- [x] `PriceDisplay` - Formatted price with optional strike-through
- [x] `RatingBadge` - Star rating display
- [x] `DeliveryEstimate` - Time estimate chip
- [x] `QuantityStepper` - +/- quantity control
- [x] `EmptyState` - No results/empty cart states

### 1.5 Design Preview Page (Critical)

Build a **`/dev/design-system`** page that showcases everything before moving to Phase 2.

**Page Sections:**

1. **Color Palette**
   - All colors rendered as swatches
   - Primary, accent, surfaces, text colors
   - See them side by side

2. **Typography**
   - Heading hierarchy (h1-h6)
   - Body text, captions, labels
   - Font weights in use

3. **Component Gallery**
   - Buttons (all variants, sizes, states)
   - Inputs, selects, checkboxes
   - Cards (kitchen card, menu item card)
   - Badges, chips, pills
   - Navigation samples

4. **Sample Compositions**
   - Mock "Kitchen Card Grid" (3-4 cards)
   - Mock "Menu Item List" (3-4 items)
   - Mock "Cart Summary" panel
   - Mock "Header + Hero" section

5. **Responsive Preview**
   - Show how components adapt
   - Mobile vs tablet vs desktop frames

**Why this matters:**
- You see the full visual language before building pages
- Easy to tweak colors/spacing without redoing work
- Acts as a living style guide for future development
- Catch "this feels off" moments early

**Deliverables:**
- [x] Updated design tokens in `globals.css`
- [x] 15+ new shadcn components installed (18 added)
- [x] 5 layout components
- [x] 7 shared UI extensions
- [x] **`/dev/design-system` preview page with all components rendered**
- [x] Zustand stores created (`stores/cart.ts`, `stores/user-preferences.ts`, `stores/checkout.ts`)

### Phase 1 Checkpoint

After Phase 1, you review the `/dev/design-system` page and decide:
- **Approve** → Proceed to Phase 2
- **Tweak** → Adjust colors/typography/spacing, iterate
- **Pivot** → Major direction change if needed

No wasted effort on full pages until the foundation feels right.

---

## Phase 2: Home Page

**Goal:** Build a distinctive, responsive home page that sets the brand tone.

### Reference
- Sasi-initial: `/home/ajay/work/daddys-kitchen-sasi-intial/app/(customer)/home/page.tsx`
- Current: `/home/ajay/work/daddys-kitchen/apps/web/app/(public)/page.tsx`

### 2.1 Page Sections
1. **Hero Section**
   - Welcome message with location
   - Search bar (prominent)
   - Quick category chips
   - NOT a promo carousel (feels cheap)

2. **Active Order Banner** (if applicable)
   - Show current order status
   - Quick link to tracking

3. **Kitchens Near You**
   - Grid on desktop (3-4 columns)
   - Horizontal scroll on mobile
   - Card: Image, name, cuisine tags, rating, delivery time

4. **Categories Browse**
   - Visual category cards (Biryani, Pizza, Burgers, etc.)
   - Grid layout, not cramped

5. **Popular Dishes**
   - Curated items across kitchens
   - "Add to cart" quick action

6. **Promo Strip** (subtle)
   - Single banner, not carousel
   - Dismissible

### 2.2 Responsive Breakpoints
```
Mobile (<640px): Single column, bottom nav, horizontal scrolls
Tablet (640-1024px): 2 columns, top nav, grid layouts
Desktop (>1024px): 3-4 columns, sidebar potential, full nav
```

### 2.3 Components Needed
- [x] `HomeHero`
- [x] `SearchBar` (with recent searches)
- [x] `CategoryChips` (+ `CategoryCard`, `CategoryGrid`)
- [x] `KitchenGrid` (+ `KitchenListItem`)
- [x] `KitchenCard` (from Phase 1)
- [x] `PopularDishes` (+ `DishCardHorizontal`)
- [x] `PromoBanner` (+ `PromoGrid`, `PromoStrip`)
- [x] `ActiveOrderBanner`

**Deliverables:**
- [x] Responsive home page
- [x] 8 page-specific components (components/home/)

---

## Phase 3: Kitchen/Outlet Page

**Goal:** Menu browsing experience that works across devices.

### Reference
- Sasi-initial: `/home/ajay/work/daddys-kitchen-sasi-intial/app/(customer)/kitchen/[kitchenId]/page.tsx`
- Current: `/home/ajay/work/daddys-kitchen/apps/web/app/(public)/outlets/[outletCode]/page.tsx`

### 3.1 Page Structure
1. **Kitchen Header**
   - Hero image (or fallback pattern)
   - Name, cuisine, rating, delivery time
   - Favorite button

2. **Sticky Navigation**
   - Category tabs (scrollable)
   - Search within menu
   - Filter chips (Veg/Non-veg, Rating)

3. **Menu Sections**
   - Category headers with item count
   - Item cards with quick-add
   - Expandable item details

4. **Floating Cart Summary**
   - Item count, total
   - "View Cart" / "Checkout" CTA

### 3.2 Components Needed
- [ ] `KitchenHeader`
- [ ] `MenuCategoryNav`
- [ ] `MenuSection`
- [ ] `MenuItemCard` (enhanced)
- [ ] `MenuItemDetail` (sheet/dialog)
- [ ] `FloatingCartBar`
- [ ] `MenuFilters`

**Deliverables:**
- Responsive kitchen/menu page
- 7 page-specific components

---

## Phase 4: Cart & Checkout

**Goal:** Streamlined cart and checkout flow.

### Reference
- Sasi-initial:
  - `/home/ajay/work/daddys-kitchen-sasi-intial/app/(customer)/cart/page.tsx`
  - `/home/ajay/work/daddys-kitchen-sasi-intial/app/(customer)/checkout/page.tsx`
- Current: `/home/ajay/work/daddys-kitchen/apps/web/app/(public)/outlets/[outletCode]/checkout/page.tsx`

### 4.1 Cart Page/Drawer
- Item list with quantity controls
- Kitchen grouping (if multi-kitchen)
- Coupon input
- Price breakdown
- Proceed to checkout CTA

### 4.2 Checkout Page
- Delivery address selection/entry
- Delivery/Pickup toggle
- Payment method selection
- Order summary
- Place order CTA

### 4.3 Components Needed
- [ ] `CartDrawer` (mobile) / `CartSidebar` (desktop)
- [ ] `CartItem`
- [ ] `CouponInput`
- [ ] `PriceSummary`
- [ ] `AddressSelector`
- [ ] `AddressForm`
- [ ] `DeliveryToggle`
- [ ] `PaymentMethods`
- [ ] `OrderSummary`

**Deliverables:**
- Cart drawer/page
- Checkout page
- 9 checkout-related components

---

## Phase 5: Search & Discovery

**Goal:** Fast, helpful search experience.

### Reference
- Sasi-initial: `/home/ajay/work/daddys-kitchen-sasi-intial/app/(customer)/search/page.tsx`
- Current: `/home/ajay/work/daddys-kitchen/apps/web/app/(public)/search/page.tsx`

### 5.1 Search Features
- Instant search with debounce
- Recent searches (localStorage)
- Category filters
- Sort options (relevance, rating, price, time)
- Results: kitchens + items mixed

### 5.2 Components Needed
- [ ] `SearchPage`
- [ ] `SearchInput` (with clear, voice?)
- [ ] `SearchFilters`
- [ ] `SearchResults`
- [ ] `RecentSearches`
- [ ] `NoResults`

**Deliverables:**
- Search page
- 6 search-related components

---

## Phase 6: Order Tracking

**Goal:** Real-time order status and tracking.

### Reference
- Sasi-initial:
  - `/home/ajay/work/daddys-kitchen-sasi-intial/app/(customer)/orders/page.tsx`
  - `/home/ajay/work/daddys-kitchen-sasi-intial/app/(customer)/tracking/[orderId]/page.tsx`
- Current: `/home/ajay/work/daddys-kitchen/apps/web/app/(public)/orders/[orderNumber]/page.tsx`

### 6.1 Order History
- List of past orders
- Status badges
- Reorder action
- Order details expansion

### 6.2 Live Tracking
- Order status timeline
- ETA display
- Map view (future)
- Contact rider (future)

### 6.3 Components Needed
- [ ] `OrdersListPage`
- [ ] `OrderCard`
- [ ] `OrderDetail`
- [ ] `OrderTimeline`
- [ ] `StatusBadge`
- [ ] `LiveTracker`

**Deliverables:**
- Orders list page
- Order detail/tracking page
- 6 order-related components

---

## Phase 7: User Account

**Goal:** Profile and settings management.

### Reference
- Sasi-initial: `/home/ajay/work/daddys-kitchen-sasi-intial/app/(customer)/profile/page.tsx`
- Current: `/home/ajay/work/daddys-kitchen/apps/web/app/(public)/account/page.tsx`

### 7.1 Account Sections
- Profile info
- Saved addresses
- Payment methods (future)
- Order history shortcut
- Preferences
- Logout

### 7.2 Components Needed
- [ ] `AccountPage`
- [ ] `ProfileSection`
- [ ] `AddressManager`
- [ ] `PreferencesPanel`

**Deliverables:**
- Account page
- 4 account-related components

---

## Phase 8: Auth Pages

**Goal:** Clean, on-brand authentication.

### Reference
- Sasi-initial: `/home/ajay/work/daddys-kitchen-sasi-intial/app/login/page.tsx`
- Current: `/home/ajay/work/daddys-kitchen/apps/web/app/(public)/login/page.tsx`

### 8.1 Auth Screens
- Login (email/password)
- Sign up
- Forgot password
- OTP verification (future)

### 8.2 Design Notes
- Full-page centered card
- Subtle background pattern (not blobs)
- Social login buttons (Google, Apple - future)
- Form validation feedback

### 8.3 Components Needed
- [ ] `AuthLayout`
- [ ] `LoginForm`
- [ ] `SignupForm`
- [ ] `ForgotPasswordForm`
- [ ] `SocialAuthButtons`

**Deliverables:**
- Login page
- Signup page
- 5 auth-related components

---

## Implementation Order

```
Phase 1: Foundation (Required first)
    ↓
Phase 2: Home Page (Entry point)
    ↓
Phase 3: Kitchen Page (Core flow)
    ↓
Phase 4: Cart & Checkout (Complete purchase)
    ↓
Phase 5: Search (Discovery)
    ↓
Phase 6: Order Tracking (Post-purchase)
    ↓
Phase 7: Account (User management)
    ↓
Phase 8: Auth (Polish last)
```

---

## State Management

### Decision: Zustand

Client-side state will use **Zustand** with persist middleware.

**Why Zustand:**
- Lightweight (~1kb), minimal boilerplate
- Excellent devtools support
- Built-in persist middleware for localStorage
- Works seamlessly with React Query (server state)
- Simple, intuitive API

### Stores to Create

```typescript
// stores/cart.ts
export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) => set((state) => ({
        items: [...state.items, item]
      })),
      removeItem: (id) => set((state) => ({
        items: state.items.filter(i => i.id !== id)
      })),
      updateQuantity: (id, qty) => set((state) => ({
        items: state.items.map(i => i.id === id ? { ...i, quantity: qty } : i)
      })),
      clear: () => set({ items: [] }),
      get total() { return get().items.reduce((sum, i) => sum + i.price * i.quantity, 0) },
      get itemCount() { return get().items.reduce((sum, i) => sum + i.quantity, 0) },
    }),
    { name: 'dk-cart' }
  )
)

// stores/user-preferences.ts
export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      dietaryFilter: 'all', // 'all' | 'veg' | 'non-veg'
      selectedAddress: null,
      recentSearches: [],
      setDietaryFilter: (filter) => set({ dietaryFilter: filter }),
      setSelectedAddress: (address) => set({ selectedAddress: address }),
      addRecentSearch: (query) => set((state) => ({
        recentSearches: [query, ...state.recentSearches.filter(s => s !== query)].slice(0, 10)
      })),
    }),
    { name: 'dk-preferences' }
  )
)

// stores/checkout.ts
export const useCheckoutStore = create<CheckoutStore>((set) => ({
  deliveryMode: 'delivery', // 'delivery' | 'pickup'
  appliedCoupon: null,
  deliveryInstructions: '',
  setDeliveryMode: (mode) => set({ deliveryMode: mode }),
  applyCoupon: (coupon) => set({ appliedCoupon: coupon }),
  setDeliveryInstructions: (instructions) => set({ deliveryInstructions: instructions }),
  reset: () => set({ deliveryMode: 'delivery', appliedCoupon: null, deliveryInstructions: '' }),
}))
```

### State Responsibilities

| Store | Purpose | Persisted |
|-------|---------|-----------|
| `useCartStore` | Shopping cart items, quantities | Yes |
| `usePreferencesStore` | User preferences, recent searches, selected address | Yes |
| `useCheckoutStore` | Checkout session state (coupon, delivery mode) | No |

**Server state** (outlets, menus, orders) stays in **React Query**.

---

## File Structure (Target)

```
apps/web/
├── app/
│   ├── (public)/
│   │   ├── layout.tsx          # Public layout with nav
│   │   ├── page.tsx            # Home
│   │   ├── search/
│   │   ├── outlets/[code]/
│   │   │   ├── page.tsx        # Kitchen menu
│   │   │   └── checkout/
│   │   ├── orders/
│   │   │   ├── page.tsx        # Order history
│   │   │   └── [number]/       # Order detail
│   │   ├── account/
│   │   ├── login/
│   │   └── signup/
│   └── globals.css
├── components/
│   ├── ui/                     # shadcn components
│   ├── layout/                 # Layout components
│   │   ├── public-header.tsx
│   │   ├── public-footer.tsx
│   │   ├── mobile-nav.tsx
│   │   └── page-container.tsx
│   ├── home/                   # Home page components
│   ├── kitchen/                # Kitchen/menu components
│   ├── cart/                   # Cart components
│   ├── checkout/               # Checkout components
│   ├── search/                 # Search components
│   ├── orders/                 # Order components
│   ├── account/                # Account components
│   └── auth/                   # Auth components
├── stores/                     # Zustand stores
│   ├── cart.ts
│   └── user-preferences.ts
├── hooks/                      # Custom hooks
├── lib/                        # Utilities
└── types/                      # TypeScript types
```

---

## Success Criteria

- [ ] All public pages responsive (mobile, tablet, desktop)
- [ ] Lighthouse score > 90 (performance, accessibility)
- [ ] No visual regression from sasi-initial (functionality)
- [ ] Distinctive brand identity (not Swiggy clone)
- [ ] Consistent component usage (shadcn base)
- [ ] Clean TypeScript (no `any` types)
- [ ] Working cart flow (add → checkout)

---

## Notes

- **Don't copy-paste** from sasi-initial - use as reference only
- **shadcn first** - extend only when necessary
- **Mobile-first CSS** - but always consider desktop
- **Accessibility** - proper labels, keyboard nav, focus states
- **Performance** - lazy load images, optimize bundles

---

*Created: 2024-04-17*
*Branch: frontend-import*
*Status: Planning*
