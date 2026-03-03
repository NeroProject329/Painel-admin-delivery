export type Role = "SUPER_ADMIN" | "STORE_ADMIN";

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
  storeIds: string[];
  stores: { id: string; name: string }[];
};

export type ApiOk<T> = { success: true; data: T };

export type ApiFail = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    stack?: string;
  };
};

export type StoreDTO = {
  id: string;
  name: string;
  domains: string[];
  logoUrl: string;
  bannerUrl: string;
  deliveryFeeCents: number;
  minOrderCents: number;
  etaMin: number;
  etaMax: number;
  isActive: boolean;
};

export type CategoryDTO = {
  id: string;
  storeId: string;
  name: string;
  order: number;
  active: boolean;
};

export type ProductDTO = {
  id: string;
  storeId: string;
  categoryId: string | null;

  name: string;
  description: string;
  sizeLabel: string;

  priceCents: number;
  compareAtCents: number | null;

  discountLabel: string;
  images: string[];

  featured: boolean;
  active: boolean;
};


export type PaymentDTO = {
  id: string;
  provider: "PIXGO";
  status: "PENDING" | "PAID" | "FAILED" | "EXPIRED";
  amountCents: number;
  qrCode: string;
  qrImageUrl: string;
  expiresAt: string | null;
  createdAt: string;
};

export type OrderListItemDTO = {
  id: string;
  storeId: string;
  status:
    | "DRAFT"
    | "AWAITING_PAYMENT"
    | "PAYMENT_CONFIRMED"
    | "CONFIRMED"
    | "PREPARING"
    | "OUT_FOR_DELIVERY"
    | "DELIVERED"
    | "CANCELED";
  totals: {
    itemsTotalCents: number;
    deliveryFeeCents: number;
    totalCents: number;
  };
  customer: { name: string; phone: string };
  createdAt: string;
  payment: null | {
    provider: "PIXGO";
    status: "PENDING" | "PAID" | "FAILED" | "EXPIRED";
    amountCents: number;
    expiresAt: string | null;
  };
};

export type OrderAdminDTO = {
  id: string;
  storeId: string;
  status: OrderListItemDTO["status"];
  customerId: string | null;
  customer: { name: string; phone: string; doc: string };
  address: {
    zip: string;
    street: string;
    number: string;
    district: string;
    city: string;
    uf: string;
    complement: string;
  };
  items: {
    productId: string;
    nameSnapshot: string;
    priceCentsSnapshot: number;
    qty: number;
    notes: string;
  }[];
  totals: OrderListItemDTO["totals"];
  payment: PaymentDTO | null;
  createdAt: string;
  updatedAt: string;
};