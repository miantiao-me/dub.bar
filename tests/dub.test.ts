import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vite-plus/test";
import { C, renderRootChildren, type TreeNode } from "../src/bridge.ts";
import { bucketize, count, countryName, money, percent, SPANS, spanWindow } from "../src/format.ts";
import { BRAND } from "../src/icons.ts";
import { event, render, scheduled } from "../src/index.ts";
import { normalizeDomain, setRange, shortenExternalURL } from "../src/state.ts";

const { media, reducedMedia } = vi.hoisted(() => {
  const darkQuery = Object.assign(new EventTarget(), { matches: false });
  const motionQuery = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", (q: string) =>
    q.includes("reduced-motion") ? motionQuery : darkQuery,
  );
  return { media: darkQuery, reducedMedia: motionQuery };
});

function collectText(node: TreeNode | string | null | undefined): string {
  if (!node) return "";
  if (typeof node === "string") return node;
  return node.children.map((child) => collectText(child)).join(" ");
}

function findNode(
  node: TreeNode | string | null | undefined,
  predicate: (n: TreeNode) => boolean,
): TreeNode | null {
  if (!node || typeof node === "string") return null;
  if (predicate(node)) return node;
  for (const child of node.children) {
    const found = findNode(child, predicate);
    if (found) return found;
  }
  return null;
}

interface HostOptions {
  apiKey?: string;
  locale?: string;
  caniuseLocale?: boolean;
  navigatorLanguages?: string[];
  platform?: string;
  clipboardText?: string;
}

function setupHost(options: HostOptions = {}) {
  const storage = new Map<string, string>();
  let clipboardText = options.clipboardText ?? "";
  let clipboardWrites = 0;
  let clipboardReadFail = false;
  let clipboardWriteFail = false;

  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value);
    },
    removeItem: (key: string) => {
      storage.delete(key);
    },
  });

  vi.stubGlobal("navigator", {
    languages: options.navigatorLanguages ?? ["en-US"],
    language: (options.navigatorLanguages ?? ["en-US"])[0] ?? "en-US",
    clipboard: {
      readText: vi.fn<() => Promise<string>>(async () => {
        if (clipboardReadFail) throw new Error("clipboard read denied");
        return clipboardText;
      }),
      writeText: vi.fn<(text: string) => Promise<void>>(async (text: string) => {
        if (clipboardWriteFail) throw new Error("clipboard write denied");
        clipboardText = text;
        clipboardWrites++;
      }),
    },
  });

  const invalidate = vi.fn<() => void>();
  const openURL = vi.fn<(url: string) => void>();
  const togglePanel = vi.fn<() => void>();
  const system = vi.fn<(command: "app.locale") => Promise<string>>(
    async () => options.locale ?? "en-US",
  );

  vi.stubGlobal("$metrix", {
    platform: options.platform ?? "darwin",
    timeZone: "UTC",
    secret: (name: string) => (name === "apiKey" ? (options.apiKey ?? "") : ""),
    invalidate,
    openURL,
    togglePanel,
    caniuse: async (cap: string) => cap === "app.locale" && (options.caniuseLocale ?? true),
    system,
  });

  return {
    getClipboard: () => clipboardText,
    setClipboard: (text: string) => {
      clipboardText = text;
    },
    getClipboardWrites: () => clipboardWrites,
    setClipboardReadFail: (fail: boolean) => {
      clipboardReadFail = fail;
    },
    setClipboardWriteFail: (fail: boolean) => {
      clipboardWriteFail = fail;
    },
    storage,
    system,
    openURL,
  };
}

beforeEach(async () => {
  await event("lifecycle", { type: "stop" });
  media.matches = false;
  media.dispatchEvent(new Event("change"));
  reducedMedia.matches = false;
  reducedMedia.dispatchEvent(new Event("change"));
  setupHost();
  setRange(0);
  await event("lifecycle", { type: "start" });
  render({ inputs: {} });
});

test("renders connect state and follows app.locale", async () => {
  const host = setupHost({ locale: "zh-Hans" });
  await event("lifecycle", { type: "start" });
  const zhView = render({ inputs: {} });
  assert.match(collectText(zhView.panel), /连接 Dub/);
  assert.match(collectText(zhView.panel), /Pro 或更高套餐/);
  assert.match(collectText(zhView.widget.small), /打开 Dub 看板以配置账户/);

  const markIcon = findNode(zhView.panel, (n) => n.type === "Icon" && n.props.svg === BRAND);
  assert.ok(markIcon, "expected inline brand SVG on ConnectPage");

  host.system.mockResolvedValue("en-US");
  await event("lifecycle", { type: "start" });
  const enView = render({ inputs: {} });
  assert.match(collectText(enView.panel), /Connect to Dub/);
  assert.match(collectText(enView.panel), /Pro plan or higher/);
});

