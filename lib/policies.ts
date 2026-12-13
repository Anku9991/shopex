import { site } from "@/lib/site";

/**
 * Store policies. Razorpay reviews these pages during account activation.
 * Have them checked by your CA / lawyer and edit to match how you operate.
 */
type Page = { title: string; intro: string; sections: { h: string; p: string[] }[] };
const r = (n: number) => `₹${n / 100}`;

export const POLICIES: Record<string, Page> = {
  about: {
    title: "About Shopex",
    intro: `${site.name} is ${site.tagline.toLowerCase()} — an online store for textiles, cosmetics, electronics and jewellery, run by ${site.legalName}.`,
    sections: [
      { h: "What we sell", p: ["Handwoven and printed textiles, makeup and skincare, everyday electronics and fashion jewellery. Every product is sourced from the brand, an authorised distributor or the artisan who made it."] },
      { h: "How we work", p: [`Orders are packed and dispatched within ${site.dispatchDays} working days and delivered across India in ${site.deliveryDays} days. You can pay online through Razorpay or with cash on delivery.`] },
    ],
  },
  contact: {
    title: "Contact us",
    intro: "We’re here to help with orders, returns, payments and product questions.",
    sections: [
      { h: "Customer care", p: [`Email: ${site.email}`, `Phone / WhatsApp: ${site.phone} (Mon–Sat, 10 am – 7 pm)`, "We reply to every message within one working day."] },
      { h: "Registered address", p: [site.legalName, site.address, ...(site.gstin ? [`GSTIN: ${site.gstin}`] : [])] },
    ],
  },
  "shipping-policy": {
    title: "Shipping policy",
    intro: `We deliver to all serviceable PIN codes in India.`,
    sections: [
      { h: "Charges", p: [`Delivery is free on orders of ${r(site.freeShippingMin)} or more after discounts. Below that, a flat ${r(site.shippingFee)} applies.`, `Cash on delivery carries a ${r(site.codFee)} handling fee.`] },
      { h: "Timelines", p: [`Orders are dispatched within ${site.dispatchDays} working days of confirmation and usually arrive in ${site.deliveryDays} working days. Remote areas may take longer.`, "You’ll receive the courier name and tracking number by email once your order ships. You can also check it on the Track order page."] },
      { h: "Failed deliveries", p: ["The courier attempts delivery up to three times. If an order is returned to us undelivered, prepaid orders are refunded minus shipping charges."] },
    ],
  },
  returns: {
    title: "Returns & refunds",
    intro: `You can return most items within ${site.returnDays} days of delivery.`,
    sections: [
      { h: "Eligibility", p: ["Items must be unused, unwashed and in their original packaging with tags.", "For hygiene reasons opened cosmetics, earrings and innerwear cannot be returned unless they arrived damaged or wrong.", "Electronics are covered by the brand warranty after the return window; we will help you raise a claim."] },
      { h: "How to return", p: [`Email ${site.email} or message us on WhatsApp with your order number and photos within ${site.returnDays} days of delivery. We arrange a reverse pickup where available.`] },
      { h: "Refunds", p: ["Once the item passes a quality check (2–3 working days after it reaches us), we refund prepaid orders to the original payment method. Banks usually take 5–7 working days to credit it.", "Cash-on-delivery orders are refunded by bank transfer or UPI to the account you share with us."] },
      { h: "Cancellations", p: ["You can cancel any order before it ships by contacting us. Prepaid cancellations are refunded in full."] },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro: `This policy explains what ${site.legalName} collects when you use ${site.name} and how it is used.`,
    sections: [
      { h: "What we collect", p: ["Your name, email, phone number and delivery address when you order; order history; and basic device and usage data to keep the site secure and fast.", "Payments are processed by Razorpay. We never see or store your card, UPI PIN or bank credentials."] },
      { h: "How we use it", p: ["To deliver your orders, send order updates, provide customer support, prevent fraud and meet legal and tax obligations. We send marketing emails only if you subscribe, and every email has an unsubscribe link."] },
      { h: "Sharing", p: ["We share only what’s needed with our courier partners, payment gateway and hosting providers. We do not sell your personal data."] },
      { h: "Your choices", p: [`You can ask us to access, correct or delete your data by writing to ${site.email}. We keep order records as required by Indian tax law.`] },
    ],
  },
  terms: {
    title: "Terms of use",
    intro: `By using ${site.name} you agree to these terms. ${site.name} is operated by ${site.legalName}.`,
    sections: [
      { h: "Orders and pricing", p: ["All prices are in Indian rupees and include applicable taxes. An order is confirmed when you receive a confirmation from us. We may cancel an order if a product is unavailable, mispriced or if we suspect fraud; any payment is refunded in full."] },
      { h: "Product information", p: ["We try to show colours and details accurately, but screens vary and handmade textiles may differ slightly from photos."] },
      { h: "Coupons", p: ["Coupons can’t be exchanged for cash, are limited to one per order and may be withdrawn at any time."] },
      { h: "Governing law", p: ["These terms are governed by the laws of India. Disputes are subject to the courts at the city of our registered office."] },
    ],
  },
};
