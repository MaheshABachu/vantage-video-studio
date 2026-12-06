# Video style guide

User feedback on rendered videos. `/video` and `/auto` follow this for every script; the template in
`src/compositions/` follows the layout rules.

## Layout

- Everything is horizontally centered: hook text and company chip, stat numbers and labels, question card,
  capture captions, captions, top logo, end card. Nothing sits flush left. (2026-12-05)
- Lists (ranked list rows) stay left-aligned inside a centered card so titles line up.

## Narration

- Don't mention Vantage at the start. Open on the data itself (the hook, then straight into the numbers),
  never "This is Meta on Vantage". (2026-12-05)
- Mention Vantage only at the end (price comparison + ad card). The last scene says the line:
  **"Find company-tagged questions on Vantage."** Then the trial line, e.g.
  "Find company-tagged questions on Vantage. Try it free for 3 days at vantageprep dot dev." (2026-12-05)

## Structure

- No "here's the list on the site" walkthrough scene right after the hook ("Meta's list, filtered to the last
  30 days…"). Go straight from the hook into the data. (2026-12-05)
- Second-to-last scene: a `priceCompare` scene. LeetCode Premium's monthly price struck through, then Vantage's
  $7/month, voiced too ("And LeetCode Premium? 39 dollars a month, as of October 2026. Vantage is 7.").
  Prices and the date qualifier come from site.md facts; the on-screen note keeps the "as of" date. (2026-12-05)
