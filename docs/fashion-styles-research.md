# Style archetypes and rules for the HomeSync wardrobe engine (research, 2026-12-13)

Scope: I read taxonomy.js, trends.js and engine.js on branch claude/wardrobe, plus docs/fashion-research.md and fashion-rules.json. Research used web search only. Direct page fetches were blocked by the session network (luxe.digital, fashionmagazine.com, masaisrael.org did not resolve), so the claims below rest on search-result snippets. Most sources are fashion media or retailer blogs, which means they show direction rather than data.

## 1. Archetypes (ids use the taxonomy's names)

| Archetype | Defining items | Palette | Fit | Formality | Avoid |
|---|---|---|---|---|---|
| **tlv_smart_casual** (Israeli tech default) | tshirt (plain, good quality), polo, casual_shirt, overshirt, jeans/chinos, sneakers (clean), sandals in summer | white, navy, grey, black, denim, khaki | regular/straight | 2-3 | graphic tees at client meetings, suits |
| **minimal / quiet luxury** | knit_top, sweater (crewneck), trousers, shirt, coat/trench, loafers, flats | cream, beige, camel, grey, charcoal, black, navy; 0-1 accent | relaxed-tailored | 3-4 | logos, graphic, distressed, more than one pattern |
| **old money / modern prep** | polo (knit), shirt, chinos/linen_pants, cardigan, blazer, loafers; women: midi_skirt, shirt-dress | navy, cream, white, camel, brown, light_blue, burgundy; 1 accent max | tailored, not skinny | 3-4 | logos, shiny fabric, chunky sneakers, black shoes with a casual polo |
| **scandinavian** | slouchy trousers, poplin shirt, trench, cardigan, relaxed jeans, flats/loafers | cream, beige, brown, khaki, grey, black, plus 1 bold print | relaxed bottoms with a neat top | 2-3 | many colors, heavy embellishment |
| **streetwear** | hoodie/sweatshirt, graphic tee, cargo, wide jeans, sneakers (chunky allowed), bomber, windbreaker | black, grey, olive, white, plus 1 bright | oversized top or bottom | 1-2 | dress_shoes, blazer, unless styled high-low on purpose |
| **athleisure / sport-luxe** | sport_layer, quarter-zip, leggings/sweatpants (clean), sneakers, a blazer over a hoodie (AW26) | black, grey, navy, cream | fitted bottom, easy top | 1-2 | the gym-only look outside the workout occasion |
| **utility / workwear** | overshirt, chore jacket (light_jacket), cargo, chinos, boots/chelsea | olive, khaki, sand (beige), navy, brown, rust | relaxed straight | 2-3 | shiny fabrics, delicate pieces |
| **coastal / mediterranean** | linen_pants, casual_shirt, polo, tailored_shorts, dress_casual, sandals, loafers | white, cream, light_blue, navy, sage, beige | loose | 2-3 | heavy fabrics, black-heavy looks in heat |
| **business tailored** (meetings, some finance/legal clients) | shirt, trousers, blazer, knit_top, loafers/dress_shoes, heels/flats | navy, grey, charcoal, white, light_blue | tailored/slim | 4 | sneakers (except minimal), shorts |
| **romantic / poetcore** (mainly women) | blouse, lace, sheer, midi_skirt, dress_casual, pleated, peplum, flats | cream, butter, pink, lilac, sage, brown | fitted top, full skirt | 3 | graphic, camo, chunky shoes |
| **color-forward / dopamine** (the 2026-27 return of color) | any base plus 1-2 bright pieces, statement tag | purple, cobalt (blue), orange, pink, teal (Aqua Splash) | any | 2-4 | three or more brights, a beige-only look |

Sources: Luxe Digital and The VOU (old money: no logos, navy/grey/camel/cream/brown, one accent); RMRS (minimal); Who What Wear "State of Style 2026" (end of quiet luxury, color, prep); Hello (coastal grandmother); Free People, M&S and WWW (Scandi); MR PORTER and G-Star (utility); AOL/ApeToGentleman/TimesLive (athleisure absorbed into prep, blazer over hoodie).

## 2. Rule suggestions

**A. `prefs.style` per person [HIGH].** Store `{ archetypeId: weight 0-1 }`, with at most two archetypes per person. Each archetype is a profile with the same shape as a trend profile (colors / subcategories / patterns / fits / materials / tags, values -1..1) plus `formalityShift` (-0.5..+0.5 applied to occ.ideal) and `avoidPairs`. Reuse `trendScore()`: `s += Σ w·trendScore(item, STYLE[a]).score · styleWeight` (default 0.8, so style beats trends but never formality or weather). At combo level, give +0.3 when 3 or more main pieces score above 0.2 for the same archetype (coherence). The two partners differ, so this has to sit in each person's prefs, not in the household's.