test("loads analytics, renders Iconify panel icons, and builds darwin & windows widgets", async () => {
  const host = setupHost({ apiKey: "dub-secret-key" });
  const seenQueries: URLSearchParams[] = [];
  const nowHour = new Date().toISOString();

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      assert.equal(url.origin, "https://api.dub.co");
      assert.equal(url.pathname, "/analytics");
      seenQueries.push(url.searchParams);

      const groupBy = url.searchParams.get("groupBy");
      if (groupBy === "count") {
        return new Response(
          JSON.stringify({ clicks: 6218, leads: 155, sales: 31, saleAmount: 425000 }),
          { status: 200 },
        );
      }
      if (groupBy === "timeseries") {
        return new Response(JSON.stringify([{ start: nowHour, clicks: 120 }]), { status: 200 });
      }
      if (groupBy === "top_links") {
        return new Response(
          JSON.stringify([
            { shortLink: "https://go.example/docs", url: "https://docs.example.com", clicks: 900 },
            {
              shortLink: "https://other.example/blog",
              url: "https://blog.example.com",
              clicks: 420,
            },
          ]),
          { status: 200 },
        );
      }
      if (groupBy === "referers") {
        return new Response(
          JSON.stringify([
            { referer: "(direct)", clicks: 500 },
            { referer: "www.github.com", clicks: 200 },
          ]),
          { status: 200 },
        );
      }
      if (groupBy === "countries") {
        return new Response(JSON.stringify([{ country: "US", clicks: 800 }]), { status: 200 });
      }
      throw new Error(`unexpected analytics query ${url}`);
    }),
  );

  const env = { inputs: { domain: "go.example" } };
  await scheduled(env);
  const view = render(env);

  assert.ok(seenQueries.length >= 6);
  for (const params of seenQueries) {
    assert.equal(params.get("domain"), "go.example");
    assert.equal(params.get("timezone"), "UTC");
  }

  assert.equal(view.tray.title, "6,218");
  assert.equal(view.tray.tooltip, "6,218 clicks in 24 hours");
  const panelText = collectText(view.panel);
  assert.match(panelText, /go\.example/);
  assert.match(panelText, /go\.example\/docs/);
  assert.doesNotMatch(panelText, /United States/);
  const analytics = findNode(view.panel, (n) => n.props.label === "View analytics")!;
  (analytics.props.onClick as () => void)();
  const detail = render(env).panel;
  const analyticsText = collectText(detail);
  assert.match(analyticsText, /\$4,250/);
  assert.match(analyticsText, /2\.5%/);
  assert.match(analyticsText, /20%/);
  assert.match(analyticsText, /Direct/);
  assert.match(analyticsText, /github\.com/);
  assert.match(analyticsText, /United States/);

  const linkNode = findNode(view.panel, (n) => n.props.tooltip === "https://docs.example.com");
  assert.ok(linkNode, "expected top link tooltip to retain destination URL");

  for (const iconName of ["ri:refresh-line", "ri:link", "ri:links-line", "ri:global-line"]) {
    const icon = findNode(detail, (n) => n.type === "Icon" && n.props.name === iconName);
    assert.ok(icon, `expected Iconify icon ${iconName} in panel`);
  }

  assert.match(collectText(view.widget.small), /6,218/);
  assert.match(collectText(view.widget.medium), /Leads/);
  assert.match(collectText(view.widget.large), /Top links/);
  const widgetIcon = findNode(view.widget.small, (n) => n.type === "Icon" && n.props.svg === BRAND);
  assert.ok(widgetIcon, "expected inline brand SVG in widget heading");

  // Windows small widget uses a side-by-side Row layout.
  Object.assign($metrix, { platform: "windows" });
  const winView = render(env);
  const winPrimaryRow = findNode(
    winView.widget.small,
    (n) => n.type === "Row" && n.props.gap === 12,
  );
  assert.ok(winPrimaryRow, "expected Windows small widget horizontal layout");
  (findNode(detail, (n) => n.props.label === "Back")!.props.onClick as () => void)();
  const field = () => findNode(render(env).panel, (n) => n.key === "shorten-url")!.props;
  const navigate = async (key: "Down" | "Up") => {
    (field().shortcuts as Record<string, () => void>)[key]();
    await Promise.resolve();
  };
  const selected = () =>
    findNode(render(env).panel, (n) => n.props.current === "item")!.props.label;
  assert.equal(selected(), "go.example/docs");
  await navigate("Down");
  assert.equal(selected(), "other.example/blog");
  await navigate("Down");
  assert.equal(selected(), "go.example/docs");
  await navigate("Up");
  assert.equal(host.getClipboardWrites(), 0);
  const requests = vi.mocked(fetch).mock.calls.length;
  (field().onSubmit as () => void)();
  await vi.waitFor(() => assert.equal(host.getClipboard(), "https://other.example/blog"));
  assert.equal(vi.mocked(fetch).mock.calls.length, requests);
  await vi.waitFor(() => assert.match(collectText(render(env).panel), /Copied/));
  const result = render(env).panel;
  assert.match(collectText(result), /Copied[\s\S]*↑ ↓[\s\S]*↵/);
  assert.equal(view.panel.props.preferredHeight, result.props.preferredHeight);
  (findNode(result, (n) => n.props.label === "go.example/docs")!.props.onClick as () => void)();
  await vi.waitFor(() => assert.equal(host.getClipboard(), "https://go.example/docs"));
  assert.equal(vi.mocked(fetch).mock.calls.length, requests);
});

