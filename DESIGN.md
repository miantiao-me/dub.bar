# Dub Dashboard Design

Dub monitors link clicks, leads, sales, and revenue through the [Dub](https://dub.co/) analytics API and lets you shorten and copy URLs straight from the panel.

## Capabilities

- **Menu bar / tray**: Displays 24-hour clicks beside the monochrome Dub mark, with quick actions to open the panel or refresh.
- **Panel**: Switch between `24H`, `7D`, `30D`, and `90D` ranges (`Cmd/Ctrl+1`–`4`, `Cmd/Ctrl+R` to refresh); inspect clicks, leads, sales, revenue, lead rate, and sale rate with period-over-period deltas; explore the clicks bar chart and top links, referrers, and countries. Optionally filter analytics and scope link creation to a custom domain.
- **Quick URL shortener**: Opening the panel prefills an HTTP(S) URL from the clipboard; typing and pasting also work. New links are created under the configured custom domain or `dub.sh` when left empty. Existing links on the active short domain are copied directly without creating a duplicate. If writing to the clipboard fails after creation, clicking retries copying the retained short URL without creating another link.
- **System widgets**: Small, medium, and large widgets reuse the panel's selected period, metrics, trend, and top links (including Windows layouts) without extra service requests.
- **Localization**: Follows `app.locale` (with `navigator.languages` fallback) in English, Simplified Chinese, Traditional Chinese, Japanese, and Korean.
