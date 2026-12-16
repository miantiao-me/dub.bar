import { batch, signal } from "@preact/signals";
import { bucketize, countryName, safeTimeZone, SPANS, spanWindow } from "./format.ts";
import { fill, tr } from "./i18n.ts";
import type { MetrixEnv } from "./metrix.d.ts";

export interface CounterStats {
  clicks: number;
  leads: number;
  sales: number;
  revenue: number;
}

export interface RankRow {
  url?: string;
  x: string;
  y: number;
  tip?: string;
}

export interface SiteState {
  cur: CounterStats;
  prev: CounterStats;
  clicks: number[];
  day: number | null;
  links: RankRow[] | null;
  referrers: RankRow[] | null;
  countries: RankRow[] | null;
  loaded: boolean;
  statsAvailable: boolean;
  seriesAvailable: boolean;
  err: string;
}

export interface LinkState {
  phase: "idle" | "busy" | "copied" | "ready";
  result: string;
  error: string;
}

export interface NotchShortenResult {
  id: string;
  phase: "busy" | "done" | "error";
  short: string;
  original: string;
  copied: boolean;
  error: string;
  expiresAt: number;
}

interface StoredConfig {
  range: number;
}

interface Session {
  key: string | null;
  domain: string;
  apiKey: string;
}

interface RangeSnapshot {
  site: SiteState;
  buckets: Date[];
  loadedAt: number;
}

interface TopRow {
  x: string;
  y: number;
  raw: Record<string, unknown>;
}

const EMPTY_COUNTERS: CounterStats = { clicks: 0, leads: 0, sales: 0, revenue: 0 };

function loadConfig(): StoredConfig {
  const base: StoredConfig = { range: 0 };
  try {
    const parsed = JSON.parse(localStorage.getItem("dub.cfg") || "{}") as Partial<StoredConfig>;
    Object.assign(base, parsed);
  } catch {
    // Use default config when localStorage is empty or unavailable.
  }
  base.range = Math.min(Math.max(base.range | 0, 0), SPANS.length - 1);
  return base;
}

export const cfg = signal<StoredConfig>(loadConfig());

export const isLinux = (): boolean =>
  typeof $metrix !== "undefined" && $metrix.platform === "linux";

