import type { Metadata } from "next";
import { SmoothScroll } from "@/shared/smooth-scroll";
import { OneSpaceJsonLd } from "@/shared/json-ld";
import "@/concepts/sun-study/sun-study.css";

export const metadata: Metadata = {
  title: "Navi Mumbai Property, Measured · Flats, Projects & Commercial | OneSpace Realty",
  description: "Every node, project and home in Navi Mumbai with carpet area, all-in price and MahaRERA number on every listing. Search Kharghar, Ulwe, Panvel, Vashi and more.",
  alternates: { canonical: "https://onespacerealty.in/" },
  openGraph: { title: "Navi Mumbai, measured. | OneSpace Realty", type: "website", locale: "en_IN" },
  other: { "theme-color": "#eceae4" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="preload" href="/fonts/archivo-latin-wdth-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
      <link rel="preload" href="/fonts/ibm-plex-mono-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
      <SmoothScroll />
      <OneSpaceJsonLd url="https://onespacerealty.in/" />
      {children}
    </>
  );
}
