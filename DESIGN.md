# Dub Dashboard Design

## Command layout

Follow the Raycast Command layout in a 400 × 436 DIP glass flyout. Focus the URL field above the range selector. Four 40 DIP rows fit before the fold. Keep counts right aligned and shorten long labels in the middle. Arrow keys wrap through the ranked links without changing the draft. Enter copies the keyboard selection or submits the draft. With an empty field, Enter copies the first link. Clicking a row copies it directly.

Keep the three primary metrics and 48 DIP trend in the same space as the draggable result, share action and copy feedback. Keep the input and footer still during loading, copying and retry. The footer opens the dashboard, refreshes the data and switches to detailed analytics. Editing the URL returns to the command list.

Use the black and white in the [Dub Brand Kit](https://dub.co/brand) for the action and selected link. Use charcoal and light gray for the click bars. Reserve red and green for errors, changes and copy status.

Use a 30 DIP range track with four 42 × 26 DIP radio segments. The selected fill, focus rings, caret and text selection use the dashboard accent. Keep retry and settings accessible by name and tooltip. Dim unavailable actions without moving adjacent controls.

Square widgets stack the main metric, comparison and trend. Wide widgets place the trend beside the metric. The large widget adds comparisons and up to three ranked links. Windows uses the wide layout for small and the square layout for medium.

Dub monitors link clicks, leads, sales, and revenue through the [Dub](https://dub.co/) analytics API and lets you shorten and copy URLs straight from the panel.

## Capabilities

- **Menu bar / tray**: Displays 24-hour clicks beside the monochrome Dub mark, with quick actions to open the panel or refresh.
- **Panel**: Switch between `24H`, `7D`, `30D`, and `90D` ranges (`Cmd/Ctrl+1`–`4`, `Cmd/Ctrl+R` to refresh); inspect clicks, leads, sales, revenue, lead rate, and sale rate with period-over-period deltas; explore the clicks bar chart and top links, referrers, and countries. Optionally filter analytics and scope link creation to a custom domain.
- **Quick URL shortener**: Opening the panel prefills an HTTP(S) URL from the clipboard; typing and pasting also work. New links are created under the configured custom domain or `dub.sh` when left empty. Existing links on the active short domain are copied directly without creating a duplicate. If writing to the clipboard fails after creation, clicking retries copying the retained short URL without creating another link.
- **System widgets**: Small, medium, and large widgets reuse the panel's selected period, metrics, trend, and top links (including Windows layouts) without extra service requests.
- **Localization**: Follows `app.locale` (with `navigator.languages` fallback) in English, Simplified Chinese, Traditional Chinese, Japanese, and Korean.