export function normalizeDomain(raw: unknown): string {
  if (typeof raw !== "string") return "";
  let text = raw.trim();
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) {
    try {
      const parsed = new URL(text);
      if (parsed.username || parsed.password) return "";
      return parsed.host.toLowerCase();
    } catch {
      return "";
    }
  }
  text = text.replace(/\/+$/, "");
  if (!text || /[\s/?#@]/.test(text)) return "";
  try {
    const parsed = new URL(`https://${text}`);
    if (parsed.username || parsed.password || parsed.pathname !== "/") return "";
    return parsed.host.toLowerCase();
  } catch {
    return "";
  }
}

export const canNotchActivity = signal(false);
export const canNotchSetState = signal(false);
export const canNotchTransfer = signal(false);
export const canOpenSettings = signal(false);
export const canShare = signal(false);
export const canShortcut = signal(false);
export const notchResult = signal<NotchShortenResult | null>(null);
let notchTimer: ReturnType<typeof setTimeout> | null = null;

function clearNotchTimer(): void {
  if (notchTimer !== null) {
    clearTimeout(notchTimer);
    notchTimer = null;
  }
}

function setNotchResult(next: NotchShortenResult | null): void {
  clearNotchTimer();
  notchResult.value = next;
  if (next) {
    const delay = Math.max(0, next.expiresAt - Date.now());
    notchTimer = setTimeout(() => {
      notchTimer = null;
      if (notchResult.value?.id === next.id) {
        notchResult.value = null;
        if (typeof $metrix !== "undefined") $metrix.invalidate();
      }
    }, delay);
  }
}

let desiredShortcut = "";
let registeredShortcut = "";
let syncingShortcut = false;

async function syncShortcut(next: string): Promise<void> {
  desiredShortcut = next.trim();
  if (!canShortcut.value || syncingShortcut || !$metrix.registerShortcut) return;
  syncingShortcut = true;
  try {
    while (registeredShortcut !== desiredShortcut) {
      if (registeredShortcut) {
        await $metrix.unregisterShortcut?.(registeredShortcut);
        registeredShortcut = "";
      }
      const target = desiredShortcut;
      if (!target) break;
      try {
        await $metrix.registerShortcut(target);
        registeredShortcut = target;
      } catch {
        // A conflict can clear before the next input sync.
        if (target === desiredShortcut) break;
      }
    }
  } catch {
    // Keep ownership until the host confirms unregistration.
  } finally {
    syncingShortcut = false;
  }
}

export async function initCapabilities(): Promise<void> {
  if (typeof $metrix === "undefined" || typeof $metrix.caniuse !== "function") return;
  const check = async (name: string): Promise<boolean> => {
    try {
      return Boolean(await $metrix.caniuse?.(name));
    } catch {
      return false;
    }
  };
  const [notchAct, notchState, notchTransfer, settingsOpen, shareCap, shortcutCap] =
    await Promise.all([
      check("render.notch.activity"),
      check("notch.setState"),
      check("render.notch.transfer"),
      check("settings.open"),
      check("navigator.share"),
      check("shortcut"),
    ]);
  batch(() => {
    canNotchActivity.value = notchAct;
    canNotchSetState.value = notchState;
    canNotchTransfer.value = notchTransfer;
    canOpenSettings.value = settingsOpen;
    canShare.value = shareCap;
    canShortcut.value = shortcutCap;
  });
  void syncShortcut(desiredShortcut);
  $metrix.invalidate();
}

export function openHostSettings(): void {
  try {
    void Promise.resolve($metrix.settings?.open?.({ section: "inputs" })).catch(() => {});
  } catch {
    // Ignore unsupported host settings calls.
  }
}

export function patchCfg(patch: Partial<StoredConfig>): void {
  cfg.value = { ...cfg.value, ...patch };
  try {
    localStorage.setItem("dub.cfg", JSON.stringify(cfg.value));
  } catch {
    // Ignore quota or disabled localStorage errors.
  }
}

function optionalSecret(name: string): string {
  try {
    return $metrix.secret(name) || "";
  } catch {
    return "";
  }
}

export function emptySite(): SiteState {
  return {
    cur: { ...EMPTY_COUNTERS },
    prev: { ...EMPTY_COUNTERS },
    clicks: [],
    day: null,
    links: null,
    referrers: null,
    countries: null,
    loaded: false,
    statsAvailable: false,
    seriesAvailable: false,
    err: "",
  };
}

let session: Session = { key: null, domain: "", apiKey: "" };
export const site = signal<SiteState>(emptySite());
export const loading = signal(0);
export const loadedAt = signal(0);
export const buckets = signal<Date[]>([]);
let gen = 0;
let controller: AbortController | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
const rangeCache = new Map<number, RangeSnapshot>();

export const configured = (): boolean => Boolean(session.apiKey);
export const sessionDomain = (): string => session.domain;
export const dashboardURL = (): string => "https://app.dub.co";

export function openSafeURL(raw: string): void {
  const safe = validURL(raw);
  if (safe) $metrix.openURL(safe);
}

export const linkDraft = signal("");
const IDLE_LINK: LinkState = { phase: "idle", result: "", error: "" };
export const linkState = signal<LinkState>(IDLE_LINK);
let linkController: AbortController | null = null;
let linkTimer: ReturnType<typeof setTimeout> | null = null;
let externalController: AbortController | null = null;
let externalTimer: ReturnType<typeof setTimeout> | null = null;
let externalSeq = 0;
let draftRevision = 0;
let clipboardEpoch = 0;

function abortRefresh(): void {
  if (refreshTimer !== null) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
  if (controller) {
    controller.abort();
    controller = null;
  }
}

function abortLinkRequest(): void {
  if (linkTimer !== null) {
    clearTimeout(linkTimer);
    linkTimer = null;
  }
  if (linkController) {
    linkController.abort();
    linkController = null;
  }
}

function abortExternalRequest(): void {
  if (externalTimer !== null) {
    clearTimeout(externalTimer);
    externalTimer = null;
  }
  if (externalController) {
    externalController.abort();
    externalController = null;
  }
}

export async function stop(): Promise<void> {
  gen++;
  externalSeq++;
  draftRevision++;
  clipboardEpoch++;
  abortRefresh();
  abortLinkRequest();
  abortExternalRequest();
  clearNotchTimer();
  loading.value = 0;
  desiredShortcut = "";
  if (registeredShortcut) {
    const active = registeredShortcut;
    registeredShortcut = "";
    try {
      await $metrix.unregisterShortcut?.(active);
    } catch {
      // Ignore host shortcut cleanup failures on stop.
    }
  }
}

export function bumpClipboardEpoch(): void {
  clipboardEpoch++;
}

export function validURL(text: unknown): string {
  try {
    const url = new URL(String(text).trim());
    return (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
      ? url.href
      : "";
  } catch {
    return "";
  }
}

export function extractURL(raw: string): string {
  const text = raw.trim();
  if (!text) return "";
  const direct = validURL(text);
  if (direct) return direct;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const candidate = validURL(trimmed);
    if (candidate) return candidate;
  }
  const match = text.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
  return match ? validURL(match[0]) : "";
}

function isServiceLink(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.host === new URL(`https://${session.domain || "dub.sh"}`).host &&
      parsed.pathname !== "/"
    );
  } catch {
    return false;
  }
}

