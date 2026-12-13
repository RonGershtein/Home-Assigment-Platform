# Trend, color and pattern research for the wardrobe engine (2026-12-13)

How this was researched: WebSearch only. WebFetch was blocked for every host I tried (hypebeast.com, trendalytics.co, substack.com), so all claims come from search-result summaries of the cited pages. Confidence is medium. Where editors disagree, I say so.

## Key findings
- **Color of the year 2027.** Pantone picked Aqua Splash 14-4812, a pale blue-green, on 2026-12-01. WGSN/Coloro picked Luminous Blue. The WGSN SS27 key colours are Luminous Blue, Energy Orange, Pop Pink, Meadowland Green and Clay.
- **Color is coming back and neutrals are going out.** At Copenhagen SS27 turquoise rose about 45%, and blue plus pink made up about 20% of the palette. Quiet-luxury beige is fading; its search interest peaked in May 2026.
- **AW26 colors.** Brown and burgundy are the core (Trendalytics: brown searches +50% YoY, burgundy +46%). Runway counts are led by black and charcoal. Bright red shows up in volume. Royal purple, olive/army green and dark "Moss Boss" green are strong. Navy with brown is the pairing of the season. WhoWhatWear: teal is "pausing".
- **SS27 colors.** Purple remains the leading color. Red, teal/aqua, cobalt, orange, pink and pale yellow (Pantone "Anise Flower") follow, plus gold. Trending pairs: purple+red (Pinterest "Royalberry"), red+teal, teal+purple, blue+orange (menswear), aqua+chocolate.
- **Patterns.** Plaid has peaked for AW26 but continues: Pinterest "Plaidstruck", and FW27 plaid mixing. All animal prints are in, and leopard reads as a near-neutral. Dark florals are in. Stripes layered on stripes appeared at NYFW. Polka dots are contested. SS27 look counts: florals 14.2%, stripes 8.9%, checks 5.3%. Heuritech SS27: "same print, different scale".
- **Fits.** The barrel leg is cooling: search interest is less than half its April peak. The relaxed straight leg is rising ("straight jeans" +130%). Slimmer tailoring is returning in men's AW26. Wide is still present but past its peak.
- **Menswear SS27.** Colorful preppy dressing (polos in sorbet shades, as at Thom Browne and Polo), boxer and Bermuda shorts, sheer shirting, colored tops over khaki/neutral bottoms.
- **Womenswear SS27.** Knee-length and midi skirts, openwork/crochet, clashing prints, metallics, the 2010s blogger look ("Extradressed").
- **Tel Aviv weather.** Hot season (average high >28°C) runs Jun 10 – Oct 13. Cool season (high <20°C) runs Dec 11 – Mar 15. Israeli media tie the closet swap to the first rain and to the end of daylight saving time in late October.

(The full deliverable is the handback text; the sources are listed below.)