test("redacts API key from server error messages and formats 401/429 errors", async () => {
  setupHost({ apiKey: "dub_super_secret_token" });
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({ error: { message: "bad key dub_super_secret_token rejected" } }),
          { status: 400 },
        ),
    ),
  );

  const env = { inputs: {} };
  await scheduled(env);
  const view = render(env);
  const serialized = JSON.stringify(view);
  assert.equal(serialized.includes("dub_super_secret_token"), false);
  assert.equal(serialized.includes("bad key ••• rejected"), true);

  setupHost({ apiKey: "dub_another_secret" });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 401 })),
  );
  await scheduled(env);
  assert.match(collectText(render(env).panel), /The API key was rejected\./);
});

test("shortens URLs with default dub.sh, skips existing dub.sh links, and retries copy", async () => {
  const host = setupHost({
    apiKey: "short-token",
    clipboardText: "https://clipboard.example/article",
  });
  const posts: Array<Record<string, unknown>> = [];

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      if (init?.method === "POST" && url.pathname === "/links") {
        const body = JSON.parse(typeof init.body === "string" ? init.body : "") as Record<
          string,
          unknown
        >;
        posts.push(body);
        return new Response(JSON.stringify({ shortLink: `https://${String(body.domain)}/abc` }), {
          status: 200,
        });
      }
      if (url.pathname === "/analytics") {
        const groupBy = url.searchParams.get("groupBy");
        const payload =
          groupBy === "count" ? { clicks: 10, leads: 0, sales: 0, saleAmount: 0 } : [];
        return new Response(JSON.stringify(payload), { status: 200 });
      }
      throw new Error(`unexpected request ${init?.method ?? "GET"} ${url}`);
    }),
  );

  const env = { inputs: {} };
  await scheduled(env);
  render(env);

  // Clipboard prefill on expand; invalid clipboard values must not overwrite draft.
  await event("lifecycle", { type: "expand" });
  await Promise.resolve();
  let view = render(env);
  let input = findNode(view.panel, (n) => n.key === "shorten-url");
  assert.equal(input?.props.value, "https://clipboard.example/article");

  host.setClipboard("javascript:alert(1)");
  await event("lifecycle", { type: "expand" });
  await Promise.resolve();
  view = render(env);
  input = findNode(view.panel, (n) => n.key === "shorten-url");
  assert.equal(input?.props.value, "https://clipboard.example/article");

  // Shorten with clipboard write failure, then retry copy without a second POST.
  host.setClipboardWriteFail(true);
  let btn = findNode(view.panel, (n) => n.props.label === "Shorten URL");
  assert.ok(btn && typeof btn.props.onClick === "function");
  (btn.props.onClick as () => void)();
  await vi.waitFor(() => {
    assert.match(collectText(render(env).panel), /Couldn't copy/);
  });
  assert.equal(posts.length, 1);
  assert.deepEqual(posts[0], {
    url: "https://clipboard.example/article",
    domain: "dub.sh",
  });

  host.setClipboardWriteFail(false);
  view = render(env);
  btn = findNode(view.panel, (n) => n.props.label === "Copy short link");
  assert.ok(btn && typeof btn.props.onClick === "function");
  (btn.props.onClick as () => void)();
  await vi.waitFor(() => {
    assert.equal(host.getClipboard(), "https://dub.sh/abc");
    assert.equal(host.getClipboardWrites(), 1);
  });
  assert.equal(posts.length, 1);

  // Existing dub.sh link copies directly without POST.
  view = render(env);
  input = findNode(view.panel, (n) => n.key === "shorten-url");
  assert.ok(input && typeof input.props.onChange === "function");
  (input.props.onChange as (v: string) => void)("https://dub.sh/existing?q=1");
  await Promise.resolve();
  view = render(env);
  btn = findNode(view.panel, (n) => n.props.label === "Copy short link");
  assert.ok(btn && typeof btn.props.onClick === "function");
  (btn.props.onClick as () => void)();
  await vi.waitFor(() => {
    assert.equal(host.getClipboard(), "https://dub.sh/existing?q=1");
  });
  assert.equal(posts.length, 1);

  // Matching uses full host, not suffixes.
  view = render(env);
  input = findNode(view.panel, (n) => n.key === "shorten-url");
  assert.ok(input && typeof input.props.onChange === "function");
  (input.props.onChange as (v: string) => void)("https://dub.sh.evil.example/existing");
  await Promise.resolve();
  view = render(env);
  btn = findNode(view.panel, (n) => n.props.label === "Shorten URL");
  assert.ok(btn && typeof btn.props.onClick === "function");
  (btn.props.onClick as () => void)();
  await vi.waitFor(() => {
    assert.equal(posts.length, 2);
    assert.equal(host.getClipboard(), "https://dub.sh/abc");
  });
});

