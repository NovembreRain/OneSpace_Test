import type { Metadata } from "next";
import { SmoothScroll } from "@/shared/smooth-scroll";
import { OneSpaceJsonLd } from "@/shared/json-ld";
import "@/concepts/lights-on/lights-on.css";

export const metadata: Metadata = {
  title: "Flats & Property in Navi Mumbai · Every Node, Every Project | OneSpace Realty",
  description: "Homes, projects and commercial space across all 18 Navi Mumbai nodes, from Vashi to the new airport. MahaRERA number, carpet area and all-in price on every listing.",
  alternates: { canonical: "https://onespacerealty.in/" },
  openGraph: { title: "Every light is a home. | OneSpace Realty", type: "website", locale: "en_IN" },
  other: { "theme-color": "#050506" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="preload" href="/fonts/bodoni-moda-latin-opsz-italic.woff2" as="font" type="font/woff2" crossOrigin="" />
      <link rel="preload" href="/fonts/bodoni-moda-latin-opsz-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
      <link rel="preload" href="/fonts/onest-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
      <SmoothScroll />
      <OneSpaceJsonLd url="https://onespacerealty.in/" />
      {children}
    </>
  );
}
