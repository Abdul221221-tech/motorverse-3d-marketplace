import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "./style.css";
export const metadata = {
  icons: { icon: "/favicon.svg" },
  title: "Motorverse • Virtual showroom",
  description:
    "Explore cars and bikes, create a custom build and take it to your dealer.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