## Sources
- https://fashionunited.com/news/fashion/what-is-pantones-color-of-the-year-2027-meet-aqua-splash/2026120176035
- https://www.dezeen.com/?p=2390397
- https://www.wgsn.com/en/wgsn/press/press-releases/wgsn-and-coloro-reveal-colour-year-2027-luminous-blue-and-s-s-27-key
- https://fashionunited.com/news/fashion/pantone-nyfw-spring-summer-2027-color-trend-report-the-top-10-colors/2026092174743
- https://fashionunited.com/news/fashion/pinterest-predicts-2027-from-extradressed-to-plaidstruck-what-fashion-retailers-should-plan-for/2026120876192
- https://fashionunited.com/news/fashion/copenhagen-ss27s-data-points-to-one-thing-colour-is-back-neutrals-are-out/2026081874112
- https://fashionunited.com/news/fashion/after-the-barrel-jean-denim-settles-into-the-relaxed-straight-leg/2026101375097
- https://fashionunited.com/news/fashion/ss27-menswear-trend-the-colorful-preppy-aesthetic-from-thom-browne-polo-ralph-lauren-and-more/2026072573623
- https://fashionunited.com/news/fashion/nyfw-fw26-prints-patterns-mixed-plaids-animal-prints-and-dark-florals/2026022470720
- https://fashionunited.com/news/fashion/fw27-fabric-and-pattern-trend-inspiration-plaid-check-and-tartan-mixes/2026120576015
- https://fashionunited.com/news/fashion/lfw-fw26-color-trends-gothic-black-army-green-creamy-winter-white-and-more/2026022770834
- https://fashionunited.com/news/fashion/pre-fall-2026-color-in-sophisticated-combinations/2026010769862
- https://hypebeast.com/2026/7/ss27-mens-trends-runway-spring-summer-2027-menswear-info
- https://hypebeast.com/2026/3/rip-quiet-luxury-fw26-runway-fall-2026-trends
- https://trendalytics.co/insights/fall-winter-2026-fashion-trends-colors-prints-fabrics
- https://sarahconstantin.substack.com/p/fw26-color-stats
- https://www.whowhatwear.com/fashion/fashion-color-trends-2027
- https://www.whowhatwear.com/fashion/runway/fashion-week-trends-spring-summer-2027
- https://www.whowhatwear.com/fashion/winter/dated-winter-colour-trends-2026
- https://www.whowhatwear.com/fashion/winter/winter-fashion-colour-trends-2026
- https://whowhatwear.com/fashion/trends/colours-to-wear-with-aqua-2027
- https://www.whowhatwear.com/fashion/trends/navy-and-cognac-brown-colour-trend-2026
- https://www.refinery29.com/en-us/new-york-fashion-week-spring-summer-2027-color-trends
- https://coveteur.com/unexpected-color-combinations-ss27
- https://tfashion.ai/runway/ss27/patterns
- https://heuritech.com/?p=31388
- https://www.thezoereport.com/fashion/fall-2026-fashion-print-trends
- https://www.thestar.com.my/lifestyle/style/2026/01/31/paris-swings-between-baggy-excess-and-razor-sharp-tailoring-on-menswear-runways
- https://www.shortlist.com/style/as-a-36-year-old-father-who-needs-both-style-and-comfort-these-are-autumns-most-wearable-menswear-trends
- https://livingetc.com/advice/what-patterns-go-with-stripes
- https://weatherspark.com/y/98222/Average-Weather-in-Tel-Aviv-Israel-Year-Round
- https://www.israelhayom.co.il/lifestyle/design/article/19072452
- https://www.miainspiration.co.il/en/blogs/news/ (Israeli retailer, winter 2026 colours: navy + coffee brown)

## Deliverable

### (a) trends.js

**aw26 (replaces the current profile; applies now through about mid-April 2027)**
- colors: brown .9, burgundy .6 (saturated), black .5, red .5, purple .6, olive .5, cream .5, navy .4, charcoal .4, camel .4, green .4, denim_dark .4, rust .3, mustard .3, light_blue .2, pink .2, grey .1, teal 0, orange -.1, khaki -.1, denim_light -.2, beige -.4
- patterns: checks .6, houndstooth .5, pinstripe .4, texture .4, animal .4, floral .3, stripes .3, dots .1, graphic -.4, camo -.4
- subcategories: keep the current entries; add trousers .5, shirt .2, jeans .2, knit_top .2, sweatshirt .1, cargo -.2
- fits: straight .6, wide .4, barrel .2, slim .1, regular .1, oversized .1, skinny -.5
- tags: statement .3, fringe .3, embellished .2, distressed -.5, chunky -.5
- pairs: navy+brown, brown+pink, burgundy+brown, purple+red, red+olive, olive+brown, camel+charcoal, cream+brown, brown+light_blue, navy+burgundy
- tonal .5

