import { signal } from "@preact/signals";

export type Locale = "en" | "zh-Hans" | "zh-Hant" | "ja" | "ko";

const STRINGS: Record<Exclude<Locale, "en">, Record<string, string>> = {
  "zh-Hans": {
    Select: "选择",
    "View analytics": "详细统计",
    "No links yet": "暂无链接",
    Back: "返回",
    Dismiss: "关闭",
    "Add a Dub API key in this dashboard's inputs. Analytics need a Pro plan or higher.":
      "请在此看板的输入项中填写 Dub API 密钥。分析功能需要 Pro 或更高套餐。",
    "All links": "所有链接",
    Clicks: "点击",
    "Clicks by day": "按天统计的点击",
    "Clicks by hour": "按小时统计的点击",
    "Connect to Dub": "连接 Dub",
    Copied: "已复制",
    Copy: "复制",
    "Copy short link": "复制短链接",
    "Couldn't load stats": "无法加载统计数据",
    Countries: "国家/地区",
    Direct: "直接访问",
    "Domain or endpoint not found. Check your Dub domain setting.":
      "未找到对应域名或接口，请检查 Dub 域名设置。",
    "Drop a URL here to shorten": "将链接拖放到此处即可缩短",
    "Dub rate limit reached. Try again later.": "已达到 Dub 速率限制，请稍后重试。",
    "Dub request failed: HTTP {status}": "Dub 请求失败：HTTP {status}",
    "Enter an HTTP or HTTPS URL.": "请输入 HTTP 或 HTTPS 链接。",
    "Invalid Dub link response.": "Dub 链接响应无效。",
    "Invalid Dub response.": "Dub 响应无效。",
    "Lead rate": "潜客转化率",
    Leads: "潜在客户",
    "Link created. Couldn't copy it. Click to copy again.":
      "链接已创建，但无法复制。点击再次复制。",
    "Loading Dub…": "正在加载 Dub…",
    "Loading statistics…": "正在加载统计数据…",
    "No valid URL found.": "未找到有效的链接。",
    "Not configured": "尚未配置",
    Open: "打开",
    "Open Dub": "打开 Dub",
    "Open Dub to configure your account.": "打开 Dub 看板以配置账户。",
    "Open Dub to shorten links.": "打开 Dub 看板即可缩短链接。",
    "Open Settings": "打开设置",
    "Open in Dub": "在 Dub 中打开",
    "Paste a URL": "粘贴链接",
    Range: "时间范围",
    Referrers: "引荐来源",
    Refresh: "刷新",
    Revenue: "收入",
    "Sale rate": "销售转化率",
    Sales: "销售",
    Share: "分享",
    "Share short link": "分享短链接",
    "Shorten URL": "缩短链接",
    "Shorten and copy": "缩短并复制",
    "Shortening…": "正在缩短…",
    "The API key was rejected.": "API 密钥被拒绝。",
    "This API key lacks permission for this action.": "此 API 密钥缺少执行该操作的权限。",
    "The request timed out.": "请求超时。",
    "The request timed out. Try again.": "请求超时，请重试。",
    "Top links": "热门链接",
    "Try again": "重试",
    "URL to shorten": "要缩短的链接",
    Unknown: "未知",
    "down {p}": "下降 {p}",
    new: "新增",
    "up {p}": "上升 {p}",
    "{n} click in 24 hours": "24 小时内 {n} 次点击",
    "{n} clicks in 24 hours": "24 小时内 {n} 次点击",
  },
  "zh-Hant": {
    Select: "選擇",
    "View analytics": "詳細統計",
    "No links yet": "暫無連結",
    Back: "返回",
    Dismiss: "關閉",
    "Add a Dub API key in this dashboard's inputs. Analytics need a Pro plan or higher.":
      "請在此看板的輸入項中填寫 Dub API 金鑰。分析功能需要 Pro 或更高方案。",
    "All links": "所有連結",
    Clicks: "點擊",
    "Clicks by day": "按天統計的點擊",
    "Clicks by hour": "按小時統計的點擊",
    "Connect to Dub": "連接 Dub",
    Copied: "已拷貝",
    Copy: "拷貝",
    "Copy short link": "拷貝短網址",
    "Couldn't load stats": "無法載入統計資料",
    Countries: "國家/地區",
    Direct: "直接造訪",
    "Domain or endpoint not found. Check your Dub domain setting.":
      "找不到對應網域或端點，請檢查 Dub 網域設定。",
    "Drop a URL here to shorten": "將網址拖放到此處即可縮短",
    "Dub rate limit reached. Try again later.": "已達到 Dub 速率限制，請稍後再試。",
    "Dub request failed: HTTP {status}": "Dub 請求失敗：HTTP {status}",
    "Enter an HTTP or HTTPS URL.": "請輸入 HTTP 或 HTTPS 網址。",
    "Invalid Dub link response.": "Dub 連結回應無效。",
    "Invalid Dub response.": "Dub 回應無效。",
    "Lead rate": "潛客轉換率",
    Leads: "潛在客戶",
    "Link created. Couldn't copy it. Click to copy again.":
      "連結已建立，但無法拷貝。按一下再次拷貝。",
    "Loading Dub…": "正在載入 Dub…",
    "Loading statistics…": "正在載入統計資料…",
    "No valid URL found.": "找不到有效的網址。",
    "Not configured": "尚未設定",
    Open: "開啟",
    "Open Dub": "開啟 Dub",
    "Open Dub to configure your account.": "開啟 Dub 看板以設定帳號。",
    "Open Dub to shorten links.": "開啟 Dub 看板即可縮短連結。",
    "Open Settings": "開啟設定",
    "Open in Dub": "在 Dub 中開啟",
    "Paste a URL": "貼上網址",
    Range: "時間範圍",
    Referrers: "參照來源",
    Refresh: "重新整理",
    Revenue: "收入",
    "Sale rate": "銷售轉換率",
    Sales: "銷售",
    Share: "分享",
    "Share short link": "分享短網址",
    "Shorten URL": "縮短網址",
    "Shorten and copy": "縮短並拷貝",
    "Shortening…": "正在縮短…",
    "The API key was rejected.": "API 金鑰遭拒。",
    "This API key lacks permission for this action.": "此 API 金鑰缺少執行該操作的權限。",
    "The request timed out.": "請求逾時。",
    "The request timed out. Try again.": "請求逾時，請再試一次。",
    "Top links": "熱門連結",
    "Try again": "重試",
    "URL to shorten": "要縮短的網址",
    Unknown: "未知",
    "down {p}": "下降 {p}",
    new: "新增",
    "up {p}": "上升 {p}",
    "{n} click in 24 hours": "24 小時內 {n} 次點擊",
    "{n} clicks in 24 hours": "24 小時內 {n} 次點擊",
  },
  ja: {
    Select: "選択",
    "View analytics": "統計の詳細",
    "No links yet": "リンクはありません",
    Back: "戻る",
    Dismiss: "閉じる",
    "Add a Dub API key in this dashboard's inputs. Analytics need a Pro plan or higher.":
      "このダッシュボードの入力項目に Dub API キーを追加してください。分析には Pro 以上のプランが必要です。",
    "All links": "すべてのリンク",
    Clicks: "クリック",
    "Clicks by day": "日ごとのクリック",
    "Clicks by hour": "時間ごとのクリック",
    "Connect to Dub": "Dub に接続",
    Copied: "コピーしました",
    Copy: "コピー",
    "Copy short link": "短縮リンクをコピー",
    "Couldn't load stats": "統計を読み込めません",
    Countries: "国/地域",
    Direct: "直接",
    "Domain or endpoint not found. Check your Dub domain setting.":
      "ドメインまたはエンドポイントが見つかりません。Dub のドメイン設定を確認してください。",
    "Drop a URL here to shorten": "URL をここにドロップして短縮",
    "Dub rate limit reached. Try again later.":
      "Dub のレート制限に達しました。しばらくしてから再試行してください。",
    "Dub request failed: HTTP {status}": "Dub のリクエストに失敗しました：HTTP {status}",
    "Enter an HTTP or HTTPS URL.": "HTTP または HTTPS の URL を入力してください。",
    "Invalid Dub link response.": "Dub のリンク応答が無効です。",
    "Invalid Dub response.": "Dub の応答が無効です。",
    "Lead rate": "リード率",
    Leads: "リード",
    "Link created. Couldn't copy it. Click to copy again.":
      "リンクを作成しましたが、コピーできませんでした。クリックしてもう一度コピーしてください。",
    "Loading Dub…": "Dub を読み込み中…",
    "Loading statistics…": "統計を読み込み中…",
    "No valid URL found.": "有効な URL が見つかりません。",
    "Not configured": "未設定",
    Open: "開く",
    "Open Dub": "Dub を開く",
    "Open Dub to configure your account.": "Dub を開いてアカウントを設定してください。",
    "Open Dub to shorten links.": "Dub を開いてリンクを短縮してください。",
    "Open Settings": "設定を開く",
    "Open in Dub": "Dub で開く",
    "Paste a URL": "URL を貼り付け",
    Range: "期間",
    Referrers: "参照元",
    Refresh: "更新",
    Revenue: "売上",
    "Sale rate": "販売率",
    Sales: "販売",
    Share: "共有",
    "Share short link": "短縮リンクを共有",
    "Shorten URL": "URL を短縮",
    "Shorten and copy": "短縮してコピー",
    "Shortening…": "短縮中…",
    "The API key was rejected.": "API キーが拒否されました。",
    "This API key lacks permission for this action.":
      "この API キーにはこの操作の権限がありません。",
    "The request timed out.": "リクエストがタイムアウトしました。",
    "The request timed out. Try again.":
      "リクエストがタイムアウトしました。もう一度お試しください。",
    "Top links": "上位のリンク",
    "Try again": "再試行",
    "URL to shorten": "短縮する URL",
    Unknown: "不明",
    "down {p}": "{p} 減少",
    new: "新規",
    "up {p}": "{p} 増加",
    "{n} click in 24 hours": "24 時間で {n} 回のクリック",
    "{n} clicks in 24 hours": "24 時間で {n} 回のクリック",
  },
  ko: {
    Select: "선택",
    "View analytics": "상세 통계",
    "No links yet": "링크 없음",
    Back: "뒤로",
    Dismiss: "닫기",
    "Add a Dub API key in this dashboard's inputs. Analytics need a Pro plan or higher.":
      "이 대시보드의 입력 항목에 Dub API 키를 추가하세요. 분석에는 Pro 이상 요금제가 필요합니다.",
    "All links": "모든 링크",
    Clicks: "클릭",
    "Clicks by day": "일별 클릭",
    "Clicks by hour": "시간별 클릭",
    "Connect to Dub": "Dub 연결",
    Copied: "복사됨",
    Copy: "복사",
    "Copy short link": "짧은 링크 복사",
    "Couldn't load stats": "통계를 불러올 수 없습니다",
    Countries: "국가/지역",
    Direct: "직접",
    "Domain or endpoint not found. Check your Dub domain setting.":
      "도메인 또는 엔드포인트를 찾을 수 없습니다. Dub 도메인 설정을 확인하세요.",
    "Drop a URL here to shorten": "URL을 여기에 놓아 줄이기",
    "Dub rate limit reached. Try again later.":
      "Dub 요청 한도에 도달했습니다. 나중에 다시 시도하세요.",
    "Dub request failed: HTTP {status}": "Dub 요청 실패: HTTP {status}",
    "Enter an HTTP or HTTPS URL.": "HTTP 또는 HTTPS URL을 입력하세요.",
    "Invalid Dub link response.": "Dub 링크 응답이 올바르지 않습니다.",
    "Invalid Dub response.": "Dub 응답이 올바르지 않습니다.",
    "Lead rate": "리드 전환율",
    Leads: "리드",
    "Link created. Couldn't copy it. Click to copy again.":
      "링크를 만들었지만 복사하지 못했습니다. 클릭해 다시 복사하세요.",
    "Loading Dub…": "Dub를 불러오는 중…",
    "Loading statistics…": "통계를 불러오는 중…",
    "No valid URL found.": "유효한 URL을 찾을 수 없습니다.",
    "Not configured": "설정되지 않음",
    Open: "열기",
    "Open Dub": "Dub 열기",
    "Open Dub to configure your account.": "Dub를 열어 계정을 설정하세요.",
    "Open Dub to shorten links.": "Dub를 열어 링크를 줄이세요.",
    "Open Settings": "설정 열기",
    "Open in Dub": "Dub에서 열기",
    "Paste a URL": "URL 붙여넣기",
    Range: "기간",
    Referrers: "리퍼러",
    Refresh: "새로 고침",
    Revenue: "매출",
    "Sale rate": "판매 전환율",
    Sales: "판매",
    Share: "공유",
    "Share short link": "짧은 링크 공유",
    "Shorten URL": "URL 줄이기",
    "Shorten and copy": "줄이고 복사",
    "Shortening…": "줄이는 중…",
    "The API key was rejected.": "API 키가 거부되었습니다.",
    "This API key lacks permission for this action.":
      "이 API 키에는 이 작업에 대한 권한이 없습니다.",
    "The request timed out.": "요청 시간이 초과되었습니다.",
    "The request timed out. Try again.": "요청 시간이 초과되었습니다. 다시 시도하세요.",
    "Top links": "인기 링크",
    "Try again": "다시 시도",
    "URL to shorten": "줄일 URL",
    Unknown: "알 수 없음",
    "down {p}": "{p} 감소",
    new: "신규",
    "up {p}": "{p} 증가",
    "{n} click in 24 hours": "24시간 동안 클릭 {n}회",
    "{n} clicks in 24 hours": "24시간 동안 클릭 {n}회",
  },
};