test("uses custom domain for link creation, copies existing custom-domain links, and retries failures", async () => {
  const host = setupHost({
    apiKey: "custom-domain-token",
    clipboardText: "https://original.example/",
  });
  let failCreate = true;
  const posts: Array<Record<string, unknown>> = [];

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      if (init?.method === "POST" && url.pathname === "/links") {
        const body = JSON.parse(typeof init.body === "string" ? init.body : "") as Record<
          string,
          unknown
        >;
        posts.push(body);
        if (failCreate) {
          return new Response(JSON.stringify({ error: { message: "Create failed; try again." } }), {
            status: 500,
          });
        }
        return new Response(JSON.stringify({ shortLink: `https://${String(body.domain)}/xyz` }), {
          status: 200,
        });
      }
      const groupBy = url.searchParams.get("groupBy");
      const payload = groupBy === "count" ? { clicks: 5, leads: 0, sales: 0, saleAmount: 0 } : [];
      return new Response(JSON.stringify(payload), { status: 200 });
    }),
  );

  const env = { inputs: { domain: "go.example" } };
  await scheduled(env);
  let view = render(env);

  // Manual entry works even if clipboard read fails.
  host.setClipboardReadFail(true);
  await event("lifecycle", { type: "expand" });
  let input = findNode(view.panel, (n) => n.key === "shorten-url");
  assert.ok(input && typeof input.props.onChange === "function");
  (input.props.onChange as (v: string) => void)("https://manual.example/page");
  await Promise.resolve();

  // First creation attempt fails without modifying clipboard.
  view = render(env);
  let btn = findNode(view.panel, (n) => n.props.label === "Shorten URL");
  assert.ok(btn && typeof btn.props.onClick === "function");
  (btn.props.onClick as () => void)();
  await vi.waitFor(() => {
    assert.match(collectText(render(env).panel), /Create failed; try again\./);
  });
  assert.equal(host.getClipboardWrites(), 0);
  assert.equal(host.getClipboard(), "https://original.example/");

  // Retry succeeds with custom domain.
  failCreate = false;
  view = render(env);
  btn = findNode(view.panel, (n) => n.props.label === "Shorten URL");
  assert.ok(btn && typeof btn.props.onClick === "function");
  (btn.props.onClick as () => void)();
  await vi.waitFor(() => {
    assert.equal(host.getClipboard(), "https://go.example/xyz");
    assert.equal(host.getClipboardWrites(), 1);
  });
  assert.equal(posts.length, 2);
  assert.deepEqual(posts[1], {
    url: "https://manual.example/page",
    domain: "go.example",
  });

  // Existing link on configured custom domain copies directly without POST.
  view = render(env);
  input = findNode(view.panel, (n) => n.key === "shorten-url");
  assert.ok(input && typeof input.props.onChange === "function");
  (input.props.onChange as (v: string) => void)("https://go.example/existing?q=1");
  await Promise.resolve();
  view = render(env);
  btn = findNode(view.panel, (n) => n.props.label === "Copy short link");
  assert.ok(btn && typeof btn.props.onClick === "function");
  (btn.props.onClick as () => void)();
  await vi.waitFor(() => {
    assert.equal(host.getClipboard(), "https://go.example/existing?q=1");
  });
  assert.equal(posts.length, 2);
});

test("switches ranges, fetches 24h tray count for 7D, persists dub.cfg, and caches ranges", async () => {
  const host = setupHost({ apiKey: "range-token" });
  const queries: URLSearchParams[] = [];

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      queries.push(url.searchParams);
      if (url.searchParams.get("interval") === "24h") {
        return new Response(JSON.stringify({ clicks: 42 }), { status: 200 });
      }
      if (url.searchParams.get("groupBy") === "count") {
        return new Response(
          JSON.stringify({ clicks: 300, leads: 10, sales: 2, saleAmount: 5000 }),
          {
            status: 200,
          },
        );
      }
      return new Response(JSON.stringify([]), { status: 200 });
    }),
  );

  const env = { inputs: {} };
  await scheduled(env);
  assert.equal(render(env).tray.title, "300");
  const countAfter24h = queries.length;

  // Switch to 7D via Segmented control.
  const rangeControl = findNode(render(env).panel, (n) => n.key === "range");
  assert.ok(rangeControl && typeof rangeControl.props.onChange === "function");
  (rangeControl.props.onChange as (v: number) => void)(1);
  await vi.waitFor(() => {
    assert.equal(render(env).tray.title, "42");
  });
  assert.equal(host.storage.get("dub.cfg"), JSON.stringify({ range: 1 }));
  assert.ok(queries.some((q) => q.get("interval") === "24h"));

  // Switching back to 24H serves fresh cache without new requests.
  const countAfter7d = queries.length;
  setRange(0);
  await Promise.resolve();
  assert.equal(render(env).tray.title, "300");
  assert.equal(queries.length, countAfter7d);
  assert.ok(countAfter7d > countAfter24h);
});