**B. Choosing the top by temperature [HIGH].** Add a soft ideal band to each top subcategory, keyed on temps.main (feels-like):
- tshirt: ideal 20 and up. Below 18 with no layer: combo penalty -0.6.
- longsleeve: ideal 14-24. Soft maxT 26 (-0.25 per degree), except at work with main 27 or more (AC office), where the penalty is waived.
- warm_top: ideal 21 or less (maxT 21 is already set); bonus +0.3 at 16 or less.
- shirt (button-up): 14-28. It is currently assumed long-sleeved; add an optional `short_sleeve` flag or a `shirt_short` subcategory, because short-sleeve button-ups are a strong SS26/SS27 men's item.
- CLO: longsleeve 0.20 becomes **0.18** (the longsleeve-tee value is 0.14 and a woven long-sleeve shirt is 0.25). warm_top 0.30 becomes **0.32** (thin sweater 0.25, sweatshirt 0.34). Keep warmth scaling as it is.

**C. Layering at 15-22° [HIGH].** Add `OPEN_FRONT = {cardigan, overshirt, blazer, light_jacket, denim_jacket, leather_jacket, bomber, trench}`. When temps.high - temps.low ≥ 6 and temps.low is under 22, an open-front layer gets +0.3 and a pullover (sweater, hoodie, sweatshirt) gets -0.2, since you can take it off at noon. Use the same set to sort carry options (fashion-research.md already says "prefer open-front", but engine.js does not implement it). Base formula: tshirt + open layer when the spread is 6° or more, longsleeve alone when the spread is under 6°. Tel Aviv winter means layers and a light jacket. A coat only for Jerusalem or the north, or feels-like under ~12° (Visit Tel Aviv, JPost).

**D. Statement cap [MEDIUM-HIGH].** Count statement units over the non-shoe pieces: tag `statement` or `embellished`, a bold pattern, or a saturated non-neutral, non-soft color. Allow 1 by day and 2 on `bold` occasions. Penalty -0.5 for each extra. Today `occ.bold` adds +0.25 per item with no cap, so a night_out can stack three loud pieces (T3, Woman&Home, Fashion Magazine "one statement per look").

**E. Shoe-bottom matrix [MEDIUM].** Add `SHOE_FIT[bottom][shoe]` in the range -1..+0.5. Values: chinos: loafers +0.4, sneakers +0.2, chelsea +0.2. trousers: loafers/dress_shoes/heels +0.4, sneakers 0 (minimal only), sandals -0.5. jeans: sneakers/chelsea/boots +0.3, dress_shoes -0.3. shorts/tailored_shorts: loafers/sandals/sneakers +0.3 (already penalizes boots). linen_pants: loafers/sandals +0.4. sweatpants: anything but sneakers/sport_shoes -0.6. midi_skirt/dress: flats/sandals/heels +0.3, sneakers 0. Sources: MR PORTER, ECCO, FashionBeans, fashion-rules.json shoeRules.byBottom (already researched but not in engine.js).

**F. Color additions [MEDIUM].**
- GOOD_PAIRS add: `['cream','navy'], ['khaki','navy'], ['denim_dark','white'], ['charcoal','light_blue'], ['burgundy','cream'], ['mustard','navy'], ['pink','navy'], ['sage','white'], ['olive','khaki'], ['teal','cream'], ['teal','navy'], ['orange','navy']`.
- `['navy','black']`: treat as neutral-OK. WWW calls the ban an "outdated myth". The research doc still says to be careful with it, so stay neutral on it, no penalty.
- New rule "two saturated brights": two non-soft, non-earth accents with hue difference over 35 get -0.3 (fashion-rules `twoBrightsHighSaturation`, not implemented).
- "Repeat a color": an accent color repeated in the shoes or a second piece gets +0.15 (`colorRepeatedInShoesOrAccessory`, not implemented).
- Black + brown: penalize only when both are large-area pieces with no third neutral (-0.15).

**G. Israel-specific [MEDIUM].**
- Work: Israeli tech norms include shorts and Birkenstock/Teva sandals in summer (Masa Israel, Time Out, Raconteur). `work` blocks `shorts`. Add `prefs.officeShorts` (default off), and when on, allow shorts at main ≥ 28 with -0.3.
- Shabbat: a white shirt is the norm in traditional homes, and secular homes allow jeans (Lonely Planet/Chabad/MJL). The current bonus is fine. Add `prefs.shabbatModest`, which blocks skirt, crop_top, tank and sheer.
- Formal (summer evening wedding): no tie is the norm, a white dress is out (already encoded), an AC hall means a carry layer for women (cardigan, blazer, scarf), Times of Israel, Zola.

**H. Formality spread by archetype [LOW].** Allow a range of 3 (for example blazer + hoodie) when the style weight for streetwear or athleisure is ≥ 0.5. Otherwise keep the 2-step cap.

**I. Accessories [LOW for now].** A rule of 3 (at most 3 accessories, shoes included) only matters once the engine picks accessories.