export function matchLocale(tag: string): Locale | null {
  const lower = tag.trim().toLowerCase().split(".")[0].replaceAll("_", "-");
  if (/^zh-(hant|tw|hk|mo)(?:-|$)/.test(lower)) return "zh-Hant";
  if (/^zh(?:-|$)/.test(lower)) return "zh-Hans";
  if (/^ja(?:-|$)/.test(lower)) return "ja";
  if (/^ko(?:-|$)/.test(lower)) return "ko";
  if (/^en(?:-|$)/.test(lower)) return "en";
  return null;
}

function detectLanguage(): Locale {
  if (typeof navigator === "undefined") return "en";
  const tags = Array.isArray(navigator.languages)
    ? navigator.languages
    : typeof navigator.language === "string"
      ? [navigator.language]
      : [];
  for (const tag of tags) {
    const matched = matchLocale(String(tag));
    if (matched) return matched;
  }
  return "en";
}

export const currentLocale = signal<Locale>(detectLanguage());

export async function initLocale(): Promise<void> {
  let next: Locale | null = null;
  if (typeof $metrix !== "undefined") {
    try {
      if (await $metrix.caniuse?.("app.locale")) {
        const raw = await $metrix.system?.("app.locale");
        if (raw) next = matchLocale(raw) ?? "en";
      }
    } catch {
      // Fall back to navigator languages when host locale APIs fail.
    }
  }
  if (!next) next = detectLanguage();
  if (next !== currentLocale.value) {
    currentLocale.value = next;
    if (typeof $metrix !== "undefined") $metrix.invalidate();
  }
}

export function tr(source: string): string {
  const lang = currentLocale.value;
  if (lang === "en") return source;
  return STRINGS[lang][source] ?? source;
}

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    values[key] === undefined ? "" : String(values[key]),
  );
}