test("shortens the first URL from native notch transfer representations", async () => {
  const host = setupHost({ apiKey: "test" });
  const { handleTransferDrop } = await import("../src/state.ts");
  render({ inputs: { domain: "go.example" } });
  const encode = (text: string) => new TextEncoder().encode(text).buffer;
  await handleTransferDrop({
    items: [
      [
        { type: "text/plain", data: encode("fallback") },
        {
          type: "text/uri-list",
          data: encode("# comment\r\nhttps://go.example/a\r\nhttps://go.example/b\r\n"),
        },
      ],
    ],
  });
  assert.equal(host.getClipboard(), "https://go.example/a");
  await handleTransferDrop({
    items: [[{ type: "text/plain", data: encode("https://go.example/c") }]],
  });
  assert.equal(host.getClipboard(), "https://go.example/c");
});

test("retries a conflicted global shortcut and unregisters only a successful binding", async () => {
  setupHost();
  const registerShortcut = vi
    .fn<(acc: string) => Promise<void>>(async () => {})
    .mockRejectedValueOnce(new Error("conflict"));
  const unregisterShortcut = vi.fn<(acc: string) => Promise<void>>(async () => {});
  Object.assign($metrix, { registerShortcut, unregisterShortcut, caniuse: async () => true });
  await event("lifecycle", { type: "start" });
  const env = { inputs: { shortenShortcut: "Alt+Shift+K" } };
  render(env);
  await Promise.resolve();
  render(env);
  await Promise.resolve();
  render(env);
  assert.equal(registerShortcut.mock.calls.length, 2);
  assert.equal(unregisterShortcut.mock.calls.length, 0);
  render({ inputs: { shortenShortcut: "" } });
  assert.deepEqual(unregisterShortcut.mock.calls, [["Alt+Shift+K"]]);
});

test("keeps extreme counts and changes readable in compact views", () => {
  assert.equal(count(0), "0");
  assert.equal(count(1_200_000_000_000), "1.2T");
  assert.equal(percent(100_000), "10M%");
  assert.equal(percent(0.00001), "<0.1%");
  assert.equal(count(Infinity), "—");
  assert.equal(percent(NaN), "—");
});

test("opens settings from setup and recovers from an analytics failure with retry", async () => {
  const open = vi.fn<(opts?: { section?: string }) => Promise<void>>(async () => {});
  Object.assign($metrix, {
    caniuse: async (name: string) => name === "settings.open",
    settings: { open },
  });
  await event("lifecycle", { type: "start" });
  const env = { inputs: {} };
  const control = (key: string) => findNode(render(env).panel, (node) => node.key === key);
  (control("connect-open-settings")!.props.onClick as () => void)();
  assert.deepEqual(open.mock.calls, [[{ section: "inputs" }]]);

  Object.assign($metrix, { secret: () => "fixture-key" });
  vi.stubGlobal("fetch", async () => new Response("{}", { status: 401 }));
  await scheduled(env);
  assert.equal(control("shorten-button")!.props.disabled, true);
  assert.match(collectText(render(env).panel), /Try again/);
  assert.match(collectText(render(env).panel), /Open Settings/);
  (control("open-settings")!.props.onClick as () => void)();
  assert.equal(open.mock.calls.length, 2);
  vi.stubGlobal("fetch", async (input: string | URL) => {
    const url = new URL(String(input));
    return Response.json(
      url.searchParams.get("groupBy") === "count"
        ? { clicks: 12, leads: 1, sales: 0, saleAmount: 0 }
        : [],
    );
  });
  (control("retry")!.props.onClick as () => void)();
  await Promise.resolve();
  assert.equal(control("retry")!.props.disabled, true);
  await vi.waitFor(() => assert.equal(control("retry"), null));
  assert.equal(render(env).tray.title, "12");
});

const BANNED_PANEL_TYPES = new Set([
  "Button",
  "Switch",
  "Segmented",
  "Tabs",
  "TextInput",
  "Select",
  "Slider",
  "Divider",
  "AlertDialog",
]);

function walkTree(
  node: TreeNode | string | null | undefined,
  visit: (node: TreeNode) => void,
): void {
  if (!node || typeof node === "string") return;
  visit(node);
  for (const child of node.children) walkTree(child, visit);
}

