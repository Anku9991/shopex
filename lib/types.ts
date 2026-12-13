export type Category = {
  id: string; slug: string; name: string; tagline: string | null;
  image_url: string | null; sort_order: number; is_active: boolean;
};

export type Product = {
  id: string; slug: string; name: string; brand: string | null; description: string;
  details: { label: string; value: string }[];
  category_id: string; price: number; mrp: number; sku: string | null;
  stock: number; low_stock_threshold: number;
  options: string[]; option_label: string | null; images: string[];
  badge: string | null; is_active: boolean; is_featured: boolean;
  rating: number | null; rating_count: number; created_at: string;
  category?: Pick<Category, "slug" | "name"> | null;
};

export type OrderStatus = "pending" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled" | "returned";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type Order = {
  id: string; order_number: string; access_token: string; user_id: string | null;
  email: string; phone: string; customer_name: string;
  shipping_address: { line1: string; line2?: string; city: string; state: string; pincode: string };
  subtotal: number; discount: number; shipping_fee: number; cod_fee: number; total: number;
  coupon_code: string | null; payment_method: "online" | "cod" | "wallet"; payment_status: PaymentStatus;
  status: OrderStatus; razorpay_order_id: string | null; razorpay_payment_id: string | null;
  tracking_number: string | null; courier: string | null; admin_note: string | null;
  created_at: string; updated_at: string;
  order_items?: OrderItem[];
};

export type WalletTransaction = {
  id: number;
  user_id: string;
  amount: number;
  balance_after: number;
  kind: "topup" | "purchase" | "refund";
  note: string | null;
  order_id: string | null;
  created_at: string;
};

export type OrderItem = {
  id: number; order_id: string; product_id: string | null; product_name: string;
  product_slug: string | null; image_url: string | null; option: string | null;
  unit_price: number; quantity: number;
};

export type Coupon = {
  code: string; description: string | null; kind: "percent" | "flat"; value: number;
  max_discount: number | null; min_order: number; usage_limit: number | null; used_count: number;
  starts_at: string | null; expires_at: string | null; is_active: boolean;
};
