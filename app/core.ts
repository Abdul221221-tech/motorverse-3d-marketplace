export type Build = {
  id: number;
  city: string;
  paint: string;
  wheel: string;
  seat: string;
  extra: boolean;
  satin: boolean;
};
export type Vehicle = {
  id: number;
  name: string;
  kind: string;
  price: number;
  city: string;
  paint: string;
  spec: string;
  qty: number;
};
export type Saved = Build & {
  key: string;
  items: Record<string, number>;
  price: number;
  name: string;
  total: number;
  qty: number;
  budget?: number;
  mode?: string;
};
export type Order = Saved & {
  ticket: string;
  owner: string;
  kind: string;
  note: string;
  day: string;
  slot?: string;
  status: string;
  amount: number;
};
export type State = {
  hosted?: boolean;
  feedback: Review[];
  messages: Message[];
  businessEmail?: string;
  businessPhone?: string;
  mail?: boolean;
  verified?: boolean;
  connected?: boolean;
  registered?: boolean;
  signIn?: string;
  signOut?: string;
  cities: string[];
  vehicles: Vehicle[];
  favorites: number[];
  user: [string, string] | null;
  orders: Order[];
  builds: Saved[];
  demo: boolean;
  ai: boolean;
  users?: { email: string; role: string }[];
  colors: string[];
  rims: string[];
  trim: string[];
};
export const initial = (v: Vehicle): Build => ({
  id: v.id,
  paint: v.paint,
  city: v.city,
  wheel: "Graphite",
  seat: "Black",
  satin: false,
  extra: false,
});
export async function api<T = unknown>(
  path: string,
  body?: unknown,
): Promise<T> {
  const r = await fetch(
    "/api/" + path,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Motorverse": "1" },
          body: JSON.stringify(body),
        },
  );
  if (!r.ok) {
    const d = (await r.json().catch(() => ({}))) as { detail?: unknown };
    throw Error(
      typeof d.detail === "string"
        ? d.detail
        : "Check your entries and server connection.",
    );
  }
  return r.json() as Promise<T>;
}
export type Message = {
  name: string;
  city: string;
  key: string;
  email: string;
  topic: string;
  text: string;
  status: string;
};
export type Review = {
  name: string;
  model: number;
  city: string;
  rating: number;
  key: string;
  text: string;
  status: string;
  mine?: boolean;
  sample?: boolean;
};
export type Context = {
  data: State;
  city: string;
  choose: (v: string) => void;
  refresh: () => Promise<void>;
  signin: () => void;
  page: string;
  model: number;
  replay: () => void;
  notify: (t: string) => void;
};
