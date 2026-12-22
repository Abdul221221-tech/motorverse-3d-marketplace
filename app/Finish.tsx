"use client";
import { useEffect, useRef, useState } from "react";
import catalog from "./catalog.json";

// Ellipses around the visible alloys in each 793 × 496 catalogue tile.
const alloys = [
  [432, 310, 36, 65, 715, 298, 24, 52],
  [270, 314, 58, 72, 604, 300, 48, 64],
  [413, 319, 30, 52, 687, 309, 21, 43],
  [233, 310, 64, 77, 618, 301, 49, 70],
  [471, 316, 34, 69, 717, 280, 23, 61],
  [477, 319, 31, 68, 724, 287, 18, 53],
  [453, 343, 35, 69, 704, 315, 20, 55],
  [464, 322, 39, 72, 728, 292, 22, 59],
  [465, 373, 30, 57, 714, 335, 19, 46],
  [442, 370, 34, 61, 705, 334, 23, 51],
  [490, 370, 26, 58, 720, 334, 18, 48],
  [479, 372, 30, 60, 727, 330, 20, 47],
  [243, 359, 66, 94, 608, 330, 51, 84],
  [240, 357, 69, 93, 630, 337, 60, 84],
  [222, 347, 66, 93, 609, 332, 54, 81],
  [238, 355, 70, 95, 614, 338, 58, 79],
  [213, 366, 75, 94, 610, 344, 57, 87],
  [242, 372, 72, 90, 620, 353, 55, 83],
  [218, 367, 75, 89, 615, 347, 66, 82],
  [221, 377, 78, 92, 611, 355, 65, 84],
  [446, 350, 33, 62, 711, 311, 20, 47],
  [454, 354, 30, 57, 708, 332, 20, 48],
  [231, 360, 68, 88, 622, 338, 53, 75],
  [238, 363, 77, 92, 622, 346, 61, 78],
];
const pigments: Record<string, number[]> = {
  "Titanium Silver": [0.79, 0.82, 0.88],
  "Solar Orange": [1, 0.42, 0.015],
  Olive: [0.45, 0.49, 0.27],
  Crimson: [1, 0, 0],
  Emerald: [0.01, 0.63, 0.4],
  Sapphire: [0.025, 0.34, 1],
  White: [1, 1, 1],
  Black: [0.1, 0.105, 0.12],
  Red: [1, 0.025, 0.03],
  Tan: [0.92, 0.53, 0.28],
};
export const styleOf = (id: number) => Number(catalog[id][6]);
export const extraFor = (id: number) =>
  ["Wing", "Top box", "Roof rack", "Top box"][styleOf(id)];
