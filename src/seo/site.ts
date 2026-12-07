// Domen sotib olinmaguncha Vercel manzili ishlatiladi.
// Custom domen ulanganda Vercel'da VITE_SITE_URL ni o'zgartirish kifoya.
const DEFAULT_SITE_URL = "https://hodiy-avto.vercel.app";

export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL
).replace(/\/$/, "");
