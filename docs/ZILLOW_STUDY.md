# Zillow study for OneSpace (concept E, Sun Study Map)

Studied on 19 Dec 2026 on zillow.com: the home page, a city search results page (Austin, TX), a home details page, the Learning Center and a housing market page. Below is what Zillow does and how concept E maps it to OneSpace in Navi Mumbai.

## 1. Site structure

| Zillow | What it does | OneSpace (concept E) |
|---|---|---|
| Top nav: Buy, Rent, Sell, Get a mortgage, Find an agent | Every top item opens a transaction | Buy, Rent, New projects, Commercial, Sell, Home loans, Find an advisor, Guides |
| Home page hero: one search box | Search first, everything else later | The map search *is* the home page |
| `/city-st/` search results | Map left, list right, filters on top | `#/`, `#/homes/<node>`, `#/rent/<node>`, `#/new-projects/<node>` |
| Home details page as a modal over the map | You never lose your search | Property sheet over the map: `#/home/<id>` |
| `/home-values/...` housing market pages | Average value, one-year change, days to pending | `#/market/<node>` |
| `/learn` Learning Center | Guides by category with read time | `#/guides`, `#/guide/<id>` |
| Research | Market reports | `#/reports`, `#/report/<id>` |
| Footer link graph by city, ZIP, bedrooms, price | Thousands of crawlable entry pages | SEO tabs: by BHK, budget, type, node, developer, popular searches, market pages |

## 2. Search results page

- **Filter bar:** search, For sale, Price, Beds and baths, Home type, More, Save search. OneSpace has the same, plus Possession, carpet area, OneSpace verified and node chips. The search box also reads plain phrases such as "2 BHK Kharghar under 1.2 Cr".
- **Map:**
  - Zillow uses price pills, dots when zoomed out, visited homes greyed, a "N of M homes" count, and "Remove boundary".
  - OneSpace uses the same pins in three styles: vermilion for projects, navy for resale, outline for rent. Visited homes go grey and saved homes get a heart.
  - It also has rail, metro and airport overlays, and "Search as I move the map".
- **Hover:** hovering a pin shows a mini card. On OneSpace that card has **Connect** and **Book a visit**. Hovering a list card highlights its pin.
- **List:**
  - Zillow: two-column cards with a photo carousel, badges (Price cut, Open house, Days on Zillow), and a heart.
  - OneSpace: the same, with badges such as Price cut, Site visits Sat, Listed today and Possession Dec 2027.
  - An advisor card and a market snapshot are mixed into the list, as Zillow mixes in its survey cards.
  - Pagination, plus "Save this search" with WhatsApp alerts.
- **Below the list:** Zillow puts its SEO content at the bottom. OneSpace has locality price cards, guides, reports, case studies, FAQ, a breadcrumb and the link graph.

## 3. Home details page

Zillow's order is media, then price, facts, monthly cost, what's special, facts and features, price history, climate, getting around, schools, nearby homes. A sticky agent card sits on the right with **Contact** and **Request a tour**.

OneSpace follows the same order, with these local changes:
- RERA carpet area, all-in prices and a ₹ per sq ft rate
- a MahaRERA box with QR and construction progress
- a unit plans table for projects
- a **sun study** of the building (the Sun Study signature)
- an EMI calculator
- travel times to NMIA, BKC and stations
- locality good-for and worth-checking notes
- JSON-LD schema `RealEstateListing`

## 4. Lead capture

- **Connect:** name, +91 mobile, optional email, a prefilled message, a home loan checkbox and a one-line DPDP consent. The success screen gives a reference and the advisor's name.
- **Book a site visit:** three steps (time, details, done). You choose in person or video, then one of the next 10 days and a slot, the unit, and optional pick-up.
- Both are written to the browser and show up at the top of **Admin** as New. On the live site they would go to the CRM in under a minute.

## 5. What to build for real

- **Listings:** a CMS or CRM for listings with MahaRERA sync, using server-rendered locality, listing and guide pages. Hash routes are only for the mock.
- **Map tiles:** Stadia Maps or MapTiler with a domain key; Google Maps if the client prefers its look.
- **Leads:** to the CRM and WhatsApp Business API, with OTP on the phone number and consent logged per DPDP.
