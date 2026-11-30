English | [简体中文](README.zh-CN.md)

# Dub for Metrix.Bar

Track link clicks, leads, sales, and revenue from [Dub](https://dub.co/), and shorten clipboard URLs in one click from [Metrix.Bar](https://metrix.bar/).

|                                                                                                                    Panel                                                                                                                    |                                                                                                                    Widget (Large)                                                                                                                    |
| :-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/overview-dark.webp" /><source media="(prefers-color-scheme: light)" srcset="docs/overview-light.webp" /><img alt="Dub panel" src="docs/overview-light.webp" /></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/widget-dark.webp" /><source media="(prefers-color-scheme: light)" srcset="docs/widget-light.webp" /><img alt="Dub large desktop widget" src="docs/widget-light.webp" /></picture> |

## What You Can Do

- **Keep 24-hour clicks in your menu bar**: See your last 24 hours of link clicks at a glance, with quick menu actions to open the panel or refresh.
- **Shorten and copy URLs without leaving your work**: Copy a long URL, open the panel, and it prefills automatically — click once or press Enter to shorten on your custom domain (or `dub.sh` by default) and copy it back. URLs already on your active short domain are copied directly without creating duplicates.
- **Track clicks, conversions, and top links**: Switch across `24H`, `7D`, `30D`, and `90D` (`Cmd/Ctrl+1`–`4`), compare clicks, leads, sales, revenue, lead rate, and sale rate against the previous period, and browse top links, referrers, and countries.
- **Pin desktop widgets**: Add small, medium, or large widgets on macOS, Windows, or Linux that reuse the panel's metrics, chart, and top links.

## Install & Connect

1. Requires **Metrix.Bar 0.2.0+** and a Dub account with analytics API access (**Dub Pro** plan or higher). Download [dub.bar](dist/dub.bar?raw=1) and import it into [Metrix.Bar](https://metrix.bar/).
2. Open the dashboard settings in Metrix.Bar and enter:
   - **API Key**: Create a key in [Dub settings](https://app.dub.co/settings/tokens) (stored securely in your OS Keychain).
   - **Domain** _(optional)_: Limit analytics to a custom domain and create new short links on it. Leave empty to view all links and create new links on `dub.sh`.

## Settings

| Setting     | Default    | What it controls                                                                   |
| ----------- | ---------- | ---------------------------------------------------------------------------------- |
| **API Key** | _Required_ | Dub API token stored in OS Keychain (analytics requires Dub Pro or higher)         |
| **Domain**  | _Optional_ | Limits analytics and creates short links on this domain (`dub.sh` when left empty) |

## Privacy & Permissions

- **API key stays local**: Your Dub API key is kept in your OS Keychain, sent only to `https://api.dub.co`, and redacted from server error messages.
- **Network access**: Connects only to `https://api.dub.co` and `https://esm.sh` (for cached runtime libraries).
- **Clipboard**: Reads the clipboard on panel expand to prefill HTTP(S) URLs and writes shortened links back when you click the button.

## Development

```sh
pnpm install
pnpm check
pnpm test
pnpm build
```

The build writes the importable bundle to `dist/dub.bar`.

## License

[Apache-2.0](LICENSE).
