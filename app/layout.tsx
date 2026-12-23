import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "./style.css";
import "./brand.css";
export const metadata = {
  icons: { icon: "/favicon.svg" },
  title: "Motorverse • Cars and motorcycles",
  description:
    "Explore cars and motorcycles, configure your own build and find a showroom across India.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
