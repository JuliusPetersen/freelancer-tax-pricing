# Novelty log
As of 28 Nov 2026.

## Concepts considered
| # | Concept | Pain evidence | Taxfix relevance | Core skill of role | Real data | Doable | Fits Julius | Result |
|---|---|---|---|---|---|---|---|---|
| 1 | Fixed-price annual close by an advisor for VAT-registered freelancers, as a new proposition | strong | high | yes | yes | yes | yes | **Dropped as a pitch**: Taxfix Expert for VAT payers already exists as a waitlist page with exactly this scope (taxfix.de/umsatzsteuerpflichtig-steuerberater) |
| 2 | Pricing and capacity model for that unpriced Expert package (StBVV floor, competitor ceiling, advisor hours, legal split of the fee) with a test plan | strong | very high (no price published, Commercial Leader role owns pricing and capacity) | yes, pricing, unit economics, experiments, memo | yes (StBVV text, Destatis, live prices) | yes | yes | **Chosen** |
| 3 | Tax help for DAC7-reported platform sellers (Vinted, eBay, Airbnb) | medium | medium | partly | yes | yes | ok | Dropped: count.tax already serves DAC7 sellers |
| 4 | E-Rechnung inbox for freelancers before the 2027 and 2028 duties | medium | medium | weak | partly | yes | ok | Dropped: Lexware, sevdesk, Accountable, Norman already offer it |
| 5 | Year-round prepayment planner (Vorauszahlungen) for freelancers | medium | medium | weak | partly | yes | ok | Dropped: Kontist, Accountable, Norman have tax reserve features |

## Idea in one sentence (concept 2)
A public model that tells Taxfix's COO office what an advisor-backed tax package for VAT-registered sole proprietors can cost per turnover band, how much advisor time each price buys, and how the fee must be split under German professional rules, with an experiment plan for the existing waitlist.

## Framings
1. User pain: "Steuerberater zu teuer", "Steuerberater nimmt keine Mandanten"
2. Builder: "pricing model tax advisor platform", "unit economics advisor capacity"
3. Company terms: "Taxfix Expert", "Essentials", "Umsatzsteuerpflichtige"
4. Category: "Online-Steuerberater Festpreis Selbstständige", "Steuerberater inklusive Buchhaltungssoftware"
5. Implementation: "StBVV Rechner", "Gebührenrechner Tabelle A B C"
6. Adjacent discipline: Kanzleikalkulation, Zeitaufwand pro Mandant
7. Regulation: § 4a StBVV Unterschreiten, § 9 StBerG Provision

## Queries
| # | Track | Query | Date | Result |
|---|---|---|---|---|
| 1 | Company | Taxfix Selbstständige kleine Unternehmen neues Angebot Steuerberater 2026 | 28.11. | March 2026 launch, Essentials |
| 2 | Company | "Markus Berger-de León" Taxfix new offering self-employed | 28.11. | COO post, newsroom |
| 3 | Company | Taxfix Experten-Service Umsatzsteuerpflichtige Selbstständige Steuerberater 2026 | 28.11. | **taxfix.de/umsatzsteuerpflichtig-steuerberater** (waitlist, no price) |
| 4 | Company | "Taxfix Expert" Selbstständige Umsatzsteuer Warteliste Preis | 28.11. | Waitlist since Nov 2025 (tax & bytes); no price for VAT package |
| 5 | Company | Ashby board taxfix.com, Commercial Leader Expert-Assisted Services | 28.11. | Role owns pricing and capacity, no numbers |
| 6 | Competitors | Online Steuerberater Selbstständige Festpreis EÜR Umsatzsteuererklärung Jahresabschluss Paket Preis | 28.11. | Stölzel fixed-price calculator, St. Publius, firma.de, hinterleitner |
| 7 | Competitors | Steuerberater Jahresabschluss Selbstständige Buchhaltung selbst App Pauschalpreis unter 50 Euro | 28.11. | Accountable, sevdesk, integral; no advisor package under €50 |
| 8 | Competitors | hybrid tax advisor software freelancers Germany "Steuerberater inklusive" | 28.11. | BuchhaltungsButler, Accountable, sevdesk; advisor access only |
| 9 | Competitors | live price pages of 18 providers (subagent, see research/market_regulation.md D) | 28.11. | price ladder |
| 10 | Products | pricing model unit economics tax advisor platform self-employed Germany case study capacity advisor hours | 28.11. | none; Kontist Steuerservice landing pages (€79 to €99, older), Norman cost blog |
| 11 | Products | Product Hunt taxhilfe and similar (from query 10) | 28.11. | consumer tax help, adjacent |
| 12 | Code | github StBVV Gebührenrechner Steuerberatervergütungsverordnung Tabelle A B C python javascript | 28.11. | no open-source calculator with 2025 tables found; commercial calculators only |
| 13 | Writing | StBVV Rechner Selbstständige EÜR Gebühr Mindestgebühr Mittelgebühr online | 28.11. | smart-rechner, steuerschroeder, Norman, integral, deubner, taxtify |
| 14 | Writing | Zeitaufwand Steuerberater Minuten pro Mandant EÜR Einzelunternehmer Kanzlei Kalkulation | 28.11. | no public time benchmark; DATEV rule 1,250 productive hours |
| 15 | Community | Freelancer Steuerberater zu teuer Reddit ... nimmt keine neuen Mandanten 2026 | 28.11. | Accountable Steuerberater-Mangel analysis, Volksstimme, BStBK report |
| 16 | Community | App Store DE reviews Taxfix, Trustpilot (subagent) | 28.11. | fee confusion, Expert on Nachzahlung |
| 17 | Adjacent | count.tax DAC7 (concept 3) | 28.11. | existing product for platform sellers |

## Close matches
| Match | Link | Status | Class |
|---|---|---|---|
| Taxfix Expert for VAT payers | https://taxfix.de/umsatzsteuerpflichtig-steuerberater/ | waitlist, no price, 28.11.2026 | The product the model is for. Not a model of its price |
| StBVV fee calculators (smart-rechner, steuerschroeder, deubner, Norman, integral, taxtify) | see sources | live | Component: they compute advisor fee frames for one client; none models a platform price, advisor hours per price or the fee split |
| Stölzel Fixpreisrechner | https://der-online-steuerberater.de/tipps-und-service/fixpreisrechner/ | live | Adjacent: one firm's own fixed prices |
| b'steuern, steuerberaten.de, Kontist partner page | see research/market_regulation.md | live | Adjacent: advisor packages, data points for the price ladder |

## Closing statement
No identical product or direct predecessor found in 17 queries across company, competitor, product, code, writing and community tracks as of 28 Nov 2026. Closest: public StBVV fee calculators (component, because they answer "what may an advisor charge me" for one client, not "what should a platform charge, how much advisor time does that buy, and how must the fee be split"). Differentiator: the model joins the StBVV 2025 floor, live competitor prices, Destatis segment counts and advisor hours into one price corridor per turnover band for an unpriced package, with a test plan. It is built for Taxfix's open pricing decision and says so. It cannot prove that Taxfix has not built a similar model internally. It very likely has some version, so the page offers a second, public, sourced view and the experiment design rather than claiming to be first.
