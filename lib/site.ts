/**
 * Business settings. Edit these before going live — they appear in the
 * footer, policy pages, invoices and checkout.
 */
const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
  "http://localhost:3000"
).replace(/\/+$/, "");

export const site = {
  name: "Shopex",
  tagline: "One store, endless choices",
  description:
    "Shop handwoven textiles, cosmetics, electronics and jewellery at Shopex. Genuine products, easy returns and cash on delivery across India.",
  url: siteUrl,
  // TODO: replace with your registered business details
  legalName: "Shopex Retail",
  email: "support@shopex.in",
  phone: "+91 90000 00000",
  whatsapp: "919000000000",
  address: "Your registered business address, City, State, PIN",
  gstin: "",
  instagram: "https://instagram.com/",
  youtube: "https://youtube.com/",
  facebook: "https://facebook.com/",
  x: "https://x.com/",
  // Commerce rules (paise)
  freeShippingMin: 99900,
  shippingFee: 7900,
  codFee: 4900,
  codMaxOrder: 1000000,
  returnDays: 7,
  dispatchDays: "1–2",
  deliveryDays: "3–7",
  // minutes an unpaid online order keeps stock reserved
  pendingOrderTtlMinutes: 30,
} as const;