export const selectedLink = signal("");
export const showDetails = signal(false);

export function resetPanel() {
  selectedLink.value = "";
  showDetails.value = false;
}

export function draftIsShort(): boolean {
  const url = validURL(linkDraft.value);
  return Boolean(url && isServiceLink(url));
}

export function chooseLink(url: string) {
  if (linkState.value.phase === "busy" || !site.value.links?.some((row) => row.url === url)) return;
  // A ranked link can belong to a different short domain. Never POST it again.
  editLink(url);
  selectedLink.value = url;
  linkState.value = { phase: "ready", result: url, error: "" };
  void shortenLink();
}

export function editLink(value: string): void {
  if (linkState.value.phase === "busy") return;
  draftRevision++;
  batch(() => {
    resetPanel();
    linkDraft.value = value;
    linkState.value = IDLE_LINK;
  });
}

function resetLink(): void {
  clipboardEpoch++;
  externalSeq++;
  abortLinkRequest();
  abortExternalRequest();
  draftRevision++;
  batch(() => {
    resetPanel();
    linkDraft.value = "";
    linkState.value = IDLE_LINK;
    setNotchResult(null);
  });
}

export function initEndpoints(env?: MetrixEnv): void {
  const inputs = env?.inputs ?? {};
  const rawShortcut = inputs.shortenShortcut;
  void syncShortcut(typeof rawShortcut === "string" ? rawShortcut : "");

  const domain = normalizeDomain(inputs.domain);
  const apiKey = optionalSecret("apiKey").trim();
  const key = `${domain}\n${apiKey}`;
  if (key === session.key) return;
  session = { key, domain, apiKey };
  resetLink();
  gen++;
  abortRefresh();
  rangeCache.clear();
  batch(() => {
    site.value = emptySite();
    loadedAt.value = 0;
    loading.value = 0;
  });
}

// Server text may echo the request, so the secret never reaches the panel.
function redact(msg: unknown, secret: string): string {
  const text = String(msg);
  return (secret ? text.split(secret).join("•••") : text).slice(0, 200);
}

function httpError(status: number, body: string): string {
  if (status === 401) return tr("The API key was rejected.");
  if (status === 403) return tr("This API key lacks permission for this action.");
  if (status === 404) return tr("Domain or endpoint not found. Check your Dub domain setting.");
  if (status === 429) return tr("Dub rate limit reached. Try again later.");
  try {
    const parsed = JSON.parse(body) as { error?: { message?: unknown } };
    if (parsed.error?.message) return redact(parsed.error.message, session.apiKey);
  } catch {
    // Ignore non-JSON error bodies.
  }
  return fill(tr("Dub request failed: HTTP {status}"), { status });
}

async function analytics(params: Record<string, string>, signal: AbortSignal): Promise<unknown> {
  const query = new URLSearchParams(params);
  if (session.domain) query.set("domain", session.domain);
  query.set("timezone", safeTimeZone($metrix.timeZone));
  const res = await fetch(`https://api.dub.co/analytics?${query.toString()}`, {
    headers: { Authorization: `Bearer ${session.apiKey}` },
    signal,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(httpError(res.status, text));
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(tr("Invalid Dub response."));
  }
}

const iso = (ms: number): string => new Date(ms).toISOString();

const num = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

function metric(value: unknown): number {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    String(value).trim() === "" ||
    !Number.isFinite(Number(value)) ||
    Number(value) < 0
  ) {
    throw new Error(tr("Invalid Dub response."));
  }
  return Number(value);
}

function totals(raw: unknown): CounterStats {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
  return {
    clicks: metric(o?.clicks),
    leads: metric(o?.leads),
    sales: metric(o?.sales),
    revenue: metric(o?.saleAmount) / 100,
  };
}