function assertPanelContracts(panel: TreeNode): void {
  const shortcuts = (panel.props.shortcuts ?? {}) as Record<string, unknown>;
  assert.equal("CmdOrCtrl+," in shortcuts, false, "must not bind host shortcut CmdOrCtrl+,");

  walkTree(panel, (node) => {
    assert.equal(
      BANNED_PANEL_TYPES.has(node.type),
      false,
      `banned native control in panel: ${node.type}`,
    );
    if (node.type === "Chart") {
      assert.ok(
        typeof node.props.label === "string" && node.props.label.length > 0,
        "Chart must provide accessible label",
      );
      assert.ok(
        typeof node.props.focusRingColor === "string" && node.props.focusRingColor.length > 0,
        "Panel Chart must provide focusRingColor",
      );
    }
    if (node.props.disabled === true) {
      assert.equal(node.props.hover, undefined, `disabled ${node.type} must not declare hover`);
      assert.equal(node.props.pressed, undefined, `disabled ${node.type} must not declare pressed`);
      assert.equal(
        node.props.dimDisabled,
        false,
        `disabled ${node.type} must opt out of dimDisabled`,
      );
    }
    if (node.type === "ButtonBase" && typeof node.props.tooltip === "string") {
      const visible = collectText(node).trim();
      if (visible) {
        assert.notEqual(
          node.props.tooltip,
          visible,
          `ButtonBase duplicates visible text in tooltip: ${visible}`,
        );
      }
    }
  });
}

function assertWidgetNoCallbacks(widget: TreeNode): void {
  walkTree(widget, (node) => {
    for (const [k, v] of Object.entries(node.props)) {
      assert.notEqual(typeof v, "function", `widget ${node.type} must not carry callback ${k}`);
    }
    if (node.type === "Chart") {
      assert.ok(
        typeof node.props.label === "string" && node.props.label.length > 0,
        "widget Chart must provide accessible label",
      );
    }
  });
}

test("preserves numeric props in bridge C() and satisfies UI contracts across all views", async () => {
  const rendered = renderRootChildren(C("Box", { key: "num-box", width: 42, height: 18, grow: 1 }));
  assert.equal(rendered.length, 1);
  const box = rendered[0] as TreeNode;
  assert.equal(box.key, "num-box");
  assert.equal(typeof box.props.width, "number");
  assert.equal(box.props.width, 42);
  assert.equal(typeof box.props.height, "number");
  assert.equal(box.props.height, 18);

  setupHost({ apiKey: "contract-key" });
  Object.assign($metrix, { caniuse: async () => true });
  const nowIso = new Date().toISOString();
  vi.stubGlobal("fetch", async (input: string | URL) => {
    const url = new URL(String(input));
    const groupBy = url.searchParams.get("groupBy");
    if (groupBy === "count")
      return Response.json({ clicks: 50, leads: 5, sales: 1, saleAmount: 49 });
    if (groupBy === "timeseries") return Response.json([{ start: nowIso, clicks: 50 }]);
    if (groupBy === "top_links") {
      return Response.json([
        { shortLink: "https://dub.sh/docs", url: "https://docs.example.com", clicks: 50 },
      ]);
    }
    if (groupBy === "referers") return Response.json([{ referer: "(direct)", clicks: 50 }]);
    if (groupBy === "countries") return Response.json([{ country: "US", clicks: 50 }]);
    return Response.json([]);
  });
  await event("lifecycle", { type: "start" });
  const env = { inputs: {} };
  await scheduled(env);

  // Command view
  const mainView = render(env);
  assertPanelContracts(mainView.panel);
  for (const w of Object.values(mainView.widget)) assertWidgetNoCallbacks(w);

  // Analytics view + Escape back
  const analyticsBtn = findNode(mainView.panel, (n) => n.key === "analytics")!;
  (analyticsBtn.props.onClick as () => void)();
  const analyticsPanel = render(env).panel;
  assertPanelContracts(analyticsPanel);
  assert.match(collectText(analyticsPanel), /\$0\.49/);

  const shortcuts = analyticsPanel.props.shortcuts as Record<string, () => void>;
  shortcuts.Escape();
  await Promise.resolve();
  assert.ok(findNode(render(env).panel, (n) => n.key === "commands-0"));

  // Connect page contracts
  const connectView = render({ inputs: {} });
  assertPanelContracts(connectView.panel);

  // Empty timeseries retains placeholder Box in widget without collapsing
  vi.stubGlobal("fetch", async (input: string | URL) => {
    const url = new URL(String(input));
    const groupBy = url.searchParams.get("groupBy");
    if (groupBy === "count") return Response.json({ clicks: 1, leads: 0, sales: 0, saleAmount: 0 });
    return new Response("{}", { status: 500 });
  });
  setupHost({ apiKey: "contract-key-2" });
  await scheduled(env);
  const partialView = render(env);
  assert.ok(findNode(partialView.widget.small, (n) => n.type === "Box" && n.props.height === 30));
});

