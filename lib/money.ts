const fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

/** paise → "₹1,299" */
export const inr = (paise: number) => (paise % 100 === 0 ? fmt : fmt2).format(paise / 100);
export const percentOff = (price: number, mrp: number) => (mrp > price ? Math.round((1 - price / mrp) * 100) : 0);
export const toPaise = (rupees: number | string) => Math.round(Number(rupees) * 100);