**ss27 (new)**
- colors: teal .8, blue .7, purple .5, red .5, pink .5, light_blue .5, white .5, orange .4, lilac .4, green .4, butter .3, yellow .3, cream .3, rust .3, brown .3, navy .3, khaki .2, sage .2, fuchsia .2, denim_light .2, multi .1, black 0, grey -.2, charcoal -.2, beige -.4
- patterns: floral .5, stripes .5, dots .3, checks .3, texture .3, pinstripe .2, print .2, animal .1, houndstooth -.1, graphic -.3, camo -.4
- subcategories: tailored_shorts .6, polo .6, casual_shirt .5, midi_skirt .5, linen_pants .4, knit_top .4, loafers .4, shorts .3, blouse .3, sandals .3, sneakers .3, flats .3, dress_casual .3, light_jacket .3, skirt .2, overshirt .2, cardigan .2, cargo -.2, sweatpants -.2
- materials: linen .5, silk .3, lace .2
- fits: straight .6, wide .4, regular .2, slim .1, cropped .1, barrel 0, oversized 0, skinny -.5
- tags: sheer .4, statement .3, embellished .2, pleated .2, fringe .1, chunky -.4, distressed -.5
- pairs: purple+red, teal+brown, red+teal, teal+purple, blue+orange, pink+red, teal+navy, khaki+pink, butter+navy, blue+white
- tonal .3

**New ids to consider:** `metallic` (gold/silver; neutral-ish); `plum` (aubergine, hue ~300, earth); optionally `aqua` (hue ~178, soft). The current `teal` is a dark #1c8c8c, while Aqua Splash is pale. The Hebrew label "טורקיז" covers both, so this is optional.

### (b) engine.js colorHarmony
- GOOD_PAIRS: add brown+cream, olive+navy, khaki+light_blue, camel+denim_dark, teal+brown. All are classic and season-independent.
- BAD_PAIRS: keep red+green, orange+purple, fuchsia+orange. Remove red+fuchsia (pink with red is a mainstream 2026-27 pairing, and "the clash" trend); score it as a 2-accent pair with -0.3 if you want caution.
- Hue rule: the 90–150° band gets -0.5. Soften it to -0.3, because purple+red (85°), teal+purple (95°) and pink+orange are trending pairs.
- EARTHY: add `sage`. It is earth:true in taxonomy.js but missing from the set.
- Tonal: require at least one mid or dark earth tone (brown, camel, rust, olive or burgundy). This stops an all-beige/cream outfit from getting the "trend" bonus while quiet luxury is fading.
- Tonal texture proxy: material is no longer collected, so `mats.size>=2` almost never fires and tonal always gets half credit. Replace it with lightness contrast (a light/dark hex difference of 25 or more) or with a texture/knit piece present.

### (c) patternScore
- Two bold patterns: if they share a color (color or color2), give stripes+checks -0.3, stripes+print -0.4, checks+print -0.5. Without a shared color, give -1.0.
- Same family, both bold: -1.5 (unchanged).
- Any graphic or camo with another bold pattern: -1.2.
- Three or more bold patterns: -2.
- One bold pattern plus one subtle pattern (pinstripe, houndstooth or texture) from a different family: +0.1.

### (d) seasonFor
- SS runs 15 Apr – 31 Oct.
- Make it year-aware: `ss${yy}`, and `aw${yy}` from November (use the previous year's code for Jan–Apr).
- Fall back to the latest profile of the same season if the exact one is missing.
- Optionally blend the two profiles linearly across each switch.

### (e) What is wrong or outdated
- `seasonFor` always returns ss26. From April 2027 it would serve a stale profile.
- October is classed as AW while Tel Aviv highs are still 28°C.
- "Barrel" is weighted as high as "wide"; barrel is cooling, and straight is the rising fit.
- Skinny at -.7 is harsh now that slim tailoring is returning.
- Beige at only -.2.
- The material-based rules (tonal texture check, suede in rain, linen in heat) are mostly dead because users no longer enter material.
