English | [简体中文](README.zh-CN.md)

# Dub for Metrix.Bar

Track link clicks, leads, sales, and revenue from [Dub](https://dub.co/), and shorten clipboard URLs in one click from [Metrix.Bar](https://metrix.bar/).

|                                                                                                                    Panel                                                                                                                    |                                                                                                                    Widget (Large)                                                                                                                    |                     Notch                     |
| :-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------: |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/overview-dark.webp" /><source media="(prefers-color-scheme: light)" srcset="docs/overview-light.webp" /><img alt="Dub panel" src="docs/overview-light.webp" /></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/widget-dark.webp" /><source media="(prefers-color-scheme: light)" srcset="docs/widget-light.webp" /><img alt="Dub large desktop widget" src="docs/widget-light.webp" /></picture> | <img alt="Dub notch" src="docs/notch.webp" /> |

## What You Can Do

Drag the completed link into another app, share it via the system share sheet, or click the copy icon to put it on the clipboard.

- **Keep 24-hour clicks in your menu bar and Notch**: See your last 24 hours of link clicks at a glance, drop a URL onto the Notch on macOS/Windows to shorten it instantly, or use the tray menu to open the panel or refresh.
- **Shorten and copy URLs from anywhere**: Copy a long URL and open the panel to prefill automatically — click once or press Enter to shorten on your custom domain (or `dub.sh` by default) and copy it back, or trigger shortening via a global shortcut (`Shorten Clipboard URL`), text selection action, or system share action. URLs already on your active short domain are copied directly without creating duplicates.
- **Track clicks, conversions, and top links**: Switch across `24H`, `7D`, `30D`, and `90D` (`Cmd/Ctrl+1`–`4`, `Cmd/Ctrl+R` to refresh, `Esc` to exit analytics or dismiss preview), compare clicks, leads, sales, revenue, lead rate, and sale rate against the previous period, and browse top links, referrers, and localized country names.
- **Pin desktop widgets**: Add small, medium, or large widgets on macOS, Windows, or Linux that show snapshot summaries of the panel's metrics, chart, and top links.

## Install & Connect

1. Requires **Metrix.Bar 0.4.7+** and a Dub account with analytics API access (**Dub Pro** plan or higher). Download [dub.bar](dist/dub.bar?raw=1) and import it into [Metrix.Bar](https://metrix.bar/).
2. Open the dashboard settings in Metrix.Bar and enter:
   - **API Key**: Create a key in [Dub settings](https://app.dub.co/settings/tokens) (stored securely in your OS Keychain).
   - **Domain** _(optional)_: Limit analytics to a custom domain and create new short links on it (protocol and trailing slashes are normalized automatically). Leave empty to view all links and create new links on `dub.sh`.
   - **Shorten Clipboard URL** _(optional)_: Global keyboard shortcut to shorten the URL in your clipboard and copy the result.

## Settings

| Setting                   | Default    | What it controls                                                                    |
| ------------------------- | ---------- | ----------------------------------------------------------------------------------- |
| **API Key**               | _Required_ | Dub API token stored in OS Keychain (analytics requires Dub Pro or higher)          |
| **Domain**                | _Optional_ | Limits analytics and creates short links on this domain (`dub.sh` when left empty)  |
| **Shorten Clipboard URL** | _Optional_ | Optional global shortcut to shorten the URL currently in your clipboard and copy it |

## Privacy & Permissions

- **API key stays local**: Your Dub API key is kept in your OS Keychain, sent only to `https://api.dub.co`, and redacted from server error messages.
- **Network access**: Connects only to `https://api.dub.co` and `https://esm.sh` (to load pinned open-source runtime UI libraries).
- **Clipboard, shortcut, share, and notifications**: Reads the clipboard on panel expand or when you trigger **Shorten Clipboard URL**; writes shortened links back on your action; uses native share when you click Share, and optional silent notifications when Notch feedback is unavailable.

## License

[Apache-2.0](LICENSE).