function list(raw: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) throw new Error(tr("Invalid Dub response."));
  return raw as Record<string, unknown>[];
}

const textValue = (value: unknown): string =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

const timeValue = (value: unknown): string | number | null =>
  typeof value === "string" || typeof value === "number" ? value : null;

async function top(
  groupBy: string,
  field: string,
  from: number,
  now: number,
  signal: AbortSignal,
): Promise<TopRow[]> {
  const rows = list(
    await analytics({ event: "clicks", groupBy, start: iso(from), end: iso(now) }, signal),
  );
  return rows.slice(0, 6).map((row) => ({
    x: textValue(row[field]),
    y: num(row.clicks),
    raw: row,
  }));
}

const linkLabel = (row: TopRow): string =>
  (textValue(row.raw.shortLink) || row.x).replace(/^https?:\/\//, "");

const referrer = (raw: string): string =>
  raw === "" || raw === "(direct)" ? tr("Direct") : raw.replace(/^www\./, "");

export const stale = (): boolean => loadedAt.value === 0 || Date.now() - loadedAt.value > 60e3;

function launch(task: Promise<void>): void {
  void Promise.resolve(task).catch(() => {});
}

export function launchRefresh(): void {
  launch(refresh());
}

export async function refresh(): Promise<void> {
  if (!configured()) return;
  abortRefresh();
  const ctl = new AbortController();
  controller = ctl;
  refreshTimer = setTimeout(() => ctl.abort(new Error(tr("The request timed out."))), 20_000);
  const currentGen = ++gen;
  const sp = SPANS[cfg.value.range];
  const now = Date.now();
  const [from, , bks] = spanWindow(sp, new Date(now));
  loading.value = 1;
  $metrix.invalidate();
  const sig = ctl.signal;
  const span = { start: iso(from), end: iso(now) };
  const before = { start: iso(from - (now - from)), end: iso(from) };
  const res = await Promise.allSettled([
    analytics({ event: "composite", groupBy: "count", ...span }, sig).then(totals),
    analytics({ event: "composite", groupBy: "count", ...before }, sig).then(totals),
    analytics({ event: "clicks", groupBy: "timeseries", ...span }, sig).then(list),
    top("top_links", "shortLink", from, now, sig),
    top("referers", "referer", from, now, sig),
    top("countries", "country", from, now, sig),
    // The tray always reads the last 24 hours.
    sp.hours
      ? Promise.resolve(null)
      : analytics({ event: "clicks", groupBy: "count", interval: "24h" }, sig).then((raw) => {
          const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
          return { clicks: metric(o?.clicks) };
        }),
  ]);
  if (controller === ctl) {
    if (refreshTimer !== null) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
    controller = null;
  }
  if (currentGen !== gen) return;

  const failed = res.find((item): item is PromiseRejectedResult => item.status === "rejected");
  const prevSite = site.value;
  const reason = failed?.reason as { message?: unknown } | undefined;
  const next: Partial<SiteState> = {
    loaded: true,
    err: failed ? String(reason?.message ?? failed.reason) : "",
  };

  if (res[0].status === "fulfilled" && res[1].status === "fulfilled") {
    next.cur = res[0].value;
    next.prev = res[1].value;
    next.statsAvailable = true;
  }

  const nextBuckets = res[2].status === "fulfilled" ? bks : null;
  if (res[2].status === "fulfilled") {
    next.clicks = bucketize(
      res[2].value.map((row) => ({ x: timeValue(row.start), y: row.clicks })),
      bks,
      sp.hours,
    );
    next.seriesAvailable = true;
  }

  if (sp.hours && res[0].status === "fulfilled") {
    next.day = res[0].value.clicks;
  } else if (!sp.hours && res[6].status === "fulfilled" && res[6].value) {
    next.day = res[6].value.clicks;
  }

  next.links =
    res[3].status === "fulfilled"
      ? res[3].value.map((row) => {
          const tip = textValue(row.raw.url);
          const x = linkLabel(row);
          return { x, y: row.y, tip, url: validURL(row.x) || validURL(`https://${x}`) };
        })
      : (prevSite.links ?? []);
  next.referrers =
    res[4].status === "fulfilled"
      ? res[4].value.map((row) => ({ x: referrer(row.x), y: row.y }))
      : (prevSite.referrers ?? []);
  next.countries =
    res[5].status === "fulfilled"
      ? res[5].value.map((row) => ({ x: countryName(row.x), y: row.y }))
      : (prevSite.countries ?? []);

  batch(() => {
    loading.value = 0;
    if (nextBuckets) buckets.value = nextBuckets;
    site.value = { ...prevSite, ...next };
    if (!failed) loadedAt.value = Date.now();
  });
  $metrix.invalidate();
}

export function setRange(index: number): void {
  if (index < 0 || index >= SPANS.length || index === cfg.value.range) return;
  selectedLink.value = "";
  rangeCache.set(cfg.value.range, {
    site: site.value,
    buckets: buckets.value,
    loadedAt: loadedAt.value,
  });
  patchCfg({ range: index });
  const hit = rangeCache.get(index);
  gen++;
  abortRefresh();
  const prevDay = site.value.day;
  batch(() => {
    loading.value = 0;
    site.value = hit ? hit.site : { ...emptySite(), day: prevDay };
    buckets.value = hit ? hit.buckets : [];
    loadedAt.value = hit ? hit.loadedAt : 0;
  });
  if (stale()) launchRefresh();
  $metrix.invalidate();
}

async function createLink(url: string, signal: AbortSignal): Promise<string> {
  const res = await fetch("https://api.dub.co/links", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, domain: session.domain || "dub.sh" }),
    signal,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(httpError(res.status, text));
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(tr("Invalid Dub link response."));
  }
  const short = validURL((data as { shortLink?: unknown } | null)?.shortLink);
  if (!short) throw new Error(tr("Invalid Dub link response."));
  return short;
}