const images = new Map<number, Promise<HTMLImageElement>>();
function sheet(n: number) {
  if (!images.has(n))
    images.set(
      n,
      new Promise((ok, bad) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => {
          images.delete(n);
          bad();
        };
        img.src = "/plate" + n + ".webp";
      }),
    );
  return images.get(n)!;
}
type Look = {
  id: number;
  paint: string;
  wheel: string;
  seat: string;
  satin: boolean;
  extra: boolean;
};
export function Finish({
  b,
  focus = "Paint",
  thumb = false,
}: {
  b: Look;
  focus?: string;
  thumb?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const zoom = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);
  const seat = focus === "Seat",
    accessory = focus === "Extras" && b.extra,
    detail = seat || accessory;
  const style = styleOf(b.id);
  const tile = seat ? style % 2 : accessory ? [2, 4, 3, 4][style] : b.id % 4;
  useEffect(() => {
    const canvas = ref.current!;
    let cancelled = false;
    async function render() {
      const img = await sheet(detail ? 6 : Math.floor(b.id / 4));
      if (cancelled) return;
      const w = thumb ? 460 : 792,
        h = detail ? 350 : Math.round(w * 0.625);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      const cw = img.width / 2,
        ch = img.height / (detail ? 3 : 2);
      ctx.drawImage(
        img,
        (tile % 2) * cw + 2,
        Math.floor(tile / 2) * ch + 2,
        cw - 4,
        ch - 4,
        0,
        0,
        w,
        h,
      );
      if (accessory) return;
      const picture = ctx.getImageData(0, 0, w, h),
        rgb = picture.data;
      const ink = pigments[seat ? b.seat : b.paint] || pigments.Crimson;
      const [x1, y1, a1, d1, x2, y2, a2, d2] = alloys[b.id];
      const wheel =
        b.wheel === "Graphite"
          ? [0.44, 0.46, 0.49]
          : b.wheel === "Bronze"
            ? [1.15, 0.73, 0.37]
            : [1.18, 1.18, 1.19];
      // Retain specular reflections, trim, windows and tires. Tint only the paint channel.
      for (let j = 0; j < rgb.length; j += 4) {
        const r = rgb[j],
          g = rgb[j + 1],
          blue = rgb[j + 2];
        const dye = Math.max(0, r - Math.max(g, blue));
        if (dye > 5 && Math.abs(g - blue) < dye * 0.56 + 16) {
          const neutral = r - dye;
          // Feather low-saturation reflections so the studio floor stays continuous.
          const strength = Math.min(1, (dye - 5) / 32);
          const satin = !seat && b.satin ? strength * strength : 0;
          for (let k = 0; k < 3; k++) {
            const v = neutral + dye * ink[k];
            rgb[j + k] = v + satin * (18 + ink[k] * 24 - v * 0.31);
          }
        } else if (!detail) {
          const x = (((j / 4) % w) * 793) / w,
            y = (Math.floor(j / 4 / w) * 496) / h;
          if (
            ((x - x1) / a1) ** 2 + ((y - y1) / d1) ** 2 < 1 ||
            ((x - x2) / a2) ** 2 + ((y - y2) / d2) ** 2 < 1
          ) {
            const intensity = Math.min(1, Math.max(0, (r - 18) / 55));
            for (let k = 0; k < 3; k++)
              rgb[j + k] *= 1 + (wheel[k] - 1) * intensity;
          }
        }
      }
      ctx.putImageData(picture, 0, 0);
      if (zoom.current) {
        const lens = zoom.current;
        const radius = d1 * 1.18;
        lens
          .getContext("2d")
          ?.drawImage(
            canvas,
            x1 - radius,
            y1 - radius,
            2 * radius,
            2 * radius,
            0,
            0,
            lens.width,
            lens.height,
          );
      }
    }
    function load() {
      render().catch(() => {
        if (!cancelled) setError(true);
      });
    }
    let io: IntersectionObserver | undefined;
    if (thumb && "IntersectionObserver" in window) {
      io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            io?.disconnect();
            load();
          }
        },
        { rootMargin: "250px" },
      );
      io.observe(canvas);
    } else load();
    return () => {
      cancelled = true;
      io?.disconnect();
    };
  }, [
    b.id,
    focus,
    b.paint,
    b.wheel,
    b.seat,
    b.satin,
    b.extra,
    tile,
    detail,
    seat,
    accessory,
    thumb,
  ]);
  const title = seat
    ? b.seat + " upholstery"
    : accessory
      ? extraFor(b.id)
      : catalog[b.id][0] +
        " " +
        catalog[b.id][1] +
        " in " +
        b.paint +
        " with " +
        b.wheel +
        " wheels";
  if (error) return <p>Image unavailable · {title}</p>;
  return (
    <>
      <canvas
        role="img"
        ref={ref}
        className={thumb ? "photo rendered" : "rendered finishCanvas"}
        aria-label={title}
      />
      {focus === "Wheels" && !thumb && (
        <canvas
          width="240"
          height="240"
          ref={zoom}
          className="wheelDetail"
          role="img"
          aria-label={b.wheel + " wheel close-up"}
        />
      )}
    </>
  );
}
export function FinishLabel({ b, focus }: { b: Look; focus: string }) {
  const label =
    focus === "Seat"
      ? b.seat + " upholstery · sample detail"
      : focus === "Extras"
        ? b.extra
          ? extraFor(b.id) + " · sample detail"
          : "Standard equipment"
        : b.paint +
          " · " +
          (b.satin ? "Satin" : "Metallic") +
          " · " +
          b.wheel +
          " wheels";
  return (
    <div className="finishLabel" aria-live="polite">
      {label}
    </div>
  );
}