test("does not highlight the first ranked link when a long URL is prefilled or typed, and Esc dismisses Preview", async () => {
  setupHost({
    apiKey: "prefill-key",
    clipboardText: "https://example.com/very-long-article",
  });
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (init?.method === "POST" && url.pathname === "/links") {
      return Response.json({ shortLink: "https://dub.sh/new1" });
    }
    const groupBy = url.searchParams.get("groupBy");
    if (groupBy === "count")
      return Response.json({ clicks: 10, leads: 0, sales: 0, saleAmount: 0 });
    if (groupBy === "top_links") {
      return Response.json([
        { shortLink: "https://dub.sh/first", url: "https://first.example.com", clicks: 10 },
      ]);
    }
    return Response.json([]);
  });

  const env = { inputs: {} };
  await scheduled(env);
  // Empty draft -> first row is active.
  assert.equal(
    findNode(render(env).panel, (n) => n.props.current === "item")?.props.label,
    "dub.sh/first",
  );

  // Prefill long URL on expand -> NO row highlighted!
  await event("lifecycle", { type: "expand" });
  await Promise.resolve();
  const afterPrefill = render(env).panel;
  assert.equal(
    findNode(afterPrefill, (n) => n.key === "shorten-url")?.props.value,
    "https://example.com/very-long-article",
  );
  assert.equal(
    findNode(afterPrefill, (n) => n.props.current === "item"),
    null,
  );

  // Shorten and then press Escape to dismiss Preview.
  const btn = findNode(afterPrefill, (n) => n.key === "shorten-button")!;
  (btn.props.onClick as () => void)();
  await vi.waitFor(() => assert.match(collectText(render(env).panel), /https:\/\/dub\.sh\/new1/));
  const previewPanel = render(env).panel;
  (previewPanel.props.shortcuts as Record<string, () => void>).Escape();
  await Promise.resolve();
  assert.doesNotMatch(collectText(render(env).panel), /https:\/\/dub\.sh\/new1/);
});

test("isolates concurrent shortenExternalURL calls, session switches, and stop lifecycle", async () => {
  const host = setupHost({ apiKey: "race-1" });
  const unregisterShortcut = vi.fn<(acc: string) => Promise<void>>(async () => {});
  const registerShortcut = vi.fn<(acc: string) => Promise<void>>(async () => {});
  Object.assign($metrix, {
    caniuse: async () => true,
    registerShortcut,
    unregisterShortcut,
    outputs: () => ({ notch: "expanded" }),
  });
  await event("lifecycle", { type: "start" });

  const env = { inputs: { shortenShortcut: "Alt+Shift+D" } };
  render(env);
  await Promise.resolve();

  let resolveFirst!: (res: Response) => void;
  let call = 0;
  const aborted: boolean[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((_input: string | URL, init?: RequestInit) => {
      call++;
      init?.signal?.addEventListener("abort", () => aborted.push(true));
      if (call === 1) {
        return new Promise<Response>((resolve) => {
          resolveFirst = resolve;
        });
      }
      return Promise.resolve(Response.json({ shortLink: "https://dub.sh/second" }));
    }),
  );

  const first = shortenExternalURL("https://example.com/first");
  const second = shortenExternalURL("https://example.com/second");
  await second;
  resolveFirst(Response.json({ shortLink: "https://dub.sh/first" }));
  await first;

  assert.equal(host.getClipboard(), "https://dub.sh/second");
  assert.equal(aborted.length, 1);

  // Session switch cancels in-flight external shorten.
  let resolveThird!: (res: Response) => void;
  vi.stubGlobal(
    "fetch",
    vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveThird = resolve;
        }),
    ),
  );
  const third = shortenExternalURL("https://example.com/third");
  Object.assign($metrix, { secret: () => "race-2" });
  render(env);
  resolveThird(Response.json({ shortLink: "https://dub.sh/third" }));
  await third;
  assert.equal(host.getClipboard(), "https://dub.sh/second");

  // Stop unregisters global shortcut and removes matchMedia listeners.
  await event("lifecycle", { type: "stop" });
  assert.deepEqual(unregisterShortcut.mock.calls, [["Alt+Shift+D"]]);
  media.matches = true;
  media.dispatchEvent(new Event("change"));
  assert.equal(render(env).panel.props.theme, "white");
});

