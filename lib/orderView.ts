import type { OrderStatus } from "@/lib/types";
export const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "confirmed", label: "Confirmed" }, { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" }, { key: "delivered", label: "Delivered" },
];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Awaiting payment", confirmed: "Confirmed", packed: "Packed", shipped: "Shipped",
  delivered: "Delivered", cancelled: "Cancelled", returned: "Returned",
};