export async function copyShortLink(short: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(short);
    if (notchResult.value && notchResult.value.short === short) {
      notchResult.value = { ...notchResult.value, copied: true };
      $metrix.invalidate();
    }
  } catch {
    // Ignore clipboard errors.
  }
}

export function shareShortLink(short: string): void {
  if (
    !canShare.value ||
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function"
  ) {
    return;
  }
  try {
    void navigator.share({ url: short }).catch(() => {});
  } catch {
    // Ignore AbortError or unsupported share errors.
  }
}

function notifyFallback(title: string, body: string): void {
  if (!isLinux() && (canNotchActivity.value || canNotchSetState.value)) return;
  if (typeof Notification !== "function") return;
  try {
    new Notification(title, { body, silent: true });
  } catch {
    // Ignore notification errors.
  }
}

export async function shortenExternalURL(raw: string): Promise<void> {
  abortExternalRequest();
  const seq = ++externalSeq;
  const sessionKey = session.key;
  const isCurrent = (): boolean => seq === externalSeq && sessionKey === session.key;
  const id = `short-${Date.now()}-${seq}`;
  if (!configured()) {
    setNotchResult({
      id,
      phase: "error",
      short: "",
      original: "",
      copied: false,
      error: tr("Not configured"),
      expiresAt: Date.now() + 6_000,
    });
    $metrix.invalidate();
    if (!isLinux() && canNotchSetState.value) {
      void $metrix.notch?.setState?.("expanded", { durationMs: 5000 })?.catch(() => {});
    }
    notifyFallback("Dub", tr("Not configured"));
    return;
  }
  const url = extractURL(raw);
  if (!url) {
    setNotchResult({
      id,
      phase: "error",
      short: "",
      original: "",
      copied: false,
      error: tr("No valid URL found."),
      expiresAt: Date.now() + 6_000,
    });
    $metrix.invalidate();
    if (!isLinux() && canNotchSetState.value) {
      void $metrix.notch?.setState?.("expanded", { durationMs: 4000 })?.catch(() => {});
    }
    notifyFallback("Dub", tr("No valid URL found."));
    return;
  }
  setNotchResult({
    id,
    phase: "busy",
    short: "",
    original: url,
    copied: false,
    error: "",
    expiresAt: Date.now() + 15_000,
  });
  $metrix.invalidate();

  const ctl = new AbortController();
  externalController = ctl;
  let timedOut = false;
  externalTimer = setTimeout(() => {
    timedOut = true;
    ctl.abort();
  }, 15_000);
  try {
    const short = isServiceLink(url) ? url : await createLink(url, ctl.signal);
    if (!isCurrent()) return;
    let copied = false;
    try {
      await navigator.clipboard.writeText(short);
      copied = true;
    } catch {
      copied = false;
    }
    if (!isCurrent()) return;
    draftRevision++;
    batch(() => {
      resetPanel();
      linkDraft.value = url;
      linkState.value = {
        phase: copied ? "copied" : "ready",
        result: short,
        error: copied ? "" : tr("Link created. Couldn't copy it. Click to copy again."),
      };
      setNotchResult({
        id,
        phase: "done",
        short,
        original: url,
        copied,
        error: "",
        expiresAt: Date.now() + 10_000,
      });
    });
    $metrix.invalidate();
    if (!isLinux() && canNotchSetState.value) {
      void $metrix.notch?.setState?.("expanded", { durationMs: 6000 })?.catch(() => {});
    }
    notifyFallback(`Dub · ${copied ? tr("Copied") : tr("Shorten URL")}`, short);
  } catch (error) {
    if (!isCurrent()) return;
    const message = timedOut
      ? tr("The request timed out. Try again.")
      : error instanceof Error
        ? error.message
        : String(error);
    setNotchResult({
      id,
      phase: "error",
      short: "",
      original: url,
      copied: false,
      error: message,
      expiresAt: Date.now() + 8_000,
    });
    $metrix.invalidate();
    if (!isLinux() && canNotchSetState.value) {
      void $metrix.notch?.setState?.("expanded", { durationMs: 5000 })?.catch(() => {});
    }
    notifyFallback("Dub", message);
  } finally {
    if (externalController === ctl) {
      if (externalTimer !== null) {
        clearTimeout(externalTimer);
        externalTimer = null;
      }
      externalController = null;
    }
  }
}

