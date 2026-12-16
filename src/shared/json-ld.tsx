/** JSON-LD for the concept pages. Same graph in both, so the SEO groundwork is visible in the mock. */
export function OneSpaceJsonLd({ url }: { url: string }) {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RealEstateAgent",
        "@id": "https://onespacerealty.in/#org",
        name: "OneSpace Realty",
        url: "https://onespacerealty.in/",
        areaServed: { "@type": "City", name: "Navi Mumbai", containedInPlace: { "@type": "State", name: "Maharashtra" } },
        founder: { "@type": "Person", name: "Mohit Verma" },
        address: { "@type": "PostalAddress", streetAddress: "Shreeji Plaza, Plot 24, Sector 25", addressLocality: "Nerul, Navi Mumbai", postalCode: "400706", addressRegion: "Maharashtra", addressCountry: "IN" },
        identifier: { "@type": "PropertyValue", propertyID: "MahaRERA", value: "A51700038627" },
        knowsAbout: ["Navi Mumbai property", "CIDCO", "MahaRERA", "Residential property", "Commercial property"],
      },
      {
        "@type": "WebSite",
        "@id": "https://onespacerealty.in/#site",
        url: "https://onespacerealty.in/",
        name: "OneSpace Realty",
        publisher: { "@id": "https://onespacerealty.in/#org" },
        potentialAction: { "@type": "SearchAction", target: "https://onespacerealty.in/search/?q={query}", "query-input": "required name=query" },
      },
      { "@type": "WebPage", url, name: "Navi Mumbai property: flats, projects and commercial", isPartOf: { "@id": "https://onespacerealty.in/#site" } },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}
