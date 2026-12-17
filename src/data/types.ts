/**
 * Domain types shared by the storefront, the admin and (later) the real backend.
 * Keep these framework-free: they become the API contract in production.
 */

export type Audience = 'women' | 'men' | 'kids' | 'unisex';
export type Collection = 'women' | 'men' | 'kids' | 'sport' | 'seasonal';
export type ShoeType =
  | 'heels' | 'boots' | 'ankle-boots' | 'winter-boots' | 'sneakers' | 'sport' | 'loafers' | 'dress' | 'flats' | 'kids';

export type ProductStatus = 'published' | 'hidden';

/** Image reference: a key in the image manifest, or a data: URL from an admin upload. */
export type ImageRef = string;

export type ColorFamily = 'black' | 'white' | 'brown' | 'beige' | 'grey' | 'pink' | 'red' | 'blue' | 'green' | 'silver';

export interface ProductColor {
  id: string;
  name: string;
  hex: string;
  family: ColorFamily;
  images: ImageRef[];
}

export interface Product {
  id: string;
  slug: string;
  code: string;
  name: string;
  audience: Audience;
  collections: Collection[];
  type: ShoeType;
  price: number;
  description: string;
  features: string[];
  colors: ProductColor[];
  sizes: number[];
  status: ProductStatus;
  isNew: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  /** Demo flag: temporary sample product, never presented as verified TUGCH inventory. */
  sample: boolean;
}

export interface Branch {
  id: string;
  name: string;
  shortName: string;
  address: string;
  /** Only Branch 1's address is verified; others stay labelled until the client supplies them. */
  verified: boolean;
  phone: string;
  note?: string;
}

/** `${productId}|${colorId}|${size}` */
export type VariantKey = string;

export interface StockCell {
  onHand: number;
  reserved: number;
}

/** variantKey -> branchId -> cell */
export type Inventory = Record<VariantKey, Record<string, StockCell>>;

export type MovementType = 'receive' | 'adjust' | 'transfer-out' | 'transfer-in' | 'sale' | 'reserve' | 'release' | 'dispatch';

export interface StockMovement {
  id: string;
  at: string;
  type: MovementType;
  key: VariantKey;
  branchId: string;
  /** Change to on-hand (receive/adjust/sale/dispatch/transfer) or reserved (reserve/release). */
  qty: number;
  note?: string;
  ref?: string;
  by: string;
}

export type FulfillmentMethod = 'delivery' | 'pickup' | 'province';
export type PaymentPreference = 'transfer' | 'cash';

export type OrderStatus = 'new' | 'proposed' | 'confirmed' | 'shipped' | 'ready' | 'completed' | 'cancelled';

/** Staff counter-offer when the requested size/branch can't be confirmed (Stage A.2). */
export interface Proposal {
  itemIndex: number;
  /** What the customer asked for. */
  fromSize: number;
  fromBranchId?: string;
  /** What staff can offer instead. */
  size: number;
  branchId: string;
  reason: string;
  at: string;
  by: string;
}
export type PaymentStatus = 'unpaid' | 'verified';

export interface OrderItem {
  productId: string;
  colorId: string;
  size: number;
  qty: number;
  unitPrice: number;
  name: string;
  colorName: string;
  code: string;
  image?: ImageRef;
}

export interface Allocation {
  key: VariantKey;
  branchId: string;
  qty: number;
}

export interface OrderEvent {
  at: string;
  label: string;
  by: string;
  note?: string;
}

export interface Order {
  id: string;
  number: string;
  createdAt: string;
  source: 'web' | 'messenger' | 'phone';
  customer: { name: string; phone: string; note?: string };
  fulfillment: {
    method: FulfillmentMethod;
    district?: string;
    address?: string;
    province?: string;
    branchId?: string;
    /** Customer-facing promise shown at checkout, e.g. "Өнөөдөр хүргэх боломжтой". */
    promise: string;
  };
  paymentPreference: PaymentPreference;
  items: OrderItem[];
  subtotal: number;
  /** null = fee not yet known (provincial delivery). */
  deliveryFee: number | null;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  allocations: Allocation[];
  /** True once stock left the shelf; guards against double deduction. */
  stockCommitted: boolean;
  proposal?: Proposal;
  history: OrderEvent[];
  demo: true;
}

export interface SaleLine {
  productId: string;
  colorId: string;
  size: number;
  qty: number;
  unitPrice: number;
  name: string;
}

export interface StoreSale {
  id: string;
  number: string;
  at: string;
  branchId: string;
  lines: SaleLine[];
  total: number;
  method: 'cash' | 'transfer' | 'card';
  by: string;
}

export type Role = 'admin' | 'moderator';

export interface StaffMember {
  id: string;
  name: string;
  role: Role;
  branchId: string;
  initials: string;
}

export type NotificationKind = 'order' | 'stock' | 'payment' | 'product' | 'system';

export interface AdminNotification {
  id: string;
  at: string;
  kind: NotificationKind;
  title: string;
  body: string;
  link?: string;
  read: boolean;
}

export interface StoreSettings {
  announcement: { enabled: boolean; messages: string[] };
  delivery: {
    ubFee: number;
    cutoffHour: number;
    sameDayEnabled: boolean;
    pickupEnabled: boolean;
    provinceEnabled: boolean;
    provinceNote: string;
  };
  contact: {
    phone: string;
    facebookUrl: string;
    messengerUrl: string;
  };
  /** Shown to the customer only after staff confirm the order. Unknown today — left blank on purpose. */
  payment: { bankName: string; accountName: string; accountNumber: string };
  lowStockThreshold: number;
  /** Minimum share of offered sizes in stock before staff are nudged not to publish. */
  minSizeCoverage: number;
}

export interface DemoDB {
  schema: number;
  seededAt: string;
  products: Product[];
  inventory: Inventory;
  branches: Branch[];
  orders: Order[];
  sales: StoreSale[];
  movements: StockMovement[];
  notifications: AdminNotification[];
  settings: StoreSettings;
  staff: StaffMember[];
  counters: { order: number; sale: number };
}

export interface CartLine {
  id: string;
  productId: string;
  colorId: string;
  size: number;
  qty: number;
  addedAt: string;
}

export interface ClientState {
  cart: CartLine[];
  wishlist: string[];
  /** Order numbers this browser placed — powers "my orders" without accounts. */
  myOrders: string[];
  activeStaffId: string;
  demoBannerDismissed: boolean;
}
