# OneSpace Realty: three website directions (concept mocks)

Run locally:

```bash
npm install
npm run dev -- -p 8045
```

Then open http://localhost:8045

| Route | Concept |
|---|---|
| `/` | Hub: four directions |
| `/sun-study` | **A · Sun Study.** The original 27 Nov concept: survey-drawing intro (`?intro` replays it), full-width three.js white model of Navi Mumbai where the cursor is the sun and moves the shadows, hover a node to light it. Hero and intro unchanged; the page now continues with listings, checks, budgets, field notes, FAQ and a contact band. |
| `/sun-study-app/index.html` | Earlier plain-HTML aggregator mock (kept for reference, not on the hub). |
| `/lights-on` | **B · Lights On.** Navi Mumbai at night, full-length home page: hero, nodes index, featured projects, numbers, airport effect, testimonials, guides, FAQ, close. |
| `/tower/index.html` | **C · The Tower.** Three.js tower; scroll descends floor by floor (airport, nodes, compare, homes, stories, how it works, guides and FAQ) to the base and footer. Light by default, dark toggle. |
| `/open-house/index.html` | **D · Open House.** The full working demo in a white, friendlier skin: longer home page, search, results with map, project pages, site-visit booking and enquiry with success state, and the **Admin** tab (overview, December bookings and leads with detail drawer and Export to Excel, most viewed listings, insights, team and access). |

Everything is sample data. Leads you create in the demo are stored in your browser only (localStorage) and appear at the top of Admin, marked New.
