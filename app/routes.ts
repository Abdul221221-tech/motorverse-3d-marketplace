import catalog from "./catalog.json";
export const pages: Record<string, string> = {
  home: "Motorverse",
  about: "Our story",
  services: "Services",
  showrooms: "Showrooms",
  contact: "Contact us",
  reviews: "Owner reviews",
  vehicles: "All vehicles",
  cars: "Cars",
  motorcycles: "Motorcycles",
  vortex: "Vortex X1",
  garage: "My garage",
  login: "Log in",
  signup: "Sign up",
  "test-drive": "Book a test drive",
  portal: "Showroom portal",
  privacy: "Privacy",
  terms: "Terms of use",
  help: "Help centre",
  journal: "Journal",
  careers: "Careers",
  partners: "Partnerships",
  innovation: "Innovation",
  sustainability: "Sustainability",
  newsroom: "Newsroom",
  studio: "Customization studio",
  compare: "Compare vehicles",
  concierge: "Vehicle finder",
  subscriptions: "Newsletter",
  recovery: "Account recovery",
  verify: "Verify your email",
};
export const slug = (id: number) =>
  catalog[id]
    .slice(0, 2)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
export const vehiclePath = (id: number, studio = false) =>
  (studio ? "/studio/" : "/vehicles/") + slug(id);
export const modelIndex = (s: string) =>
  catalog.findIndex((_, i) => slug(i) === s);
export const carName = (id: number) => catalog[id].slice(0, 2).join(" ");
export const money = (price: number) =>
  "₹" + Math.round(price).toLocaleString("en-IN");
export const topics = [
  "Vehicle advice",
  "Customization",
  "Paint protection",
  "Finance",
  "Insurance",
  "Exchange",
  "After-sales service",
  "Home delivery",
  "Partnership",
  "Careers",
  "Customer support",
];
export const slots = ["10 AM", "12 PM", "2 PM", "4 PM", "6 PM"];
export const appointmentDay = (after: number) =>
  new Date(Date.now() + 19800000 + after * 86400000).toISOString().slice(0, 10);