## 3. What looks wrong or outdated
1. **Pantone 2027 is out.** On 2026-12-01 Pantone named **Aqua Splash (14-4812)**, an aqua blue-green (FashionUnited, Fast Company, Dezeen). trends.js and the research doc still present Cloud Dancer as "color of the year". Add a `teal`/`light_blue` boost and update the summary text. [high]
2. **ss26 is about to be stale.** seasonFor() will apply `ss26` from April 2027, but the SS27 shows (Sept-Oct 2026) are done. SS27 signals: purple continues, with cobalt, orange, pink, clay (WGSN/Coloro: Luminous Blue, Energy Orange, Pop Pink, Meadowland Green, Clay), knee-length skirts (Prada), peplum (NYFW), fringe, ruffles, all-white looks, colorful prep for men. Add an `ss27` profile, and make seasonFor pick by year as well as by month. [high]
3. **Fits are behind.** Both profiles give `oversized: +0.2` and `skinny: -0.7`. WWW ("end of oversize"), Elle and Paris menswear show slimmer, shrunken and cropped tailoring, and Nylon reports a skinny-jean revival in SS27 menswear, while wide stays a staple (a rebalancing). Suggest `oversized: -0.1`, `slim: +0.1`, `skinny: -0.3`, `wide: +0.4`, and add a "shrunken/cropped jacket" bonus via the `cropped` fit on layer/outer. [medium]
4. **Black + navy** is listed as "careful" in fashion-research.md, but current sources treat it as fine, and aw26 itself has it as a trend pair. Contradictory. [low]
5. **Shorts at the office**: the research says Israelis dress very casually, but the engine blocks shorts at work with no override (see G). [medium]
6. Many fashion-rules.json rules (shoe-by-bottom, 60-30-10, repeated color, two brights, leather matching) are researched but not in engine.js. Not wrong, just unused. [info]

## Source URLs
- https://www.whowhatwear.com/fashion/state-of-style-2025 · https://www.whowhatwear.com/living/who-what-wear-podcast-2026 · https://www.whowhatwear.com/black-and-navy-outfits
- https://luxe.digital/style/men-old-money-style/ · https://thevou.com/blog/old-money-style-complete-guide-men/ · https://www.realmenrealstyle.com/quiet-luxury-for-men/
- https://www.hellomagazine.com/hfm/fashion-trends/928493/coastal-grandmother-trend/ · https://www.freepeople.com/scandinavian-style-fashion-blog/ · https://www.marksandspencer.com/content/guide-to-scandi-style-outfits
- https://www.mrporter.com/en-ro/journal/fashion/utility-chore-jacket-menswear-25323484 · https://www.g-star.com/en_us/stories/fashion/soft-utility · https://www.timeslive.co.za/lifestyle/2026-07-06-autumnwinter-2026-menswear-is-all-about-intent/ · https://www.aol.com/news/generation-men-dressing-success-quarter-093944795.html
- https://www.masaisrael.org/what-to-wear-to-work-in-israel-navigating-business-casual-and-office-culture-in-the-hi-tech-world/ · https://www.timeout.com/israel/news/13-otherwise-odd-things-that-are-totally-ordinary-in-the-israeli-workplace-070917 · https://www.raconteur.net/global-business/what-its-like-to-live-and-work-in-tel-aviv · https://www.tel-aviv.gov.il/en/WorkAndStudy/Pages/BusinessCultureinIsrael.aspx
- https://www.visit-tel-aviv.com/en/winter-in-tel-aviv · https://www.jpost.com/arts-and-culture/fashion/article-298561
- https://www.lonelyplanet.com/articles/top-tips-for-an-authentic-shabbat-experience-in-jerusalem · https://www.myjewishlearning.com/article/how-to-be-a-shabbat-dinner-guest/ · https://www.chabad.org/library/article_cdo/aid/2995123/jewish/What-to-Expect-at-a-Shabbat-Dinner.htm
- https://blogs.timesofisrael.com/how-to-look-different-at-each-wedding-you-attend-this-year/ · https://www.zola.com/expert-advice/what-to-wear-to-a-jewish-wedding
- https://www.t3.com/features/how-to-buy-and-wear-a-statement-piece-7-essential-tips · https://www.womanandhome.com/us/fashion/how-to-accessorise-like-a-style-icon/
- https://www.mrporter.com/en-it/journal/fashion/what-shoes-to-wear-with-chinos-666684 · https://us.ecco.com/explore-ecco/guide/shoes-with-pants.html · https://www.fashionbeans.com/2016/how-to-match-your-trousers-and-your-shoes/
- https://kapten-son.com/en-zz/experience-hub/products/temperature-guide · https://www.stylist.co.uk/fashion/60-30-10-outfit-formula/1120653
- https://fashionunited.com/news/fashion/what-is-pantones-color-of-the-year-2027-meet-aqua-splash/2026120176035 · https://fastcompany.com/91648674/pantone-2027-color-of-the-year-aqua-splash
- https://www.whowhatwear.com/fashion/runway/fashion-week-trends-spring-summer-2027 · https://fashionunited.com/news/fashion/spotted-on-the-catwalk-the-wgsn-spring-summer-2027-colours/2025101568654 · https://www.nylon.com/fashion/skinny-jean-revival-spring-2027-menswear-runway · https://elle.in/trending/why-is-oversize-gradually-disappearing-from-our-wardrobe-12267193 · https://apparelresources.com/fashion-news/trends/tailored-cuts-regain-ground-oversize-loses-momentum/
