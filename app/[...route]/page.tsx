import { notFound } from "next/navigation";
import Showroom from "../Showroom";
import { pages, modelIndex, carName } from "../routes";
type Params = { params: Promise<{ route: string[] }> };
function resolve(parts: string[]) {
  const [page, model] = parts;
  if (parts.length === 1 && Object.hasOwn(pages, page) && page !== "home")
    return { page, id: -1, title: pages[page] };
  const id = modelIndex(model);
  if (parts.length !== 2 || !["studio", "vehicles"].includes(page) || id < 0)
    return null;
  return {
    page: page === "vehicles" ? "detail" : "build",
    id,
    title: (page === "studio" ? "Customize " : "") + carName(id),
  };
}
export async function generateMetadata({ params }: Params) {
  let p = resolve((await params).route);
  return { title: (p?.title || "Page unavailable") + " · Motorverse" };
}
export default async function Page({ params }: Params) {
  const p = resolve((await params).route);
  if (!p) notFound();
  return <Showroom page={p.page} model={p.id} />;
}