export async function handleShortcut(): Promise<void> {
  let text = "";
  try {
    text = await navigator.clipboard.readText();
  } catch {
    text = "";
  }
  await shortenExternalURL(text);
}

export async function handleTransferDrop(event: {
  failed?: boolean;
  items?: { type: string; data: ArrayBuffer }[][];
}): Promise<void> {
  if (event.failed) return;
  const decoder = new TextDecoder();
  for (const item of event.items ?? []) {
    for (const type of ["text/uri-list", "text/plain"]) {
      const rep = item.find((entry) => entry.type === type);
      if (!rep) continue;
      const text = decoder.decode(rep.data);
      const url =
        type === "text/uri-list"
          ? text.split(/\r?\n/).map(validURL).find(Boolean)
          : extractURL(text);
      if (url) return shortenExternalURL(url);
    }
  }
  await shortenExternalURL("");
}

export async function prefillLink(): Promise<void> {
  const epoch = ++clipboardEpoch;
  const revision = draftRevision;
  try {
    const text = await navigator.clipboard.readText();
    const url = validURL(text);
    const st = linkState.value;
    if (
      epoch === clipboardEpoch &&
      revision === draftRevision &&
      st.phase !== "busy" &&
      url &&
      url !== st.result
    ) {
      editLink(url);
    }
  } catch {
    // Clipboard access is optional; typing still works.
  }
}

export async function shortenLink(): Promise<void> {
  const st = linkState.value;
  if (st.phase === "busy" || !configured()) return;
  const url = validURL(linkDraft.value);
  if (!url) {
    linkState.value = { ...st, error: tr("Enter an HTTP or HTTPS URL.") };
    return;
  }
  const key = session.key;
  const revision = draftRevision;
  const current = (): boolean => key === session.key && revision === draftRevision;
  const ctl = new AbortController();
  linkController = ctl;
  linkTimer = setTimeout(() => ctl.abort(), 15_000);
  linkState.value = { phase: "busy", result: st.result, error: "" };
  try {
    const short = st.result || (isServiceLink(url) ? url : await createLink(url, ctl.signal));
    if (!current()) return;
    try {
      await navigator.clipboard.writeText(short);
      if (current()) linkState.value = { phase: "copied", result: short, error: "" };
    } catch {
      if (current()) {
        linkState.value = {
          phase: "ready",
          result: short,
          error: tr("Link created. Couldn't copy it. Click to copy again."),
        };
      }
    }
  } catch (error) {
    if (current()) {
      const message = error instanceof Error ? error.message : String(error);
      linkState.value = {
        phase: "idle",
        result: st.result,
        error: ctl.signal.aborted ? tr("The request timed out. Try again.") : message,
      };
    }
  } finally {
    if (linkController === ctl) {
      if (linkTimer !== null) {
        clearTimeout(linkTimer);
        linkTimer = null;
      }
      linkController = null;
    }
  }
}
