# OneSpace Realty: three website directions (concept mocks)

Run locally:

```bash
npm install
npm run dev -- -p 8045
```

Then open http://localhost:8045

| Route | Concept |
|---|---|
| `/` | Hub: three directions |
| `/sun-study-app/index.html` | **A · Sun Study, full demo.** The working mini aggregator: natural-language search, results with list and map, project pages (RERA box, floor plans, EMI, FAQ), site-visit booking and enquiry with OTP and success state, shortlist, compare, locality guides, and an **Admin** tab (overview, bookings and leads for December with detail drawer and Export to Excel, most viewed listings, insights, team and access). Plain HTML/CSS/JS, no build step. |
| `/sun-study` | A · Sun Study, original 3D hero (cursor is the sun). |
| `/lights-on` | **B · Lights On.** Navi Mumbai at night, first page only. |
| `/tower/index.html` | **C · The Tower.** Three.js tower hero with search; the cursor moves the scene, scroll descends the tower floor by floor to the ground at the footer. Light by default, dark toggle. |

Everything is sample data. Leads you create in the demo are stored in your browser only (localStorage) and appear at the top of Admin, marked New.