test("round-trips light -> dark -> light, hides notch on Linux, and renders compact 14px notch icons", async () => {
  vi.useFakeTimers();
  try {
    const setState = vi.fn<() => Promise<void>>(async () => {});
    setupHost({ apiKey: "notch-key" });
    Object.assign($metrix, {
      caniuse: async (cap: string) => cap !== "render.notch.transfer",
      outputs: () => ({ notch: "expanded" }),
      notch: { setState },
    });
    await event("lifecycle", { type: "start" });

    // Unconfigured notch shows account configuration hint and does not expose transfer drop.
    const unconfView = render({ inputs: {} });
    Object.assign($metrix, { secret: () => "" });
    const unconfNotch = render({ inputs: {} }).notch!;
    assert.match(collectText(unconfNotch.expanded), /Open Dub to configure your account\./);
    assert.equal("onTransferDrop" in unconfNotch, false);

    // Configured without transfer capability shows non-drop hint.
    Object.assign($metrix, { secret: () => "notch-key" });
    const noDropNotch = render({ inputs: {} }).notch!;
    assert.match(collectText(noDropNotch.expanded), /Open Dub to shorten links\./);

    // Theme round-trip light -> dark -> light.
    media.matches = false;
    media.dispatchEvent(new Event("change"));
    await Promise.resolve();
    const light1 = JSON.stringify(render({ inputs: {} }).panel);
    media.matches = true;
    media.dispatchEvent(new Event("change"));
    await Promise.resolve();
    assert.equal(render({ inputs: {} }).panel.props.theme, "vantablack");
    media.matches = false;
    media.dispatchEvent(new Event("change"));
    await Promise.resolve();
    assert.equal(JSON.stringify(render({ inputs: {} }).panel), light1);

    // Shortening via external URL produces 14px icon in compact.trailing (<= 36 DIP) and expires on timer.
    vi.stubGlobal("fetch", async () => Response.json({ shortLink: "https://dub.sh/ok" }));
    await shortenExternalURL("https://example.com/ok");
    const doneNotch = render({ inputs: {} }).notch!;
    assert.equal(doneNotch.compact.trailing?.type, "Icon");
    assert.equal(doneNotch.compact.trailing?.props.name, "ri:check-line");
    assert.equal(doneNotch.compact.trailing?.props.width, 14);
    assert.equal(setState.mock.calls.length, 1);

    await vi.advanceTimersByTimeAsync(10_000);
    assert.equal(render({ inputs: {} }).notch?.activity, undefined);

    // Error notch uses 14px alert icon.
    await shortenExternalURL("not-a-url");
    const errNotch = render({ inputs: {} }).notch!;
    assert.equal(errNotch.compact.trailing?.type, "Icon");
    assert.equal(errNotch.compact.trailing?.props.name, "ri:error-warning-line");

    // Linux hides notch completely and skips notch.setState.
    Object.assign($metrix, { platform: "linux" });
    const prevSetState = setState.mock.calls.length;
    await shortenExternalURL("https://example.com/linux");
    assert.equal("notch" in render({ inputs: {} }), false);
    assert.equal(setState.mock.calls.length, prevSetState);
    assert.ok(unconfView);
  } finally {
    vi.useRealTimers();
  }
});

test("maps 403/404 errors, normalizes domain input, formats fractional money, preserves tray day across range switch, and handles DST/timezones", async () => {
  assert.equal(normalizeDomain("https://Go.Example/"), "go.example");
  assert.equal(normalizeDomain("http://dub.sh/path"), "dub.sh");
  assert.equal(normalizeDomain("go.example/"), "go.example");
  assert.equal(normalizeDomain("https://user:pass@go.example"), "");

  assert.equal(money(0), "$0");
  assert.equal(money(0.49), "$0.49");
  assert.equal(money(9.5), "$9.50");
  assert.equal(money(4250), "$4,250");
  assert.equal(money(15_000), "$15k");

  // 403 and 404 mapping
  setupHost({ apiKey: "err-403-key" });
  vi.stubGlobal("fetch", async () => new Response("{}", { status: 403 }));
  await scheduled({ inputs: { domain: "https://go.example/" } });
  assert.match(
    collectText(render({ inputs: { domain: "https://go.example/" } }).panel),
    /lacks permission/,
  );

  setupHost({ apiKey: "err-404-key" });
  vi.stubGlobal("fetch", async () => new Response("{}", { status: 404 }));
  await scheduled({ inputs: { domain: "https://go.example/" } });
  assert.match(
    collectText(render({ inputs: { domain: "https://go.example/" } }).panel),
    /not found/i,
  );

  // setRange preserves 24h tray count without flicker while uncached range is loading.
  setupHost({ apiKey: "tray-keep-key" });
  vi.stubGlobal("fetch", async (input: string | URL) => {
    const url = new URL(String(input));
    if (url.searchParams.get("groupBy") === "count") {
      return Response.json({ clicks: 88, leads: 0, sales: 0, saleAmount: 0 });
    }
    return Response.json([]);
  });
  await scheduled({ inputs: {} });
  assert.equal(render({ inputs: {} }).tray.title, "88");
  vi.stubGlobal("fetch", () => new Promise<Response>(() => {}));
  setRange(2);
  assert.equal(render({ inputs: {} }).tray.title, "88");
  await event("lifecycle", { type: "stop" });

  // Localized countryName via Intl.DisplayNames + fallback
  setupHost({ locale: "zh-Hans" });
  await event("lifecycle", { type: "start" });
  assert.equal(countryName("US"), "美国");
  assert.equal(countryName(""), "未知");

  // DST fall-back bucketize
  const dstNow = new Date("2024-11-03T07:20:00Z");
  const [, , dstBuckets] = spanWindow(SPANS[0], dstNow, "America/New_York");
  const values = bucketize(
    [
      { x: "2024-11-03T05:00:00Z", y: 7 },
      { x: "2024-11-03T06:00:00Z", y: 13 },
    ],
    dstBuckets,
    true,
    "America/New_York",
  );
  assert.equal(values[21], 7);
  assert.equal(values[22], 13);
});
