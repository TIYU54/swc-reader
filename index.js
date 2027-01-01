/* ===== 00-head.js ===== */
"use strict";

/* ================================================================== *
 * 书房 · SWC Reader（swc-reader）
 * 思源笔记插件：电子书阅读器，与「项目管家」「个人主页」同一套三栏仪表盘风格
 *   书架（白侧栏 + 浅紫灰主区 + 右侧信息栏）/ 阅读（目录 + 书页 + 划线）
 *   读书笔记 / 设置 / 外观皮肤 / 夜间模式
 * 支持格式：EPUB（重排）、TXT（自动分章）、Markdown、PDF（内嵌浏览）
 * ================================================================== */

const siyuan = require("siyuan");
const { Plugin, openTab, fetchSyncPost, getFrontend } = siyuan;

const PLUGIN_NAME = "swc-reader";
const TAB_TYPE = "swc-reader-tab";
const PLUGIN_TITLE = "书房";
const VERSION = "1.0.0"; // 与 plugin.json 的 version 保持一致

/* 数据目录：书籍与封面放 data/public（跟随思源同步），阅读数据放插件存储（petal） */
const DATA_ROOT = "/data/public/swc-reader";
const BOOK_DIR = DATA_ROOT + "/books";
const COVER_DIR = DATA_ROOT + "/covers";
const PUBLIC_ROOT = "/public/swc-reader";

const CONFIG_FILE = "config.json";
const BOOKS_FILE = "books.json";
const MARKS_FILE = "marks.json";
const BOOKMARKS_FILE = "bookmarks.json";
const STATS_FILE = "stats.json";

/* 划线颜色（与 CSS .swr-hl--* 对应） */
const HL_COLORS = [
    { key: "yellow", name: "琥珀", hex: "#f2bf3f" },
    { key: "green", name: "青绿", hex: "#5fc084" },
    { key: "blue", name: "湖蓝", hex: "#5c9ce8" },
    { key: "pink", name: "绯粉", hex: "#ec7aa4" },
    { key: "purple", name: "藤紫", hex: "#a58ae4" }
];
const hlName = (k) => (HL_COLORS.find((x) => x.key === k) || HL_COLORS[0]).name;

/* 允许导入的格式 */
const BOOK_FORMATS = ["epub", "txt", "md", "pdf"];
const BOOK_FORMAT_LABEL = { epub: "EPUB", txt: "TXT", md: "Markdown", pdf: "PDF" };

const WEEKDAY_CN = ["日", "一", "二", "三", "四", "五", "六"];

/* 阅读排版选项 */
const FONT_OPTS = [
    { key: "system", name: "系统" },
    { key: "song", name: "宋体" },
    { key: "kai", name: "楷体" },
    { key: "hei", name: "黑体" },
    { key: "fang", name: "仿宋" }
];
const PAPER_OPTS = [
    { key: "follow", name: "跟随外观", sw: "#ffffff" },
    { key: "white", name: "纸白", sw: "#ffffff" },
    { key: "sepia", name: "米黄", sw: "#f6efdf" },
    { key: "green", name: "护眼", sw: "#e7efe2" },
    { key: "night", name: "夜间", sw: "#1b1e2b" }
];
const DIVIDER_OPTS = [
    { key: "glass", name: "液态玻璃" },
    { key: "arch", name: "拱形纸页" },
    { key: "stack", name: "书页叠层" },
    { key: "ribbon", name: "丝带书签" },
    { key: "horizon", name: "浮光地平" },
    { key: "mountain", name: "远山云岚" },
    { key: "aurora", name: "极光幕帘" },
    { key: "sunbeam", name: "窗畔晨光" },
    { key: "starfield", name: "星河雪原" },
    { key: "tab", name: "档案折耳" },
    { key: "dots", name: "点阵雾带" },
    { key: "plain", name: "留白" }
];
const BAR_STYLE_OPTS = [
    { key: "mist", name: "无框雾影" },
    { key: "islands", name: "左右双岛" },
    { key: "obsidian", name: "黑曜灵动" },
    { key: "folio", name: "纸书眉脚" }
];
const LINE_OPTS = [
    { key: "1.65", name: "紧凑" },
    { key: "1.9", name: "适中" },
    { key: "2.25", name: "宽松" }
];
const WIDTH_OPTS = [
    { key: "620", name: "窄" },
    { key: "720", name: "适中" },
    { key: "840", name: "宽" }
];
const SORT_OPTS = [
    { key: "recent", name: "最近阅读" },
    { key: "added", name: "加入时间" },
    { key: "title", name: "书名" },
    { key: "progress", name: "阅读进度" }
];
const STATUS_LABEL = { reading: "在读", unread: "未读", finished: "已读完", want: "想读" };
/* 阅读状态页内的分组顺序：在读 / 未读 / 想读 / 已读完 四个状态合并到同一个页面展示 */
const STATUS_GROUPS = ["reading", "unread", "want", "finished"];
const FILTERS = [
    { key: "all", name: "全部书籍" },
    { key: "status", name: "阅读状态" },
    { key: "fav", name: "收藏" }
];

/* 皮肤（与项目管家 / 个人主页同一套配色） */
const SKINS = [
    { key: "mono", name: "黑白", color: "#111112" },
    { key: "indigo", name: "靛紫", color: "#4b55c8" },
    { key: "teal", name: "青绿", color: "#0d9488" },
    { key: "ocean", name: "海蓝", color: "#0284c7" },
    { key: "amber", name: "琥珀", color: "#d97706" },
    { key: "rose", name: "玫红", color: "#e11d48" },
    { key: "slate", name: "石墨", color: "#475569" },
    { key: "violet", name: "紫藤", color: "#7c3aed" },
    { key: "forest", name: "松绿", color: "#16a34a" },
    { key: "pink", name: "桃粉", color: "#db2777" },
    { key: "mocha", name: "摩卡", color: "#8b5e3c" },
    { key: "fog", name: "雾蓝", color: "#6f8fa6" },
    { key: "sage", name: "豆绿", color: "#7f9a8a" },
    { key: "mauve", name: "藕紫", color: "#8d7f9e" },
    { key: "clay", name: "豆沙", color: "#a97b82" },
    { key: "oat", name: "燕麦", color: "#a89a82" },
    { key: "rainbow", name: "彩虹", color: "#7768d6", swatch: "conic-gradient(from 0deg, #f07a9b, #f5b870, #e8d86b, #66c9a8, #6cb4ef, #9884ea, #f07a9b)" },
    { key: "skyroom", name: "编辑风", color: "#E3A617" },
    { key: "glass", name: "光影玻璃风", color: "#5e6cd4" }
];
const THEME_MODES = [
    { key: "light", label: "浅色" },
    { key: "dark", label: "夜间" },
    { key: "auto", label: "跟随思源" }
];
const FIXED_SKIN_KEYS = ["mono", "indigo", "teal", "ocean", "amber", "rose", "slate", "rainbow"];
const isFixedSkin = (key) => FIXED_SKIN_KEYS.indexOf(key) !== -1;
const SYSTEM_SKIN_KEY = "system";
const isLockedSkin = (key) => isFixedSkin(key) || key === SYSTEM_SKIN_KEY || key === "skyroom" || key === "glass";

/* 无封面图时自动生成封面的渐变配色（按书名哈希挑选） */
const COVER_PALETTES = [
    ["#4b55c8", "#8d96f0"],
    ["#0f766e", "#3fb8a8"],
    ["#b45309", "#f0a94c"],
    ["#be185d", "#f085b0"],
    ["#166534", "#4fbb7a"],
    ["#6d28d9", "#a78bfa"],
    ["#0e7490", "#4fb3d4"],
    ["#7c4a2d", "#c48b62"],
    ["#334155", "#7b8ba6"],
    ["#9d174d", "#e07b9d"]
];

/* ------------------------------------------------------------------ *
 * 图标（线性图标，24 网格；与插件风格统一）
 * ------------------------------------------------------------------ */

const ICON_PATHS = {
    logo: '<path d="M12 6.6C10.4 5.3 8.2 4.6 5 4.6v13c3.2 0 5.4.7 7 2 1.6-1.3 3.8-2 7-2v-13c-3.2 0-5.4.7-7 2z"/><path d="M12 6.6v13"/>',
    shelf: '<path d="M4 5h4v13.5H4zM10 5h4v13.5h-4z"/><path d="M16.3 5.8l3.2-.8 2.3 12.6-3.2.8z"/><path d="M3 20.5h18"/>',
    book: '<path d="M5 5.6A1.6 1.6 0 016.6 4H19v14.4H6.6A1.6 1.6 0 005 20z"/><path d="M5 18.4A1.6 1.6 0 016.6 16.8H19"/><path d="M8.6 8h6.8M8.6 11.4h4.6"/>',
    bookOpen: '<path d="M12 6.6C10.4 5.3 8.2 4.6 5 4.6v13c3.2 0 5.4.7 7 2 1.6-1.3 3.8-2 7-2v-13c-3.2 0-5.4.7-7 2z"/><path d="M12 6.6v13"/>',
    bookmark: '<path d="M7 4.5h10a1 1 0 011 1V20l-6-3.7L6 20V5.5a1 1 0 011-1z"/>',
    check: '<path d="M20 6.5L9.2 17.3 4 12.1"/>',
    checkCircle: '<circle cx="12" cy="12" r="8.5"/><path d="M8.4 12.2l2.5 2.5 4.7-5"/>',
    star: '<path d="M12 3.9l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>',
    note: '<path d="M5 4.5h14v10.5l-4.5 4.5H5z"/><path d="M14.5 19.5V15H19"/><path d="M8.5 9.2h7M8.5 12.6h4.6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H8a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M12 16V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 15v3.5A1.5 1.5 0 005.5 20h13a1.5 1.5 0 001.5-1.5V15"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 100 17c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.3-.3-.4-.4-.8-.4-1.2 0-.9.7-1.6 1.7-1.6h1.7a3.2 3.2 0 003.2-3.2c0-4.2-3.4-8-8.5-8z"/><circle cx="7.7" cy="10.5" r=".9"/><circle cx="10" cy="7.3" r=".9"/><circle cx="14" cy="7.3" r=".9"/><circle cx="16.4" cy="10.3" r=".9"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.6" cy="6.5" r="1"/><circle cx="4.6" cy="12" r="1"/><circle cx="4.6" cy="17.5" r="1"/>',
    type: '<path d="M3.4 18L7.9 6.6h1.2L13.6 18M5.2 14.2h6.6"/><circle cx="17.6" cy="15.2" r="3.3"/><path d="M20.9 11.6v6.6"/>',
    volume: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
    volumeX: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    more: '<circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    chevL: '<path d="M14.5 6l-6 6 6 6"/>',
    chevR: '<path d="M9.5 6l6 6-6 6"/>',
    chevD: '<path d="M6 9.5l6 6 6-6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2A1.3 1.3 0 008.6 20.5h6.8a1.3 1.3 0 001.3-1.3L17.5 7M10 11v5.5M14 11v5.5"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path d="M15.5 8.5v-2a2 2 0 00-2-2h-7a2 2 0 00-2 2v7a2 2 0 002 2h2"/>',
    quote: '<path d="M10 8H6a2 2 0 00-2 2v3a2 2 0 002 2h2v1a3 3 0 01-3 3"/><path d="M20 8h-4a2 2 0 00-2 2v3a2 2 0 002 2h2v1a3 3 0 01-3 3"/>',
    doc: '<path d="M14 3.5H7A1.5 1.5 0 005.5 5v14A1.5 1.5 0 007 20.5h10a1.5 1.5 0 001.5-1.5V8z"/><path d="M14 3.5V8h4.5M9 13h6M9 16.5h4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 01-13 5.1M4.5 12a7.5 7.5 0 0113-5.1"/><path d="M17.5 3.5v3.7h-3.7M6.5 20.5v-3.7h3.7"/>',
    edit: '<path d="M4.5 19.5l1-4.2L16 4.8a1.8 1.8 0 012.6 0l.6.6a1.8 1.8 0 010 2.6L8.7 18.5z"/><path d="M14 6.8l3.2 3.2"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    panelL: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/>',
    panelR: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M14.5 4.5v15"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.2M12 7.8v.2"/>',
    folder: '<path d="M3.8 7.2A1.7 1.7 0 015.5 5.5h3.8l1.9 2h7.3a1.7 1.7 0 011.7 1.7v8.1a1.7 1.7 0 01-1.7 1.7h-13a1.7 1.7 0 01-1.7-1.7z"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.2"/><circle cx="9" cy="9.5" r="1.4"/><path d="M20.5 15.5l-4.5-4.5-6.5 6.5"/><path d="M13 14l-2-2-4.5 4.5"/>'
};

const ico = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;

/* 侧栏 / 顶栏与页签图标（04 · 叠页阶律，光学尺寸 58%×62% 对齐思源原生页签与顶栏图标） */
const TOPBAR_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect x="21" y="43" width="32.5" height="38" rx="6.8" fill="currentColor" opacity="0.34"/><rect x="33.8" y="31" width="32.5" height="38" rx="6.8" fill="currentColor" opacity="0.66"/><path fill-rule="evenodd" clip-rule="evenodd" d="M53.3 19H72.2C76 19 79 22 79 25.8V50.2C79 54 76 57 72.2 57H53.3C49.5 57 46.5 54 46.5 50.2V25.8C46.5 22 49.5 19 53.3 19ZM54.5 27A3 3 0 1 0 54.5 33A3 3 0 1 0 54.5 27ZM62 28C60.9 28 60 28.9 60 30C60 31.1 60.9 32 62 32H71.5C72.6 32 73.5 31.1 73.5 30C73.5 28.9 72.6 28 71.5 28H62Z" fill="currentColor"/></svg>`;
const TAB_ICON_SVG = `<symbol id="swrBook" viewBox="0 0 100 100"><rect x="21" y="43" width="32.5" height="38" rx="6.8" fill="currentColor" opacity="0.34"/><rect x="33.8" y="31" width="32.5" height="38" rx="6.8" fill="currentColor" opacity="0.66"/><path fill-rule="evenodd" clip-rule="evenodd" d="M53.3 19H72.2C76 19 79 22 79 25.8V50.2C79 54 76 57 72.2 57H53.3C49.5 57 46.5 54 46.5 50.2V25.8C46.5 22 49.5 19 53.3 19ZM54.5 27A3 3 0 1 0 54.5 33A3 3 0 1 0 54.5 27ZM62 28C60.9 28 60 28.9 60 30C60 31.1 60.9 32 62 32H71.5C72.6 32 73.5 31.1 73.5 30C73.5 28.9 72.6 28 71.5 28H62Z" fill="currentColor"/></symbol>`;

/* ------------------------------------------------------------------ *
 * 工具函数
 * ------------------------------------------------------------------ */

const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ESC_MAP[c]);
const stripTags = (s) => String(s == null ? "" : s).replace(/<[^>]*>/g, "");
const pad2 = (n) => String(n).padStart(2, "0");
const fmtDateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const uid = (prefix) => (prefix || "x") + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clampNum = (v, min, max, def) => {
    const n = Number(v);
    if (!isFinite(n)) return def;
    return clamp(n, min, max);
};
const fmtTime = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    const now = new Date();
    const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    if (sameDay) return `今天 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    const sameYear = d.getFullYear() === now.getFullYear();
    return `${sameYear ? "" : d.getFullYear() + "年"}${d.getMonth() + 1}月${d.getDate()}日`;
};
const fmtMinutes = (sec) => {
    const m = Math.round((sec || 0) / 60);
    if (m < 60) return { n: String(m), u: "分钟" };
    const h = m / 60;
    return { n: h >= 10 ? String(Math.round(h)) : h.toFixed(1).replace(/\.0$/, ""), u: "小时" };
};
const fmtBytes = (n) => {
    n = Number(n) || 0;
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(0) + " KB";
    return (n / 1048576).toFixed(1) + " MB";
};
const hashStr = (s) => {
    let h = 0;
    const str = String(s || "");
    for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    return Math.abs(h);
};
const decodeBytes = (u8) => {
    if (typeof u8 === "string") return u8;
    try {
        return new TextDecoder("utf-8", { fatal: false }).decode(u8);
    } catch (e) {
        return "";
    }
};
const dirname = (p) => {
    const i = String(p || "").lastIndexOf("/");
    return i < 0 ? "" : p.slice(0, i);
};
const resolveZipPath = (baseDir, href) => {
    let h = String(href || "").split("#")[0].split("?")[0];
    try { h = decodeURIComponent(h); } catch (e) { /* keep */ }
    if (!h) return "";
    if (h.startsWith("/")) h = h.slice(1);
    const parts = (baseDir ? baseDir.split("/") : []).concat(h.split("/"));
    const out = [];
    parts.forEach((p) => {
        if (!p || p === ".") return;
        if (p === "..") out.pop();
        else out.push(p);
    });
    return out.join("/");
};
const mimeByPath = (p) => {
    const m = /\.([a-z0-9]+)$/i.exec(String(p || ""));
    const ext = m ? m[1].toLowerCase() : "";
    const map = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp", avif: "image/avif", mp3: "audio/mpeg", mp4: "video/mp4" };
    return map[ext] || "application/octet-stream";
};

/* ------------------------------------------------------------------ *
 * 外观：皮肤 / 夜间模式（与个人主页、项目管家同一套逻辑）
 * ------------------------------------------------------------------ */

function cssColorToHex(raw) {
    const s = String(raw || "").trim();
    let m = s.match(/^#([0-9a-f]{3,8})$/i);
    if (m) {
        let h = m[1];
        if (h.length === 3) h = h.split("").map((c) => c + c).join("");
        if (h.length < 6) return "";
        return "#" + h.slice(0, 6).toLowerCase();
    }
    m = s.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
        const parts = m[1].split(/[,\s/]+/).map((x) => parseFloat(x)).filter((x) => !isNaN(x));
        if (parts.length < 3) return "";
        return "#" + parts.slice(0, 3).map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
    }
    return "";
}

let _swrColorProbe = null;
function resolveCssColor(expr) {
    try {
        const raw = String(expr || "").trim();
        if (!raw) return "";
        const quick = cssColorToHex(raw);
        if (quick) return quick;
        if (!_swrColorProbe || !_swrColorProbe.parentNode) {
            _swrColorProbe = document.createElement("span");
            _swrColorProbe.style.cssText = "position:absolute;left:-9999px;top:0;width:1px;height:1px;visibility:hidden;pointer-events:none;";
            (document.body || document.documentElement).appendChild(_swrColorProbe);
        }
        _swrColorProbe.style.color = "";
        _swrColorProbe.style.color = raw;
        const col = getComputedStyle(_swrColorProbe).color;
        if (!col || col === "rgba(0, 0, 0, 0)" || col === "transparent") return "";
        const parsed = cssColorToHex(col);
        if (parsed) return parsed;
        const cv = document.createElement("canvas");
        cv.width = cv.height = 1;
        const ctx = cv.getContext("2d", { willReadFrequently: true });
        if (!ctx) return "";
        ctx.fillStyle = "#010203";
        ctx.fillStyle = col;
        if (ctx.fillStyle === "#010203") return "";
        ctx.fillRect(0, 0, 1, 1);
        const d = ctx.getImageData(0, 0, 1, 1).data;
        return "#" + [d[0], d[1], d[2]].map((x) => x.toString(16).padStart(2, "0")).join("");
    } catch (e) { return ""; }
}
const resolveThemeVar = (name) => resolveCssColor(`var(${name})`);

function isSiYuanDark() {
    try {
        if (document.body && document.body.getAttribute("data-theme-mode") === "dark") return true;
        if (document.documentElement.getAttribute("data-theme-mode") === "dark") return true;
        if (document.documentElement.classList.contains("dark")) return true;
        const bg = resolveThemeVar("--b3-theme-background");
        const l = hexLum(bg);
        if (l !== null) return l < 0.42;
    } catch (e) { /* ignore */ }
    return false;
}

function hexLum(hx) {
    const h = String(hx || "").replace("#", "");
    if (h.length !== 6) return null;
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    if ([r, g, b].some((x) => isNaN(x))) return null;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function hexToHsl(hex) {
    const h = String(hex || "").replace("#", "");
    if (h.length !== 6) return null;
    const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    if ([r, g, b].some((x) => isNaN(x))) return null;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let hue = 0;
    if (d) {
        if (mx === r) hue = ((g - b) / d + (g < b ? 6 : 0));
        else if (mx === g) hue = (b - r) / d + 2;
        else hue = (r - g) / d + 4;
        hue *= 60;
    }
    const l = (mx + mn) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    return { h: hue, s, l };
}

function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let rgb;
    if (h < 60) rgb = [c, x, 0]; else if (h < 120) rgb = [x, c, 0]; else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c]; else if (h < 300) rgb = [x, 0, c]; else rgb = [c, 0, x];
    return "#" + rgb.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("");
}

function accentFromBase(baseHex, dark) {
    const o = hexToHsl(baseHex);
    if (!o) return "";
    const s = o.s < 0.012 ? 0.05 : Math.max(0.15, Math.min(0.34, o.s * 3));
    return hslToHex(o.h, s, dark ? 0.72 : 0.42);
}

function systemBaseColors() {
    let bg0 = "", sf0 = "", tx0 = "";
    try {
        bg0 = resolveThemeVar("--b3-theme-background");
        if (!bg0) { try { bg0 = resolveCssColor(getComputedStyle(document.body || document.documentElement).backgroundColor); } catch (e) { bg0 = ""; } }
        sf0 = resolveThemeVar("--b3-theme-surface");
        tx0 = resolveThemeVar("--b3-theme-on-background") || resolveThemeVar("--b3-theme-on-surface");
    } catch (e) { /* ignore */ }
    let page = "#f4f5f8", card = "#ffffff";
    if (bg0 && sf0) {
        const l0 = hexLum(bg0), l1 = hexLum(sf0);
        if (l0 !== null && l1 !== null && l0 !== l1) {
            page = l0 < l1 ? bg0 : sf0;
            card = l0 < l1 ? sf0 : bg0;
        } else { page = bg0; card = sf0; }
    } else if (bg0) { page = bg0; card = "#ffffff"; }
    else if (sf0) { page = sf0; card = "#ffffff"; }
    return { page, card, tx: tx0 };
}

function systemThemeColor() {
    try {
        const b = systemBaseColors();
        const a = accentFromBase(b.page, false);
        if (a) return a;
    } catch (e) { /* ignore */ }
    try { const p = resolveThemeVar("--b3-theme-primary"); if (p) return p; } catch (e) { /* ignore */ }
    return "#3575f0";
}

const allSkinsOf = (cfg) => {
    const hidden = new Set((cfg && Array.isArray(cfg.hiddenSkins)) ? cfg.hiddenSkins : []);
    const custom = (cfg && Array.isArray(cfg.customSkins)) ? cfg.customSkins.filter((x) => x && x.key && x.color) : [];
    const builtin = SKINS.filter((s) => isFixedSkin(s.key) || !hidden.has(s.key));
    return [{ key: SYSTEM_SKIN_KEY, name: "跟随思源", color: systemThemeColor(), system: true }]
        .concat(builtin, custom.map((x) => ({ key: x.key, name: x.name || "自定义", color: x.color, custom: true })));
};

const CUSTOM_SKIN_VARS = ["--swr-accent", "--swr-accent-2", "--swr-accent-soft", "--swr-accent-soft-2",
    "--swr-brand-deep", "--swr-brand-mid", "--swr-brand-3", "--swr-bg", "--swr-rail-bg", "--swr-panel-bg",
    "--swr-banner-1", "--swr-banner-2", "--swr-banner-3", "--swr-line", "--swr-line-2", "--swr-line-3",
    "--swr-track", "--swr-track-2"];
const SYSTEM_EXTRA_VARS = ["--swr-surface", "--swr-card", "--swr-soft", "--swr-text", "--swr-text-2", "--swr-text-3", "--swr-text-4"];

function applySkinVars(skinDef, dark) {
    const root = document.documentElement;
    CUSTOM_SKIN_VARS.forEach((name) => root.style.removeProperty(name));
    SYSTEM_EXTRA_VARS.forEach((name) => root.style.removeProperty(name));
    if (!skinDef || !skinDef.custom) return;
    const c = /^#[0-9a-fA-F]{6}$/.test(skinDef.color || "") ? skinDef.color : "#4b55c8";
    if (dark) {
        root.style.setProperty("--swr-accent", `color-mix(in srgb, ${c} 76%, #ffffff)`);
        return;
    }
    const mix = (pct, base) => `color-mix(in srgb, ${c} ${pct}%, ${base})`;
    const set = (name, val) => root.style.setProperty(name, val);
    set("--swr-accent", c);
    set("--swr-accent-2", mix(68, "#ffffff"));
    set("--swr-accent-soft", mix(12, "#ffffff"));
    set("--swr-accent-soft-2", mix(6, "#ffffff"));
    set("--swr-brand-deep", mix(62, "#000000"));
    set("--swr-brand-mid", mix(82, "#000000"));
    set("--swr-brand-3", mix(52, "#ffffff"));
    set("--swr-bg", mix(4, "#f7f8fb"));
    set("--swr-rail-bg", mix(9, "#f1f3f7"));
    set("--swr-panel-bg", mix(6, "#f3f4f8"));
    set("--swr-banner-1", mix(16, "#ffffff"));
    set("--swr-banner-2", mix(9, "#ffffff"));
    set("--swr-banner-3", mix(4, "#ffffff"));
    set("--swr-line", mix(8, "#eef0f4"));
    set("--swr-line-2", mix(13, "#e2e5eb"));
    set("--swr-line-3", mix(22, "#d0d5de"));
    set("--swr-track", mix(13, "#e6e9ef"));
    set("--swr-track-2", mix(22, "#d4d9e2"));
}

function applySystemSkinVars(dark) {
    const root = document.documentElement;
    CUSTOM_SKIN_VARS.concat(SYSTEM_EXTRA_VARS).forEach((name) => root.style.removeProperty(name));
    const { page, card, tx: tx0 } = systemBaseColors();
    const c = accentFromBase(page, dark) || systemThemeColor();
    if (dark) {
        root.style.setProperty("--swr-accent", c);
        return;
    }
    const mix = (pct, base) => `color-mix(in srgb, ${c} ${pct}%, ${base})`;
    const set = (name, val) => root.style.setProperty(name, val);
    set("--swr-accent", c);
    set("--swr-accent-2", mix(70, card));
    set("--swr-accent-soft", mix(12, page));
    set("--swr-accent-soft-2", mix(6, page));
    set("--swr-brand-deep", mix(62, "#000000"));
    set("--swr-brand-mid", mix(82, "#000000"));
    set("--swr-brand-3", mix(52, "#ffffff"));
    set("--swr-bg", page);
    set("--swr-surface", card);
    set("--swr-card", card);
    set("--swr-soft", `color-mix(in srgb, ${card} 82%, ${page})`);
    set("--swr-rail-bg", mix(8, page));
    set("--swr-panel-bg", mix(5, page));
    set("--swr-banner-1", mix(14, page));
    set("--swr-banner-2", mix(8, page));
    set("--swr-banner-3", mix(4, page));
    set("--swr-line", mix(7, page));
    set("--swr-line-2", mix(13, page));
    set("--swr-line-3", mix(22, page));
    set("--swr-track", mix(11, page));
    set("--swr-track-2", mix(20, page));
    if (tx0) {
        set("--swr-text", tx0);
        set("--swr-text-2", `color-mix(in srgb, ${tx0} 70%, ${page})`);
        set("--swr-text-3", `color-mix(in srgb, ${tx0} 54%, ${page})`);
        set("--swr-text-4", `color-mix(in srgb, ${tx0} 40%, ${page})`);
    }
}

function applyEditorialColors(cfg) {
    const root = document.documentElement;
    const names = ["--swr-editorial-main", "--swr-editorial-highlight", "--swr-editorial-accent", "--swr-editorial-sand", "--swr-editorial-soft", "--swr-editorial-paper", "--swr-editorial-dark-page", "--swr-editorial-dark-card", "--swr-editorial-dark-soft", "--swr-editorial-muted"];
    const key = cfg && cfg.skin === "skyroom" ? cfg.editorialSkin : "";
    const selected = key && key !== "skyroom" && allSkinsOf(cfg).find((skin) => skin.key === key);
    const hsl = selected && hexToHsl(selected.color);
    if (!hsl) {
        names.forEach((name) => root.style.removeProperty(name));
        return;
    }
    const { h, s } = hsl;
    const saturation = Math.min(0.78, s * 0.9);
    const main = hslToHex(h, saturation, 0.66);
    const values = [main, hslToHex(h, saturation, 0.76), hslToHex(h, saturation, 0.34),
        hslToHex(h, saturation * 0.3, 0.88), hslToHex(h, saturation * 0.35, 0.85),
        hslToHex(h, saturation * 0.25, 0.97), hslToHex(h, saturation * 0.2, 0.13),
        hslToHex(h, saturation * 0.2, 0.18), hslToHex(h, saturation * 0.2, 0.24),
        hslToHex(h, saturation * 0.25, 0.78)];
    names.forEach((name, index) => root.style.setProperty(name, values[index]));
}

function applyGlassColors(cfg, dark) {
    const root = document.documentElement;
    const names = [
        "--swr-glass-accent", "--swr-glass-accent-2", "--swr-glass-deep",
        "--swr-glass-grad-1", "--swr-glass-grad-2", "--swr-glass-control",
        "--swr-glass-bg", "--swr-glass-b1", "--swr-glass-b2", "--swr-glass-b3", "--swr-glass-b4"
    ];
    if (!cfg || cfg.skin !== "glass") {
        names.forEach((name) => root.style.removeProperty(name));
        return;
    }
    const key = cfg.glassSkin || "indigo";
    if (key === "rainbow") {
        const values = dark
            ? ["#beb3f2", "#e8a4c8", "#2f2454", "#b06cb3", "#4f9ad4", "#e8e2fa", "#10101a", "#b04675", "#2c7ba8", "#a87b39", "#6e54b3"]
            : ["#7160cc", "#c96ba0", "#433178", "#c76ea6", "#6197d6", "#433178", "#f7f5fc", "#f29cb6", "#87c7f0", "#f5cf87", "#b8a3f0"];
        names.forEach((name, index) => root.style.setProperty(name, values[index]));
        return;
    }
    let hex = "#4b55c8";
    if (key === SYSTEM_SKIN_KEY) {
        hex = resolveThemeVar("--swr-accent") || "#4b55c8";
    } else {
        const selected = allSkinsOf(cfg).find((s) => s.key === key);
        if (selected && selected.color) hex = selected.color;
    }
    const hsl = hexToHsl(hex) || { h: 234, s: 0.54, l: 0.54 };
    const h = hsl.h;
    const isNeutral = hsl.s < 0.08;
    const sat = isNeutral ? 0.14 : Math.min(0.72, Math.max(0.32, hsl.s * 0.92));
    const hUse = isNeutral ? 224 : h;
    const accent = isNeutral ? (dark ? "#9aa4bd" : "#33394a") : hslToHex(hUse, sat, dark ? 0.66 : 0.48);
    const accent2 = isNeutral ? (dark ? "#b9c2d8" : "#67708a") : hslToHex((hUse + 8) % 360, sat * 0.9, dark ? 0.76 : 0.65);
    const deep = isNeutral ? "#1f2433" : hslToHex(hUse, Math.min(0.76, sat * 1.05), 0.30);
    const grad1 = isNeutral ? "#3a4154" : hslToHex(hUse, sat, 0.52);
    const grad2 = isNeutral ? "#6b748e" : hslToHex((hUse + 10) % 360, sat * 0.88, 0.68);
    const control = dark ? hslToHex(hUse, Math.min(0.75, sat * 0.85), 0.84) : deep;
    const bg = dark
        ? hslToHex(hUse, isNeutral ? 0.16 : Math.min(0.36, sat * 0.48), 0.085)
        : hslToHex(hUse, isNeutral ? 0.12 : Math.min(0.32, sat * 0.42), 0.955);
    const b1 = hslToHex(hUse, isNeutral ? 0.18 : Math.min(0.64, sat * 0.88), dark ? 0.44 : 0.66);
    const b2 = hslToHex((hUse + 16) % 360, isNeutral ? 0.15 : Math.min(0.56, sat * 0.74), dark ? 0.38 : 0.80);
    const b3 = hslToHex((hUse + 150) % 360, isNeutral ? 0.14 : Math.min(0.36, sat * 0.46), dark ? 0.34 : 0.86);
    const b4 = hslToHex((hUse + 346) % 360, isNeutral ? 0.16 : Math.min(0.58, sat * 0.80), dark ? 0.42 : 0.82);
    const values = [accent, accent2, deep, grad1, grad2, control, bg, b1, b2, b3, b4];
    names.forEach((name, index) => root.style.setProperty(name, values[index]));
}

function applyThemeToDoc(cfg) {
    const root = document.documentElement;
    const mode = (cfg && cfg.themeMode) || "light";
    const dark = mode === "dark" || (mode === "auto" && isSiYuanDark());
    if (dark) root.setAttribute("data-swr-dark", "1");
    else root.removeAttribute("data-swr-dark");
    const skin = (cfg && cfg.skin) || "indigo";
    root.setAttribute("data-swr-skin", skin);
    const isRainbow = skin === "rainbow"
        || (skin === "glass" && cfg && cfg.glassSkin === "rainbow")
        || (skin === "skyroom" && cfg && cfg.editorialSkin === "rainbow");
    if (isRainbow) root.setAttribute("data-swr-rainbow", "1");
    else root.removeAttribute("data-swr-rainbow");
    if (skin === SYSTEM_SKIN_KEY || (skin === "glass" && cfg && cfg.glassSkin === SYSTEM_SKIN_KEY)) {
        applySystemSkinVars(dark);
    } else {
        const custom = ((cfg && cfg.customSkins) || []).find((x) => x && x.key === skin);
        applySkinVars(custom ? { color: custom.color, custom: true } : null, dark);
    }
    applyEditorialColors(cfg);
    applyGlassColors(cfg, dark);
    for (const [background, foreground] of [
        ["--swr-accent", "--swr-on-solid-accent"],
        ["--swr-accent-2", "--swr-on-solid-accent-hover"]
    ]) {
        const hex = resolveThemeVar(background) || "#4b55c8";
        const [r, g, b] = hex.slice(1).match(/../g).map((part) => {
            const channel = parseInt(part, 16) / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const whiteContrast = 1.05 / (luminance + 0.05);
        const blackContrast = (luminance + 0.05) / 0.05;
        root.style.setProperty(foreground, whiteContrast >= blackContrast ? "#fff" : "#000");
    }
}

function skinsHTML(cfg) {
    const editorial = cfg && cfg.skin === "skyroom";
    const glass = cfg && cfg.skin === "glass";
    const cur = editorial ? (cfg.editorialSkin || "skyroom") : (glass ? (cfg.glassSkin || "indigo") : ((cfg && cfg.skin) || "indigo"));
    const skins = allSkinsOf(cfg).filter((s) => s.key !== "skyroom" && s.key !== "glass");
    if (editorial) skins.unshift({ key: "skyroom", name: "芥末黄", color: "#E3A617" });
    return skins.map((s) => `<span class="swr-skin-item">
    <button type="button" class="swr-skin${cur === s.key ? " is-on" : ""}" data-act="set-skin" data-skin="${esc(s.key)}" aria-pressed="${cur === s.key}" title="${esc(s.name)} ${esc(s.color)}"><i style="background:${esc(s.swatch || s.color)}"></i><span>${esc(s.name)}</span></button>
    ${s.custom ? `<button type="button" class="swr-skin__edit" data-act="skin-rename" data-skin="${esc(s.key)}" title="重命名「${esc(s.name)}」">${ico("edit")}</button>` : ""}
    ${isLockedSkin(s.key) ? "" : `<button type="button" class="swr-skin__del" data-act="skin-del" data-skin="${esc(s.key)}" title="删除「${esc(s.name)}」">${ico("close")}</button>`}
</span>`).join("") + `<button type="button" class="swr-skin-add" data-act="skin-add" title="自定义一种主题色">＋ 自定义</button>`;
}

/* 整体风格：经典仪表盘 / 编辑风 / 光影玻璃风（完整视觉风格，独立于主题色） */
function styleHTML(cfg) {
    const cur = (cfg && cfg.skin) || "indigo";
    const isSky = cur === "skyroom";
    const isGlass = cur === "glass";
    const chip = (key, name, dot, on) => `<button type="button" class="swr-skin${on ? " is-on" : ""}" data-act="set-style" data-style="${key}" title="${name}"><i style="background:${dot}"></i><span>${name}</span></button>`;
    return chip("classic", "经典", "#4b55c8", !isSky && !isGlass)
        + chip("skyroom", "编辑风", "#E3A617", isSky)
        + chip("glass", "光影玻璃风", "#6c77d9", isGlass);
}

/* ------------------------------------------------------------------ *
 * 配置
 * ------------------------------------------------------------------ */

function defaultConfig() {
    return {
        version: 1,
        skin: "indigo",
        editorialSkin: "skyroom",
        glassSkin: "indigo",
        themeMode: "light",
        customSkins: [],
        hiddenSkins: [],
        sort: "recent",
        dailyGoal: 30,
        font: "song",
        fontSize: 18,
        lineHeight: 1.9,
        pageWidth: 720,
        indent: true,
        justify: true,
        paper: "follow",
        divider: "glass",
        barStyle: "mist",
        pctMode: 0,
        noteNotebook: "",
        notePath: "",
        ui: { filter: "all", noteFilter: "all" }
    };
}

function normalizeNotePath(p) {
    const segs = String(p || "").replace(/\\/g, "/").split("/")
        .map((s) => s.replace(/[:*?"<>|#^\[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60))
        .filter(Boolean);
    return segs.length ? "/" + segs.join("/") : "";
}

function buildNoteDocPath(notePath, docTitle) {
    return normalizeNotePath(notePath) + "/" + sanitizeDocTitle(docTitle);
}

function normalizeConfig(raw) {
    const d = defaultConfig();
    const c = Object.assign({}, d, (raw && typeof raw === "object") ? raw : {});
    c.skin = String(c.skin || "indigo");
    c.themeMode = ["light", "dark", "auto"].includes(c.themeMode) ? c.themeMode : "light";
    c.customSkins = Array.isArray(c.customSkins) ? c.customSkins.filter((x) => x && x.key && /^#[0-9a-fA-F]{6}$/.test(x.color || "")).map((x) => ({ key: String(x.key), name: String(x.name || "自定义").slice(0, 12), color: x.color.toLowerCase() })) : [];
    c.hiddenSkins = Array.isArray(c.hiddenSkins) ? c.hiddenSkins.filter((k) => typeof k === "string" && !isFixedSkin(k)) : [];
    if (c.editorialSkin !== SYSTEM_SKIN_KEY && c.editorialSkin !== "skyroom"
        && !c.customSkins.some((s) => s.key === c.editorialSkin)
        && !SKINS.some((s) => s.key === c.editorialSkin && !c.hiddenSkins.includes(s.key))) {
        c.editorialSkin = "skyroom";
    }
    if (c.glassSkin !== SYSTEM_SKIN_KEY
        && !c.customSkins.some((s) => s.key === c.glassSkin)
        && !SKINS.some((s) => s.key === c.glassSkin && s.key !== "skyroom" && s.key !== "glass" && !c.hiddenSkins.includes(s.key))) {
        c.glassSkin = "indigo";
    }
    c.sort = SORT_OPTS.some((s) => s.key === c.sort) ? c.sort : "recent";
    c.dailyGoal = clamp(Math.round(Number(c.dailyGoal) || 30), 5, 480);
    c.font = FONT_OPTS.some((f) => f.key === c.font) ? c.font : "song";
    c.fontSize = clamp(Math.round(Number(c.fontSize) || 18), 13, 30);
    c.lineHeight = clamp(Number(c.lineHeight) || 1.9, 1.4, 2.6);
    c.pageWidth = clamp(Math.round(Number(c.pageWidth) || 720), 520, 1000);
    c.indent = c.indent !== false;
    c.justify = c.justify !== false;
    c.paper = PAPER_OPTS.some((p) => p.key === c.paper) ? c.paper : "follow";
    c.divider = DIVIDER_OPTS.some((p) => p.key === c.divider) ? c.divider : "glass";
    c.barStyle = BAR_STYLE_OPTS.some((p) => p.key === c.barStyle) ? c.barStyle : "mist";
    c.pdfSpread = c.pdfSpread !== false;
    c.pctMode = [0, 1, 2].includes(Number(c.pctMode)) ? Number(c.pctMode) : 0;
    c.noteNotebook = String(c.noteNotebook || "");
    c.notePath = normalizeNotePath(c.notePath);
    const rawCats = Array.isArray(c.categories) ? c.categories : [];
    const seenCats = new Set();
    c.categories = [];
    rawCats.forEach((x) => {
        const s = String(x || "").trim().slice(0, 24);
        if (s && s !== "all" && s !== "__none__" && !seenCats.has(s)) {
            seenCats.add(s);
            c.categories.push(s);
        }
    });
    c.ui = Object.assign({ filter: "all", noteFilter: "all", category: "all", groupSeries: false, searchMode: "books" }, (c.ui && typeof c.ui === "object") ? c.ui : {});
    if (!FILTERS.some((f) => f.key === c.ui.filter)) c.ui.filter = "all";
    c.ui.category = String(c.ui.category || "all");
    c.ui.groupSeries = !!c.ui.groupSeries;
    /* 旧版默认值 "title" 统一迁移到顶栏分段实际使用的键 "books"，否则「书名」无法选中 */
    if (c.ui.searchMode === "title") c.ui.searchMode = "books";
    if (!["books", "notes", "text"].includes(c.ui.searchMode)) c.ui.searchMode = "books";
    return c;
}

/* 把阅读排版变量挂到根节点（阅读页与设置页小样共用） */
function applyReaderVars(cfg) {
    const r = document.querySelector(".swr-root");
    if (!r) return;
    r.dataset.font = cfg.font;
    r.dataset.indent = cfg.indent ? "1" : "0";
    r.dataset.justify = cfg.justify ? "1" : "0";
    r.dataset.divider = cfg.divider || "glass";
    r.style.setProperty("--swr-read-size", cfg.fontSize + "px");
    r.style.setProperty("--swr-read-lh", String(cfg.lineHeight));
    r.style.setProperty("--swr-read-w", cfg.pageWidth + "px");
    const gap = cfg.indent
        ? Math.max(0.32, Math.min(0.55, (cfg.lineHeight - 1.35) * 0.7))
        : Math.max(0.7, Math.min(1.05, cfg.lineHeight - 1.0));
    r.style.setProperty("--swr-read-gap", gap.toFixed(2) + "em");
}

/* ===== 10-parse.js ===== */
/* ================================================================== *
 * 解析：ZIP / EPUB / TXT / Markdown
 *  - 自己解析 EPUB 容器（zip + OPF + 目录），不依赖第三方库
 *  - 章节按需解压、按需分块；统一的「块」模型（段落/标题/引用/列表/图片/表格）
 *    让划线锚点（块号 + 块内偏移）在 EPUB / TXT / MD 上通用
 * ================================================================== */

async function inflateRaw(bytes) {
    if (typeof DecompressionStream === "undefined") {
        throw new Error("当前环境不支持解压 EPUB（缺少 DecompressionStream）");
    }
    const ds = new DecompressionStream("deflate-raw");
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
}

function makeZip(arrayBuffer) {
    const u8 = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    let eocd = -1;
    const minPos = Math.max(0, u8.length - 22 - 65535);
    for (let i = u8.length - 22; i >= minPos; i--) {
        if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("不是有效的 EPUB / ZIP 文件");
    const count = dv.getUint16(eocd + 10, true);
    const cdOff = dv.getUint32(eocd + 16, true);
    if (cdOff === 0xffffffff) throw new Error("暂不支持 ZIP64 格式的 EPUB");
    const td = new TextDecoder("utf-8");
    let p = cdOff;
    const entries = new Map();
    for (let i = 0; i < count; i++) {
        if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) break;
        const flags = dv.getUint16(p + 8, true);
        const method = dv.getUint16(p + 10, true);
        const csize = dv.getUint32(p + 20, true);
        const usize = dv.getUint32(p + 24, true);
        const nlen = dv.getUint16(p + 28, true);
        const elen = dv.getUint16(p + 30, true);
        const clen = dv.getUint16(p + 32, true);
        const lho = dv.getUint32(p + 42, true);
        const nameBytes = u8.subarray(p + 46, p + 46 + nlen);
        let name = td.decode(nameBytes);
        if (!(flags & 0x800) && name.indexOf("\uFFFD") >= 0) {
            try { name = new TextDecoder("gb18030").decode(nameBytes); } catch (e) { /* keep */ }
        }
        name = name.replace(/\\/g, "/").replace(/^\/+/, "");
        if (name) entries.set(name, { name, method, csize, usize, lho, cache: null });
        p += 46 + nlen + elen + clen;
    }
    const lowerMap = new Map();
    entries.forEach((v, k) => lowerMap.set(k.toLowerCase(), v));

    async function read(path) {
        const norm = String(path || "").replace(/^\/+/, "");
        const e = entries.get(norm) || lowerMap.get(norm.toLowerCase());
        if (!e) return null;
        if (e.cache) return e.cache;
        if (e.method !== 0 && e.method !== 8) return null;
        if (e.lho + 30 > u8.length || dv.getUint32(e.lho, true) !== 0x04034b50) return null;
        const lnlen = dv.getUint16(e.lho + 26, true);
        const lelen = dv.getUint16(e.lho + 28, true);
        const start = e.lho + 30 + lnlen + lelen;
        const comp = u8.subarray(start, Math.min(u8.length, start + e.csize));
        let out;
        if (e.method === 0) out = comp.slice();
        else out = await inflateRaw(comp);
        e.cache = out;
        return out;
    }
    return { entries, read, names: () => Array.from(entries.keys()) };
}

function parseXml(text) {
    try {
        const doc = new DOMParser().parseFromString(String(text || ""), "application/xml");
        if (doc && doc.getElementsByTagName("parsererror").length) {
            return new DOMParser().parseFromString(String(text || ""), "text/html");
        }
        return doc;
    } catch (e) {
        return new DOMParser().parseFromString(String(text || ""), "text/html");
    }
}

/* 解析 EPUB：返回元数据 + 封面 + 目录 + 章节目录（不解压正文） */
async function parseEpub(arrayBuffer) {
    const zip = makeZip(arrayBuffer);
    let opfPath = "";
    const contBytes = await zip.read("META-INF/container.xml");
    if (contBytes) {
        const cx = parseXml(decodeBytes(contBytes));
        const rfs = cx.getElementsByTagName("rootfile");
        if (rfs && rfs.length) opfPath = rfs[0].getAttribute("full-path") || "";
    }
    if (!opfPath) opfPath = zip.names().find((n) => /\.opf$/i.test(n)) || "";
    if (!opfPath) throw new Error("EPUB 缺少 OPF 文件");
    const opfBytes = await zip.read(opfPath);
    if (!opfBytes) throw new Error("EPUB 的 OPF 文件读取失败");
    const opf = parseXml(decodeBytes(opfBytes));
    const dir = dirname(opfPath);

    const metaText = (tag) => {
        const els = opf.getElementsByTagName(tag);
        if (els && els.length) return String(els[0].textContent || "").trim();
        return "";
    };
    const title = (metaText("dc:title") || metaText("title") || "").replace(/\s+/g, " ").trim() || "未命名书籍";
    const author = (metaText("dc:creator") || metaText("creator") || "").replace(/\s+/g, " ").trim();
    const language = metaText("dc:language");
    const publisher = metaText("dc:publisher");
    const description = stripTags(metaText("dc:description") || "").replace(/\s+/g, " ").trim().slice(0, 600);

    const itemEls = Array.from(opf.getElementsByTagName("item"));
    const manifest = {};
    const ordered = [];
    let coverItem = null;
    itemEls.forEach((it) => {
        const id = it.getAttribute("id");
        const href = it.getAttribute("href");
        if (!id || !href) return;
        const info = {
            id,
            href: resolveZipPath(dir, href),
            type: (it.getAttribute("media-type") || "").toLowerCase(),
            props: it.getAttribute("properties") || ""
        };
        manifest[id] = info;
        ordered.push(info);
        if (info.props.split(/\s+/).includes("cover-image")) coverItem = info;
    });
    if (!coverItem) {
        const metas = Array.from(opf.getElementsByTagName("meta"));
        const cm = metas.find((m) => (m.getAttribute("name") || "") === "cover");
        if (cm && manifest[cm.getAttribute("content")]) coverItem = manifest[cm.getAttribute("content")];
    }
    let spineTocId = "";
    const spineEl = opf.getElementsByTagName("spine")[0];
    if (spineEl) spineTocId = spineEl.getAttribute("toc") || "";

    let chapterItems = [];
    if (spineEl) {
        Array.from(spineEl.getElementsByTagName("itemref")).forEach((r) => {
            const it = manifest[r.getAttribute("idref")];
            if (it && /html|xml/.test(it.type)) chapterItems.push(it);
        });
    }
    if (!chapterItems.length) {
        chapterItems = ordered.filter((x) => /html/.test(x.type) && !x.props.split(/\s+/).includes("nav"));
    }
    if (!chapterItems.length) throw new Error("EPUB 里没有找到正文章节");

    /* 目录：先 EPUB3 nav，再 EPUB2 NCX */
    let toc = [];
    const navItem = ordered.find((x) => x.props.split(/\s+/).includes("nav"));
    if (navItem) {
        const nb = await zip.read(navItem.href);
        if (nb) {
            const doc = new DOMParser().parseFromString(decodeBytes(nb), "text/html");
            const navs = Array.from(doc.querySelectorAll("nav"));
            const nav = navs.find((n) => ((n.getAttribute("epub:type") || n.getAttribute("type") || "").toLowerCase().indexOf("toc") >= 0)) || navs[0];
            if (nav) {
                const base = dirname(navItem.href);
                const walkList = (list, level) => {
                    Array.from(list.children || []).forEach((li) => {
                        if (!li.tagName || li.tagName.toLowerCase() !== "li") return;
                        let a = null;
                        Array.from(li.children || []).some((c) => {
                            if (c.tagName === "A" || c.tagName === "SPAN") { a = c; return true; }
                            return false;
                        });
                        if (a) {
                            const label = String(a.textContent || "").replace(/\s+/g, " ").trim();
                            const hrefAttr = a.getAttribute ? (a.getAttribute("href") || "") : "";
                            if (label) {
                                toc.push({
                                    t: label.slice(0, 120), l: level,
                                    href: hrefAttr ? resolveZipPath(base, hrefAttr) : "",
                                    a: (hrefAttr.split("#")[1] || "")
                                });
                            }
                        }
                        Array.from(li.children || []).forEach((sub) => {
                            if (sub.tagName === "OL" || sub.tagName === "UL") walkList(sub, level + 1);
                        });
                    });
                };
                let rootList = null;
                Array.from(nav.children || []).some((c) => { if (c.tagName === "OL" || c.tagName === "UL") { rootList = c; return true; } return false; });
                if (!rootList) rootList = nav.querySelector("ol, ul");
                if (rootList) walkList(rootList, 0);
            }
        }
    }
    if (!toc.length) {
        const ncx = ordered.find((x) => x.type.indexOf("dtbncx") >= 0 || /\.ncx$/i.test(x.href));
        if (ncx) {
            const nb = await zip.read(ncx.href);
            if (nb) {
                const x = parseXml(decodeBytes(nb));
                const base = dirname(ncx.href);
                const walkNcx = (parent, level) => {
                    Array.from(parent.children || []).forEach((c) => {
                        const ln = String(c.localName || c.nodeName || "").toLowerCase();
                        if (ln === "navmap" || ln === "ncx") { walkNcx(c, level); return; }
                        if (ln !== "navpoint") return;
                        const labelEl = c.getElementsByTagName("navLabel")[0] || c.getElementsByTagName("navlabel")[0];
                        const textEl = labelEl ? (labelEl.getElementsByTagName("text")[0] || labelEl.getElementsByTagName("TEXT")[0]) : null;
                        const contentEl = c.getElementsByTagName("content")[0];
                        const t = textEl ? String(textEl.textContent || "").replace(/\s+/g, " ").trim() : "";
                        const src = contentEl ? (contentEl.getAttribute("src") || "") : "";
                        if (t) {
                            toc.push({
                                t: t.slice(0, 120), l: level,
                                href: src ? resolveZipPath(base, src) : "",
                                a: (src.split("#")[1] || "")
                            });
                        }
                        walkNcx(c, level + 1);
                    });
                };
                walkNcx(x.documentElement || x, 0);
            }
        }
    }

    const chapters = chapterItems.map((it, i) => ({ path: it.href, title: "" }));
    const pathIdx = new Map();
    chapters.forEach((c, i) => { if (!pathIdx.has(c.path)) pathIdx.set(c.path, i); });
    const tocClean = [];
    toc.forEach((t) => {
        let c = t.href ? pathIdx.get(t.href) : undefined;
        if (c === undefined && t.href) {
            const low = t.href.toLowerCase();
            for (let i = 0; i < chapters.length; i++) {
                if (chapters[i].path.toLowerCase() === low) { c = i; break; }
            }
        }
        if (c === undefined || c < 0) return;
        const item = { t: t.t, l: Math.min(2, t.l || 0), c, a: t.a || "" };
        tocClean.push(item);
        if (!chapters[c].title) chapters[c].title = t.t;
    });
    // 目录里没登记的章（无内置目录，或目录没收封面/前言等）：用该章正文自带的第一个标题（h1–h3）当章节名，
    // 找不到标题的才退回「第 N 节」。只定显示名，不改章节数、顺序与索引。
    for (let i = 0; i < chapters.length; i++) {
        if (chapters[i].title) continue;
        try {
            const cb = await zip.read(chapters[i].path);
            if (!cb || !cb.length) continue;
            const doc = new DOMParser().parseFromString(decodeBytes(cb), "text/html");
            const h = doc.body && doc.body.querySelector("h1, h2, h3");
            const t = h ? String(h.textContent || "").replace(/\s+/g, " ").trim() : "";
            if (t && t.length <= 80) chapters[i].title = t;
        } catch (e) { /* ignore */ }
    }
    chapters.forEach((c, i) => { if (!c.title) c.title = "第 " + (i + 1) + " 节"; });

    // 目录按书脊顺序补齐成「每章一条」：有目录名的用目录名，没有的用章节标题。
    // 这样 toc[i].c === i，目录长度 === 章节总数，翻章/进度/末章判断都按章节索引走。
    const tocByCh = new Map();
    tocClean.forEach((t) => {
        if (!tocByCh.has(t.c)) tocByCh.set(t.c, []);
        tocByCh.get(t.c).push(t);
    });
    const tocAll = [];
    chapters.forEach((c, i) => {
        const list = tocByCh.get(i);
        if (list && list.length) tocAll.push(list[0]);
        else tocAll.push({ t: c.title, l: 0, c: i, a: "" });
    });

    let cover = null;
    let coverExt = "jpg";
    if (coverItem) {
        try {
            const cb = await zip.read(coverItem.href);
            if (cb && cb.length) {
                cover = cb;
                const m = /\.([a-z0-9]+)$/i.exec(coverItem.href);
                coverExt = (m && m[1].toLowerCase()) || "jpg";
                if (coverExt === "jpeg") coverExt = "jpg";
            }
        } catch (e) { cover = null; }
    }

    return {
        kind: "epub", title, author, language, publisher, description,
        cover, coverExt, toc: tocAll, tocRaw: tocClean, chapters, zip, fileSize: arrayBuffer.byteLength
    };
}

/* ------------------------------------------------------------------ *
 * HTML → 块模型
 * ------------------------------------------------------------------ */

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "IFRAME", "OBJECT", "EMBED", "CANVAS", "FORM", "INPUT", "BUTTON", "SELECT", "TEXTAREA", "SVG", "RT", "RP", "NAV", "HEAD", "TITLE", "META", "LINK", "MAP", "AREA", "AUDIO", "VIDEO", "TEMPLATE"]);
const INLINE_MAP = { B: "b", STRONG: "b", I: "i", EM: "i", U: "u", S: "s", STRIKE: "s", DEL: "s", SUB: "sub", SUP: "sup", CODE: "code", SMALL: "small", MARK: "mark", CITE: "i", INS: "u", Q: "q", SPAN: "span", A: "span", FONT: "span", LABEL: "span", ABBR: "span", BIG: "span", CENTER: "span" };
const BLOCK_TAGS = new Set(["P", "DIV", "SECTION", "ARTICLE", "ASIDE", "HEADER", "FOOTER", "MAIN", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "LI", "UL", "OL", "PRE", "FIGURE", "FIGCAPTION", "DL", "DT", "DD", "CENTER", "ADDRESS", "DETAILS", "SUMMARY"]);

function imgSrcOf(el) {
    if (!el || !el.getAttribute) return "";
    return el.getAttribute("src") || el.getAttribute("data-src")
        || el.getAttribute("href") || el.getAttribute("xlink:href")
        || (el.getAttributeNS ? el.getAttributeNS("http://www.w3.org/1999/xlink", "href") : "") || "";
}

function inlineToHtml(node, resolveImg) {
    if (!node) return "";
    if (node.nodeType === 3) return esc(String(node.nodeValue || "").replace(/[\t\r\n]+/g, " "));
    if (node.nodeType !== 1) return "";
    const tag = node.tagName.toUpperCase();
    if (tag === "IMG") {
        const src = imgSrcOf(node);
        const url = resolveImg ? resolveImg(src, node.getAttribute("alt") || "") : "";
        return url ? `<img src="${esc(url)}" alt="${esc(node.getAttribute("alt") || "")}">` : "";
    }
    if (tag === "SVG") {
        return Array.from(node.querySelectorAll("image")).map((im) => {
            const url = resolveImg ? resolveImg(imgSrcOf(im), "") : "";
            return url ? `<img src="${esc(url)}" alt="">` : "";
        }).join("");
    }
    if (SKIP_TAGS.has(tag)) return "";
    if (tag === "BR") return "<br>";
    const map = INLINE_MAP[tag];
    const inner = Array.from(node.childNodes || []).map((c) => inlineToHtml(c, resolveImg)).join("");
    if (map) return `<${map}>${inner}</${map}>`;
    return inner;
}

function sanitizeTable(tbl, resolveImg) {
    const rows = Array.from(tbl.querySelectorAll("tr")).slice(0, 80);
    if (!rows.length) return "";
    const html = rows.map((tr) => {
        const cells = Array.from(tr.children || []).filter((c) => c.tagName === "TD" || c.tagName === "TH").slice(0, 12).map((c) => {
            const t = c.tagName === "TH" ? "th" : "td";
            const span = parseInt(c.getAttribute("colspan") || "1", 10);
            const cs = span > 1 && span <= 12 ? ` colspan="${span}"` : "";
            return `<${t}${cs}>${Array.from(c.childNodes || []).map((x) => inlineToHtml(x, resolveImg)).join("")}</${t}>`;
        }).join("");
        return `<tr>${cells}</tr>`;
    }).join("");
    return `<table><tbody>${html}</tbody></table>`;
}

/* 把一章 XHTML body 拆成块：[{t:'p'|'h1'..|'blockquote'|'li'|'pre'|'figcaption'|'table'|'hr'|'img', h}] */
function extractBlocks(root, resolveImg) {
    const out = [];
    let buf = "";
    let btag = "p";
    let quote = 0;
    let inLi = 0;
    let pre = 0;

    const push = () => {
        let h = buf;
        buf = "";
        h = h.replace(/^(?:\s|<br>)+/i, "").replace(/(?:\s|<br>)+$/i, "");
        if (!h) return;
        if (!/<img/i.test(h) && !stripTags(h).replace(/\u00a0/g, " ").trim()) return;
        let t = btag;
        if (t === "p" && quote > 0) t = "blockquote";
        else if (t === "p" && inLi > 0) t = "li";
        out.push({ t, h });
    };

    const inline = (node) => {
        if (node.nodeType === 3) {
            let tx = String(node.nodeValue || "");
            if (!pre) tx = tx.replace(/[\t\r\n]+/g, " ").replace(/ {2,}/g, " ");
            buf += esc(tx);
            return;
        }
        if (node.nodeType !== 1) return;
        const tag = node.tagName.toUpperCase();
        if (tag === "SVG") {
            Array.from(node.querySelectorAll("image")).forEach((im) => {
                const url = resolveImg ? resolveImg(imgSrcOf(im), "") : "";
                if (url) buf += `<img src="${esc(url)}" alt="">`;
            });
            return;
        }
        if (SKIP_TAGS.has(tag)) return;
        if (tag === "BR") { buf += "<br>"; return; }
        if (tag === "IMG") {
            const src = imgSrcOf(node);
            const url = resolveImg ? resolveImg(src, node.getAttribute("alt") || "") : "";
            if (url) buf += `<img src="${esc(url)}" alt="${esc(node.getAttribute("alt") || "")}">`;
            return;
        }
        if (tag === "HR") { return; }
        const map = INLINE_MAP[tag];
        if (map) {
            buf += `<${map}>`;
            Array.from(node.childNodes || []).forEach(inline);
            buf += `</${map}>`;
            return;
        }
        Array.from(node.childNodes || []).forEach(inline);
    };

    const walk = (parent) => {
        Array.from(parent.childNodes || []).forEach((child) => {
            if (child.nodeType === 3) { inline(child); return; }
            if (child.nodeType !== 1) return;
            const tag = child.tagName.toUpperCase();
            if (tag === "SVG") {
                Array.from(child.querySelectorAll("image")).forEach((im) => {
                    const url = resolveImg ? resolveImg(imgSrcOf(im), "") : "";
                    if (url) {
                        push();
                        out.push({ t: "p", h: `<img src="${esc(url)}" alt="">` });
                    }
                });
                return;
            }
            if (SKIP_TAGS.has(tag)) return;
            if (tag === "HR") {
                push();
                out.push({ t: "hr", h: "" });
                return;
            }
            if (tag === "TABLE") {
                push();
                const tbl = sanitizeTable(child, resolveImg);
                if (tbl) out.push({ t: "table", h: tbl });
                return;
            }
            if (!BLOCK_TAGS.has(tag)) { inline(child); return; }
            if (tag === "UL" || tag === "OL" || tag === "DL" || tag === "FIGURE" || tag === "DETAILS") {
                // 容器：内部按块继续处理（LI / FIGCAPTION 自己起块）
                push();
                walk(child);
                push();
                return;
            }
            // 起一个新块
            push();
            const prev = { btag, quote, inLi, pre };
            if (/^H[1-6]$/.test(tag)) btag = tag.toLowerCase();
            else if (tag === "BLOCKQUOTE") { btag = "blockquote"; quote++; }
            else if (tag === "LI") { btag = "li"; inLi++; }
            else if (tag === "PRE") { btag = "pre"; pre++; }
            else if (tag === "FIGCAPTION") btag = "figcaption";
            else if (tag === "P") btag = quote > 0 ? "blockquote" : (inLi > 0 && pre === 0 ? "li" : "p");
            else btag = quote > 0 ? "blockquote" : "p";
            walk(child);
            push();
            btag = prev.btag; quote = prev.quote; inLi = prev.inLi; pre = prev.pre;
        });
    };

    walk(root);
    push();

    // 合并：连续的空块去掉；连续标题保持
    return out.filter((b) => b.t === "hr" || b.t === "table" || b.h.trim());
}

/* 解析 EPUB 某一章的块（按需解压 + 图片转 blob URL） */
async function epubChapterBlocks(ep, index, imgCache) {
    const ch = ep.chapters[index];
    if (!ch) return [];
    const bytes = await ep.zip.read(ch.path);
    if (!bytes) return [];
    const doc = new DOMParser().parseFromString(decodeBytes(bytes), "text/html");
    const body = doc.body || doc.documentElement;
    if (!body) return [];
    const base = dirname(ch.path);
    const cache = imgCache || new Map();
    const pending = new Map();
    const srcs = Array.from(doc.querySelectorAll("img, svg image"));
    for (const img of srcs) {
        const src = imgSrcOf(img);
        if (!src || /^(data:|https?:|blob:)/i.test(src)) continue;
        const p = resolveZipPath(base, src);
        if (!p) continue;
        if (cache.has(p)) { pending.set(p, cache.get(p)); continue; }
        const ib = await ep.zip.read(p);
        if (ib && ib.length) {
            const url = URL.createObjectURL(new Blob([ib], { type: mimeByPath(p) }));
            cache.set(p, url);
            pending.set(p, url);
        }
    }
    const resolveImg = (src) => {
        if (!src) return "";
        if (/^(data:|https?:|blob:)/i.test(src)) return src;
        const p = resolveZipPath(base, src);
        return pending.get(p) || "";
    };
    return extractBlocks(body, resolveImg);
}

/* ------------------------------------------------------------------ *
 * TXT
 * ------------------------------------------------------------------ */

function splitTxtChapters(text) {
    const src = String(text || "");
    const re = /^[ \t\u3000]*(第[零一二三四五六七八九十百千万两〇\d]{1,12}[章节回卷部篇集][^\n]{0,28}|序章[^\n]{0,20}|楔子[^\n]{0,20}|引子[^\n]{0,20}|前言[^\n]{0,20}|后记[^\n]{0,20}|尾声[^\n]{0,20}|番外[^\n]{0,24}|Chapter\s+\d+[^\n]{0,30})[ \t]*$/gm;
    const ms = [];
    let m;
    let guard = 0;
    while ((m = re.exec(src)) && guard < 6000) {
        ms.push({ t: m[1].replace(/\s+/g, " ").trim(), i: m.index, end: m.index + m[0].length });
        guard++;
    }
    if (ms.length < 2) return [{ t: "正文", start: 0, end: src.length }];
    const chapters = [];
    if (ms[0].i > 30 && src.slice(0, ms[0].i).trim()) {
        chapters.push({ t: "卷首", start: 0, end: ms[0].i });
    }
    ms.forEach((x, k) => {
        chapters.push({ t: x.t, start: x.end, end: k + 1 < ms.length ? ms[k + 1].i : src.length });
    });
    return chapters;
}

function txtChapterBlocks(text, ch) {
    const seg = String(text || "").slice(ch.start, ch.end);
    const lines = seg.replace(/\r\n?/g, "\n").split("\n");
    const blocks = [];
    for (const raw of lines) {
        const line = raw.replace(/^[\s\u3000]+|[\s\u3000]+$/g, "");
        if (!line) continue;
        blocks.push({ t: "p", h: esc(line) });
    }
    return blocks;
}

function decodeTxt(arrayBuffer) {
    const u8 = new Uint8Array(arrayBuffer);
    // BOM 识别
    if (u8.length >= 3 && u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf) {
        return new TextDecoder("utf-8").decode(u8.subarray(3));
    }
    if (u8.length >= 2 && u8[0] === 0xff && u8[1] === 0xfe) {
        return new TextDecoder("utf-16le").decode(u8.subarray(2));
    }
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(u8);
    } catch (e) {
        try { return new TextDecoder("gb18030").decode(u8); } catch (e2) { return new TextDecoder("utf-8").decode(u8); }
    }
}

/* ------------------------------------------------------------------ *
 * Markdown
 * ------------------------------------------------------------------ */

function mdInline(s) {
    let out = esc(s);
    out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, src) => /^(https?:|data:)/i.test(src) ? `<img src="${src}" alt="${alt}">` : "");
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1");
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/__([^_]+)__/g, "<b>$1</b>");
    out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>");
    out = out.replace(/~~([^~]+)~~/g, "<s>$1</s>");
    return out;
}

function mdToHtml(md) {
    const lines = String(md || "").replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    let para = [];
    const flushP = () => {
        if (!para.length) return;
        out.push(`<p>${para.map(mdInline).join("<br>")}</p>`);
        para = [];
    };
    let i = 0;
    // front matter
    if (lines[0] === "---") {
        let j = 1;
        while (j < lines.length && lines[j] !== "---" && lines[j] !== "...") j++;
        if (j < lines.length) i = j + 1;
    }
    while (i < lines.length) {
        const ln = lines[i];
        if (/^```/.test(ln)) {
            flushP();
            i++;
            const code = [];
            while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
            i++;
            out.push(`<pre>${esc(code.join("\n"))}</pre>`);
            continue;
        }
        if (/^\s*$/.test(ln)) { flushP(); i++; continue; }
        const h = /^(#{1,6})\s+(.*)$/.exec(ln);
        if (h) { flushP(); out.push(`<h${h[1].length}>${mdInline(h[2].trim())}</h${h[1].length}>`); i++; continue; }
        if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)) { flushP(); out.push("<hr>"); i++; continue; }
        if (/^\s*>/.test(ln)) {
            flushP();
            const q = [];
            while (i < lines.length && /^\s*>/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
            out.push(`<blockquote>${q.map((x) => `<p>${mdInline(x)}</p>`).join("")}</blockquote>`);
            continue;
        }
        const liRe = /^\s*(?:[-*+]|(\d+)[.、)])\s+(.*)$/;
        if (liRe.test(ln)) {
            flushP();
            const items = [];
            while (i < lines.length) {
                const m = liRe.exec(lines[i]);
                if (!m) break;
                items.push(mdInline(m[2]));
                i++;
            }
            out.push(`<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`);
            continue;
        }
        /* 管道表格：表头行 + 分隔行 + 若干数据行 */
        if (/^\s*\|.*\|\s*$/.test(ln) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1]) && lines[i + 1].indexOf("-") >= 0) {
            flushP();
            const splitRow = (row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());
            const head = splitRow(ln);
            i += 2;
            const rows = [];
            while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
            out.push(`<table><thead><tr>${head.map((c) => `<th>${mdInline(c)}</th>`).join("")}</tr></thead>${rows.length ? `<tbody>${rows.map((r) => `<tr>${head.map((_, k) => `<td>${mdInline(r[k] || "")}</td>`).join("")}</tr>`).join("")}</tbody>` : ""}</table>`);
            continue;
        }
        para.push(ln.trim());
        i++;
    }
    flushP();
    return out.join("\n");
}

function mdBlocks(md) {
    const doc = new DOMParser().parseFromString(`<body>${mdToHtml(md)}</body>`, "text/html");
    return extractBlocks(doc.body, () => "");
}

/* 从块里取纯文本（搜索 / 字数统计） */
function blocksText(blocks) {
    return blocks.map((b) => {
        if (b.t === "hr") return "";
        return stripTags(b.h).replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'");
    }).join("\n");
}

/* ===== 20-store.js ===== */
/* ================================================================== *
 * 存储：思源 API 封装 / 数据归一化 / 封面
 * ================================================================== */

async function apiPutFile(path, blob, name) {
    const fd = new FormData();
    fd.append("path", path);
    fd.append("isDir", "false");
    fd.append("file", blob, name || path.split("/").pop());
    const res = await fetch("/api/file/putFile", { method: "POST", body: fd });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok || (data && data.code && data.code !== 0)) {
        throw new Error((data && data.msg) || "写入文件失败");
    }
    return true;
}

async function apiRemoveFile(path) {
    const res = await fetch("/api/file/removeFile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path })
    });
    const result = await res.json().catch(() => null);
    if (result && result.code === 404) return;
    if (!res.ok || !result || result.code !== 0) {
        throw new Error((result && result.msg) || "文件删除失败");
    }
}

async function apiGetFileBlob(path) {
    const res = await fetch("/api/file/getFile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path })
    });
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (!res.ok) throw new Error("读取文件失败");
    if (ct.indexOf("application/json") >= 0) {
        const j = await res.json().catch(() => null);
        if (j && j.code !== 0) throw new Error(j.msg || "读取文件失败");
    }
    return await res.blob();
}

async function apiListNotebooks() {
    try {
        const r = await fetchSyncPost("/api/notebook/lsNotebooks", {});
        const list = (r && r.data && r.data.notebooks) || [];
        return list.filter((n) => !n.closed).map((n) => ({ id: n.id, name: n.name }));
    } catch (e) { return []; }
}

async function apiCreateDocWithMd(notebook, path, markdown) {
    const r = await fetchSyncPost("/api/filetree/createDocWithMd", { notebook, path, markdown });
    if (r && r.code === 0 && typeof r.data === "string" && r.data) return r.data;
    throw new Error((r && r.msg) || "创建思源笔记失败");
}

async function apiAppendBlock(parentID, markdown) {
    const r = await fetchSyncPost("/api/block/appendBlock", { dataType: "markdown", data: markdown, parentID });
    if (r && r.code === 0) return r.data;
    throw new Error((r && r.msg) || "追加思源笔记失败");
}

async function apiBlockExists(id) {
    if (!id) return false;
    let r;
    for (const delay of [0, 150, 500]) {
        if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
        r = await fetchSyncPost("/api/block/getBlockInfo", { id });
        if (!r || r.code !== 3) break;
    }
    if (r && (r.code === -1 || r.code === 404)) return false;
    if (!r || r.code !== 0) throw new Error((r && r.msg) || "无法检查已绑定的思源文档");
    return !!(r.data && r.data.rootID === id);
}

async function apiSearchSiyuanBlocks(query) {
    const q = String(query || "").trim();
    if (!q) return [];
    const r = await fetchSyncPost("/api/search/fullTextSearchBlock", {
        query: q,
        method: 0,
        types: { document: true, heading: true, paragraph: true, list: true, listItem: true, blockquote: true, table: true, codeBlock: true },
        paths: [],
        groupBy: 0,
        orderBy: 0,
        page: 1
    });
    if (!r || r.code !== 0 || !r.data || !Array.isArray(r.data.blocks)) return [];
    return r.data.blocks.slice(0, 18);
}

function buildSwrJumpUrl(bookId, ch, markId) {
    let url = "swc-reader://open?book=" + encodeURIComponent(String(bookId || "")) + "&ch=" + Math.max(0, parseInt(ch, 10) || 0);
    if (markId) url += "&mark=" + encodeURIComponent(String(markId));
    return url;
}

async function apiListDocPaths(notebook) {
    const safe = String(notebook || "").replace(/[^A-Za-z0-9_-]/g, "");
    if (!safe) return [];
    try {
        const r = await fetchSyncPost("/api/query/sql", {
            stmt: `SELECT DISTINCT hpath FROM blocks WHERE type = 'd' AND box = '${safe}' AND (LENGTH(hpath) - LENGTH(REPLACE(hpath, '/', ''))) <= 2 ORDER BY hpath ASC LIMIT 200`
        });
        if (r && r.code === 0 && Array.isArray(r.data)) {
            const seen = new Set();
            const out = [];
            r.data.forEach((row) => {
                const p = String((row && row.hpath) || "").trim();
                const parts = p.split("/").filter(Boolean);
                if (!parts.length || parts.length > 2) return;
                const norm = "/" + parts.join("/");
                if (!seen.has(norm)) {
                    seen.add(norm);
                    out.push(norm);
                }
            });
            return out;
        }
    } catch (e) { /* ignore */ }
    return [];
}

/* 读取书籍原文件：先走 /public 静态，失败再走内核接口 */
async function fetchBookBuffer(book) {
    const base = String(book.file || "").split("/").pop();
    if (!base) throw new Error("书籍文件不存在");
    try {
        const res = await fetch(PUBLIC_ROOT + "/books/" + encodeURIComponent(base));
        if (res.ok) {
            const ct = (res.headers.get("content-type") || "").toLowerCase();
            if (ct.indexOf("application/json") < 0 && ct.indexOf("text/html") < 0) return await res.arrayBuffer();
        }
    } catch (e) { /* fallthrough */ }
    const blob = await apiGetFileBlob(book.file);
    return await blob.arrayBuffer();
}

/* ---------------- 数据归一化 ---------------- */

function normalizeBooks(raw) {
    const src = (raw && Array.isArray(raw.books)) ? raw.books : [];
    const books = [];
    src.forEach((b) => {
        if (!b || !b.id || !b.file) return;
        const chapters = Array.isArray(b.chapters) ? b.chapters.filter((c) => c && typeof c === "object").map((c, i) => ({
            t: String(c.t || ("第 " + (i + 1) + " 节")).slice(0, 160),
            l: clamp(parseInt(c.l, 10) || 0, 0, 2),
            c: Number.isFinite(Number(c.c)) ? Number(c.c) : i,
            a: c.a ? String(c.a) : ""
        })) : [];
        const pr = (b.progress && typeof b.progress === "object") ? b.progress : {};
        const chapterCount = Math.max(1, parseInt(b.chapterCount, 10) || chapters.length || 1);
        const progressIndex = Math.max(0, parseInt(pr.c, 10) || 0);
        const book = {
            id: String(b.id),
            title: String(b.title || "未命名书籍").slice(0, 200),
            author: String(b.author || "").slice(0, 120),
            format: BOOK_FORMATS.includes(b.format) ? b.format : "txt",
            file: String(b.file),
            size: Number(b.size) || 0,
            cover: b.cover ? String(b.cover) : "",
            srcCover: nativeCoverPath(b),
            coverPalette: (b.coverPalette !== undefined && b.coverPalette !== null && b.coverPalette !== "" && Number.isInteger(Number(b.coverPalette)) && Number(b.coverPalette) >= 0 && Number(b.coverPalette) < COVER_PALETTES.length) ? Number(b.coverPalette) : -1,
            addedAt: Number(b.addedAt) || Date.now(),
            updatedAt: Number(b.updatedAt) || Number(b.addedAt) || Date.now(),
            lastReadAt: Number(b.lastReadAt) || 0,
            status: ["unread", "reading", "finished", "want"].includes(b.status) ? b.status : "unread",
            fav: !!b.fav,
            publisher: String(b.publisher || ""),
            lang: String(b.lang || ""),
            desc: String(b.desc || ""),
            category: String(b.category || "").trim().slice(0, 24),
            series: String(b.series || "").trim().slice(0, 60),
            rating: clamp(parseInt(b.rating, 10) || 0, 0, 5),
            review: String(b.review || "").slice(0, 4000),
            noteDocId: String(b.noteDocId || ""),
            syncedMarkIds: Array.isArray(b.syncedMarkIds) ? b.syncedMarkIds.map((x) => String(x)).filter(Boolean) : [],
            syncedMarkVersions: Object.fromEntries(Object.entries(b.syncedMarkVersions || {})
                .filter(([, version]) => Number.isFinite(version))),
            chapters,
            chapterCount,
            progress: {
                // PDF 页码在打开文件后按实际页数校验。
                c: b.format === "pdf" ? progressIndex : Math.min(progressIndex, chapterCount - 1),
                f: clamp(Number(pr.f) || 0, 0, 1),
                p: clamp(Number(pr.p) || 0, 0, 100)
            }
        };
        if (book.status === "reading" && book.progress.p >= 99.5) book.status = "finished";
        books.push(book);
    });
    const bindingCounts = new Map();
    books.forEach((book) => {
        if (book.noteDocId) bindingCounts.set(book.noteDocId, (bindingCounts.get(book.noteDocId) || 0) + 1);
    });
    books.forEach((book) => {
        if (bindingCounts.get(book.noteDocId) > 1) bindBookNotes(book, "", []);
    });
    return { books };
}

function normalizeMarks(raw) {
    const src = (raw && Array.isArray(raw.marks)) ? raw.marks : [];
    const marks = [];
    src.forEach((m) => {
        if (!m || !m.id || !m.bookId) return;
        marks.push({
            id: String(m.id),
            bookId: String(m.bookId),
            ch: Math.max(0, parseInt(m.ch, 10) || 0),
            sb: Math.max(0, parseInt(m.sb, 10) || 0),
            so: Math.max(0, parseInt(m.so, 10) || 0),
            eb: Math.max(0, parseInt(m.eb, 10) || 0),
            eo: Math.max(0, parseInt(m.eo, 10) || 0),
            text: String(m.text || "").slice(0, 2000),
            note: String(m.note || "").slice(0, 4000),
            color: HL_COLORS.some((c) => c.key === m.color) ? m.color : "yellow",
            pdfRects: Array.isArray(m.pdfRects) ? m.pdfRects.filter((r) => r && typeof r === "object").map((r) => ({
                x: clamp(Number(r.x) || 0, 0, 1),
                y: clamp(Number(r.y) || 0, 0, 1),
                w: clamp(Number(r.w) || 0, 0, 1),
                h: clamp(Number(r.h) || 0, 0, 1)
            })) : undefined,
            createdAt: Number(m.createdAt) || Date.now(),
            updatedAt: Number(m.updatedAt) || Number(m.createdAt) || Date.now()
        });
    });
    return { marks };
}

function normalizeBookmarks(raw) {
    const src = (raw && Array.isArray(raw.bookmarks)) ? raw.bookmarks : [];
    const bookmarks = [];
    src.forEach((b) => {
        if (!b || !b.id || !b.bookId) return;
        bookmarks.push({
            id: String(b.id),
            bookId: String(b.bookId),
            ch: Math.max(0, parseInt(b.ch, 10) || 0),
            f: clamp(Number(b.f) || 0, 0, 1),
            title: String(b.title || "").slice(0, 120),
            snippet: String(b.snippet || "").slice(0, 160),
            createdAt: Number(b.createdAt) || Date.now()
        });
    });
    return { bookmarks };
}

function normalizeStats(raw) {
    const src = (raw && typeof raw === "object") ? raw : {};
    const days = {};
    if (src.days && typeof src.days === "object") {
        Object.keys(src.days).forEach((k) => {
            if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
                const v = Number(src.days[k]);
                if (isFinite(v) && v > 0) days[k] = Math.round(v);
            }
        });
    }
    return { days, total: Math.max(0, Math.round(Number(src.total) || Object.values(days).reduce((a, b) => a + b, 0))) };
}

/* 本周（周一起）7 天；返回 [{key, label, sec, isToday}] */
function weekDays(stats) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const wd = (today.getDay() + 6) % 7; // 周一 = 0
    const out = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - wd + i);
        const key = fmtDateKey(d);
        out.push({
            key,
            label: WEEKDAY_CN[d.getDay()],
            sec: (stats && stats.days && stats.days[key]) || 0,
            isToday: key === fmtDateKey(today)
        });
    }
    return out;
}

/* ---------------- 封面 ---------------- */

function nativeCoverPath(book) {
    if (book.format !== "epub") return "";
    if (book.srcCover) return String(book.srcCover);
    const cover = String(book.cover || "");
    const prefix = COVER_DIR + "/" + book.id;
    if (!cover.startsWith(prefix)) return "";
    // 旧版自带封面是书籍 ID 或 ID_native，自定义封面另有时间戳。
    return /^(?:_native)?\.[a-z0-9]+$/i.test(cover.slice(prefix.length)) ? cover : "";
}

function coverUrl(book) {
    if (!book || !book.cover) return "";
    const base = String(book.cover).split("/").pop();
    const v = encodeURIComponent(String(book.updatedAt || book.addedAt || 0).slice(-6));
    return PUBLIC_ROOT + "/covers/" + encodeURIComponent(base) + "?v=" + v;
}

function generatedCoverHTML(book) {
    const idx = (book && Number.isInteger(book.coverPalette) && book.coverPalette >= 0 && book.coverPalette < COVER_PALETTES.length)
        ? book.coverPalette
        : (hashStr((book && book.title ? book.title : "") + "|" + (book && book.author ? book.author : "")) % COVER_PALETTES.length);
    const pal = COVER_PALETTES[idx];
    const fmt = BOOK_FORMAT_LABEL[book.format] || "BOOK";
    const paled = book && Number.isInteger(book.coverPalette) && book.coverPalette >= 0 && book.coverPalette < COVER_PALETTES.length;
    return `<span class="swr-cover${paled ? " swr-cover--paled" : ""}" style="--cov-a:${pal[0]};--cov-b:${pal[1]}">
        <span class="swr-cover__kicker"><span class="swr-cover__imprint">SWC · </span>${esc(fmt)}</span>
        <span class="swr-cover__title" title="${esc(book.title)}">${esc(book.title)}</span>
        <span class="swr-cover__author">${esc(book.author || "未知作者")}</span>
    </span>`;
}

function coverInnerHTML(book) {
    if (book && book.cover) {
        return `<img src="${esc(coverUrl(book))}" alt="${esc(book.title)}" loading="lazy" data-cov-id="${esc(book.id || "")}">`;
    }
    return generatedCoverHTML(book);
}

/* ===== 30-app.js ===== */
/* ================================================================== *
 * ReaderApp：书架仪表盘的控制器（视图切换 / 导入 / 笔记 / 设置 / 外观）
 * ================================================================== */

function splitMdChapters(md) {
    const text = String(md || "");
    const lines = text.split(/\r\n?|\n/);
    const hs = [];
    let inCode = false;
    lines.forEach((ln, i) => {
        if (/^```/.test(ln)) { inCode = !inCode; return; }
        if (inCode) return;
        const m = /^(#{1,2})\s+(.+?)\s*#*$/.exec(ln);
        if (m) hs.push({ level: m[1].length, title: m[2].trim(), line: i });
    });
    const useLevel = hs.some((h) => h.level === 1) ? 1 : (hs.length ? 2 : 0);
    // 只有一个一级标题（常是书名）且二级标题不少于两个时，按二级标题分章，书名并入第一节
    const h1s = hs.filter((h) => h.level === 1);
    const h2n = hs.filter((h) => h.level === 2).length;
    const byLevel2 = h1s.length === 1 && h2n >= 2;
    const picked = hs.filter((h) => h.level === (byLevel2 ? 2 : useLevel));
    if (!picked.length) return [{ title: "正文", start: 0, end: text.length }];
    const starts = [0];
    for (const newline of text.matchAll(/\r\n?|\n/g)) {
        starts.push(newline.index + newline[0].length);
    }
    const out = [];
    if (byLevel2) {
        out.push({ title: (h1s[0].title || "正文").slice(0, 60), start: 0, end: picked.length > 1 ? starts[picked[1].line] : text.length });
        picked.slice(1).forEach((h, k) => {
            out.push({
                title: h.title.slice(0, 60),
                start: starts[h.line],
                end: k + 2 < picked.length ? starts[picked[k + 2].line] : text.length
            });
        });
        return out;
    }
    if (picked[0].line > 0 && lines.slice(0, picked[0].line).join("\n").trim()) {
        out.push({ title: "题记", start: 0, end: starts[picked[0].line] });
    }
    picked.forEach((h, k) => {
        out.push({
            title: h.title.slice(0, 60),
            start: starts[h.line],
            end: k + 1 < picked.length ? starts[picked[k + 1].line] : text.length
        });
    });
    return out;
}

const booksBeingDeleted = new WeakSet();

class ReaderApp {
    constructor(plugin, el) {
        this.plugin = plugin;
        this.el = el;
        this.root = null;
        this.view = "shelf";
        this.q = "";
        this.readerView = null;
        this.parseCache = new Map();
        this._binds = [];
        this._tStats = null;
        this._tCfg = null;
        this._tBooks = null;
        this._tMarks = null;
        this._tBmk = null;
        this._dragDepth = 0;
        this._importing = false;
        this.batchMode = false;
        this.batchIds = new Set();
        this.activeSeries = "";
        this._xsearch = { token: 0, loading: false, q: "", results: [], scanned: 0, total: 0, pdfSkipped: 0 };
        this._tXSearch = null;
    }

    /* 数据直接读写插件上的对象，保持同一引用 */
    get config() { return this.plugin.config; }
    get books() { return this.plugin.books; }
    get marks() { return this.plugin.marks; }
    get bookmarks() { return this.plugin.bookmarks; }
    get stats() { return this.plugin.stats; }
    get notebooks() { return this.plugin.notebooks || []; }

    mount() {
        this.el.innerHTML = `<div class="swr-root" data-page="shelf" data-paper="${esc(this.config.paper)}"></div>`;
        this.root = this.el.querySelector(".swr-root");
        this.bind();
        this.render();
        this.loadNotebooks();
        const pending = window.__swcReaderPendingNote;
        if (pending && pending.markId && (Date.now() - (Number(pending.ts) || 0) < 8000)) {
            window.__swcReaderPendingNote = null;
            this.revealNote(pending.markId);
        }
    }

    destroy() {
        this._unbindAll();
        clearTimeout(this._tNoteFlash);
        clearTimeout(this._tXSearch);
        if (this.readerView) { this.readerView.destroy(); this.readerView = null; }
        // 阅读视图销毁时也会提交最新进度，先汇总再立即保存。
        if (this._tCfg !== null) this.saveConfig(0);
        if (this._tBooks !== null) this.saveBooksNow();
        if (this._tMarks !== null) this.saveMarksNow();
        if (this._tBmk !== null) this.saveBookmarksNow();
        clearTimeout(this._tStats);
        this._tStats = null;
        this.plugin.saveStatsNow();
        this.root = null;
    }

    bind() {
        const on = (target, type, fn, opts) => {
            target.addEventListener(type, fn, opts || false);
            this._binds.push([target, type, fn, opts || false]);
        };
        on(this.root, "click", (e) => this.onClick(e));
        on(this.root, "mouseover", (e) => {
            const t = e.target.closest && e.target.closest(".swr-book__title");
            if (!t) return;
            const span = t.querySelector("span");
            if (!span) return;
            const shift = t.clientWidth - span.scrollWidth;
            span.style.setProperty("--swr-shift", shift < 0 ? shift + "px" : "0px");
        });
        on(this.root, "input", (e) => this.onInput(e));
        on(this.root, "change", (e) => this.onChange(e));
        on(this.root, "contextmenu", (e) => this.onContextMenu(e));
        on(this.root, "keydown", (e) => this.onKeyDown(e));
        on(this.root, "dragenter", (e) => this.onDragEnter(e));
        on(this.root, "dragover", (e) => this.onDragOver(e));
        on(this.root, "dragleave", (e) => this.onDragLeave(e));
        on(this.root, "drop", (e) => this.onDrop(e));
        // 封面图加载失败（文件被清理/同步未到）时退回自动生成的封面
        on(this.root, "error", (e) => this.onImgError(e), true);
        // 外部跳转（如首页书房卡片点击某条想法）：切换到读书笔记并定位高亮
        on(window, "swc-reader:reveal-note", (e) => {
            const markId = e && e.detail && e.detail.markId;
            if (!markId || !this.root || !this.root.isConnected) return;
            window.__swcReaderPendingNote = null;
            this.revealNote(markId);
        });
    }

    onImgError(e) {
        const t = e.target;
        if (!t || t.tagName !== "IMG" || !t.dataset || !t.dataset.covId) return;
        const book = this.getBook(t.dataset.covId) || { title: t.alt || "未命名", format: "", author: "" };
        const holder = document.createElement("span");
        holder.innerHTML = generatedCoverHTML(book);
        const node = holder.firstElementChild;
        if (node) t.replaceWith(node);
    }

    _unbindAll() {
        (this._binds || []).forEach(([t, type, fn, opts]) => { try { t.removeEventListener(type, fn, opts); } catch (e) { /* ignore */ } });
        this._binds = [];
    }

    /* ---------------- 渲染 ---------------- */

    bodyHTML() {
        const q = String(this.q || "").trim();
        const sm = (this.config && this.config.ui && this.config.ui.searchMode) || "books";
        if (q && (sm === "notes" || sm === "text") && this.view !== "settings") {
            return crossSearchBodyHTML(this, sm, q);
        }
        if (this.view === "notes") return notesBodyHTML(this);
        if (this.view === "settings") return settingsBodyHTML(this);
        return shelfBodyHTML(this);
    }

    render(opts) {
        if (!this.root || this.readerView) return;
        const root = this.root;
        root.dataset.page = this.view;
        root.dataset.paper = this.config.paper;
        applyReaderVars(this.config);
        const glassAmbient = this.config.skin === "glass"
            ? `<div class="swr-glass-ambient" aria-hidden="true"><div class="swr-gb swr-gb--1"></div><div class="swr-gb swr-gb--2"></div><div class="swr-gb swr-gb--3"></div><div class="swr-gb swr-gb--4"></div><div class="swr-gb-plane"></div><div class="swr-gb-grain"></div></div><svg class="swr-glass-defs" aria-hidden="true" width="0" height="0" focusable="false"><defs><linearGradient id="swr-molten-rim-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop class="swr-mrim-s1" offset="0%"/><stop class="swr-mrim-s2" offset="28%"/><stop class="swr-mrim-s3" offset="56%"/><stop class="swr-mrim-s4" offset="82%"/><stop class="swr-mrim-s1" offset="100%"/></linearGradient><linearGradient id="swr-molten-glow-grad" x1="15%" y1="0%" x2="85%" y2="100%"><stop class="swr-mglow-s1" offset="0%"/><stop class="swr-mglow-s2" offset="50%"/><stop class="swr-mglow-s3" offset="100%"/></linearGradient></defs></svg>`
            : "";
        root.innerHTML = `${glassAmbient}<div class="swr-page">
            <div class="swr-canvas">
                ${topbarHTML(this)}
                <section class="swr-panel">
                    <div class="swr-panel__head" data-swr="head">${panelHeadHTML(this)}</div>
                    <div class="swr-body" data-swr="body">${this.bodyHTML()}</div>
                </section>
            </div>
        </div>`;
        this.syncNavDot(!!(opts && opts.animateNav));
        if (this.view === "settings") this.loadNotebooks();
    }

    /* 局部刷新（保留搜索框焦点） */
    renderBody() {
        if (!this.root || this.readerView) return;
        const head = this.root.querySelector('[data-swr="head"]');
        if (head) head.innerHTML = panelHeadHTML(this);
        const body = this.root.querySelector('[data-swr="body"]');
        if (body) body.innerHTML = this.bodyHTML();
        this.refreshNav(false);
    }

    /* 顶栏导航（筛选计数与选中态）：只换导航那一段，不碰搜索框，输入时焦点不丢 */
    refreshNav(animate) {
        if (!this.root || this.readerView) return;
        const nav = this.root.querySelector(".swr-navseg");
        if (nav) nav.outerHTML = navSegHTML(this);
        this.syncNavDot(!!animate);
    }

    /* 当前激活的顶栏索引：0..5 书架筛选，6 读书笔记，7 设置 */
    navIndex() {
        if (this.view === "notes") return FILTERS.length;
        if (this.view === "settings") return FILTERS.length + 1;
        const f = (this.config && this.config.ui && this.config.ui.filter) || "all";
        const idx = FILTERS.findIndex((it) => it.key === f);
        return idx >= 0 ? idx : 0;
    }

    /* 顶栏指示圆点弹性滑动 */
    syncNavDot(animate) {
        if (!this.root || this.readerView) return;
        const run = () => {
            if (!this.root || this.readerView) return;
            const nav = this.root.querySelector(".swr-navseg");
            const dot = nav && nav.querySelector(".swr-navseg__dot");
            const btn = nav && nav.querySelector(".swr-navseg__btn.is-on");
            if (!nav || !dot || !btn) return;
            const navRect = nav.getBoundingClientRect();
            if (navRect.width <= 0) return;
            const btnRect = btn.getBoundingClientRect();
            const targetX = Math.round((btnRect.left - navRect.left + btnRect.width / 2) * 10) / 10;
            const prevX = this._lastDotX;
            clearTimeout(this._tDotGlide);
            if (animate && typeof prevX === "number" && Math.abs(targetX - prevX) > 1) {
                dot.style.transition = "none";
                dot.style.transform = `translate3d(${prevX}px, 0, 0)`;
                dot.classList.add("is-ready");
                void dot.offsetWidth;
                dot.style.transition = "";
                dot.classList.add("is-gliding");
                dot.style.transform = `translate3d(${targetX}px, 0, 0)`;
                this._tDotGlide = setTimeout(() => { dot.classList.remove("is-gliding"); }, 150);
            } else {
                dot.style.transition = "none";
                dot.style.transform = `translate3d(${targetX}px, 0, 0)`;
                dot.classList.add("is-ready");
                void dot.offsetWidth;
                dot.style.transition = "";
            }
            this._lastDotX = targetX;
        };
        const nav = this.root.querySelector(".swr-navseg");
        if (nav && nav.getBoundingClientRect().width > 0) run();
        else requestAnimationFrame(run);
    }

    /* 页面切换方向性滑入动效 */
    animatePageSwitch(oldIdx) {
        const newIdx = this.navIndex();
        if (typeof oldIdx !== "number" || oldIdx === newIdx) return;
        const body = this.root && this.root.querySelector('[data-swr="body"]');
        if (!body) return;
        const cls = newIdx > oldIdx ? "swr-page-enter-r" : "swr-page-enter-l";
        body.classList.remove("swr-page-enter-r", "swr-page-enter-l");
        void body.offsetWidth;
        body.classList.add(cls);
        clearTimeout(this._tPageAnim);
        this._tPageAnim = setTimeout(() => {
            body.classList.remove("swr-page-enter-r", "swr-page-enter-l");
        }, 320);
    }

    refreshShelfBody() {
        if (!this.root) return;
        const head = this.root.querySelector('[data-swr="head"]');
        if (head) head.innerHTML = panelHeadHTML(this);
        const body = this.root.querySelector('[data-swr="body"]');
        if (body) body.innerHTML = this.bodyHTML();
    }

    refreshStatsUI() {
        if (!this.root || this.readerView) return;
        this.refreshNav();
    }

    /* ---------------- 持久化 ---------------- */

    saveConfig(delay) {
        clearTimeout(this._tCfg);
        const doSave = () => {
            this._tCfg = null;
            return this.plugin.saveConfigNow();
        };
        if (delay === 0) doSave();
        else this._tCfg = setTimeout(doSave, delay || 250);
    }
    saveBooks() {
        clearTimeout(this._tBooks);
        this._tBooks = setTimeout(() => { this.saveBooksNow(); }, 250);
    }
    saveBooksNow() {
        clearTimeout(this._tBooks);
        this._tBooks = null;
        return this.plugin.saveBooksNow();
    }
    saveMarks() {
        clearTimeout(this._tMarks);
        this._tMarks = setTimeout(() => { this.saveMarksNow(); }, 120);
    }
    saveMarksNow() {
        clearTimeout(this._tMarks);
        this._tMarks = null;
        return this.plugin.saveMarksNow();
    }
    saveBookmarks() {
        clearTimeout(this._tBmk);
        this._tBmk = setTimeout(() => { this.saveBookmarksNow(); }, 120);
    }
    saveBookmarksNow() {
        clearTimeout(this._tBmk);
        this._tBmk = null;
        return this.plugin.saveBookmarksNow();
    }
    saveStats() {
        clearTimeout(this._tStats);
        this._tStats = setTimeout(() => { this.plugin.saveStatsNow(); }, 600);
    }

    /* ---------------- 配置变更 ---------------- */

    updateConfig(patch, opts) {
        const prevGlass = this.config && this.config.skin === "glass";
        Object.assign(this.config, patch || {});
        this.plugin.config = normalizeConfig(this.config);
        applyThemeToDoc(this.config);
        applyReaderVars(this.config);
        if (this.root) this.root.dataset.paper = this.config.paper;
        this.saveConfig(0);
        if (opts && opts.rerender === false) return;
        if (this.readerView) this.readerView.onConfigChange();
        else if (prevGlass !== (this.config.skin === "glass")) this.render();
        else if (this.view === "settings" || this.view === "notes") this.renderBody();
        else { this.refreshShelfBody(); this.refreshNav(); }
    }

    setView(view, prevIdx) {
        if (view === this.view && !this.readerView) { return; }
        const fromReader = !!this.readerView;
        const oldIdx = typeof prevIdx === "number" ? prevIdx : this.navIndex();
        this.view = view;
        if (this.readerView) {
            // 从阅读页切到别的视图
            this.readerView.destroy();
            this.readerView = null;
        }
        const existingBody = !fromReader && this.root && this.root.querySelector('[data-swr="body"]');
        if (existingBody) {
            // 保留顶栏与外框 DOM，仅局部替换内容区，彻底消除整页重绘闪烁
            this.root.dataset.page = this.view;
            const head = this.root.querySelector('[data-swr="head"]');
            if (head) head.innerHTML = panelHeadHTML(this);
            existingBody.innerHTML = this.bodyHTML();
            existingBody.scrollTop = 0;
            this.refreshNav(true);
            this.animatePageSwitch(oldIdx);
            if (this.view === "settings") this.loadNotebooks();
        } else {
            this.render({ animateNav: !fromReader });
            const body = this.root && this.root.querySelector('[data-swr="body"]');
            if (body) body.scrollTop = 0;
            if (!fromReader) this.animatePageSwitch(oldIdx);
        }
    }

    revealNote(markId) {
        if (!this.root || !markId) return;
        const m = this.getMark(String(markId));
        if (!this.config.ui) this.config.ui = {};
        const curFilter = this.config.ui.noteFilter || "all";
        let filterChanged = false;
        if (m) {
            const hiddenByBook = curFilter !== "all" && curFilter !== "think" && curFilter !== m.bookId;
            const hiddenByThink = curFilter === "think" && !(m.note && m.note.trim());
            if (hiddenByBook || hiddenByThink) {
                this.config.ui.noteFilter = (m.note && m.note.trim()) ? "think" : "all";
                this.saveConfig();
                filterChanged = true;
            }
        } else if (curFilter !== "all") {
            this.config.ui.noteFilter = "all";
            this.saveConfig();
            filterChanged = true;
        }
        if (this.view !== "notes" || this.readerView) {
            this.setView("notes");
        } else if (filterChanged) {
            const head = this.root.querySelector('[data-swr="head"]');
            if (head) head.innerHTML = panelHeadHTML(this);
            const body = this.root.querySelector('[data-swr="body"]');
            if (body) body.innerHTML = this.bodyHTML();
        }
        const flash = () => {
            if (!this.root || this.view !== "notes") return;
            const el = Array.from(this.root.querySelectorAll(".swr-note[data-mark]"))
                .find((n) => n.dataset && String(n.dataset.mark) === String(markId));
            if (!el) return;
            try { el.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { el.scrollIntoView(); }
            el.classList.remove("is-flash");
            void el.offsetWidth;
            el.classList.add("is-flash");
            clearTimeout(this._tNoteFlash);
            this._tNoteFlash = setTimeout(() => { el.classList.remove("is-flash"); }, 2400);
        };
        requestAnimationFrame(() => requestAnimationFrame(flash));
    }

    getBook(id) {
        return this.books.find((b) => b.id === id) || null;
    }

    getMark(id) {
        return this.marks.find((m) => m.id === id) || null;
    }

    /* ---------------- 统计 ---------------- */

    addReadingSeconds(sec) {
        if (!(sec > 0)) return;
        const key = fmtDateKey(new Date());
        this.stats.days[key] = (this.stats.days[key] || 0) + sec;
        this.stats.total = (this.stats.total || 0) + sec;
        this.saveStats();
    }

    /* ---------------- 事件 ---------------- */

    onClick(e) {
        const t = e.target;
        if (!t || !t.closest) return;
        const ddEl = t.closest(".swr-dd[data-dd]");
        if (ddEl && this.root.contains(ddEl)) {
            e.preventDefault();
            e.stopPropagation();
            this.openDDFor(ddEl);
            return;
        }
        const el = t.closest("[data-act]");
        if (!el || !this.root.contains(el)) return;
        if (el.tagName === "A") e.preventDefault();
        const act = el.dataset.act;
        const cfg = this.config;

        switch (act) {
            case "page":
                e.preventDefault();
                this.setView(el.dataset.page || "shelf");
                break;
            case "filter": {
                const f = el.dataset.filter || "all";
                const oldIdx = this.navIndex();
                const hadSeries = !!this.activeSeries;
                this.activeSeries = "";
                if (this.view !== "shelf") {
                    this.updateConfig({ ui: Object.assign({}, cfg.ui, { filter: f }) }, { rerender: false });
                    this.setView("shelf", oldIdx);
                } else if ((cfg.ui.filter || "all") !== f || hadSeries) {
                    this.updateConfig({ ui: Object.assign({}, cfg.ui, { filter: f }) }, { rerender: false });
                    this.refreshShelfBody();
                    this.refreshNav(true);
                    if ((cfg.ui.filter || "all") !== f) this.animatePageSwitch(oldIdx);
                }
                break;
            }
            case "set-cat": {
                const cat = el.dataset.cat || "all";
                if ((cfg.ui.category || "all") !== cat) {
                    this.updateConfig({ ui: Object.assign({}, cfg.ui, { category: cat }) }, { rerender: false });
                    this.refreshShelfBody();
                }
                break;
            }
            case "add-cat": {
                this.addCategoryFlow();
                break;
            }
            case "import":
                this.pickFiles();
                break;
            case "appearance":
                openAppearance(this);
                break;
            case "open-book":
                if (this.batchMode) {
                    this.toggleBatchBook(el.dataset.id);
                } else {
                    this.openBook(el.dataset.id);
                }
                break;
            case "book-detail": {
                if (this.batchMode) {
                    this.toggleBatchBook(el.dataset.id);
                } else {
                    const b = this.getBook(el.dataset.id);
                    if (b) openBookDetailModal(this, b);
                }
                break;
            }
            case "book-menu": {
                e.stopPropagation();
                const b = this.getBook(el.dataset.id);
                if (b) openBookMenu(this, el, b);
                break;
            }
            case "reading-review":
                openReadingReviewModal(this);
                break;
            case "set-search-mode": {
                const mode = el.dataset.mode || "books";
                if ((cfg.ui.searchMode || "books") !== mode) {
                    this.updateConfig({ ui: Object.assign({}, cfg.ui, { searchMode: mode }) }, { rerender: false });
                    this.refreshSearchUI();
                    if (mode === "text" && String(this.q || "").trim()) {
                        this.scheduleCrossBookTextSearch();
                    }
                    this.refreshShelfBody();
                }
                break;
            }
            case "xsearch-open": {
                const bid = el.dataset.book;
                const ch = parseInt(el.dataset.ch, 10) || 0;
                const needle = el.dataset.needle || "";
                if (bid) this.openBook(bid, { ch, find: needle || null });
                break;
            }
            case "toggle-series": {
                const next = !(cfg.ui && cfg.ui.groupSeries);
                this.activeSeries = "";
                this.updateConfig({ ui: Object.assign({}, cfg.ui, { groupSeries: next }) }, { rerender: false });
                this.refreshShelfBody();
                break;
            }
            case "open-series": {
                const sname = el.dataset.series || "";
                if (sname) {
                    this.activeSeries = sname;
                    this.refreshShelfBody();
                }
                break;
            }
            case "exit-series": {
                this.activeSeries = "";
                this.refreshShelfBody();
                break;
            }
            case "toggle-batch": {
                this.batchMode = !this.batchMode;
                if (!this.batchMode) this.batchIds.clear();
                this.refreshShelfBody();
                break;
            }
            case "batch-toggle": {
                e.stopPropagation();
                this.toggleBatchBook(el.dataset.id);
                break;
            }
            case "batch-all": {
                const vis = this.visibleShelfBooks();
                const allSel = vis.length > 0 && vis.every((b) => this.batchIds.has(b.id));
                if (allSel) vis.forEach((b) => this.batchIds.delete(b.id));
                else vis.forEach((b) => this.batchIds.add(b.id));
                this.refreshShelfBody();
                break;
            }
            case "batch-cat":
                this.openBatchCatMenu(el);
                break;
            case "batch-series":
                this.openBatchSeriesMenu(el);
                break;
            case "batch-status":
                this.openBatchStatusMenu(el);
                break;
            case "batch-del":
                this.batchDeleteBooks();
                break;
            case "export-notes":
                exportNotesFlow(this, { scope: el.dataset.scope || "all", bookId: el.dataset.id || "" });
                break;
            case "note-filter": {
                this.updateConfig({ ui: Object.assign({}, cfg.ui, { noteFilter: el.dataset.filter || "all" }) });
                break;
            }
            case "note-jump":
                this.jumpToMark(el.dataset.m);
                break;
            case "note-del":
                this.deleteMarkFlow(el.dataset.m);
                break;
            case "set-mode":
                this.updateConfig({ themeMode: el.dataset.mode || "light" });
                break;
            case "set-skin":
                this.pickSkin(el.dataset.skin);
                break;
            case "set-style":
                this.pickStyle(el.dataset.style);
                break;
            case "skin-add":
                this.addSkinFlow();
                break;
            case "skin-rename":
                this.renameSkinFlow(el.dataset.skin);
                break;
            case "skin-del":
                this.deleteSkinFlow(el.dataset.skin);
                break;
            case "set-font":
                this.updateConfig({ font: el.dataset.font });
                break;
            case "set-line":
                this.updateConfig({ lineHeight: Number(el.dataset.line) || 1.9 });
                break;
            case "set-width":
                this.updateConfig({ pageWidth: Number(el.dataset.width) || 720 });
                break;
            case "set-paper":
                this.updateConfig({ paper: el.dataset.paper || "follow" });
                break;
            case "set-divider":
                this.updateConfig({ divider: el.dataset.divider || "glass" });
                break;
            case "set-barstyle":
                this.updateConfig({ barStyle: el.dataset.barstyle || "mist" });
                break;
            case "toggle-indent":
                this.updateConfig({ indent: !cfg.indent });
                break;
            case "toggle-justify":
                this.updateConfig({ justify: !cfg.justify });
                break;
            case "font-dec":
                this.updateConfig({ fontSize: clamp(cfg.fontSize - 1, 13, 30) });
                break;
            case "font-inc":
                this.updateConfig({ fontSize: clamp(cfg.fontSize + 1, 13, 30) });
                break;
            case "goal-dec":
                this.updateConfig({ dailyGoal: clamp(cfg.dailyGoal - 5, 5, 480) });
                break;
            case "goal-inc":
                this.updateConfig({ dailyGoal: clamp(cfg.dailyGoal + 5, 5, 480) });
                break;
            case "reset-reader":
                this.updateConfig({ font: "song", fontSize: 18, lineHeight: 1.9, pageWidth: 720, indent: true, justify: true, paper: "follow" });
                break;
            default:
                break;
        }
    }

    async openDDFor(el) {
        const kind = el.dataset.dd;
        const cfg = this.config;
        if (kind === "sort") {
            openDD(el, SORT_OPTS.map((s) => ({ value: s.key, label: s.name })), cfg.sort, (val) => {
                this.updateConfig({ sort: val });
            }, { small: false });
        } else if (kind === "notebook") {
            const nb = this.notebooks;
            const opts = [{ value: "", label: "每次导出时询问" }].concat(nb.map((n) => ({ value: n.id, label: n.name })));
            openDD(el, opts, cfg.noteNotebook || "", (val) => {
                this._nbPaths = null;
                this.updateConfig({ noteNotebook: val });
            });
        } else if (kind === "notepath") {
            if (!cfg.noteNotebook) {
                swrToast("请先在上方选择笔记本", "error", 1800);
                return;
            }
            const paths = await this.loadNotePaths(cfg.noteNotebook);
            const opts = [{ value: "", label: "笔记本根目录（/）" }].concat(paths.map((p) => ({ value: p, label: p })));
            openDD(el, opts, cfg.notePath || "", (val) => {
                this.updateConfig({ notePath: normalizeNotePath(val) });
            });
        }
    }

    onInput(e) {
        const t = e.target;
        if (t && t.dataset && t.dataset.input === "search") {
            this.q = t.value;
            const sm = (this.config && this.config.ui && this.config.ui.searchMode) || "books";
            if (sm === "text") {
                this.scheduleCrossBookTextSearch();
                this.refreshShelfBody();
            } else if (this.view === "shelf" || this.view === "notes") {
                this.refreshShelfBody();
            }
        }
    }

    onChange(e) {
        const t = e.target;
        if (t && t.dataset && t.dataset.swrFile !== undefined) {
            const files = Array.from(t.files || []);
            t.value = "";
            this.importFiles(files);
        } else if (t && t.dataset && t.dataset.input === "notepath") {
            const norm = normalizeNotePath(t.value);
            t.value = norm;
            this.updateConfig({ notePath: norm });
        }
    }

    onContextMenu(e) {
        const catBtn = e.target.closest && e.target.closest('.swr-catpill[data-cat]');
        if (catBtn && catBtn.dataset.cat && catBtn.dataset.cat !== "all" && catBtn.dataset.cat !== "__none__") {
            e.preventDefault();
            const catName = catBtn.dataset.cat;
            openMenu({ left: e.clientX, bottom: e.clientY, right: e.clientX, top: e.clientY }, [
                { label: "重命名分类", icon: "edit", onPick: () => this.renameCategoryFlow(catName) },
                { label: "删除分类", icon: "trash", danger: true, onPick: () => this.deleteCategoryFlow(catName) }
            ]);
            return;
        }
        const card = e.target.closest && e.target.closest(".swr-book");
        if (!card) return;
        e.preventDefault();
        const b = this.getBook(card.dataset.book);
        if (b) openBookMenu(this, { getBoundingClientRect: () => ({ left: e.clientX, bottom: e.clientY, right: e.clientX, top: e.clientY }) }, b);
    }

    onKeyDown(e) {
        if (e.key === "Escape") {
            const dd = this.root && this.root.querySelector(".swr-dd.is-open");
            if (dd) { dd.focus(); return; }
            if (this.batchMode) {
                this.batchMode = false;
                this.batchIds.clear();
                this.refreshShelfBody();
                return;
            }
        }
        if ((e.key === "Enter" || e.key === " ") && e.target && e.target.closest && e.target.closest('.swr-stage__meta--btn')) {
            e.preventDefault();
            openReadingReviewModal(this);
        }
    }

    onDragEnter(e) {
        if (!e.dataTransfer || Array.from(e.dataTransfer.types || []).indexOf("Files") < 0) return;
        if (this.readerView) return;
        this._dragDepth++;
        this.showDropMask(true);
    }
    onDragOver(e) {
        if (!e.dataTransfer || Array.from(e.dataTransfer.types || []).indexOf("Files") < 0) return;
        if (this.readerView) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
    }
    onDragLeave(e) {
        if (this.readerView) return;
        this._dragDepth = Math.max(0, this._dragDepth - 1);
        if (!this._dragDepth) this.showDropMask(false);
    }
    onDrop(e) {
        if (!e.dataTransfer) return;
        e.preventDefault();
        this._dragDepth = 0;
        this.showDropMask(false);
        if (this.readerView) return;
        const files = Array.from(e.dataTransfer.files || []);
        if (files.length) this.importFiles(files);
    }
    showDropMask(on) {
        if (!this.root) return;
        let mask = this.root.querySelector(".swr-dropmask");
        if (on) {
            if (!mask) {
                mask = document.createElement("div");
                mask.className = "swr-dropmask";
                mask.innerHTML = `${ico("upload")}<span>松开即可导入到书房</span>`;
                this.root.appendChild(mask);
            }
        } else if (mask) {
            mask.remove();
        }
    }

    pickFiles() {
        if (!this.root) return;
        let inp = this.root.querySelector('input[data-swr-file]');
        if (!inp) {
            inp = document.createElement("input");
            inp.type = "file";
            inp.multiple = true;
            inp.accept = ".epub,.txt,.md,.markdown,.pdf";
            inp.dataset.swrFile = "1";
            inp.style.display = "none";
            this.root.appendChild(inp);
        }
        inp.value = "";
        inp.click();
    }

    /* ---------------- 导入 ---------------- */

    async importFiles(fileList) {
        const files = Array.from(fileList || []);
        if (!files.length) return;
        if (this._importing) { swrToast("正在导入中，请稍候…", "info"); return; }
        this._importing = true;
        let ok = 0;
        const errs = [];
        swrToast(`正在导入 ${files.length} 本书…`, "info", 1800);
        for (const f of files) {
            try {
                await this.importOne(f);
                ok++;
            } catch (e) {
                errs.push(`${f.name}：${(e && e.message) || e}`);
            }
        }
        this._importing = false;
        if (ok) {
            await this.saveBooksNow();
            this.view = "shelf";
            this.render();
            swrToast(errs.length ? `已导入 ${ok} 本，${errs.length} 本失败：${errs[0]}` : `已导入 ${ok} 本书`, errs.length ? "error" : "ok", errs.length ? 4200 : 2200);
        } else {
            swrToast("导入失败：" + (errs[0] || "没有读取到文件"), "error", 4200);
        }
    }

    async importOne(file) {
        const rawName = String(file.name || "未命名");
        const ext = (rawName.split(".").pop() || "").toLowerCase();
        const fmt = ext === "markdown" ? "md" : ext;
        if (!BOOK_FORMATS.includes(fmt)) {
            throw new Error(`暂不支持 .${ext || "未知"} 格式（支持 EPUB / TXT / Markdown / PDF）`);
        }
        if (!file.size) throw new Error("文件是空的");
        const buf = await file.arrayBuffer();
        const id = uid("b");
        const baseTitle = rawName.replace(/\.[^.]+$/, "") || "未命名书籍";

        let meta = {
            title: baseTitle, author: "", publisher: "", lang: "", desc: "",
            chapters: [], chapterCount: 1, cover: "", coverExt: ""
        };
        let cacheObj = null;

        if (fmt === "epub") {
            const ep = await parseEpub(buf);
            meta.title = ep.title || baseTitle;
            meta.author = ep.author || "";
            meta.publisher = ep.publisher || "";
            meta.lang = ep.language || "";
            meta.desc = ep.description || "";
            meta.chapters = (ep.toc && ep.toc.length ? ep.toc : ep.chapters.map((c, i) => ({ t: c.title, l: 0, c: i, a: "" }))).map((t) => ({ t: t.t, l: t.l, c: t.c, a: t.a || "" }));
            meta.chapterCount = ep.chapters.length;
            if (ep.cover && ep.cover.length) {
                const cext = ep.coverExt || "jpg";
                const cpath = COVER_DIR + "/" + id + "." + cext;
                await apiPutFile(cpath, new Blob([ep.cover], { type: mimeByPath("x." + cext) }), id + "." + cext);
                meta.cover = cpath;
                meta.coverExt = cext;
                meta.srcCover = cpath; /* 原生封面：清除/换色时永不删除，可随时恢复 */
            }
            cacheObj = { epub: ep };
        } else if (fmt === "txt") {
            const text = decodeTxt(buf);
            if (!text || !text.trim()) throw new Error("文件内容为空");
            const chs = splitTxtChapters(text);
            meta.chapters = chs.map((c, i) => ({ t: c.t, l: 0, c: i, a: "" }));
            meta.chapterCount = chs.length;
            cacheObj = { text };
        } else if (fmt === "md") {
            const text = decodeTxt(buf);
            if (!text || !text.trim()) throw new Error("文件内容为空");
            const chs = splitMdChapters(text);
            meta.chapters = chs.map((c, i) => ({ t: c.title, l: 0, c: i, a: "" }));
            meta.chapterCount = chs.length;
            // 用一级标题当书名更自然
            const h1 = /^#\s+(.+)$/m.exec(text);
            if (h1 && h1[1].trim()) meta.title = h1[1].trim().slice(0, 80);
            cacheObj = { text };
        }

        const fileName = id + "." + fmt;
        const filePath = BOOK_DIR + "/" + fileName;
        await apiPutFile(filePath, new Blob([buf], { type: file.type || mimeByPath(fileName) }), rawName);

        const now = Date.now();
        const book = {
            id,
            title: String(meta.title || baseTitle).slice(0, 200),
            author: String(meta.author || "").slice(0, 120),
            format: fmt,
            file: filePath,
            size: file.size,
            cover: meta.cover || "",
            srcCover: meta.srcCover || "",
            addedAt: now,
            updatedAt: now,
            lastReadAt: 0,
            status: "unread",
            fav: false,
            publisher: meta.publisher || "",
            lang: meta.lang || "",
            desc: meta.desc || "",
            category: "",
            series: "",
            rating: 0,
            review: "",
            noteDocId: "",
            syncedMarkIds: [],
            chapters: meta.chapters,
            chapterCount: Math.max(1, meta.chapterCount || 1),
            progress: { c: 0, f: 0, p: 0 }
        };
        this.books.push(book);
        if (cacheObj) this.parseCache.set(id, cacheObj);
        return book;
    }

    /* ---------------- 打开 / 关闭阅读 ---------------- */

    async openBook(id, opts) {
        const book = this.getBook(id);
        if (!book) return;
        if (this.readerView) {
            this.readerView.destroy();
            this.readerView = null;
        }
        this.readerView = new ReaderView(this, book);
        try {
            await this.readerView.open(opts || {});
        } catch (e) {
            swrToast("打开失败：" + ((e && e.message) || e), "error");
            try { this.readerView.destroy(); } catch (e2) { /* ignore */ }
            this.readerView = null;
            this.render();
        }
    }

    closeReader() {
        if (this.readerView) {
            this.readerView.destroy();
            this.readerView = null;
        }
        this.render();
    }

    /* ---------------- 书籍操作 ---------------- */

    bookStatusOps(book) {
        const cur = book.status;
        return ["reading", "want", "finished", "unread"].filter((s) => s !== cur).map((s) => ({ value: s, label: "标为" + STATUS_LABEL[s] }));
    }

    setStatus(book, status) {
        if (!book || !STATUS_LABEL[status]) return;
        book.status = status;
        book.updatedAt = Date.now();
        this.saveBooksNow();
        this.renderBody();
        swrToast(`《${book.title}》已标为「${STATUS_LABEL[status]}」`);
    }

    toggleFav(book) {
        if (!book) return;
        book.fav = !book.fav;
        book.updatedAt = Date.now();
        this.saveBooksNow();
        this.renderBody();
        swrToast(book.fav ? "已收藏" : "已取消收藏");
    }

    async updateBookMeta(book, patch) {
        if (!book || !patch) return;
        const oldCover = book.cover || "";
        const nativeCover = nativeCoverPath(book);
        if (nativeCover) book.srcCover = nativeCover;
        if (patch.coverAction === "set" && patch.coverBlob) {
            const ext = patch.coverExt || "jpg";
            const fileName = book.id + "_" + Date.now().toString(36) + "." + ext;
            const newPath = COVER_DIR + "/" + fileName;
            await apiPutFile(newPath, patch.coverBlob, fileName);
            book.cover = newPath;
            if (oldCover && oldCover !== newPath && oldCover !== nativeCover) {
                try { await apiRemoveFile(oldCover); } catch (e) { /* ignore */ }
            }
        } else if (patch.coverAction === "clear") {
            /* 恢复默认 = 回到原生封面（EPUB 自带）；文件不在时重新从 EPUB 提取一次；原生文件永不删除 */
            let native = nativeCover;
            if (native) {
                try { await apiGetFileBlob(native); } catch (e) { native = ""; }
            }
            if (!native && book.format === "epub" && book.file) {
                const cached = this.parseCache.get(book.id);
                const ep = (cached && cached.epub) || await parseEpub(await fetchBookBuffer(book));
                if (ep.cover && ep.cover.length) {
                    const cext = ep.coverExt || "jpg";
                    const cpath = COVER_DIR + "/" + book.id + "_native." + cext;
                    await apiPutFile(cpath, new Blob([ep.cover], { type: mimeByPath("x." + cext) }), book.id + "_native." + cext);
                    native = cpath;
                }
            }
            book.srcCover = native;
            book.cover = native;
            if (oldCover && oldCover !== native) {
                try { await apiRemoveFile(oldCover); } catch (e) { /* ignore */ }
            }
        } else if (patch.coverAction === "generate") {
            /* 选默认封面色：使用自动生成封面；只清除自定义封面，原生文件保留 */
            book.cover = "";
            if (oldCover && oldCover !== nativeCover) {
                try { await apiRemoveFile(oldCover); } catch (e) { /* ignore */ }
            }
        }
        if (typeof patch.title === "string") {
            const t = patch.title.trim().slice(0, 200);
            if (t) book.title = t;
        }
        if (typeof patch.author === "string") book.author = patch.author.trim().slice(0, 120);
        if (typeof patch.publisher === "string") book.publisher = patch.publisher.trim().slice(0, 120);
        if (typeof patch.desc === "string") book.desc = patch.desc.trim().slice(0, 600);
        if (typeof patch.series === "string") book.series = patch.series.trim().slice(0, 60);
        if (typeof patch.rating === "number" && Number.isFinite(patch.rating)) {
            book.rating = clamp(Math.round(patch.rating), 0, 5);
        }
        if (typeof patch.review === "string") book.review = patch.review.trim().slice(0, 4000);
        if (typeof patch.category === "string") {
            const cat = patch.category.trim().slice(0, 24);
            book.category = (cat === "all" || cat === "__none__") ? "" : cat;
            if (book.category && !(this.config.categories || []).includes(book.category)) {
                this.updateConfig({ categories: (this.config.categories || []).concat([book.category]) }, { rerender: false });
            }
        }
        if (patch.status && STATUS_LABEL[patch.status]) book.status = patch.status;
        if (typeof patch.fav === "boolean") book.fav = patch.fav;
        if (Number.isInteger(patch.coverPalette)) {
            book.coverPalette = (patch.coverPalette >= 0 && patch.coverPalette < COVER_PALETTES.length) ? patch.coverPalette : -1;
        }
        book.updatedAt = Date.now();
        await this.saveBooksNow();
        if (this.readerView && this.readerView.book && this.readerView.book.id === book.id) {
            const titleEl = this.readerView.el && this.readerView.el.querySelector(".swr-rhead__title");
            if (titleEl) titleEl.textContent = book.title;
        }
        this.renderBody();
        if (!patch.silent) swrToast(`已保存《${book.title}》`);
    }

    /* ---------------- 批量管理与跨书搜索 ---------------- */

    refreshSearchUI() {
        if (!this.root) return;
        const sm = (this.config && this.config.ui && this.config.ui.searchMode) || "books";
        const ph = sm === "notes" ? "搜索划线与想法…" : (sm === "text" ? "全书正文检索…" : "搜索书名、作者、合集…");
        const inp = this.root.querySelector('input[data-input="search"]');
        if (inp) inp.placeholder = ph;
        this.root.querySelectorAll('[data-act="set-search-mode"]').forEach((btn) => {
            const on = btn.dataset.mode === sm;
            btn.classList.toggle("is-on", on);
            btn.setAttribute("aria-pressed", on ? "true" : "false");
        });
    }

    visibleShelfBooks() {
        let list = booksFiltered(this);
        if (this.activeSeries) list = list.filter((b) => b.series === this.activeSeries);
        return list;
    }

    toggleBatchBook(id) {
        if (!id) return;
        if (this.batchIds.has(id)) this.batchIds.delete(id);
        else this.batchIds.add(id);
        this.refreshShelfBody();
    }

    selectedBatchBooks() {
        return this.books.filter((b) => this.batchIds.has(b.id));
    }

    openBatchCatMenu(anchorEl) {
        const picked = this.selectedBatchBooks();
        if (!picked.length) { swrToast("请先勾选书籍", "error"); return; }
        const cats = allCategories(this);
        const applyCat = async (cat) => {
            picked.forEach((b) => { b.category = cat; b.updatedAt = Date.now(); });
            if (cat && !(this.config.categories || []).includes(cat)) {
                this.updateConfig({ categories: (this.config.categories || []).concat([cat]) }, { rerender: false });
            }
            await this.saveBooksNow();
            this.renderBody();
            swrToast(cat ? `已将 ${picked.length} 本书归入「${cat}」` : `已清除 ${picked.length} 本书的分类`);
        };
        const items = cats.map((c) => ({ label: c, icon: "folder", onPick: () => applyCat(c) }));
        items.push({ sep: true });
        items.push({
            label: "新建分类并归入…", icon: "plus", onPick: async () => {
                const name = await swrPrompt({ title: "新建分类", placeholder: "输入分类名称（最多 24 字）", confirmText: "确定" });
                const clean = String(name || "").trim().slice(0, 24);
                if (clean && clean !== "all" && clean !== "__none__") await applyCat(clean);
            }
        });
        items.push({ label: "清除分类", icon: "close", onPick: () => applyCat("") });
        openMenu(anchorEl.getBoundingClientRect(), items);
    }

    openBatchSeriesMenu(anchorEl) {
        const picked = this.selectedBatchBooks();
        if (!picked.length) { swrToast("请先勾选书籍", "error"); return; }
        const seriesList = allSeries(this);
        const applySeries = async (s) => {
            picked.forEach((b) => { b.series = s; b.updatedAt = Date.now(); });
            await this.saveBooksNow();
            this.renderBody();
            swrToast(s ? `已将 ${picked.length} 本书加入合集「${s}」` : `已将 ${picked.length} 本书移出合集`);
        };
        const items = seriesList.map((s) => ({ label: s, icon: "shelf", onPick: () => applySeries(s) }));
        if (items.length) items.push({ sep: true });
        items.push({
            label: "新建系列 / 合集…", icon: "plus", onPick: async () => {
                const name = await swrPrompt({ title: "新建系列 / 合集", placeholder: "例如：三体三部曲、心理学经典", confirmText: "确定" });
                const clean = String(name || "").trim().slice(0, 60);
                if (clean) await applySeries(clean);
            }
        });
        items.push({ label: "移出合集", icon: "close", onPick: () => applySeries("") });
        openMenu(anchorEl.getBoundingClientRect(), items);
    }

    openBatchStatusMenu(anchorEl) {
        const picked = this.selectedBatchBooks();
        if (!picked.length) { swrToast("请先勾选书籍", "error"); return; }
        const items = ["reading", "want", "finished", "unread"].map((st) => ({
            label: "标为" + STATUS_LABEL[st],
            icon: st === "finished" ? "check" : (st === "reading" ? "bookOpen" : (st === "want" ? "bookmark" : "shelf")),
            onPick: async () => {
                picked.forEach((b) => {
                    b.status = st;
                    if (st === "finished") b.progress.p = 100;
                    b.updatedAt = Date.now();
                });
                await this.saveBooksNow();
                this.renderBody();
                swrToast(`已将 ${picked.length} 本书标为「${STATUS_LABEL[st]}」`);
            }
        }));
        openMenu(anchorEl.getBoundingClientRect(), items);
    }

    async batchDeleteBooks() {
        const picked = this.selectedBatchBooks();
        if (!picked.length) { swrToast("请先勾选书籍", "error"); return; }
        const ok = await confirmDialog(this, {
            title: `删除选中的 ${picked.length} 本书？`,
            message: "书架记录、对应原文件、划线笔记和书签都会一起移除，此操作无法撤销。",
            okText: "确认删除",
            danger: true
        });
        if (!ok) return;
        const { removed, failed } = await this.removeBooks(picked);
        for (const id of removed) this.batchIds.delete(id);
        if (!this.batchIds.size) this.batchMode = false;
        this.renderBody();
        if (failed.length) {
            swrToast(`已删除 ${removed.size} 本，${failed.length} 本未删除：${failed[0]}`, "error", 4200);
        } else if (removed.size) {
            swrToast(`已删除 ${removed.size} 本书`);
        }
    }

    scheduleCrossBookTextSearch() {
        clearTimeout(this._tXSearch);
        const q = String(this.q || "").trim();
        if (!q) {
            this._xsearch = { token: ++this._xsearch.token, loading: false, q: "", results: [], scanned: 0, total: 0, pdfSkipped: 0 };
            return;
        }
        const tok = ++this._xsearch.token;
        this._xsearch = { token: tok, loading: true, q, results: [], scanned: 0, total: this.books.length, pdfSkipped: 0 };
        this._tXSearch = setTimeout(() => { this.runCrossBookTextSearch(q, tok); }, 260);
    }

    async runCrossBookTextSearch(q, tok) {
        const needle = q.toLowerCase();
        const searchable = this.books.filter((b) => b.format === "epub" || b.format === "txt" || b.format === "md");
        const pdfSkipped = this.books.filter((b) => b.format === "pdf").length;
        this._xsearch = { token: tok, loading: true, q, results: [], scanned: 0, total: searchable.length, pdfSkipped };
        this.refreshShelfBody();
        const results = [];
        for (let bi = 0; bi < searchable.length; bi++) {
            if (this._xsearch.token !== tok) return;
            const b = searchable[bi];
            try {
                const hits = await searchInsideOneBook(this, b, needle, 4);
                if (this._xsearch.token !== tok) return;
                for (const h of hits) results.push(h);
            } catch (e) { /* skip unreadable book */ }
            this._xsearch.scanned = bi + 1;
            this._xsearch.results = results.slice(0, 60);
            if (this._xsearch.token === tok) this.refreshShelfBody();
            if (results.length >= 60) break;
        }
        if (this._xsearch.token === tok) {
            this._xsearch.loading = false;
            this.refreshShelfBody();
        }
    }

    async addCategoryFlow() {
        const res = await promptDialog(this, {
            title: "新建书籍分类",
            message: "输入分类名称（如：文学、技术、社科、工具书）。右键点击分类胶囊可重命名或删除。",
            namePlaceholder: "例如：文学",
            okText: "添加"
        });
        if (!res || !res.name) return;
        const name = String(res.name).trim().slice(0, 24);
        if (!name || name === "all" || name === "__none__") return;
        const cur = allCategories(this);
        if (cur.includes(name)) {
            this.updateConfig({ ui: Object.assign({}, this.config.ui, { category: name }) }, { rerender: false });
            this.refreshShelfBody();
            swrToast(`已切换到「${name}」`);
            return;
        }
        const nextCats = (this.config.categories || []).concat([name]);
        this.updateConfig({
            categories: nextCats,
            ui: Object.assign({}, this.config.ui, { category: name })
        }, { rerender: false });
        this.refreshShelfBody();
        swrToast(`已新建分类「${name}」`);
    }

    async renameCategoryFlow(oldName) {
        if (!oldName) return;
        const res = await promptDialog(this, {
            title: "重命名分类",
            message: `修改分类「${oldName}」的名称，该分类下的书籍会自动同步更新。`,
            defaultValue: oldName,
            namePlaceholder: "新的分类名称",
            okText: "确定"
        });
        if (!res || !res.name) return;
        const next = String(res.name).trim().slice(0, 24);
        if (!next || next === oldName || next === "all" || next === "__none__") return;
        let changed = false;
        this.books.forEach((b) => {
            if (b.category === oldName) { b.category = next; b.updatedAt = Date.now(); changed = true; }
        });
        const list = allCategories(this).map((c) => (c === oldName ? next : c));
        const dedup = Array.from(new Set(list));
        const nextUi = Object.assign({}, this.config.ui);
        if (nextUi.category === oldName) nextUi.category = next;
        if (changed) await this.saveBooksNow();
        this.updateConfig({ categories: dedup, ui: nextUi }, { rerender: false });
        this.refreshShelfBody();
        swrToast(`已将「${oldName}」重命名为「${next}」`);
    }

    async deleteCategoryFlow(catName) {
        if (!catName) return;
        const count = this.books.filter((b) => b.category === catName).length;
        const sure = await confirmDialog(this, {
            title: `删除分类「${catName}」？`,
            message: count > 0
                ? `该分类下的 ${count} 本书不会被删除，只会移回「未分类」。`
                : "仅删除这个空分类标签，不会影响书籍文件。",
            okText: "删除",
            danger: true
        });
        if (!sure) return;
        let changed = false;
        this.books.forEach((b) => {
            if (b.category === catName) { b.category = ""; b.updatedAt = Date.now(); changed = true; }
        });
        const nextCats = (this.config.categories || []).filter((c) => c !== catName);
        const nextUi = Object.assign({}, this.config.ui);
        if (nextUi.category === catName) nextUi.category = "all";
        if (changed) await this.saveBooksNow();
        this.updateConfig({ categories: nextCats, ui: nextUi }, { rerender: false });
        this.refreshShelfBody();
        swrToast(`已删除分类「${catName}」`);
    }

    async deleteBook(book) {
        if (!book) return;
        const sure = await confirmDialog(this, {
            title: `删除《${book.title}》？`,
            message: "书籍文件、阅读进度和这本书的全部划线、书签都会一起删除，无法恢复。",
            okText: "删除",
            danger: true
        });
        if (!sure) return;
        const { removed, failed } = await this.removeBooks([book]);
        this.renderBody();
        if (failed.length) swrToast(`删除失败：${failed[0]}`, "error", 4200);
        else if (removed.size) swrToast(`已删除《${book.title}》`);
    }

    async removeBooks(books) {
        const removed = new Set();
        const failed = [];
        let coversChanged = false;
        for (const book of books) {
            if (this.getBook(book.id) !== book) continue;
            if (booksBeingDeleted.has(book)) {
                failed.push(`《${book.title}》正在删除`);
                continue;
            }
            booksBeingDeleted.add(book);
            try {
                // 原文件最后删除，封面清理失败时仍可继续阅读。
                const covers = new Set([book.cover, nativeCoverPath(book)].filter(Boolean));
                for (const path of covers) {
                    await apiRemoveFile(path);
                    if (book.cover === path) book.cover = "";
                    if (book.srcCover === path) book.srcCover = "";
                    coversChanged = true;
                }
                if (book.file) await apiRemoveFile(book.file);
                removed.add(book.id);
                this.plugin.books = this.books.filter((b) => b.id !== book.id);
                this.plugin.marks = this.marks.filter((m) => m.bookId !== book.id);
                this.plugin.bookmarks = this.bookmarks.filter((m) => m.bookId !== book.id);
                this.parseCache.delete(book.id);
            } catch (e) {
                failed.push(`《${book.title}》：${(e && e.message) || e}`);
            } finally {
                booksBeingDeleted.delete(book);
            }
        }
        if (removed.size) {
            await Promise.all([this.saveBooksNow(), this.saveMarksNow(), this.saveBookmarksNow()]);
            if (this.config.ui && removed.has(this.config.ui.noteFilter)) {
                this.updateConfig({ ui: Object.assign({}, this.config.ui, { noteFilter: "all" }) }, { rerender: false });
            }
        } else if (coversChanged) {
            await this.saveBooksNow();
        }
        return { removed, failed };
    }

    /* ---------------- 划线 ---------------- */

    jumpToMark(markId) {
        const m = this.getMark(markId);
        if (!m) return;
        const book = this.getBook(m.bookId);
        if (!book) { swrToast("找不到这本书了", "error"); return; }
        this.openBook(book.id, { markId: m.id });
    }

    removeMarkById(markId) {
        const i = this.marks.findIndex((m) => m.id === markId);
        if (i >= 0) this.marks.splice(i, 1);
        this.saveMarksNow();
    }

    async deleteMarkFlow(markId) {
        const m = this.getMark(markId);
        if (!m) return;
        const sure = await confirmDialog(this, {
            title: "删除这条划线？",
            message: (m.note && m.note.trim()) ? "划线和写下的想法会一起删除。" : "删除后无法恢复。",
            okText: "删除",
            danger: true
        });
        if (!sure) return;
        this.removeMarkById(markId);
        this.renderBody();
        swrToast("已删除划线");
    }

    /* ---------------- 皮肤 ---------------- */

    pickSkin(key) {
        if (this.config.skin === "skyroom") {
            this.updateConfig({ editorialSkin: key });
            return;
        }
        if (this.config.skin === "glass") {
            this.updateConfig({ glassSkin: key });
            return;
        }
        if (key === "skyroom" || key === "glass") { this.updateConfig({ skin: key }); return; }
        this.updateConfig({ skin: key, classicSkin: key });
    }

    pickStyle(style) {
        const cur = this.config && this.config.skin;
        const saveClassic = cur && cur !== "skyroom" && cur !== "glass" ? { classicSkin: cur } : {};
        if (style === "skyroom") {
            if (cur !== "skyroom") this.updateConfig(Object.assign({ skin: "skyroom" }, saveClassic));
            return;
        }
        if (style === "glass") {
            if (cur !== "glass") this.updateConfig(Object.assign({ skin: "glass" }, saveClassic));
            return;
        }
        const last = this.config && this.config.classicSkin;
        this.updateConfig({ skin: last && last !== "skyroom" && last !== "glass" ? last : "indigo" });
    }

    async addSkinFlow() {
        const res = await promptDialog(this, {
            title: "自定义主题色",
            message: "给这套主题起个名字，再选一个喜欢的强调色。",
            namePlaceholder: "例如：湖水蓝",
            defaultValue: "",
            colorDefault: "#3f8f8a",
            okText: "添加"
        });
        if (!res) return;
        const name = String(res.name || "").trim().slice(0, 12) || "自定义";
        const color = /^#[0-9a-fA-F]{6}$/.test(res.color || "") ? res.color.toLowerCase() : "#4b55c8";
        const key = uid("c");
        const customSkins = (this.config.customSkins || []).concat([{ key, name, color }]);
        const choice = this.config.skin === "skyroom"
            ? { editorialSkin: key }
            : (this.config.skin === "glass" ? { glassSkin: key } : { skin: key, classicSkin: key });
        this.updateConfig({ customSkins, ...choice });
        swrToast(`已添加主题色「${name}」`);
    }

    async renameSkinFlow(key) {
        const sk = (this.config.customSkins || []).find((x) => x.key === key);
        if (!sk) return;
        const res = await promptDialog(this, {
            title: `重命名「${sk.name}」`,
            message: "换一个更好记的名字。",
            namePlaceholder: "主题色名称",
            defaultValue: sk.name,
            okText: "保存"
        });
        if (!res) return;
        const name = String(res.name || "").trim().slice(0, 12);
        if (!name) return;
        const customSkins = this.config.customSkins.map((x) => x.key === key ? Object.assign({}, x, { name }) : x);
        this.updateConfig({ customSkins });
    }

    async deleteSkinFlow(key) {
        if (isLockedSkin(key)) return;
        const custom = (this.config.customSkins || []).find((x) => x.key === key);
        const builtin = SKINS.find((s) => s.key === key);
        const name = custom ? custom.name : (builtin ? builtin.name : "这套皮肤");
        const sure = await confirmDialog(this, {
            title: `删除主题色「${name}」？`,
            message: "只是把这个配色从列表里移除，不会影响你的书籍和笔记。",
            okText: "删除",
            danger: true
        });
        if (!sure) return;
        const patch = {};
        if (custom) patch.customSkins = this.config.customSkins.filter((x) => x.key !== key);
        else patch.hiddenSkins = Array.from(new Set((this.config.hiddenSkins || []).concat([key])));
        if (this.config.skin === key) patch.skin = "indigo";
        if (this.config.classicSkin === key) patch.classicSkin = "indigo";
        if (this.config.editorialSkin === key) patch.editorialSkin = "skyroom";
        if (this.config.glassSkin === key) patch.glassSkin = "indigo";
        this.updateConfig(patch);
    }

    /* ---------------- 笔记本 ---------------- */

    async loadNotebooks() {
        if (this._loadingNbs) return;
        this._loadingNbs = true;
        try {
            const list = await apiListNotebooks();
            this.plugin.notebooks = list;
        } catch (e) { this.plugin.notebooks = []; }
        this._loadingNbs = false;
        if (this.view === "settings" && !this.readerView) this.renderBody();
    }

    async loadNotePaths(nb) {
        if (!nb) return [];
        if (this._nbPaths && this._nbPaths.nb === nb) return this._nbPaths.paths;
        const paths = await apiListDocPaths(nb);
        this._nbPaths = { nb, paths };
        return paths;
    }
}

/* ===== 35-pages.js ===== */
/* ================================================================== *
 * 页面渲染：侧栏 / 顶栏 / 书架 / 右侧信息栏 / 读书笔记 / 设置
 * ================================================================== */

const NAV_ICONS = { all: "shelf", reading: "bookOpen", unread: "book", want: "bookmark", finished: "checkCircle", fav: "star" };

function bookPct(book) {
    const p = (book && book.progress) || {};
    if (book && book.status === "finished") return 100;
    return clamp(Math.round((p.p || 0) * 10) / 10, 0, 100);
}

function chapterTitleOf(book, ch) {
    if (!book) return "";
    const found = (book.chapters || []).find((c) => Number(c.c) === Number(ch));
    if (found && found.t) return found.t;
    return "第 " + (Number(ch) + 1) + " 章";
}

function continueBook(app) {
    const reading = app.books.filter((b) => b.status === "reading" && (b.progress.p || 0) < 99.9);
    reading.sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0));
    if (reading.length) return reading[0];
    const rest = app.books.filter((b) => (b.progress.p || 0) > 0 && b.status !== "finished");
    rest.sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0));
    return rest[0] || null;
}

function allCategories(app) {
    const out = [];
    const seen = new Set();
    const push = (s) => {
        const v = String(s || "").trim().slice(0, 24);
        if (v && v !== "all" && v !== "__none__" && !seen.has(v)) {
            seen.add(v);
            out.push(v);
        }
    };
    ((app && app.config && app.config.categories) || []).forEach(push);
    ((app && app.books) || []).forEach((b) => push(b && b.category));
    return out;
}

function allSeries(app) {
    const out = [];
    const seen = new Set();
    ((app && app.books) || []).forEach((b) => {
        const v = String((b && b.series) || "").trim();
        if (v && !seen.has(v)) {
            seen.add(v);
            out.push(v);
        }
    });
    return out.sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
}

async function searchInsideOneBook(app, book, needleLower, maxPerBook) {
    const out = [];
    if (!book || !needleLower) return out;
    const limit = maxPerBook || 4;
    const cached = app.parseCache.get(book.id);
    const makeSnippet = (txt, idx, len) => {
        const start = Math.max(0, idx - 34);
        const end = Math.min(txt.length, idx + len + 52);
        return (start > 0 ? "…" : "") + txt.slice(start, end).replace(/\s+/g, " ").trim() + (end < txt.length ? "…" : "");
    };
    if (book.format === "epub") {
        let ep = cached && cached.epub;
        if (!ep) {
            const buf = await fetchBookBuffer(book);
            ep = await parseEpub(buf);
            app.parseCache.set(book.id, { epub: ep });
        }
        const chs = (ep && ep.chapters) || [];
        for (let ci = 0; ci < chs.length && out.length < limit; ci++) {
            let txt = "";
            try {
                const bytes = chs[ci].path && ep.zip ? await ep.zip.read(chs[ci].path) : null;
                const rawHtml = bytes ? decodeBytes(bytes) : "";
                txt = rawHtml.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
            } catch (e) { txt = ""; }
            const lower = txt.toLowerCase();
            const pos = lower.indexOf(needleLower);
            if (pos >= 0) {
                const chTitle = (chs[ci].title || chapterTitleOf(book, ci) || ("第 " + (ci + 1) + " 章")).trim();
                out.push({ bookId: book.id, bookTitle: book.title, ch: ci, chTitle, snippet: makeSnippet(txt, pos, needleLower.length), needle: txt.slice(pos, pos + needleLower.length) });
            }
        }
    } else if (book.format === "txt" || book.format === "md") {
        let text = cached && cached.text;
        if (text === undefined) {
            const buf = await fetchBookBuffer(book);
            text = decodeTxt(buf);
            app.parseCache.set(book.id, { text });
        }
        const chs = book.format === "txt" ? splitTxtChapters(text) : splitMdChapters(text);
        for (let ci = 0; ci < chs.length && out.length < limit; ci++) {
            const body = text.slice(chs[ci].start || 0, chs[ci].end || text.length);
            const lower = body.toLowerCase();
            const pos = lower.indexOf(needleLower);
            if (pos >= 0) {
                const chTitle = (chs[ci].t || chs[ci].title || ("第 " + (ci + 1) + " 章")).trim();
                out.push({ bookId: book.id, bookTitle: book.title, ch: ci, chTitle, snippet: makeSnippet(body, pos, needleLower.length), needle: body.slice(pos, pos + needleLower.length) });
            }
        }
    }
    return out;
}

function booksBaseFiltered(app) {
    const q = String(app.q || "").trim().toLowerCase();
    const filter = app.config.ui.filter || "all";
    return app.books.filter((b) => {
        if (filter === "fav") { if (!b.fav) return false; }
        else if (filter !== "all" && filter !== "status" && b.status !== filter) return false;
        if (q) {
            const hay = (b.title + " " + (b.author || "") + " " + (b.category || "") + " " + (b.series || "")).toLowerCase();
            if (hay.indexOf(q) < 0) return false;
        }
        return true;
    });
}

function booksFiltered(app) {
    const base = booksBaseFiltered(app);
    const cat = (app.config.ui && app.config.ui.category) || "all";
    const list = base.filter((b) => {
        if (cat === "__none__") return !b.category;
        if (cat && cat !== "all") return b.category === cat;
        return true;
    });
    const sort = app.config.sort || "recent";
    list.sort((a, b) => {
        if (sort === "title") return String(a.title).localeCompare(String(b.title), "zh-Hans-CN");
        if (sort === "added") return b.addedAt - a.addedAt;
        if (sort === "progress") return bookPct(b) - bookPct(a);
        return (b.lastReadAt || b.addedAt) - (a.lastReadAt || a.addedAt);
    });
    return list;
}

/* ---------------- 顶栏（与个人主页同款：品牌标 + 分段导航胶囊 + 搜索 + 操作胶囊） ---------------- */

function navCounts(app) {
    const books = app.books;
    return {
        all: books.length,
        status: books.length,
        reading: books.filter((b) => b.status === "reading").length,
        unread: books.filter((b) => b.status === "unread").length,
        want: books.filter((b) => b.status === "want").length,
        finished: books.filter((b) => b.status === "finished").length,
        fav: books.filter((b) => b.fav).length,
        notes: app.marks.length
    };
}

function navSegHTML(app) {
    const counts = navCounts(app);
    const filter = app.config.ui.filter || "all";
    const seg = FILTERS.map((f) => {
        const on = app.view === "shelf" && filter === f.key;
        const label = esc(f.name);
        return `<button type="button" class="swr-navseg__btn${on ? " is-on" : ""}" data-act="filter" data-filter="${f.key}" aria-pressed="${on ? "true" : "false"}" title="只看「${esc(f.name)}」">${label}<span class="swr-navseg__count">${counts[f.key]}</span></button>`;
    }).join("");
    const notesOn = app.view === "notes";
    const setOn = app.view === "settings";
    return `<div class="swr-navseg" role="group" aria-label="书架与页面切换">
        ${seg}
        <span class="swr-navseg__sep" aria-hidden="true"></span>
        <button type="button" class="swr-navseg__btn${notesOn ? " is-on" : ""}" data-act="page" data-page="notes" aria-pressed="${notesOn ? "true" : "false"}" title="读书笔记">读书笔记<span class="swr-navseg__count">${counts.notes}</span></button>
        <button type="button" class="swr-navseg__btn${setOn ? " is-on" : ""}" data-act="page" data-page="settings" aria-pressed="${setOn ? "true" : "false"}" title="设置">设置</button>
        <span class="swr-navseg__dot" aria-hidden="true"></span>
    </div>`;
}

function topbarHTML(app) {
    return `<div class="swr-topbar">
        ${app.config.skin === "glass" ? `<span class="swr-brand--glass" title="书房 · 光影玻璃风">
            <span class="swr-brand__gem">${ico("bookOpen")}</span>
            <span class="swr-brand__text">
                <span class="swr-brand__zh">${esc(PLUGIN_TITLE || "书房")}</span>
                <span class="swr-brand__en">ATELIER</span>
            </span>
        </span>` : `<span class="swr-wordmark" title="书房 · 电子书阅读器">
            <span class="swr-wordmark__text">${esc(PLUGIN_TITLE || "书房")}</span>
            <svg class="swr-wordmark__book" viewBox="2 3 52 13" fill="none" aria-hidden="true">
                <path class="swr-book-base" d="M4 13.4 Q16 11.4 28 14.4 Q40 11.4 52 13.4"/>
                <path class="swr-book-wing swr-book-wing--l" d="M28 13.5 C22 10.7 13.5 10.5 6.8 11.8 L8.5 5.6 C14.6 4.4 22.5 5.4 28 8.7 Z"/>
                <path class="swr-book-wing swr-book-wing--r" d="M28 13.5 C34 10.7 42.5 10.5 49.2 11.8 L47.5 5.6 C41.4 4.4 33.5 5.4 28 8.7 Z"/>
                <path class="swr-book-leaf swr-book-leaf--1" d="M28 13.5 C34 10.7 42 10.5 48.2 11.6 L46.6 5.6 C40.8 4.5 33.4 5.5 28 8.7 Z"/>
                <path class="swr-book-leaf swr-book-leaf--2" d="M28 13.5 C34 10.7 42 10.5 48.2 11.6 L46.6 5.6 C40.8 4.5 33.4 5.5 28 8.7 Z"/>
                <path class="swr-book-spine" d="M28 8.7 L28 13.9"/>
            </svg>
        </span>`}
        ${navSegHTML(app)}
        <div class="swr-search">
            ${ico("search")}
            <input type="text" data-input="search" placeholder="${(() => { const sm = (app.config.ui && app.config.ui.searchMode) || "books"; return sm === "notes" ? "搜索划线与想法…" : (sm === "text" ? "全书正文检索…" : "搜索书名、作者、合集…"); })()}" value="${esc(app.q)}" autocomplete="off" spellcheck="false">
            <div class="swr-search__modes" role="group" aria-label="搜索范围">
                ${[["books", "书名"], ["notes", "笔记"], ["text", "正文"]].map(([k, lbl]) => {
                    const on = ((app.config.ui && app.config.ui.searchMode) || "books") === k;
                    return `<button type="button" class="swr-search__mode${on ? " is-on" : ""}" data-act="set-search-mode" data-mode="${k}" aria-pressed="${on ? "true" : "false"}">${lbl}</button>`;
                }).join("")}
            </div>
        </div>
        <button type="button" class="swr-pill" data-act="import" title="导入书籍（EPUB / TXT / Markdown / PDF）">${ico("plus")} 导入书籍</button>
        <button type="button" class="swr-ibtn swr-ibtn--ghost" data-act="reading-review" title="阅读复盘：热力图与已读完书单">${ico("list")}</button>
        <button type="button" class="swr-ibtn swr-ibtn--ghost" data-act="appearance" title="外观：夜间模式与皮肤">${ico("palette")}</button>
    </div>`;
}

/* ---------------- 书架（书托舞台 + 书架合集：白绿清爽风） ---------------- */

function shortTitle(t, n) {
    const s2 = String(t || "未命名");
    return s2.length > n ? s2.slice(0, n - 1) + "…" : s2;
}

function bookStatusText(b) {
    const pct = bookPct(b);
    if (b.status === "finished") return "已读完";
    if (b.status === "want") return pct > 0 ? "想读 · 已读 " + Math.round(pct) + "%" : "想读";
    if (b.status === "reading" || pct > 0) return "在读 " + Math.round(pct) + "%";
    return "未开始";
}

function bookOpenLabel(b) {
    const pct = bookPct(b);
    return b.status === "finished" ? "再读一遍" : (pct > 0 ? "继续读" : "开始读");
}

/* 书架合集里的一行：小封面 + 书名/作者/进度 + 胶囊标签 */
function bookCardHTML(app, b) {
    const pct = bookPct(b);
    const inBatch = !!app.batchMode;
    const sel = inBatch && app.batchIds.has(b.id);
    const fav = b.fav ? `<span class="swr-book__badge swr-book__badge--fav" title="已收藏">${ico("star")}</span>` : "";
    const meta = [b.author || "未知作者", BOOK_FORMAT_LABEL[b.format] || "", b.category || "", b.series ? ("#" + b.series) : ""].filter(Boolean).join(" · ");
    const stars = b.rating > 0 ? `<span class="swr-book__stars" title="评分 ${b.rating} 星">${"★".repeat(b.rating)}</span>` : "";
    const bar = pct > 0 && b.status !== "finished" ? `<div class="swr-book__bar"><i style="width:${clamp(pct, 0, 100)}%"></i></div>` : "";
    const chk = inBatch ? `<button type="button" class="swr-book__chk${sel ? " is-on" : ""}" data-act="batch-toggle" data-id="${esc(b.id)}" aria-label="选择此书">${sel ? ico("check") : ""}</button>` : "";
    if (app.config.skin === "glass") {
        const pctBadge = b.status === "finished" ? "已读" : (pct > 0 ? Math.round(pct) + "%" : "");
        return `<article class="swr-book swr-book--glass${inBatch ? " is-batch" : ""}${sel ? " is-selected" : ""}" data-book="${esc(b.id)}">
            ${chk}
            <div class="swr-gal-stage">
                <button type="button" class="swr-book__cover swr-gal-cover" data-act="${inBatch ? "batch-toggle" : "open-book"}" data-id="${esc(b.id)}" title="${esc(b.title)}">
                    ${coverInnerHTML(b)}
                    ${fav}
                    ${pctBadge ? `<span class="swr-gal-pct">${esc(pctBadge)}</span>` : ""}
                </button>
                ${inBatch ? "" : `<button type="button" class="swr-gal-go" data-act="open-book" data-id="${esc(b.id)}" title="${esc(bookOpenLabel(b))}">${ico("chevR")}</button>
                <button type="button" class="swr-gal-more" data-act="book-menu" data-id="${esc(b.id)}" title="更多操作">${ico("more")}</button>`}
            </div>
            <div class="swr-book__meta swr-gal-info" data-act="${inBatch ? "batch-toggle" : "book-detail"}" data-id="${esc(b.id)}" title="${inBatch ? "点击勾选" : "点击查看书籍详情与书评"}">
                <div class="swr-book__title" title="${esc(b.title)}"><span>${esc(b.title)}</span></div>
                <div class="swr-book__author">${esc(meta)}</div>
                ${stars ? `<div class="swr-book__status">${stars}</div>` : ""}
                ${bar}
            </div>
        </article>`;
    }
    return `<article class="swr-book${inBatch ? " is-batch" : ""}${sel ? " is-selected" : ""}" data-book="${esc(b.id)}">
        ${chk}
        <button class="swr-book__cover" data-act="${inBatch ? "batch-toggle" : "open-book"}" data-id="${esc(b.id)}" title="${esc(b.title)}">
            ${coverInnerHTML(b)}
            ${fav}
        </button>
        <div class="swr-book__meta" data-act="${inBatch ? "batch-toggle" : "book-detail"}" data-id="${esc(b.id)}" title="${inBatch ? "点击勾选" : "点击查看书籍详情与书评"}">
            <div class="swr-book__title" title="${esc(b.title)}"><span>${esc(b.title)}</span></div>
            <div class="swr-book__author">${esc(meta)}</div>
            <div class="swr-book__status"><span>${esc(bookStatusText(b))}</span>${stars}</div>
            ${bar}
        </div>
        ${inBatch ? "" : `<div class="swr-book__act">
            <button type="button" class="swr-pillbtn" data-act="open-book" data-id="${esc(b.id)}">${esc(bookOpenLabel(b))}</button>
            <button class="swr-book__more" data-act="book-menu" data-id="${esc(b.id)}" title="更多操作">${ico("more")}</button>
        </div>`}
    </article>`;
}

function seriesCardHTML(app, name, items) {
    const avgPct = items.length ? Math.round(items.reduce((s, b) => s + bookPct(b), 0) / items.length) : 0;
    const doneCnt = items.filter((b) => b.status === "finished").length;
    const stack = items.slice(0, 3).map((b, i) => `<span class="swr-series__c swr-series__c--${i}">${coverInnerHTML(b)}</span>`).join("");
    const authors = Array.from(new Set(items.map((b) => b.author).filter(Boolean))).slice(0, 2).join(" / ") || "多作者";
    return `<article class="swr-book swr-series" data-act="open-series" data-series="${esc(name)}">
        <div class="swr-series__stack">${stack}</div>
        <div class="swr-book__meta">
            <div class="swr-book__title" title="${esc(name)}">${esc(name)}</div>
            <div class="swr-book__author">${esc(authors)} · 系列合集</div>
            <div class="swr-book__status">共 ${items.length} 本 · 已读完 ${doneCnt} 本 · 均进度 ${avgPct}%</div>
            ${avgPct > 0 && doneCnt < items.length ? `<div class="swr-book__bar"><i style="width:${clamp(avgPct, 0, 100)}%"></i></div>` : ""}
        </div>
        <div class="swr-book__act">
            <button type="button" class="swr-pillbtn" data-act="open-series" data-series="${esc(name)}">展开合集</button>
        </div>
    </article>`;
}

/* 书托上一本立着的书（主推 / 侧边） */
function standHTML(b, opts) {
    const hero = opts && opts.hero;
    const cap = hero ? "" : `<div class="swr-stand__cap">${esc(opts.cap || "")}</div>`;
    const cls = hero ? "swr-stand swr-stand--hero" : "swr-stand swr-stand--side";
    const inner = b
        ? `<button type="button" class="swr-stand__cover" data-act="open-book" data-id="${esc(b.id)}" title="${esc(b.title)}">
                ${coverInnerHTML(b)}
                <i class="swr-stand__spine" aria-hidden="true"></i>
            </button>${cap}`
        : `<span class="swr-stand__cover swr-stand__cover--ghost"><span class="swr-stand__ghost-t">${esc(opts.ghost || "")}</span></span>`;
    return `<div class="${cls}">${inner}</div>`;
}

/* 上半：本周主读 + 书托台面 */
function shelfStageHTML(app, hero, sides) {
    const pct = bookPct(hero);
    const chTitle = chapterTitleOf(hero, hero.progress.c);
    const started = pct > 0 || hero.status === "reading";
    const kicker = started ? "继续阅读 · 本周在读" : "本周主选";
    const sub = [hero.author || "未知作者", started ? chTitle : "", started ? "已读 " + Math.round(pct) + "%" : "还没开始读"].filter(Boolean).join(" · ");
    const week = weekDays(app.stats);
    const weekMin = Math.round(week.reduce((a2, d) => a2 + d.sec, 0) / 60);
    const totalFmt = fmtMinutes(app.stats.total || 0);
    const todayMin = Math.round(((app.stats.days || {})[fmtDateKey(new Date())] || 0) / 60);
    const goal = app.config.dailyGoal || 30;
    const doneCount = app.books.filter((b) => b.status === "finished").length;
    if (app.config.skin === "glass") {
        const heroPct = Math.round(pct);
        const sideGlassHTML = sides.map((s) => {
            const sp = Math.round(bookPct(s));
            const spLbl = s.status === "finished" ? "已读" : (sp > 0 ? sp + "%" : "未读");
            return `<div class="swr-stand swr-stand--side swr-stand--glass">
                <div class="swr-stand__plinth">
                    <button type="button" class="swr-stand__cover" data-act="open-book" data-id="${esc(s.id)}" title="${esc(s.title)}">
                        <span class="swr-stand__pct">${esc(spLbl)}</span>
                        ${coverInnerHTML(s)}
                    </button>
                </div>
                <div class="swr-stand__cap" title="${esc(s.title)}">${esc(shortTitle(s.title, 11))}</div>
            </div>`;
        }).join("");
        return `<section class="swr-stage swr-stage--glass">
            <div class="swr-stage__copy">
                <div class="swr-kicker-pill"><span class="swr-kicker-dot"></span><span>${esc(kicker)}</span></div>
                <h2 class="swr-stage__title" title="${esc(hero.title)}">${esc(hero.title)}</h2>
                <div class="swr-stage__sub">${esc(sub)}</div>
                <div class="swr-liquid-prog">
                    <div class="swr-liquid-tube"><i style="width:${clamp(pct, 0, 100)}%"></i></div>
                    <span class="swr-liquid-pct">${heroPct}%</span>
                </div>
                <div class="swr-stage__actions">
                    <button type="button" class="swr-cta-primary" data-act="open-book" data-id="${esc(hero.id)}">${ico("bookOpen")} ${started ? "继续阅读" : "开始阅读"}</button>
                    <button type="button" class="swr-cta-ghost" data-act="book-detail" data-id="${esc(hero.id)}">书籍详情</button>
                </div>
                <div class="swr-metrics" data-act="reading-review" role="button" tabindex="0" title="点击查看阅读复盘、热力图与已读完书单">
                    <div class="swr-metric"><span class="swr-metric__val">${todayMin}/${goal}m</span><span class="swr-metric__lbl">今日阅读</span></div>
                    <div class="swr-metric-sep"></div>
                    <div class="swr-metric"><span class="swr-metric__val">${weekMin}m</span><span class="swr-metric__lbl">本周时长</span></div>
                    <div class="swr-metric-sep"></div>
                    <div class="swr-metric"><span class="swr-metric__val">${esc(totalFmt.n + totalFmt.u)}</span><span class="swr-metric__lbl">累计阅读</span></div>
                    <div class="swr-metric-sep"></div>
                    <div class="swr-metric"><span class="swr-metric__val">${doneCount} 本</span><span class="swr-metric__lbl">已读完</span></div>
                </div>
            </div>
            <div class="swr-stage__books">
                <div class="u3d-parent">
                    <div class="u3d-card" data-act="open-book" data-id="${esc(hero.id)}" title="点击打开《${esc(hero.title)}》">
                        <div class="u3d-circles" aria-hidden="true">
                            <span class="u3d-circle u3d-c1"></span>
                            <span class="u3d-circle u3d-c2"></span>
                            <span class="u3d-circle u3d-c3"></span>
                            <span class="u3d-circle u3d-c4"></span>
                            <span class="u3d-circle u3d-c5">书</span>
                        </div>
                        <div class="u3d-glass" aria-hidden="true"></div>
                        <div class="u3d-content">
                            <div class="u3d-top-row"><span class="u3d-pct-badge">${started ? "在读 · " + heroPct + "%" : "本周主选"}</span></div>
                            <div class="u3d-book-center">
                                <div class="u3d-mini-cover">${coverInnerHTML(hero)}</div>
                                <div class="u3d-book-text">
                                    <b>${esc(shortTitle(hero.title, 18))}</b>
                                    <span>${esc(hero.author || "未知作者")}${started && chTitle ? "<br>" + esc(shortTitle(chTitle, 18)) : ""}</span>
                                </div>
                            </div>
                            <div class="u3d-bottom">
                                <div class="u3d-actions">
                                    <button type="button" class="u3d-act-btn" data-act="book-detail" data-id="${esc(hero.id)}" title="书籍详情与书评">${ico("info")}</button>
                                    <button type="button" class="u3d-act-btn" data-act="page" data-page="notes" title="读书笔记">${ico("note")}</button>
                                    <button type="button" class="u3d-act-btn" data-act="book-menu" data-id="${esc(hero.id)}" title="更多操作">${ico("more")}</button>
                                </div>
                                <button type="button" class="u3d-go-link" data-act="open-book" data-id="${esc(hero.id)}">打开 ›</button>
                            </div>
                        </div>
                    </div>
                </div>
                ${sideGlassHTML}
            </div>
        </section>`;
    }
    const sideHTML = sides.map((s) => standHTML(s, { cap: bookStatusText(s) })).join("");
    const meta = [`今日 ${todayMin}/${goal} 分钟`, `本周 ${weekMin} 分钟`, `累计 ${totalFmt.n}${totalFmt.u}`, `已读完 ${doneCount} 本`];
    return `<section class="swr-stage">
        <div class="swr-stage__copy">
            <div class="swr-stage__kicker">${esc(kicker)}</div>
            <h2 class="swr-stage__title" title="${esc(hero.title)}">${esc(hero.title)}</h2>
            <div class="swr-stage__sub">${esc(sub)}</div>
            <div class="swr-stage__bar"><i style="width:${clamp(pct, 0, 100)}%"></i></div>
            <button type="button" class="swr-btn swr-btn--primary swr-stage__go" data-act="open-book" data-id="${esc(hero.id)}">${ico("bookOpen")} ${started ? "继续阅读" : "开始阅读"}</button>
            <div class="swr-stage__meta swr-stage__meta--btn" data-act="reading-review" role="button" tabindex="0" title="点击查看阅读复盘、热力图与已读完书单">${meta.map(t => `<span>${esc(t)}</span>`).join("")}</div>
        </div>
        <div class="swr-stage__books">
            ${standHTML(hero, { hero: true })}
            ${sideHTML}
        </div>
        <div class="swr-plank" aria-hidden="true"></div>
    </section>`;
}

function moltenLayersHTML(app) {
    if (!app || !app.config || app.config.skin !== "glass") return "";
    const d = "M 68,22 C 165,10 255,36 375,22 C 495,8 605,35 735,19 C 825,8 892,16 934,24 C 968,30 986,52 986,92 C 986,205 970,315 982,445 C 992,565 968,695 982,825 C 988,882 988,916 976,944 C 964,972 940,984 898,982 C 785,976 675,990 545,976 C 415,962 295,990 165,976 C 112,970 74,982 50,966 C 24,950 14,922 16,872 C 22,745 10,610 22,475 C 32,350 10,225 18,108 C 21,64 32,27 68,22 Z";
    return `<svg class="swr-molten-shadow" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="swr-molten-shadow__fill" d="${d}"/></svg><div class="swr-molten-bg" aria-hidden="true"></div><svg class="swr-molten-rim" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="swr-molten-rim__glow" d="${d}" vector-effect="non-scaling-stroke"/><path class="swr-molten-rim__edge" d="${d}" vector-effect="non-scaling-stroke"/></svg>`;
}

function shelfBodyHTML(app) {
    const list = booksFiltered(app);
    const total = app.books.length;
    if (!total) {
        return `<div class="swr-shelfview swr-shelfview--empty">
            <section class="swr-stage">
                <div class="swr-stage__copy">
                    <div class="swr-stage__kicker">书房</div>
                    <h2 class="swr-stage__title swr-stage__title--sm">书架还是空的</h2>
                    <div class="swr-stage__sub">把 EPUB、TXT、Markdown 或 PDF 拖到这里，书籍只保存在你的思源工作空间里，随思源一起同步。</div>
                    <button type="button" class="swr-btn swr-btn--primary swr-stage__go" data-act="import">${ico("plus")} 导入第一本书</button>
                </div>
                <div class="swr-stage__books swr-stage__books--ghost">
                    ${standHTML(null, { ghost: "书" })}
                    ${standHTML(null, { ghost: "籍" })}
                    ${standHTML(null, { ghost: "在" })}
                </div>
                <div class="swr-plank" aria-hidden="true"></div>
            </section>
            <div class="swr-collection swr-collection--empty">
                ${moltenLayersHTML(app)}
                <div class="swr-collection__head">
                    <span class="swr-collection__title">书架合集</span>
                    <span class="swr-collection__sub">还没有书 · 导入后会按「继续读 / 想读 / 已读完」摆在这里</span>
                </div>
            </div>
        </div>`;
    }
    const filter = app.config.ui.filter || "all";
    const searching = !!String(app.q || "").trim();
    const activeSeries = app.activeSeries || "";
    const groupSeries = !!(app.config.ui && app.config.ui.groupSeries);
    const displayList = activeSeries ? list.filter((b) => b.series === activeSeries) : list;
    const showStage = filter === "all" && !searching && !activeSeries;
    /* 阅读状态页：在读 / 未读 / 想读 / 已读完 四组合并到同一个页面（搜索或进入合集时仍退回普通列表） */
    const statusPage = filter === "status" && !searching && !activeSeries;
    const statusGroups = statusPage ? STATUS_GROUPS.map((st) => ({ st, items: displayList.filter((b) => (b.status || "unread") === st) })) : [];
    const baseList = booksBaseFiltered(app);
    const cats = allCategories(app);
    let curCat = (app.config.ui && app.config.ui.category) || "all";
    if (curCat !== "all" && curCat !== "__none__" && !cats.includes(curCat)) curCat = "all";
    const uncatCount = baseList.filter((b) => !b.category).length;
    const catPills = [
        `<button type="button" class="swr-catpill${curCat === "all" ? " is-on" : ""}" data-act="set-cat" data-cat="all" aria-pressed="${curCat === "all" ? "true" : "false"}">全部</button>`
    ].concat(
        cats.map((c) => {
            const cnt = baseList.filter((b) => b.category === c).length;
            const on = curCat === c;
            return `<button type="button" class="swr-catpill${on ? " is-on" : ""}" data-act="set-cat" data-cat="${esc(c)}" aria-pressed="${on ? "true" : "false"}" title="右键可重命名或删除分类">${esc(c)}<span>${cnt}</span></button>`;
        }),
        cats.length && uncatCount > 0
            ? [`<button type="button" class="swr-catpill${curCat === "__none__" ? " is-on" : ""}" data-act="set-cat" data-cat="__none__" aria-pressed="${curCat === "__none__" ? "true" : "false"}">未分类<span>${uncatCount}</span></button>`]
            : []
    ).join("");
    const sortName = (SORT_OPTS.find((s) => s.key === app.config.sort) || SORT_OPTS[0]).name;
    const hasAnySeries = allSeries(app).length > 0;
    const seriesBackBtn = activeSeries
        ? `<button type="button" class="swr-pillbtn swr-series-back" data-act="exit-series">${ico("chevL")} 返回书架</button>`
        : "";
    const collectionHead = `<div class="swr-collection__head">
            ${seriesBackBtn}
            <span class="swr-collection__title">${activeSeries ? ("合集 · " + esc(activeSeries)) : (showStage ? "书架合集" : (statusPage ? "阅读状态" : "筛选结果"))}</span>
            <span class="swr-collection__sub">${statusPage ? statusGroups.map((g) => `${esc(STATUS_LABEL[g.st])} <b>${g.items.length}</b> 本`).join(" · ") : `共 <b>${displayList.length}</b> 本`}</span>
            ${activeSeries ? "" : `<div class="swr-catwrap">
                <div class="swr-catbar" role="group" aria-label="书籍分类切换">${catPills}</div>
                <button type="button" class="swr-catadd" data-act="add-cat" title="新建书籍分类" aria-label="新建书籍分类">${ico("plus")}</button>
            </div>`}
            <div class="swr-collection__right">
                ${(hasAnySeries || groupSeries) && !activeSeries ? `<button type="button" class="swr-toolpill${groupSeries ? " is-on" : ""}" data-act="toggle-series" title="将同一系列/合集的书籍折叠为合集卡片">${ico("folder")}<span>合集折叠</span></button>` : ""}
                <button type="button" class="swr-toolpill${app.batchMode ? " is-on" : ""}" data-act="toggle-batch" title="批量管理书籍（分类 / 合集 / 状态 / 删除）">${ico("check")}<span>${app.batchMode ? "退出批量" : "批量"}</span></button>
                <div class="swr-dd swr-dd--mini swr-dd--plain" data-dd="sort" tabindex="0" role="button" title="排序方式">
                    <span class="swr-dd__val">${esc(sortName)}</span>
                    <span class="swr-dd__arrow">${ico("chevD")}</span>
                </div>
            </div>
        </div>`;
    const emptyBlock = `<div class="swr-empty swr-empty--in">
            <div class="swr-empty__ico">${ico("search")}</div>
            <div class="swr-empty__title">${curCat !== "all" ? "当前分类下还没有书" : "没有找到符合条件的书"}</div>
            <div class="swr-empty__desc">${curCat !== "all" ? "可在书籍菜单的「编辑书籍信息」中归入此分类，或切回「全部」查看。" : "换个关键词，或者切回「全部书籍」看看。"}</div>
        </div>`;
    let cardsHTML = "";
    if (displayList.length) {
        if (groupSeries && !app.batchMode && !activeSeries && !searching) {
            const bySeries = new Map();
            displayList.forEach((b) => {
                if (b.series) {
                    if (!bySeries.has(b.series)) bySeries.set(b.series, []);
                    bySeries.get(b.series).push(b);
                }
            });
            const emitted = new Set();
            const parts = [];
            displayList.forEach((b) => {
                if (b.series && bySeries.get(b.series).length >= 2) {
                    if (!emitted.has(b.series)) {
                        emitted.add(b.series);
                        parts.push(seriesCardHTML(app, b.series, bySeries.get(b.series)));
                    }
                } else {
                    parts.push(bookCardHTML(app, b));
                }
            });
            cardsHTML = parts.join("");
        } else {
            cardsHTML = displayList.map((b) => bookCardHTML(app, b)).join("");
        }
    }
    let contentBlock;
    if (statusPage) {
        const groupHTML = statusGroups.map((g) => {
            const body = g.items.length
                ? `<div class="swr-books">${g.items.map((b) => bookCardHTML(app, b)).join("")}</div>`
                : `<div class="swr-stgroup__empty">这个状态下还没有书</div>`;
            return `<section class="swr-stgroup" data-status="${g.st}">
                <div class="swr-stgroup__head">
                    <span class="swr-stgroup__dot" aria-hidden="true"></span>
                    <span class="swr-stgroup__name">${esc(STATUS_LABEL[g.st])}</span>
                    <span class="swr-stgroup__count">${g.items.length} 本</span>
                </div>
                ${body}
            </section>`;
        }).join("");
        contentBlock = displayList.length ? `<div class="swr-stgroups">${groupHTML}</div>` : emptyBlock;
    } else {
        contentBlock = displayList.length
            ? `<div class="swr-books">${cardsHTML}</div>`
            : emptyBlock;
    }
    const allSel = displayList.length > 0 && displayList.every((b) => app.batchIds.has(b.id));
    const selCount = app.selectedBatchBooks().length;
    const batchBar = app.batchMode ? `<div class="swr-batchbar">
            <span class="swr-batchbar__count">已选 <b>${selCount}</b> 本</span>
            <button type="button" class="swr-btn" data-act="batch-all">${allSel ? "取消全选" : "全选本页"}</button>
            <button type="button" class="swr-btn" data-act="batch-cat" ${selCount ? "" : "disabled"}>设分类</button>
            <button type="button" class="swr-btn" data-act="batch-series" ${selCount ? "" : "disabled"}>设合集</button>
            <button type="button" class="swr-btn" data-act="batch-status" ${selCount ? "" : "disabled"}>改状态</button>
            <button type="button" class="swr-btn swr-btn--danger" data-act="batch-del" ${selCount ? "" : "disabled"}>删除</button>
            <button type="button" class="swr-btn swr-btn--primary" data-act="toggle-batch">完成</button>
        </div>` : "";
    if (!showStage) {
        return `<div class="swr-shelfview swr-shelfview--solo${app.batchMode ? " has-batch" : ""}">
            <section class="swr-collection">${moltenLayersHTML(app)}${collectionHead}${contentBlock}</section>
            ${batchBar}
        </div>`;
    }
    const stagePool = app.books;
    const hero = continueBook(app) || stagePool[0];
    const sides = stagePool.filter((b) => b.id !== hero.id).slice(0, 2);
    return `<div class="swr-shelfview${app.batchMode ? " has-batch" : ""}">
        ${shelfStageHTML(app, hero, sides)}
        <section class="swr-collection">${moltenLayersHTML(app)}${collectionHead}${contentBlock}</section>
        ${batchBar}
    </div>`;
}

function highlightKwHTML(text, q) {
    const raw = String(text || "");
    const kw = String(q || "").trim();
    if (!kw) return esc(raw);
    const lower = raw.toLowerCase();
    const kl = kw.toLowerCase();
    let out = "";
    let i = 0;
    while (i < raw.length) {
        const idx = lower.indexOf(kl, i);
        if (idx < 0) { out += esc(raw.slice(i)); break; }
        out += esc(raw.slice(i, idx)) + `<mark class="swr-xhl">` + esc(raw.slice(idx, idx + kw.length)) + `</mark>`;
        i = idx + kw.length;
    }
    return out;
}

function crossSearchBodyHTML(app, mode, q) {
    if (mode === "notes") {
        const kw = q.toLowerCase();
        const hits = app.marks.filter((m) => {
            const b = app.getBook(m.bookId);
            const hay = ((m.text || "") + " " + (m.note || "") + " " + (b ? b.title : "")).toLowerCase();
            return hay.indexOf(kw) >= 0;
        }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        const body = hits.length
            ? `<div class="swr-xlist">${hits.slice(0, 80).map((m) => {
                const b = app.getBook(m.bookId);
                const chName = b ? (b.format === "pdf" ? `第 ${(m.ch || 0) + 1} 页` : chapterTitleOf(b, m.ch)) : "";
                return `<div class="swr-xitem" data-act="note-jump" data-m="${esc(m.id)}">
                    <div class="swr-xitem__head">
                        <span class="swr-xitem__book">《${esc(b ? b.title : "未知书籍")}》</span>
                        ${chName ? `<span class="swr-xitem__ch">${esc(chName)}</span>` : ""}
                        <span class="swr-xitem__dot" data-color="${esc(m.color || "yellow")}"></span>
                    </div>
                    <div class="swr-xitem__snip">${highlightKwHTML(m.text, q)}</div>
                    ${m.note ? `<div class="swr-xitem__note">${ico("edit")} ${highlightKwHTML(m.note, q)}</div>` : ""}
                </div>`;
            }).join("")}</div>`
            : `<div class="swr-empty swr-empty--in"><div class="swr-empty__ico">${ico("search")}</div><div class="swr-empty__title">没有找到匹配的划线或想法</div><div class="swr-empty__desc">试试换个关键词，或切换到「书名」/「正文」搜索。</div></div>`;
        return `<div class="swr-shelfview swr-shelfview--solo">
            <section class="swr-collection">
                ${moltenLayersHTML(app)}
                <div class="swr-collection__head">
                    <span class="swr-collection__title">跨书笔记搜索</span>
                    <span class="swr-collection__sub">共找到 <b>${hits.length}</b> 条匹配「${esc(q)}」的划线</span>
                </div>
                ${body}
            </section>
        </div>`;
    }
    const xs = app._xsearch || { loading: false, results: [], scanned: 0, total: 0, pdfSkipped: 0 };
    const statusText = xs.loading
        ? `正在检索正文（${xs.scanned}/${xs.total} 本书）… 已找到 ${xs.results.length} 处`
        : `共检索 ${xs.total} 本书，找到 <b>${xs.results.length}</b> 处正文匹配${xs.pdfSkipped ? `（已跳过 ${xs.pdfSkipped} 本 PDF，PDF 可在阅读内搜索）` : ""}`;
    const body = xs.results.length
        ? `<div class="swr-xlist">${xs.results.map((r) => `
            <div class="swr-xitem" data-act="xsearch-open" data-book="${esc(r.bookId)}" data-ch="${r.ch}" data-needle="${esc(r.needle)}">
                <div class="swr-xitem__head">
                    <span class="swr-xitem__book">《${esc(r.bookTitle)}》</span>
                    <span class="swr-xitem__ch">${esc(r.chTitle)}</span>
                    <span class="swr-xitem__go">跳转原文 ${ico("chevR")}</span>
                </div>
                <div class="swr-xitem__snip">${highlightKwHTML(r.snippet, q)}</div>
            </div>`).join("")}</div>`
        : (xs.loading
            ? `<div class="swr-empty swr-empty--in"><div class="swr-empty__ico">${ico("search")}</div><div class="swr-empty__title">正在全书检索中…</div><div class="swr-empty__desc">已扫描 ${xs.scanned} / ${xs.total} 本书</div></div>`
            : `<div class="swr-empty swr-empty--in"><div class="swr-empty__ico">${ico("search")}</div><div class="swr-empty__title">未在书内正文中找到「${esc(q)}」</div><div class="swr-empty__desc">支持检索书架中所有 EPUB、TXT 与 Markdown 正文内容。</div></div>`);
    return `<div class="swr-shelfview swr-shelfview--solo">
        <section class="swr-collection">
            ${moltenLayersHTML(app)}
            <div class="swr-collection__head">
                <span class="swr-collection__title">全书正文搜索</span>
                <span class="swr-collection__sub">${statusText}</span>
            </div>
            ${body}
        </section>
    </div>`;
}

function panelHeadHTML(app) {
    const q = String(app.q || "").trim();
    const sm = (app.config && app.config.ui && app.config.ui.searchMode) || "books";
    if (q && (sm === "notes" || sm === "text") && app.view !== "settings") return "";
    if (app.view === "shelf") return "";
    if (app.view === "notes") {
        let filterBar = "";
        if (app.marks.length) {
            const all = app.marks.slice().sort((a, b) => b.createdAt - a.createdAt);
            const thinkCount = all.filter((m) => m.note && m.note.trim()).length;
            const bookIds = [];
            all.forEach((m) => { if (bookIds.indexOf(m.bookId) < 0) bookIds.push(m.bookId); });
            let filter = (app.config.ui && app.config.ui.noteFilter) || "all";
            if (filter !== "all" && filter !== "think" && bookIds.indexOf(filter) < 0) filter = "all";
            let pills = `<button type="button" class="swr-catpill${filter === "all" ? " is-on" : ""}" data-act="note-filter" data-filter="all" aria-pressed="${filter === "all" ? "true" : "false"}">全部<span>${all.length}</span></button>` +
                `<button type="button" class="swr-catpill${filter === "think" ? " is-on" : ""}" data-act="note-filter" data-filter="think" aria-pressed="${filter === "think" ? "true" : "false"}">${ico("edit")}有想法<span>${thinkCount}</span></button>`;
            bookIds.forEach((bid) => {
                const b = app.getBook(bid);
                if (!b) return;
                const on = filter === bid;
                const label = `《${b.title}》`;
                pills += `<button type="button" class="swr-catpill${on ? " is-on" : ""}" data-act="note-filter" data-filter="${esc(bid)}" aria-pressed="${on ? "true" : "false"}" title="${esc(label)}"><span class="swr-catpill__label">${esc(label)}</span></button>`;
            });
            filterBar = `<div class="swr-catwrap"><div class="swr-catbar" role="group" aria-label="读书笔记筛选">${pills}</div></div>`;
        }
        return `<span class="swr-panel__title">读书笔记</span>
            <span class="swr-panel__sub">共 <b>${app.marks.length}</b> 条划线 · 来自 <b>${new Set(app.marks.map((m) => m.bookId)).size}</b> 本书</span>
            ${filterBar}
            <div class="swr-panel__right">
                <button class="swr-btn swr-btn--primary" data-act="export-notes" data-scope="all">${ico("doc")} 导出为思源笔记</button>
            </div>`;
    }
    return `<span class="swr-panel__title">设置</span>
        <span class="swr-panel__sub">外观、排版与读书笔记的默认行为，改动会自动保存</span>`;
}

/* ---------------- 读书笔记 ---------------- */

function noteCardHTML(app, m, book) {
    const hex = (HL_COLORS.find((c) => c.key === m.color) || HL_COLORS[0]).hex;
    const chTitle = chapterTitleOf(book, m.ch);
    return `<article class="swr-note" data-mark="${esc(m.id)}" style="--hl:${hex}">
        <i class="swr-note__bar"></i>
        <div class="swr-note__body">
            <div class="swr-note__quote" data-act="note-jump" data-m="${esc(m.id)}" title="点击回到原文">${esc(m.text)}</div>
            ${m.note && m.note.trim() ? `<div class="swr-note__think">${esc(m.note.trim())}</div>` : ""}
            <div class="swr-note__meta">
                <span>${esc(chTitle)}</span>
                <span>${esc(fmtTime(m.createdAt))}</span>
                <span class="swr-note__ops">
                    <button class="swr-note__op" data-act="note-jump" data-m="${esc(m.id)}">${ico("bookOpen")} 看原文</button>
                    <button class="swr-note__op swr-note__op--danger" data-act="note-del" data-m="${esc(m.id)}">删除</button>
                </span>
            </div>
        </div>
    </article>`;
}

function notesBodyHTML(app) {
    if (!app.marks.length) {
        return `<div class="swr-empty">
            <div class="swr-empty__ico">${ico("note")}</div>
            <div class="swr-empty__title">还没有读书笔记</div>
            <div class="swr-empty__desc">阅读时选中一段文字，点颜色就能划线；再点「想法」写下感受。所有划线都会汇总到这里，还可以一键导出成思源笔记。</div>
            ${app.books.length ? `<button class="swr-btn swr-btn--primary" data-act="open-book" data-id="${esc(continueBook(app) ? continueBook(app).id : app.books[0].id)}">${ico("bookOpen")} 去读一本书</button>` : `<button class="swr-btn swr-btn--primary" data-act="import">${ico("plus")} 导入书籍</button>`}
        </div>`;
    }
    const all = app.marks.slice().sort((a, b) => b.createdAt - a.createdAt);
    const bookIds = [];
    all.forEach((m) => { if (bookIds.indexOf(m.bookId) < 0) bookIds.push(m.bookId); });
    let filter = (app.config.ui && app.config.ui.noteFilter) || "all";
    if (filter !== "all" && filter !== "think" && bookIds.indexOf(filter) < 0) filter = "all";
    let html = "";
    let shown = 0;
    bookIds.forEach((bid) => {
        if (filter !== "all" && filter !== "think" && filter !== bid) return;
        const book = app.getBook(bid);
        if (!book) return;
        const list = all.filter((m) => m.bookId === bid && (filter !== "think" || (m.note && m.note.trim())));
        if (!list.length) return;
        shown += list.length;
        html += `<div class="swr-notegroup">
            <div class="swr-notegroup__head">
                <span class="swr-notegroup__cover">${coverInnerHTML(book)}</span>
                <span class="swr-notegroup__title">${esc(book.title)}</span>
                <span class="swr-notegroup__count">${list.length} 条</span>
            </div>
            <div class="swr-notegroup__list">${list.map((m) => noteCardHTML(app, m, book)).join("")}</div>
        </div>`;
    });
    if (!shown) {
        html += `<div class="swr-empty"><div class="swr-empty__ico">${ico("edit")}</div><div class="swr-empty__title">还没有带想法的划线</div><div class="swr-empty__desc">阅读时选中文字，点「想法」写两句，就会出现在这里。</div></div>`;
    }
    return html;
}

/* ---------------- 设置 ---------------- */

function settingsBodyHTML(app) {
    const cfg = app.config;
    const fontChips = FONT_OPTS.map((f) => `<button class="${cfg.font === f.key ? "is-on" : ""}" data-act="set-font" data-font="${f.key}">${f.name}</button>`).join("");
    const lineChips = LINE_OPTS.map((l) => `<button class="${Math.abs(Number(cfg.lineHeight) - Number(l.key)) < 0.03 ? "is-on" : ""}" data-act="set-line" data-line="${l.key}">${l.name}</button>`).join("");
    const widthChips = WIDTH_OPTS.map((w) => `<button class="${Math.abs(Number(cfg.pageWidth) - Number(w.key)) < 6 ? "is-on" : ""}" data-act="set-width" data-width="${w.key}">${w.name}</button>`).join("");
    const paperChips = PAPER_OPTS.map((p) => `<button class="${cfg.paper === p.key ? "is-on" : ""}" data-act="set-paper" data-paper="${p.key}"><i style="--sw:${p.sw}"></i>${p.name}</button>`).join("");
    const modeChips = THEME_MODES.map((m) => `<button class="${cfg.themeMode === m.key ? "is-on" : ""}" data-act="set-mode" data-mode="${m.key}">${m.label}</button>`).join("");
    const dividerChips = DIVIDER_OPTS.map((p) => `<button class="${(cfg.divider || "glass") === p.key ? "is-on" : ""}" data-act="set-divider" data-divider="${p.key}">${p.name}</button>`).join("");
    const barStyleChips = BAR_STYLE_OPTS.map((p) => `<button class="${(cfg.barStyle || "mist") === p.key ? "is-on" : ""}" data-act="set-barstyle" data-barstyle="${p.key}">${p.name}</button>`).join("");
    const sortName = (SORT_OPTS.find((s) => s.key === cfg.sort) || SORT_OPTS[0]).name;
    const nb = app.notebooks || [];
    const curNb = nb.find((n) => n.id === cfg.noteNotebook);
    const nbLabel = curNb ? curNb.name : (nb.length ? "每次导出时询问" : "（未读取到笔记本）");

    return `<div class="swr-settings">
        <section class="swr-setcard">
            <div class="swr-setcard__head">
                <span class="swr-setcard__ico">${ico("palette")}</span>
                <div class="swr-setcard__titles">
                    <div class="swr-setcard__title">外观</div>
                    <div class="swr-setcard__sub">面板皮肤与夜间模式，和项目管家、个人主页用同一套配色</div>
                </div>
            </div>
            <div class="swr-field"><label>显示模式</label><div class="swr-field__ctl"><div class="swr-seg--pill">${modeChips}</div></div></div>
            <div class="swr-field"><label>整体风格</label><div class="swr-field__ctl"><div class="swr-skins">${styleHTML(cfg)}</div></div></div>
            <div class="swr-field"><label>主题色</label><div class="swr-field__ctl"><div class="swr-skins">${skinsHTML(cfg)}</div></div></div>
            ${(cfg.skin === "skyroom" || cfg.skin === "glass") ? "" : `<div class="swr-field"><label>上下分割</label><div class="swr-field__ctl"><div class="swr-seg--pill swr-seg--grid">${dividerChips}</div></div></div>`}
        </section>

        <section class="swr-setcard">
            <div class="swr-setcard__head">
                <span class="swr-setcard__ico">${ico("type")}</span>
                <div class="swr-setcard__titles">
                    <div class="swr-setcard__title">阅读排版</div>
                    <div class="swr-setcard__sub">书页的字体、字号、行距与纸色；阅读时也能在右上角「Aa」里随手调</div>
                </div>
            </div>
            <div class="swr-field"><label>字体</label><div class="swr-field__ctl"><div class="swr-seg--pill">${fontChips}</div></div></div>
            <div class="swr-field"><label>字号</label><div class="swr-field__ctl">
                <div class="swr-step"><button data-act="font-dec" title="减小字号">−</button><span class="swr-field__val">${cfg.fontSize} px</span><button data-act="font-inc" title="增大字号">＋</button></div>
                <span class="swr-field__hint">阅读时也可以点右上角「Aa」快速调整。</span>
            </div></div>
            <div class="swr-field"><label>行距</label><div class="swr-field__ctl"><div class="swr-seg--pill">${lineChips}</div></div></div>
            <div class="swr-field"><label>页宽</label><div class="swr-field__ctl"><div class="swr-seg--pill">${widthChips}</div><span class="swr-field__hint">越宽每行字越多，适合宽屏；窄一些更像纸质书。</span></div></div>
            <div class="swr-field"><label>纸色</label><div class="swr-field__ctl"><div class="swr-paperpick">${paperChips}</div></div></div>
            <div class="swr-field"><label>顶底栏风格</label><div class="swr-field__ctl"><div class="swr-seg--pill">${barStyleChips}</div><span class="swr-field__hint">阅读页顶部工具栏与底部进度条的外观；阅读时也能在「Aa」里实时切换。</span></div></div>
            <div class="swr-field"><label>段落</label><div class="swr-field__ctl">
                <div class="swr-seg--pill">
                    <button class="${cfg.indent ? "is-on" : ""}" data-act="toggle-indent">首行缩进</button>
                    <button class="${cfg.justify ? "is-on" : ""}" data-act="toggle-justify">两端对齐</button>
                </div>
            </div></div>
            <div class="swr-preview">
                <div class="swr-preview__cap"><span>排版预览</span><span>${esc((FONT_OPTS.find((f) => f.key === cfg.font) || FONT_OPTS[0]).name)} · ${cfg.fontSize}px · 行距 ${cfg.lineHeight}</span></div>
                <p>书山有路勤为径，学海无涯苦作舟。翻开一本书，就是给自己留出一段安静的时光，让文字慢慢把心填满。</p>
                <p>读书之法，在循序而渐进，熟读而精思。划线记下此刻的感动，回过头来，便是自己的读书笔记。</p>
            </div>
        </section>

        <section class="swr-setcard">
            <div class="swr-setcard__head">
                <span class="swr-setcard__ico">${ico("shelf")}</span>
                <div class="swr-setcard__titles">
                    <div class="swr-setcard__title">书架与目标</div>
                    <div class="swr-setcard__sub">默认排序方式和每日阅读目标（按分钟计，阅读页打开时自动累计）</div>
                </div>
            </div>
            <div class="swr-field"><label>默认排序</label><div class="swr-field__ctl">
                <div class="swr-dd" data-dd="sort" tabindex="0" role="button"><span class="swr-dd__val">${esc(sortName)}</span><span class="swr-dd__arrow">${ico("chevD")}</span></div>
            </div></div>
            <div class="swr-field"><label>每日目标</label><div class="swr-field__ctl">
                <div class="swr-step"><button data-act="goal-dec" title="减少 5 分钟">−</button><span class="swr-field__val">${cfg.dailyGoal} 分钟</span><button data-act="goal-inc" title="增加 5 分钟">＋</button></div>
            </div></div>
        </section>

        <section class="swr-setcard">
            <div class="swr-setcard__head">
                <span class="swr-setcard__ico">${ico("doc")}</span>
                <div class="swr-setcard__titles">
                    <div class="swr-setcard__title">读书笔记</div>
                    <div class="swr-setcard__sub">「导出为思源笔记」和「划词存笔记」时新建文档存放的位置</div>
                </div>
            </div>
            <div class="swr-field"><label>保存到</label><div class="swr-field__ctl">
                <div class="swr-dd" data-dd="notebook" tabindex="0" role="button"><span class="swr-dd__val">${esc(nbLabel)}</span><span class="swr-dd__arrow">${ico("chevD")}</span></div>
            </div></div>
            <div class="swr-field"><label>文件夹路径</label><div class="swr-field__ctl">
                <input type="text" class="swr-input" data-input="notepath" value="${esc(cfg.notePath || "")}" placeholder="/读书笔记/文学（留空放笔记本根目录）" />
                <div class="swr-dd" data-dd="notepath" tabindex="0" role="button"><span class="swr-dd__val">选择已有目录</span><span class="swr-dd__arrow">${ico("chevD")}</span></div>
                <span class="swr-field__hint">支持多级层级（用 / 分隔，如 /读书笔记/2026）；不存在的层级保存时会自动创建。</span>
            </div></div>
        </section>

        <section class="swr-setcard">
            <div class="swr-setcard__head">
                <span class="swr-setcard__ico">${ico("info")}</span>
                <div class="swr-setcard__titles">
                    <div class="swr-setcard__title">关于书房</div>
                    <div class="swr-setcard__sub">版本 ${VERSION} · 电子书阅读器</div>
                </div>
            </div>
            <div class="swr-about">
                支持格式：EPUB（重排、目录、封面）、TXT（自动分章）、Markdown（按标题分章）、PDF（内嵌阅览）。<br>
                书籍文件保存在 <code>/data/public/swc-reader/books</code>，读书数据保存在插件存储目录，随思源工作空间同步。<br>
                划词即可划线（5 色）或写想法；划线汇总在「读书笔记」，可一键导出为思源文档。
            </div>
        </section>
    </div>`;
}

/* ===== 40-ui.js ===== */
/* ================================================================== *
 * 通用 UI：提示条 / 自绘下拉 / 弹窗 / 外观 / 书籍菜单 / 导出笔记
 * 都挂在 document.body 上（与项目管家同一套语言）
 * ================================================================== */

let _swrToastBox = null;
function swrToast(msg, kind, duration) {
    if (!_swrToastBox || !_swrToastBox.isConnected) {
        _swrToastBox = document.createElement("div");
        _swrToastBox.className = "swr-toasts";
        document.body.appendChild(_swrToastBox);
    }
    const el = document.createElement("div");
    el.className = "swr-toast" + (kind === "error" ? " is-error" : "");
    el.innerHTML = `<span class="swr-toast__dot"></span><span>${esc(msg)}</span>`;
    _swrToastBox.appendChild(el);
    const kill = () => { if (!el.isConnected) return; el.classList.add("is-out"); setTimeout(() => el.remove(), 240); };
    setTimeout(kill, duration || 2200);
    el.addEventListener("click", kill);
}

/* ---------------- 自绘下拉 ---------------- */

let _swrDD = null;
function closeDD() {
    if (!_swrDD) return;
    const d = _swrDD;
    _swrDD = null;
    try { d.cleanup(); } catch (e) { /* ignore */ }
}

function openDD(trigger, options, current, onPick) {
    const same = _swrDD && _swrDD.trigger === trigger;
    closeDD();
    if (same) return;
    document.querySelectorAll(".swr-dd.is-open").forEach((x) => x.classList.remove("is-open"));
    trigger.classList.add("is-open");
    const r = trigger.getBoundingClientRect();
    const curOpt = options.find((o) => o.value === current);
    const valEl = trigger.querySelector(".swr-dd__val");
    const curLabel = curOpt ? curOpt.label : (valEl ? valEl.textContent : trigger.textContent || "").trim();
    const dotSvg = `<svg class="swr-dd-portal__dot" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.35" stroke-dasharray="2.4 2.2"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg>`;
    const chevSvg = `<svg class="swr-dd-portal__chev" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 9.75L8 6.25l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const headHTML = `<button type="button" class="swr-dd-portal__head" data-dd-close="1"><span class="swr-dd-portal__headl">${dotSvg}<span class="swr-dd-portal__cur">${esc(curLabel)}</span></span>${chevSvg}</button>`;
    const listHTML = `<div class="swr-dd-portal__list">${options.length ? options.map((o) => `<button type="button" class="swr-dd-portal__opt${o.value === current ? " is-on" : ""}" data-v="${esc(o.value)}"><span>${esc(o.label)}</span></button>`).join("") : `<div class="swr-blank">没有可选项</div>`}</div>`;

    const portal = document.createElement("div");
    portal.className = "swr-dd-portal";
    portal.innerHTML = headHTML + listHTML;
    document.body.appendChild(portal);

    const pw = Math.max(r.width, 196);
    portal.style.width = pw + "px";
    const ph = portal.offsetHeight;
    let top = r.top;
    if (top + ph > window.innerHeight - 10 && r.bottom - ph > 8) {
        top = r.bottom - ph;
        portal.classList.add("is-up");
    }
    portal.style.top = Math.max(8, top) + "px";
    let ddLeft = r.right - pw; /* 默认右对齐触发器（原生 select 习惯） */
    if (ddLeft < 8) ddLeft = r.left; /* 左侧放不下再回退左对齐 */
    portal.style.left = Math.max(8, Math.min(window.innerWidth - pw - 12, ddLeft)) + "px";

    const listEl = portal.querySelector(".swr-dd-portal__list");
    const onDown = (e) => {
        if (!portal.contains(e.target) && !trigger.contains(e.target)) closeDD();
    };
    const onKey = (e) => {
        if (e.key === "Escape") {
            e.stopPropagation();
            e.preventDefault();
            closeDD();
            try { trigger.focus(); } catch (err) { /* ignore */ }
        }
    };
    const onScroll = (e) => { if (e.target !== portal && e.target !== listEl) closeDD(); };
    const onClick = (e) => {
        if (e.target.closest("[data-dd-close]")) {
            closeDD();
            try { trigger.focus(); } catch (err) { /* ignore */ }
            return;
        }
        const b = e.target.closest("button[data-v]");
        if (!b) return;
        const val = b.dataset.v;
        closeDD();
        if (onPick) onPick(val);
    };
    portal.addEventListener("click", onClick);
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", closeDD);
    window.addEventListener("scroll", onScroll, true);
    _swrDD = {
        trigger,
        cleanup() {
            trigger.classList.remove("is-open");
            if (portal.parentNode) portal.remove();
            document.removeEventListener("mousedown", onDown, true);
            document.removeEventListener("keydown", onKey, true);
            window.removeEventListener("resize", closeDD);
            window.removeEventListener("scroll", onScroll, true);
        }
    };
}

/* ---------------- 菜单（书籍更多操作） ---------------- */

let _swrMenu = null;
function closeMenu() {
    if (_swrMenu) {
        try { _swrMenu(); } catch (e) { /* ignore */ }
        _swrMenu = null;
    }
}

function openMenu(rect, items) {
    closeMenu();
    closeDD();
    const menu = document.createElement("div");
    menu.className = "swr-menu";
    menu.innerHTML = items.map((it, i) => it.sep ? `<div class="swr-menu__sep"></div>` : `<button type="button" class="${it.danger ? "is-danger" : ""}${it.on ? " is-on" : ""}" data-i="${i}">${it.icon ? ico(it.icon) : ""}<span>${esc(it.label)}</span></button>`).join("");
    document.body.appendChild(menu);
    const mw = menu.offsetWidth;
    const mh = menu.offsetHeight;
    let left = rect.left;
    let top = rect.bottom + 6;
    if (left + mw > window.innerWidth - 8) left = window.innerWidth - mw - 8;
    if (left < 8) left = 8;
    if (top + mh > window.innerHeight - 8) top = Math.max(8, rect.top - mh - 6);
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    const onDown = (e) => { if (!menu.contains(e.target)) closeMenu(); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); closeMenu(); } };
    const onClick = (e) => {
        const b = e.target.closest("button[data-i]");
        if (!b) return;
        const it = items[+b.dataset.i];
        closeMenu();
        if (it && it.onPick) it.onPick();
    };
    menu.addEventListener("click", onClick);
    setTimeout(() => {
        document.addEventListener("mousedown", onDown, true);
        document.addEventListener("keydown", onKey, true);
    }, 0);
    _swrMenu = () => {
        menu.remove();
        document.removeEventListener("mousedown", onDown, true);
        document.removeEventListener("keydown", onKey, true);
    };
}

function openBookMenu(app, anchorEl, book) {
    const rect = anchorEl.getBoundingClientRect();
    const statusItems = app.bookStatusOps(book).map((s) => ({
        label: s.label, icon: s.value === "finished" ? "checkCircle" : (s.value === "reading" ? "bookOpen" : (s.value === "want" ? "bookmark" : "book")),
        onPick: () => app.setStatus(book, s.value)
    }));
    const items = [
        { label: book.status === "finished" ? "再读一遍" : ((book.progress.p || 0) > 0 ? "继续阅读" : "开始阅读"), icon: "bookOpen", onPick: () => app.openBook(book.id) },
        { label: "书籍详情与书评", icon: "info", onPick: () => openBookDetailModal(app, book) },
        { label: book.fav ? "取消收藏" : "收藏这本书", icon: "star", onPick: () => app.toggleFav(book) },
        { label: "编辑书籍信息", icon: "edit", onPick: () => openEditBookModal(app, book) }
    ].concat(statusItems, [
        { sep: true },
        { label: "同步本书笔记到思源", icon: "refresh", onPick: () => syncBookNotesToSiyuan(app, book) },
        { label: "导出本书笔记", icon: "doc", onPick: () => exportNotesFlow(app, { scope: "book", bookId: book.id }) },
        { label: "删除这本书", icon: "trash", danger: true, onPick: () => app.deleteBook(book) }
    ]);
    openMenu(rect, items);
}

/* ---------------- 弹窗基础 ---------------- */

function openModalBox(html, opts) {
    opts = opts || {};
    const mask = document.createElement("div");
    mask.className = "swr-modal";
    mask.innerHTML = `<div class="swr-modal__box${opts.small ? " swr-modal__box--sm" : ""}${opts.look ? " swr-modal__box--look" : ""}${opts.bookedit ? " swr-modal__box--bookedit" : ""}${opts.review ? " swr-modal__box--review" : ""}">${html}</div>`;
    document.body.appendChild(mask);
    return mask;
}

function closeModal(mask) {
    if (mask && mask.parentNode) mask.remove();
}

async function openTermLookupModal(app, rawTerm) {
    const term = String(rawTerm || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!term) return;
    const mask = openModalBox(`
        <div class="swr-modal__head">
            <div class="swr-modal__titles">
                <div class="swr-modal__title">随手查 · 「${esc(term.slice(0, 28))}${term.length > 28 ? "…" : ""}」</div>
                <div class="swr-modal__sub">同步检索你的思源笔记库与书房全部划线笔记</div>
            </div>
            <button type="button" class="swr-modal__x" data-m="close">${ico("close")}</button>
        </div>
        <div class="swr-lookup">
            <div class="swr-lookup__bar">
                <input type="text" class="swr-input" data-ref="q" value="${esc(term)}" placeholder="输入关键词搜索思源笔记与书房划线…">
                <button type="button" class="swr-btn swr-btn--primary" data-m="search">搜索</button>
            </div>
            <div class="swr-lookup__res" data-ref="res"><div class="swr-lookup__state">正在检索思源笔记…</div></div>
        </div>
    `, { bookedit: true });

    const qInput = mask.querySelector('[data-ref="q"]');
    const resEl = mask.querySelector('[data-ref="res"]');
    const run = async (q) => {
        const kw = String(q || "").trim();
        if (!kw) { resEl.innerHTML = `<div class="swr-lookup__state">请输入要查询的词语或术语</div>`; return; }
        resEl.innerHTML = `<div class="swr-lookup__state">正在检索思源笔记与书房划线…</div>`;
        const kwLow = kw.toLowerCase();
        const localMarks = (app.marks || []).filter((m) =>
            (String(m.text || "") + " " + String(m.note || "")).toLowerCase().includes(kwLow)
        ).slice(0, 8);
        let blocks = [];
        try { blocks = await apiSearchSiyuanBlocks(kw); } catch (err) { blocks = []; }
        if (!blocks.length && !localMarks.length) {
            resEl.innerHTML = `<div class="swr-lookup__state">思源笔记与书房划线中暂未找到包含「${esc(kw)}」的记录。</div>`;
            return;
        }
        let html = "";
        if (blocks.length) {
            html += `<div class="swr-lookup__sec">思源笔记（${blocks.length}）</div>`;
            html += blocks.map((b) => {
                const path = String(b.hPath || b.box || "").replace(/^\//, "");
                const plain = stripTags(String(b.content || b.markdown || "")).replace(/\s+/g, " ").trim();
                const pos = plain.toLowerCase().indexOf(kwLow);
                let cut = plain;
                if (plain.length > 220) {
                    const st = pos > 60 ? Math.max(0, pos - 60) : 0;
                    cut = (st > 0 ? "…" : "") + plain.slice(st, st + 220) + (st + 220 < plain.length ? "…" : "");
                }
                const safe = highlightKwHTML(cut, kw);
                return `<button type="button" class="swr-lookup__item" data-bid="${esc(b.id)}">
                    <div class="swr-lookup__path">${ico("doc")}<span>${esc(path || "思源文档")}</span></div>
                    <div class="swr-lookup__snip">${safe}</div>
                </button>`;
            }).join("");
        }
        if (localMarks.length) {
            html += `<div class="swr-lookup__sec">书房划线与想法（${localMarks.length}）</div>`;
            html += localMarks.map((m) => {
                const bk = app.getBook(m.bookId);
                const title = bk ? bk.title : "未知书籍";
                const text = (m.text || "") + (m.note ? " · 想法：" + m.note : "");
                return `<button type="button" class="swr-lookup__item" data-mid="${esc(m.id)}">
                    <div class="swr-lookup__path">${ico("bookOpen")}<span>《${esc(title)}》</span></div>
                    <div class="swr-lookup__snip">${esc(text.slice(0, 220))}</div>
                </button>`;
            }).join("");
        }
        resEl.innerHTML = html;
    };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); cleanup(); } };
    const cleanup = () => { document.removeEventListener("keydown", onKey, true); closeModal(mask); };
    mask.addEventListener("mousedown", (e) => { if (e.target === mask) cleanup(); });
    mask.addEventListener("click", (e) => {
        if (e.target.closest('[data-m="close"]')) { cleanup(); return; }
        if (e.target.closest('[data-m="search"]')) { run(qInput.value); return; }
        const item = e.target.closest("[data-bid]");
        if (item) {
            const bid = item.dataset.bid;
            cleanup();
            try { openTab({ app: app.plugin.app, doc: { id: bid, action: ["cb-get-hl"] } }); } catch (err) { /* ignore */ }
            return;
        }
        const mItem = e.target.closest("[data-mid]");
        if (mItem) {
            const mid = mItem.dataset.mid;
            cleanup();
            app.jumpToMark(mid);
        }
    });
    qInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); run(qInput.value); } });
    document.addEventListener("keydown", onKey, true);
    run(term);
}

function fmtBookBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n <= 0) return "";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    return (n / (1024 * 1024)).toFixed(1) + " MB";
}

async function processCoverFile(file) {
    if (!file || !/^image\//i.test(file.type || "")) {
        throw new Error("请选择图片文件（JPG / PNG / WebP）");
    }
    const url = URL.createObjectURL(file);
    try {
        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error("无法读取该图片"));
            el.src = url;
        });
        const maxW = 900;
        const maxH = 1350;
        let w = img.naturalWidth || img.width || 600;
        let h = img.naturalHeight || img.height || 900;
        const ratio = Math.min(1, maxW / w, maxH / h);
        w = Math.max(1, Math.round(w * ratio));
        h = Math.max(1, Math.round(h * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        const isPng = /png/i.test(file.type || "");
        if (!isPng) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        const outMime = isPng ? "image/png" : "image/jpeg";
        const outExt = isPng ? "png" : "jpg";
        const blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), outMime, 0.88));
        if (!blob) throw new Error("图片压缩失败");
        return { blob, ext: outExt };
    } finally {
        URL.revokeObjectURL(url);
    }
}

async function renderPdfPageToCanvas(page, canvas, vp, dpr) {
    const scaleDpr = Number(dpr) || 1;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (ctx) {
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
    }
    const params = { canvasContext: ctx, canvas, viewport: vp };
    if (scaleDpr !== 1) params.transform = [scaleDpr, 0, 0, scaleDpr, 0, 0];
    await page.render(params).promise;
}

async function capturePdfFirstPageCover(book) {
    const lib = await ReaderView.prototype.loadPdfJsLib();
    if (!lib || !lib.getDocument) throw new Error("当前环境未找到 PDF 渲染引擎");
    const base = String(book.file || "").split("/").pop();
    const url = PUBLIC_ROOT + "/books/" + encodeURIComponent(base) + "?v=" + (book.addedAt || 0);
    const task = lib.getDocument(ReaderView.getPdfDocOptions(url));
    const pdfDoc = await task.promise;
    try {
        const page = await pdfDoc.getPage(1);
        const vp0 = page.getViewport({ scale: 1 });
        const targetW = 720;
        const scale = clamp(targetW / Math.max(1, vp0.width), 0.5, 2.5);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        await renderPdfPageToCanvas(page, canvas, vp, 1);
        const blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/jpeg", 0.88));
        if (!blob) throw new Error("首页截取失败");
        return { blob, ext: "jpg" };
    } finally {
        try { await pdfDoc.destroy(); } catch (e) { /* ignore */ }
    }
}


function openBookDetailModal(app, book) {
    if (!book) return;
    const fmt = BOOK_FORMAT_LABEL[book.format] || String(book.format || "").toUpperCase();
    const sz = fmtBookBytes(book.size);
    const pct = Math.round(bookPct(book));
    const bookMarks = app.marks.filter((m) => m.bookId === book.id).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    let curRating = clamp(Number(book.rating) || 0, 0, 5);
    const renderStars = (val) => [1, 2, 3, 4, 5].map((n) =>
        `<button type="button" class="swr-starbtn${n <= val ? " is-on" : ""}" data-star="${n}" title="${n} 星">★</button>`
    ).join("");
    const marksHTML = bookMarks.slice(0, 3).map((m) => `
        <div class="swr-detail__mk" data-jump="${esc(m.id)}">
            <span class="swr-xitem__dot" data-color="${esc(m.color || "yellow")}"></span>
            <div class="swr-detail__mkbody">
                <div class="swr-detail__mktxt">${esc(m.text.slice(0, 120))}${m.text.length > 120 ? "…" : ""}</div>
                ${m.note ? `<div class="swr-detail__mknote">${ico("edit")} ${esc(m.note.slice(0, 90))}${m.note.length > 90 ? "…" : ""}</div>` : ""}
            </div>
        </div>
    `).join("");

    const mask = openModalBox(`
        <div class="swr-modal__head">
            <div class="swr-modal__titles">
                <div class="swr-modal__title">书籍详情与书评</div>
                <div class="swr-modal__sub">${esc([fmt, sz, bookStatusText(book)].filter(Boolean).join(" · "))}</div>
            </div>
            <button type="button" class="swr-modal__x" data-m="close">${ico("close")}</button>
        </div>
        <div class="swr-detail">
            <div class="swr-detail__left">
                <div class="swr-detail__cover">${coverInnerHTML(book)}</div>
                <div class="swr-detail__stars" data-ref="stars">${renderStars(curRating)}</div>
                <div class="swr-detail__ratehint" data-ref="ratehint">${curRating ? `我的评分：${curRating} / 5 星` : "点击星星为本书评分"}</div>
                <div class="swr-detail__prog">
                    <div class="swr-detail__progbar"><i style="width:${clamp(pct, 0, 100)}%"></i></div>
                    <span>阅读进度 ${pct}%</span>
                </div>
                <div class="swr-detail__stats">
                    <span>划线 <b>${bookMarks.length}</b> 条</span>
                    <span data-ref="syncstat">${book.noteDocId ? "已绑定思源文档" : "尚未同步思源"}</span>
                </div>
            </div>
            <div class="swr-detail__right">
                <h3 class="swr-detail__title">${esc(book.title)}</h3>
                <div class="swr-detail__meta">${esc([book.author || "未知作者", book.publisher || ""].filter(Boolean).join(" · "))}</div>
                <div class="swr-detail__tags">
                    ${book.category ? `<span class="swr-detail__tag">${esc(book.category)}</span>` : ""}
                    ${book.series ? `<button type="button" class="swr-detail__tag swr-detail__tag--link" data-m="open-series" title="查看同合集书籍"># ${esc(book.series)}</button>` : ""}
                    ${book.fav ? `<span class="swr-detail__tag swr-detail__tag--fav">★ 已收藏</span>` : ""}
                </div>
                ${book.desc ? `<div class="swr-detail__desc">${esc(book.desc)}</div>` : ""}
                <div class="swr-detail__sec">
                    <div class="swr-detail__sechead">
                        <span>整书书评 / 读后感</span>
                        <button type="button" class="swr-btn swr-btn--primary swr-detail__savebtn" data-m="save-review">保存书评</button>
                    </div>
                    <textarea class="swr-input swr-detail__textarea" data-ref="review" rows="5" maxlength="4000" placeholder="写下你的整书书评、核心收获或推荐理由…">${esc(book.review || "")}</textarea>
                </div>
                ${bookMarks.length ? `<div class="swr-detail__sec">
                    <div class="swr-detail__sechead">
                        <span>最近划线（共 ${bookMarks.length} 条）</span>
                    </div>
                    <div class="swr-detail__mks">${marksHTML}</div>
                </div>` : ""}
            </div>
        </div>
        <div class="swr-modal__foot">
            <div class="swr-bookedit__fbtns">
                <button type="button" class="swr-btn" data-m="edit">${ico("edit")} 编辑信息</button>
                <button type="button" class="swr-btn" data-m="sync">${ico("refresh")} 同步到思源</button>
                <button type="button" class="swr-btn" data-m="export">${ico("doc")} 导出笔记</button>
            </div>
            <div class="swr-bookedit__fbtns">
                <button type="button" class="swr-btn swr-btn--primary" data-m="read">${ico("bookOpen")} ${esc(bookOpenLabel(book))}</button>
            </div>
        </div>
    `, { bookedit: true });

    const starsEl = mask.querySelector('[data-ref="stars"]');
    const rateHintEl = mask.querySelector('[data-ref="ratehint"]');
    const reviewEl = mask.querySelector('[data-ref="review"]');
    const onKey = (e) => {
        if (e.key === "Escape") { e.stopPropagation(); cleanup(); }
        else if ((e.metaKey || e.ctrlKey) && (e.key === "s" || e.key === "S" || e.key === "Enter")) {
            e.preventDefault();
            saveReview();
        }
    };
    const cleanup = () => {
        document.removeEventListener("keydown", onKey, true);
        closeModal(mask);
    };
    const saveReview = async () => {
        await app.updateBookMeta(book, { rating: curRating, review: reviewEl ? reviewEl.value : "", silent: true });
        swrToast("已保存书评与评分");
    };
    document.addEventListener("keydown", onKey, true);
    mask.addEventListener("click", async (e) => {
        if (e.target === mask) { cleanup(); return; }
        const stBtn = e.target.closest("[data-star]");
        if (stBtn) {
            const n = parseInt(stBtn.dataset.star, 10) || 0;
            curRating = (curRating === n) ? 0 : n;
            if (starsEl) starsEl.innerHTML = renderStars(curRating);
            if (rateHintEl) rateHintEl.textContent = curRating ? `我的评分：${curRating} / 5 星` : "点击星星为本书评分";
            await app.updateBookMeta(book, { rating: curRating, silent: true });
            return;
        }
        const jmp = e.target.closest("[data-jump]");
        if (jmp) {
            const mid = jmp.dataset.jump;
            cleanup();
            if (mid) app.jumpToMark(mid);
            return;
        }
        const btn = e.target.closest("[data-m]");
        if (!btn) return;
        const m = btn.dataset.m;
        if (m === "close") cleanup();
        else if (m === "save-review") await saveReview();
        else if (m === "read") { cleanup(); app.openBook(book.id); }
        else if (m === "edit") { cleanup(); openEditBookModal(app, book); }
        else if (m === "sync") {
            await syncBookNotesToSiyuan(app, book);
            const ss = mask.querySelector('[data-ref="syncstat"]');
            if (ss && book.noteDocId) ss.textContent = "已绑定思源文档";
        }
        else if (m === "export") { cleanup(); exportNotesFlow(app, { scope: "book", bookId: book.id }); }
        else if (m === "open-series" && book.series) {
            cleanup();
            app.q = "";
            app.activeSeries = book.series;
            app.updateConfig({ ui: Object.assign({}, app.config.ui, { filter: "all", category: "all" }) }, { rerender: false });
            const sinp = app.root && app.root.querySelector('input[data-input="search"]');
            if (sinp) sinp.value = "";
            if (app.view !== "shelf") app.setView("shelf");
            else app.renderBody();
        }
    });
}

function openReadingReviewModal(app) {
    const daysMap = (app.stats && app.stats.days) || {};
    const books = Array.isArray(app.books) ? app.books : [];
    const marks = Array.isArray(app.marks) ? app.marks : [];
    const goal = Math.max(5, Number(app.config && app.config.dailyGoal) || 30);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = fmtDateKey(today);
    const todayMin = Math.round((daysMap[todayKey] || 0) / 60);
    const goalPct = clamp(Math.round((todayMin / goal) * 100), 0, 100);
    const weekNames = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
    const weekShort = ["一", "二", "三", "四", "五", "六", "日"];

    // Streaks
    let curStreak = 0;
    const curD = new Date(today);
    if (!((daysMap[fmtDateKey(curD)] || 0) > 0)) curD.setDate(curD.getDate() - 1);
    while ((daysMap[fmtDateKey(curD)] || 0) > 0) {
        curStreak++;
        curD.setDate(curD.getDate() - 1);
        if (curStreak > 3650) break;
    }
    const activeDates = Object.keys(daysMap).filter((k) => (daysMap[k] || 0) > 0).sort();
    let bestStreak = 0, run = 0, prevMs = 0;
    activeDates.forEach((k) => {
        const ms = new Date(k + "T00:00:00").getTime();
        if (prevMs && Math.round((ms - prevMs) / 86400000) === 1) run++;
        else run = 1;
        if (run > bestStreak) bestStreak = run;
        prevMs = ms;
    });

    // Book status & category stats
    const finished = books.filter((b) => b.status === "finished")
        .sort((a, b) => (b.lastReadAt || b.updatedAt || 0) - (a.lastReadAt || a.updatedAt || 0));
    const readingList = books.filter((b) => b.status === "reading")
        .sort((a, b) => (b.lastReadAt || b.updatedAt || 0) - (a.lastReadAt || a.updatedAt || 0));
    const wantCount = books.filter((b) => b.status === "want").length;
    const unreadCount = Math.max(0, books.length - finished.length - readingList.length - wantCount);
    const noteMarks = marks.filter((m) => m.note && String(m.note).trim());

    const catCount = new Map();
    books.forEach((b) => {
        const c = (b.category && String(b.category).trim()) || "未分类";
        catCount.set(c, (catCount.get(c) || 0) + 1);
    });
    const catSorted = Array.from(catCount.entries()).sort((a, b) => b[1] - a[1]);
    const topCatName = catSorted.length ? catSorted[0][0] : "";

    // 16-week heatmap data (Monday-aligned)
    const dow = (today.getDay() + 6) % 7;
    const startDate16w = new Date(today);
    startDate16w.setDate(today.getDate() - dow - 15 * 7);
    const weeks16 = [];
    let activeDays16w = 0, totalSec16w = 0, peakDay16w = { k: "", min: 0 };
    for (let w = 0; w < 16; w++) {
        const col = [];
        let monthLabel = "";
        for (let r = 0; r < 7; r++) {
            const d = new Date(startDate16w);
            d.setDate(startDate16w.getDate() + w * 7 + r);
            const k = fmtDateKey(d);
            const isFuture = d > today;
            const sec = isFuture ? 0 : (daysMap[k] || 0);
            const min = Math.round(sec / 60);
            if (!isFuture && sec > 0) {
                activeDays16w++;
                totalSec16w += sec;
                if (min > peakDay16w.min) peakDay16w = { k, min };
            }
            const lvl = isFuture ? -1 : (sec <= 0 ? 0 : (min < 15 ? 1 : (min < 30 ? 2 : (min < 60 ? 3 : 4))));
            if (r === 0 && (w === 0 || d.getDate() <= 7)) monthLabel = (d.getMonth() + 1) + "月";
            col.push({ k, min, lvl, isFuture, isToday: k === todayKey, wd: weekNames[r] });
        }
        weeks16.push({ monthLabel, col });
    }
    const avgMin16w = activeDays16w ? Math.round(totalSec16w / 60 / activeDays16w) : 0;

    // Helper: compute period stats + trend bars + weekday rhythm
    const computePeriod = (period) => {
        const periodLabel = period === "30d" ? "近 30 天" : (period === "16w" ? "近 16 周" : (period === "year" ? `${today.getFullYear()} 年` : "全部历史"));
        let startD = new Date(today);
        if (period === "30d") startD.setDate(today.getDate() - 29);
        else if (period === "16w") startD = new Date(startDate16w);
        else if (period === "year") startD = new Date(today.getFullYear(), 0, 1);
        else startD = activeDates.length ? new Date(activeDates[0] + "T00:00:00") : new Date(today.getFullYear(), 0, 1);

        let totalSec = 0, activeDays = 0;
        const wdSec = [0, 0, 0, 0, 0, 0, 0];
        const wdCnt = [0, 0, 0, 0, 0, 0, 0];

        if (period === "all") {
            activeDates.forEach((k) => {
                const sec = daysMap[k] || 0;
                if (sec <= 0) return;
                totalSec += sec;
                activeDays++;
                const dt = new Date(k + "T00:00:00");
                const r = (dt.getDay() + 6) % 7;
                wdSec[r] += sec;
                wdCnt[r]++;
            });
            if (app.stats && Number(app.stats.total) > totalSec) totalSec = Number(app.stats.total);
        } else {
            const cur = new Date(startD);
            while (cur <= today) {
                const k = fmtDateKey(cur);
                const sec = daysMap[k] || 0;
                if (sec > 0) {
                    totalSec += sec;
                    activeDays++;
                    const r = (cur.getDay() + 6) % 7;
                    wdSec[r] += sec;
                    wdCnt[r]++;
                }
                cur.setDate(cur.getDate() + 1);
            }
        }

        // Build trend buckets
        const buckets = [];
        if (period === "30d") {
            for (let i = 29; i >= 0; i--) {
                const d = new Date(today);
                d.setDate(today.getDate() - i);
                const k = fmtDateKey(d);
                const min = Math.round((daysMap[k] || 0) / 60);
                buckets.push({
                    label: (i === 29 || i === 15 || i === 0 || d.getDate() === 1) ? `${d.getMonth() + 1}/${d.getDate()}` : "",
                    tip: `${k} · ${min} 分钟`,
                    val: min
                });
            }
        } else if (period === "16w") {
            weeks16.forEach((wk, idx) => {
                const min = wk.col.reduce((s, c) => s + (c.isFuture ? 0 : c.min), 0);
                const firstK = wk.col[0] ? wk.col[0].k.slice(5) : "";
                const lastK = wk.col[6] ? wk.col[6].k.slice(5) : "";
                buckets.push({
                    label: wk.monthLabel || (idx === 15 ? "本周" : ""),
                    tip: `${firstK} ~ ${lastK} · 共 ${min} 分钟`,
                    val: min
                });
            });
        } else if (period === "year") {
            const yr = today.getFullYear();
            for (let m = 0; m < 12; m++) {
                const prefix = `${yr}-${String(m + 1).padStart(2, "0")}-`;
                let sec = 0;
                Object.keys(daysMap).forEach((k) => { if (k.startsWith(prefix)) sec += (daysMap[k] || 0); });
                const min = Math.round(sec / 60);
                buckets.push({ label: `${m + 1}月`, tip: `${yr}年${m + 1}月 · 共 ${min} 分钟`, val: min });
            }
        } else {
            // Last 12 months ending this month
            for (let i = 11; i >= 0; i--) {
                const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
                const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-`;
                let sec = 0;
                Object.keys(daysMap).forEach((k) => { if (k.startsWith(prefix)) sec += (daysMap[k] || 0); });
                const min = Math.round(sec / 60);
                buckets.push({
                    label: (d.getMonth() === 0 || i === 11) ? `${String(d.getFullYear()).slice(2)}/${d.getMonth() + 1}月` : `${d.getMonth() + 1}月`,
                    tip: `${d.getFullYear()}年${d.getMonth() + 1}月 · 共 ${min} 分钟`,
                    val: min
                });
            }
        }

        const wdAvg = wdSec.map((s, i) => wdCnt[i] ? Math.round(s / 60 / wdCnt[i]) : 0);
        const wdMax = Math.max(1, ...wdAvg);
        let bestWdIdx = -1, bestWdVal = 0;
        wdAvg.forEach((v, i) => { if (v > bestWdVal) { bestWdVal = v; bestWdIdx = i; } });

        return {
            periodLabel,
            totalSec,
            totalFmt: fmtMinutes(totalSec),
            activeDays,
            avgMin: activeDays ? Math.round(totalSec / 60 / activeDays) : 0,
            buckets,
            wdAvg,
            wdMax,
            bestWdIdx,
            bestWdVal
        };
    };

    // SVG Trend Chart builder
    const buildTrendSvg = (buckets) => {
        const W = 420, H = 128, padL = 8, padR = 8, padT = 16, padB = 22;
        const innerW = W - padL - padR;
        const innerH = H - padT - padB;
        const maxVal = Math.max(10, ...buckets.map((b) => b.val));
        const n = Math.max(1, buckets.length);
        const step = innerW / n;
        const barW = clamp(step * 0.56, 4, 22);
        const peakVal = Math.max(...buckets.map((b) => b.val));

        const gridLines = [0.25, 0.5, 0.75, 1].map((r) => {
            const y = (padT + innerH * (1 - r)).toFixed(1);
            return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="swr-rev-svg__grid"/>`;
        }).join("");

        const pts = [];
        const bars = buckets.map((b, i) => {
            const cx = padL + step * (i + 0.5);
            const h = b.val > 0 ? Math.max(3, (b.val / maxVal) * innerH) : 2;
            const y = padT + innerH - h;
            pts.push([cx, y]);
            const isPeak = peakVal > 0 && b.val === peakVal;
            const cls = b.val <= 0 ? "swr-rev-svg__bar is-zero" : (isPeak ? "swr-rev-svg__bar is-peak" : "swr-rev-svg__bar");
            return `<g class="swr-rev-svg__col" data-tip="${esc(b.tip)}">
                <rect x="${(cx - step / 2).toFixed(1)}" y="${padT}" width="${step.toFixed(1)}" height="${innerH}" fill="transparent"/>
                <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, barW / 2).toFixed(1)}" class="${cls}"/>
                ${b.label ? `<text x="${cx.toFixed(1)}" y="${H - 5}" text-anchor="middle" class="swr-rev-svg__lbl">${esc(b.label)}</text>` : ""}
            </g>`;
        }).join("");

        let linePath = "";
        if (peakVal > 0 && pts.length > 1) {
            const dStr = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(" ");
            linePath = `<path d="${dStr}" class="swr-rev-svg__line"/>`;
        }

        return `<svg viewBox="0 0 ${W} ${H}" class="swr-rev-svg" preserveAspectRatio="none">
            ${gridLines}
            ${bars}
            ${linePath}
        </svg>`;
    };

    // Category Donut SVG builder
    const catPalette = [
        "var(--swr-accent)",
        "color-mix(in srgb, var(--swr-accent) 72%, #38bdf8)",
        "color-mix(in srgb, var(--swr-accent) 52%, #a78bfa)",
        "color-mix(in srgb, var(--swr-accent) 48%, #34d399)",
        "color-mix(in srgb, var(--swr-accent) 45%, #f59e0b)",
        "color-mix(in srgb, var(--swr-text) 24%, transparent)"
    ];
    const topCats = catSorted.slice(0, 5);
    const otherCatCount = catSorted.slice(5).reduce((s, x) => s + x[1], 0);
    if (otherCatCount > 0) topCats.push(["其他", otherCatCount]);
    const totalBooksCount = Math.max(0, books.length);
    const donutR = 42, donutC = 2 * Math.PI * donutR;
    let donutOffset = 0;
    const donutSlices = totalBooksCount > 0 ? topCats.map(([name, cnt], idx) => {
        const ratio = cnt / totalBooksCount;
        const segLen = Math.max(2, ratio * donutC - (topCats.length > 1 ? 2.5 : 0));
        const slice = `<circle cx="56" cy="56" r="${donutR}" fill="none" stroke="${catPalette[idx % catPalette.length]}" stroke-width="11" stroke-linecap="butt" stroke-dasharray="${segLen.toFixed(2)} ${(donutC - segLen).toFixed(2)}" stroke-dashoffset="${(-donutOffset).toFixed(2)}"/>`;
        donutOffset += ratio * donutC;
        return slice;
    }).join("") : `<circle cx="56" cy="56" r="${donutR}" fill="none" stroke="color-mix(in srgb, var(--swr-text) 10%, transparent)" stroke-width="11"/>`;

    const catLegendHTML = topCats.length ? topCats.map(([name, cnt], idx) => {
        const pct = totalBooksCount ? Math.round((cnt / totalBooksCount) * 100) : 0;
        return `<div class="swr-rev-catitem">
            <i style="background:${catPalette[idx % catPalette.length]}"></i>
            <span class="swr-rev-catitem__name">${esc(name)}</span>
            <span class="swr-rev-catitem__val">${cnt} 本 <em>${pct}%</em></span>
        </div>`;
    }).join("") : `<div class="swr-rev-muted">书架暂未录入书籍</div>`;

    // Status stacked bar
    const statusItems = [
        { k: "finished", lbl: "已读完", cnt: finished.length, col: "var(--swr-ok, #10b981)" },
        { k: "reading", lbl: "在读", cnt: readingList.length, col: "var(--swr-accent)" },
        { k: "want", lbl: "想读", cnt: wantCount, col: "var(--swr-warn, #f59e0b)" },
        { k: "unread", lbl: "未读", cnt: unreadCount, col: "color-mix(in srgb, var(--swr-text) 18%, transparent)" }
    ];
    const statusBarHTML = totalBooksCount > 0 ? statusItems.filter((s) => s.cnt > 0).map((s) =>
        `<span style="width:${(s.cnt / totalBooksCount * 100).toFixed(2)}%;background:${s.col}" title="${s.lbl} ${s.cnt} 本"></span>`
    ).join("") : `<span style="width:100%;background:color-mix(in srgb, var(--swr-text) 10%, transparent)"></span>`;
    const statusLegendHTML = statusItems.map((s) =>
        `<span><i style="background:${s.col}"></i>${s.lbl} <b>${s.cnt}</b></span>`
    ).join("");

    // Currently reading spotlight (up to 4)
    const marksByBook = new Map();
    marks.forEach((m) => marksByBook.set(m.bookId, (marksByBook.get(m.bookId) || 0) + 1));
    const readingHTML = readingList.length ? `<div class="swr-rev-reading">${readingList.slice(0, 4).map((b) => {
        const pct = Math.round(bookPct(b));
        const mkCnt = marksByBook.get(b.id) || 0;
        return `<button type="button" class="swr-rev-rcard" data-open-book="${esc(b.id)}">
            <div class="swr-rev-rcard__cov">${coverInnerHTML(b)}</div>
            <div class="swr-rev-rcard__info">
                <div class="swr-rev-rcard__title">${esc(b.title)}</div>
                <div class="swr-rev-rcard__meta">${esc(b.author || "未知作者")}${mkCnt ? ` · ${mkCnt} 条划线` : ""}</div>
                <div class="swr-rev-rcard__bar"><i style="width:${clamp(pct, 2, 100)}%"></i></div>
                <div class="swr-rev-rcard__foot"><span>进度 ${pct}%</span><span class="swr-rev-rcard__go">继续阅读 →</span></div>
            </div>
        </button>`;
    }).join("")}</div>` : "";

    // Curated highlight gems (up to 4, prefer ones with thoughts)
    const curatedMarks = marks.slice().sort((a, b) => {
        const an = (a.note && String(a.note).trim()) ? 1 : 0;
        const bn = (b.note && String(b.note).trim()) ? 1 : 0;
        if (bn !== an) return bn - an;
        return (b.createdAt || 0) - (a.createdAt || 0);
    }).slice(0, 4);
    const quotesHTML = curatedMarks.length ? `<div class="swr-rev-quotes">${curatedMarks.map((m) => {
        const bk = app.getBook ? app.getBook(m.bookId) : books.find((b) => b.id === m.bookId);
        const dtStr = m.createdAt ? fmtDateKey(new Date(m.createdAt)) : "";
        const txt = String(m.text || "").trim();
        const note = String(m.note || "").trim();
        return `<button type="button" class="swr-rev-quote" data-jump-mark="${esc(m.id)}">
            <div class="swr-rev-quote__txt">${esc(txt.length > 110 ? txt.slice(0, 110) + "…" : txt)}</div>
            ${note ? `<div class="swr-rev-quote__note">${esc(note.length > 72 ? note.slice(0, 72) + "…" : note)}</div>` : ""}
            <div class="swr-rev-quote__foot"><span>《${esc((bk && bk.title) || "未知书籍")}》</span><span>${esc(dtStr)}</span></div>
        </button>`;
    }).join("")}</div>` : "";

    // Finished wall
    const nearestBook = readingList.slice().sort((a, b) => bookPct(b) - bookPct(a))[0];
    const wallHTML = finished.length
        ? `<div class="swr-rev-wall">${finished.map((b) => `
            <button type="button" class="swr-rev-witem" data-detail="${esc(b.id)}" title="${esc(b.title)}${b.review ? " — " + b.review.slice(0, 60) : ""}">
                <div class="swr-rev-witem__cov">${coverInnerHTML(b)}</div>
                <div class="swr-rev-witem__title">${esc(b.title)}</div>
                ${b.rating > 0 ? `<div class="swr-rev-witem__stars">${"★".repeat(b.rating)}</div>` : `<div class="swr-rev-witem__sub">${esc(b.author || "已读完")}</div>`}
            </button>
        `).join("")}</div>`
        : `<div class="swr-rev-empty">
            <span>还没有标记为「已读完」的书，完成第一本书后会陈列在这面画廊里。</span>
            ${nearestBook ? `<button type="button" class="swr-rev-empty__btn" data-open-book="${esc(nearestBook.id)}">继续攻读《${esc(String(nearestBook.title || "").replace(/^《+/, "").replace(/》+$/, ""))}》（${Math.round(bookPct(nearestBook))}%）</button>` : ""}
        </div>`;

    // Heatmap columns HTML
    const heatmapColsHTML = weeks16.map((wk) => `
        <div class="swr-hm__col">
            <div class="swr-hm__m">${esc(wk.monthLabel)}</div>
            ${wk.col.map((c) => c.lvl < 0
                ? `<span class="swr-hm__cell is-future"></span>`
                : `<span class="swr-hm__cell swr-hm__cell--${c.lvl}${c.isToday ? " is-today" : ""}" data-htip="${esc(c.k)} ${c.wd} · ${c.min > 0 ? c.min + " 分钟" : "未阅读"}" title="${esc(c.k)} ${c.wd} · ${c.min > 0 ? c.min + " 分钟" : "未阅读"}"></span>`
            ).join("")}
        </div>
    `).join("");

    // Personalized hero insight
    const insightParts = [];
    if (curStreak >= 2) insightParts.push(`已连续阅读 ${curStreak} 天`);
    else if (todayMin > 0) insightParts.push(`今日已读 ${todayMin} 分钟`);
    if (topCatName && books.length > 0) insightParts.push(`书库以「${topCatName}」为主`);
    if (readingList.length > 0) insightParts.push(`正在精读《${readingList[0].title}》`);
    else if (finished.length > 0) insightParts.push(`已完读 ${finished.length} 本书`);
    const heroInsight = insightParts.length ? insightParts.join(" · ") : "记录每一页停留与思考，慢慢长出你的个人书房档案";

    // Goal ring math
    const ringR = 23, ringC = 2 * Math.PI * ringR;
    const ringDash = (goalPct / 100) * ringC;

    let curPeriod = "16w";
    const initP = computePeriod(curPeriod);
    const allFmt = fmtMinutes((app.stats && app.stats.total) || 0);

    const buildPeriodMetricsHTML = (pd) => `
        <div class="swr-rev-metric">
            <div class="swr-rev-metric__lbl">${esc(pd.periodLabel)}阅读</div>
            <div class="swr-rev-metric__val">${esc(pd.totalFmt.n)}<span>${esc(pd.totalFmt.u)}</span></div>
            <div class="swr-rev-metric__sub">${pd.activeDays ? `活跃 ${pd.activeDays} 天 · 日均 ${pd.avgMin} 分` : "暂无阅读记录"}</div>
        </div>
        <div class="swr-rev-metric">
            <div class="swr-rev-metric__lbl">连读纪录</div>
            <div class="swr-rev-metric__val">${curStreak}<span>天</span></div>
            <div class="swr-rev-metric__sub">历史最长 ${bestStreak} 天</div>
        </div>
        <div class="swr-rev-metric">
            <div class="swr-rev-metric__lbl">书库完读</div>
            <div class="swr-rev-metric__val">${finished.length}<span>/ ${books.length} 本</span></div>
            <div class="swr-rev-metric__sub">${readingList.length ? `在读 ${readingList.length} 本` : "可从书架开启一本"}</div>
        </div>
        <div class="swr-rev-metric">
            <div class="swr-rev-metric__lbl">思维沉淀</div>
            <div class="swr-rev-metric__val">${marks.length}<span>条划线</span></div>
            <div class="swr-rev-metric__sub">${noteMarks.length ? `含想法批注 ${noteMarks.length} 条` : "阅读时划线自动汇总"}</div>
        </div>
    `;

    const buildWeekdayHTML = (pd) => `
        <div class="swr-rev-wdhead">
            <span>星期阅读偏好</span>
            <span>${pd.bestWdIdx >= 0 ? `${weekNames[pd.bestWdIdx]}最投入 · 均 ${pd.bestWdVal} 分` : "积累数据后自动呈现"}</span>
        </div>
        <div class="swr-rev-wdbars">
            ${pd.wdAvg.map((v, i) => {
                const h = v > 0 ? clamp(Math.round((v / pd.wdMax) * 100), 14, 100) : 8;
                const isBest = i === pd.bestWdIdx && v > 0;
                return `<div class="swr-rev-wdcol${isBest ? " is-best" : ""}" title="${weekNames[i]} · 活跃日均 ${v} 分钟">
                    <div class="swr-rev-wdcol__track"><i style="height:${h}%"></i></div>
                    <span>${weekShort[i]}</span>
                </div>`;
            }).join("")}
        </div>
    `;

    const mask = openModalBox(`
        <div class="swr-rev">
            <header class="swr-rev-hero">
                <div class="swr-rev-hero__top">
                    <div class="swr-rev-hero__id">
                        <div class="swr-rev-eyebrow">READING ARCHIVE · 书房复盘</div>
                        <h2 class="swr-rev-title">我的阅读档案</h2>
                        <p class="swr-rev-insight">${esc(heroInsight)}</p>
                    </div>
                    <div class="swr-rev-hero__acts">
                        <div class="swr-rev-tabs" data-rev-tabs>
                            <button type="button" data-period="30d">近 30 天</button>
                            <button type="button" data-period="16w" class="is-on">近 16 周</button>
                            <button type="button" data-period="year">今年</button>
                            <button type="button" data-period="all">全部</button>
                        </div>
                        <button type="button" class="swr-rev-close" data-m="close" title="关闭">${ico("close")}</button>
                    </div>
                </div>
                <div class="swr-rev-hero__strip">
                    <div class="swr-rev-goal" title="今日已读 ${todayMin} 分钟 / 目标 ${goal} 分钟">
                        <svg viewBox="0 0 56 56" class="swr-rev-ring">
                            <circle cx="28" cy="28" r="${ringR}" class="swr-rev-ring__bg"/>
                            <circle cx="28" cy="28" r="${ringR}" class="swr-rev-ring__fg" stroke-dasharray="${ringDash.toFixed(2)} ${ringC.toFixed(2)}"/>
                        </svg>
                        <div class="swr-rev-goal__txt">
                            <div class="swr-rev-goal__lbl">今日目标 · ${goalPct}%</div>
                            <div class="swr-rev-goal__val">${todayMin}<span> / ${goal} 分钟</span></div>
                        </div>
                    </div>
                    <div class="swr-rev-metrics" data-rev="metrics">${buildPeriodMetricsHTML(initP)}</div>
                </div>
            </header>

            <div class="swr-rev-body">
                <section class="swr-rev-card">
                    <div class="swr-rev-card__head">
                        <div class="swr-rev-card__titles">
                            <h3>近 16 周阅读热力图</h3>
                            <span class="swr-rev-card__meta">活跃 ${activeDays16w} 天 · 日均 ${avgMin16w} 分${peakDay16w.min > 0 ? ` · 峰值 ${peakDay16w.min} 分（${peakDay16w.k.slice(5)}）` : ""}</span>
                        </div>
                        <div class="swr-rev-card__right">
                            <span class="swr-rev-htip" data-rev="htip">悬停格子查看详情</span>
                            <span class="swr-hm__legend">少 <i class="swr-hm__cell swr-hm__cell--0"></i><i class="swr-hm__cell swr-hm__cell--1"></i><i class="swr-hm__cell swr-hm__cell--2"></i><i class="swr-hm__cell swr-hm__cell--3"></i><i class="swr-hm__cell swr-hm__cell--4"></i> 多</span>
                        </div>
                    </div>
                    <div class="swr-hm">
                        <div class="swr-hm__days"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
                        <div class="swr-hm__grid">${heatmapColsHTML}</div>
                    </div>
                </section>

                <div class="swr-rev-bento">
                    <section class="swr-rev-card">
                        <div class="swr-rev-card__head">
                            <div class="swr-rev-card__titles">
                                <h3>阅读节奏趋势</h3>
                                <span class="swr-rev-card__meta" data-rev="trendmeta">${esc(initP.periodLabel)} · 悬停柱条查看</span>
                            </div>
                            <span class="swr-rev-ttip" data-rev="ttip"></span>
                        </div>
                        <div class="swr-rev-chart" data-rev="chart">${buildTrendSvg(initP.buckets)}</div>
                        <div class="swr-rev-wd" data-rev="weekday">${buildWeekdayHTML(initP)}</div>
                    </section>

                    <section class="swr-rev-card">
                        <div class="swr-rev-card__head">
                            <div class="swr-rev-card__titles">
                                <h3>阅读口味与书库结构</h3>
                                <span class="swr-rev-card__meta">共 ${books.length} 本藏书</span>
                            </div>
                        </div>
                        <div class="swr-rev-donutwrap">
                            <div class="swr-rev-donut">
                                <svg viewBox="0 0 112 112">${donutSlices}</svg>
                                <div class="swr-rev-donut__center"><b>${books.length}</b><span>藏书</span></div>
                            </div>
                            <div class="swr-rev-catlist">${catLegendHTML}</div>
                        </div>
                        <div class="swr-rev-status">
                            <div class="swr-rev-status__bar">${statusBarHTML}</div>
                            <div class="swr-rev-status__leg">${statusLegendHTML}</div>
                        </div>
                    </section>
                </div>

                ${readingHTML ? `<section class="swr-rev-card">
                    <div class="swr-rev-card__head">
                        <div class="swr-rev-card__titles">
                            <h3>正在精读</h3>
                            <span class="swr-rev-card__meta">当前在读 ${readingList.length} 本 · 点击直接续读</span>
                        </div>
                    </div>
                    ${readingHTML}
                </section>` : ""}

                ${quotesHTML ? `<section class="swr-rev-card">
                    <div class="swr-rev-card__head">
                        <div class="swr-rev-card__titles">
                            <h3>精选划线与灵感</h3>
                            <span class="swr-rev-card__meta">优先展示带想法批注的摘录 · 点击直达原文</span>
                        </div>
                    </div>
                    ${quotesHTML}
                </section>` : ""}

                <section class="swr-rev-card">
                    <div class="swr-rev-card__head">
                        <div class="swr-rev-card__titles">
                            <h3>阅毕画廊</h3>
                            <span class="swr-rev-card__meta">${finished.length ? `已读完 ${finished.length} 本 · 点击封面查看书评与详情` : "期待你的第一本完读作品"}</span>
                        </div>
                    </div>
                    ${wallHTML}
                </section>
            </div>

            <footer class="swr-rev-foot">
                <span>累计阅读 ${esc(allFmt.n)}${esc(allFmt.u)} · 数据实时汇总自书房书库</span>
                <button type="button" class="swr-rev-export" data-rev-act="copy-md">复制复盘 Markdown</button>
            </footer>
        </div>
    `, { review: true });

    const metricsEl = mask.querySelector('[data-rev="metrics"]');
    const chartEl = mask.querySelector('[data-rev="chart"]');
    const wdEl = mask.querySelector('[data-rev="weekday"]');
    const trendMetaEl = mask.querySelector('[data-rev="trendmeta"]');
    const htipEl = mask.querySelector('[data-rev="htip"]');
    const ttipEl = mask.querySelector('[data-rev="ttip"]');

    const bindTrendHover = () => {
        if (!chartEl || !ttipEl) return;
        chartEl.onmouseover = (ev) => {
            const col = ev.target.closest(".swr-rev-svg__col");
            if (col && col.dataset.tip) ttipEl.textContent = col.dataset.tip;
        };
        chartEl.onmouseleave = () => { ttipEl.textContent = ""; };
    };
    bindTrendHover();

    const hmGrid = mask.querySelector(".swr-hm__grid");
    if (hmGrid && htipEl) {
        hmGrid.addEventListener("mouseover", (ev) => {
            const cell = ev.target.closest(".swr-hm__cell[data-htip]");
            if (cell) htipEl.textContent = cell.dataset.htip;
        });
        hmGrid.addEventListener("mouseleave", () => {
            htipEl.textContent = "悬停格子查看详情";
        });
    }

    const switchPeriod = (pKey) => {
        curPeriod = pKey;
        const pd = computePeriod(pKey);
        mask.querySelectorAll("[data-rev-tabs] button").forEach((btn) => {
            btn.classList.toggle("is-on", btn.dataset.period === pKey);
        });
        if (metricsEl) metricsEl.innerHTML = buildPeriodMetricsHTML(pd);
        if (chartEl) chartEl.innerHTML = buildTrendSvg(pd.buckets);
        if (wdEl) wdEl.innerHTML = buildWeekdayHTML(pd);
        if (trendMetaEl) trendMetaEl.textContent = `${pd.periodLabel} · 悬停柱条查看`;
        if (ttipEl) ttipEl.textContent = "";
        bindTrendHover();
    };

    const buildMarkdownReport = () => {
        const pd = computePeriod(curPeriod);
        const lines = [
            `# 书房阅读复盘（${todayKey}）`,
            ``,
            `- **统计周期**：${pd.periodLabel}`,
            `- **周期阅读**：${pd.totalFmt.n}${pd.totalFmt.u}（活跃 ${pd.activeDays} 天，日均 ${pd.avgMin} 分钟）`,
            `- **累计阅读**：${allFmt.n}${allFmt.u}｜当前连续 ${curStreak} 天｜历史最长 ${bestStreak} 天`,
            `- **书库概况**：共 ${books.length} 本（已读完 ${finished.length} / 在读 ${readingList.length} / 想读 ${wantCount} / 未读 ${unreadCount}）`,
            `- **思维沉淀**：共 ${marks.length} 条划线（其中 ${noteMarks.length} 条含想法批注）`,
            ``
        ];
        if (readingList.length) {
            lines.push(`## 正在精读`);
            readingList.slice(0, 6).forEach((b) => lines.push(`- 《${b.title}》${b.author ? " · " + b.author : ""} — ${Math.round(bookPct(b))}%`));
            lines.push(``);
        }
        if (finished.length) {
            lines.push(`## 已读完书单`);
            finished.slice(0, 12).forEach((b) => lines.push(`- 《${b.title}》${b.rating > 0 ? " " + "★".repeat(b.rating) : ""}${b.review ? " — " + b.review.replace(/\s+/g, " ").slice(0, 80) : ""}`));
            lines.push(``);
        }
        if (curatedMarks.length) {
            lines.push(`## 精选划线`);
            curatedMarks.forEach((m) => {
                const bk = app.getBook ? app.getBook(m.bookId) : books.find((b) => b.id === m.bookId);
                lines.push(`> ${String(m.text || "").trim()}`);
                if (m.note && String(m.note).trim()) lines.push(`> 想法：${String(m.note).trim()}`);
                lines.push(`> ——《${(bk && bk.title) || "未知书籍"}》\n`);
            });
        }
        return lines.join("\n").trim();
    };

    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); cleanup(); } };
    const cleanup = () => {
        document.removeEventListener("keydown", onKey, true);
        closeModal(mask);
    };
    document.addEventListener("keydown", onKey, true);
    mask.addEventListener("click", (e) => {
        if (e.target === mask || e.target.closest('[data-m="close"]')) { cleanup(); return; }
        const tabBtn = e.target.closest("[data-rev-tabs] button[data-period]");
        if (tabBtn) { switchPeriod(tabBtn.dataset.period); return; }
        if (e.target.closest('[data-rev-act="copy-md"]')) {
            copyText(buildMarkdownReport());
            swrToast("已复制阅读复盘 Markdown，可直接粘贴到思源笔记", "ok", 2200);
            return;
        }
        const openBtn = e.target.closest("[data-open-book]");
        if (openBtn) {
            const bid = openBtn.dataset.openBook;
            cleanup();
            if (bid) app.openBook(bid);
            return;
        }
        const jumpBtn = e.target.closest("[data-jump-mark]");
        if (jumpBtn) {
            const mid = jumpBtn.dataset.jumpMark;
            cleanup();
            if (mid) app.jumpToMark(mid);
            return;
        }
        const item = e.target.closest("[data-detail]");
        if (item) {
            const b = app.getBook(item.dataset.detail);
            cleanup();
            if (b) openBookDetailModal(app, b);
        }
    });
}
function openEditBookModal(app, book) {
    if (!book) return;
    const fmt = BOOK_FORMAT_LABEL[book.format] || String(book.format || "").toUpperCase();
    const sz = fmtBookBytes(book.size);
    const subMeta = [fmt, sz].filter(Boolean).join(" · ");
    let coverAction = "keep";
    let pendingBlob = null;
    let pendingExt = "jpg";
    let previewObjUrl = "";
    let curStatus = book.status || "unread";
    let curFav = !!book.fav;
    const autoPalIdx = hashStr((book.title || "") + "|" + (book.author || "")) % COVER_PALETTES.length;
    let curPalette = (Number.isInteger(book.coverPalette) && book.coverPalette >= 0 && book.coverPalette < COVER_PALETTES.length)
        ? book.coverPalette
        : -1;

    const statusBtns = ["unread", "reading", "want", "finished"].map((st) =>
        `<button type="button" class="swr-bookedit__pill${curStatus === st ? " is-on" : ""}" data-st="${st}">${esc(STATUS_LABEL[st])}</button>`
    ).join("");
    const existingCats = allCategories(app);
    const catQuickBtns = existingCats.map((c) =>
        `<button type="button" class="swr-bookedit__pill${(book.category || "") === c ? " is-on" : ""}" data-ecat="${esc(c)}">${esc(c)}</button>`
    ).join("");
    const existingSeries = allSeries(app);
    const seriesQuickBtns = existingSeries.map((s) =>
        `<button type="button" class="swr-bookedit__pill${(book.series || "") === s ? " is-on" : ""}" data-eseries="${esc(s)}">${esc(s)}</button>`
    ).join("");

    const palDots = COVER_PALETTES.map((p, idx) => {
        const active = (curPalette >= 0 ? curPalette : autoPalIdx) === idx;
        return `<button type="button" class="swr-bookedit__swatch${active ? " is-on" : ""}" data-pal="${idx}" title="默认封面配色 ${idx + 1}" style="--cov-a:${p[0]};--cov-b:${p[1]}"></button>`;
    }).join("");

    const pdfBtn = book.format === "pdf"
        ? `<button type="button" class="swr-btn swr-bookedit__cbtn" data-m="pdf-cover" title="截取 PDF 第 1 页作为封面">${ico("doc")}<span>截取首页</span></button>`
        : "";

    const mask = openModalBox(`
        <div class="swr-modal__head">
            <div class="swr-modal__titles">
                <div class="swr-modal__title">编辑书籍信息</div>
                ${subMeta ? `<div class="swr-modal__sub">${esc(subMeta)}</div>` : ""}
            </div>
            <button type="button" class="swr-modal__x" data-m="cancel">${ico("close")}</button>
        </div>
        <div class="swr-bookedit">
            <div class="swr-bookedit__covercol">
                <div class="swr-bookedit__drop" data-m="pick-cover" title="点击选择图片，或直接拖拽/粘贴图片到此处">
                    <div class="swr-bookedit__preview" data-ref="preview"></div>
                    <div class="swr-bookedit__overlay">
                        ${ico("image")}
                        <span>更换封面</span>
                    </div>
                </div>
                <input type="file" accept="image/*" class="swr-bookedit__file" data-ref="file">
                <div class="swr-bookedit__cacts">
                    <button type="button" class="swr-btn swr-bookedit__cbtn" data-m="pick-cover">${ico("upload")}<span>上传封面</span></button>
                    ${pdfBtn}
                    <button type="button" class="swr-btn swr-bookedit__cbtn" data-m="clear-cover">${ico("refresh")}<span>恢复原生封面</span></button>
                </div>
                <div class="swr-bookedit__palwrap">
                    <div class="swr-bookedit__pallabel">默认封面色</div>
                    <div class="swr-bookedit__swatches" data-ref="swatches">${palDots}</div>
                </div>
            </div>
            <div class="swr-bookedit__form">
                <label class="swr-bookedit__field">
                    <span class="swr-bookedit__label">书名</span>
                    <input type="text" class="swr-input" data-f="title" maxlength="200" placeholder="请输入书名" value="${esc(book.title || "")}">
                </label>
                <div class="swr-bookedit__row">
                    <label class="swr-bookedit__field">
                        <span class="swr-bookedit__label">作者</span>
                        <input type="text" class="swr-input" data-f="author" maxlength="120" placeholder="未知作者" value="${esc(book.author || "")}">
                    </label>
                    <label class="swr-bookedit__field">
                        <span class="swr-bookedit__label">出版社 / 来源</span>
                        <input type="text" class="swr-input" data-f="publisher" maxlength="120" placeholder="选填" value="${esc(book.publisher || "")}">
                    </label>
                </div>
                <div class="swr-bookedit__field">
                    <span class="swr-bookedit__label">书籍分类</span>
                    <input type="text" class="swr-input" data-f="category" maxlength="24" placeholder="输入新分类或点选下方已有分类（选填）" value="${esc(book.category || "")}">
                    ${catQuickBtns ? `<div class="swr-bookedit__pills swr-bookedit__catpicks" data-ref="catpicks">${catQuickBtns}</div>` : ""}
                </div>
                <div class="swr-bookedit__field">
                    <span class="swr-bookedit__label">系列 / 合集</span>
                    <input type="text" class="swr-input" data-f="series" maxlength="60" placeholder="例如：三体三部曲（同名合集可在书架折叠）" value="${esc(book.series || "")}">
                    ${seriesQuickBtns ? `<div class="swr-bookedit__pills swr-bookedit__catpicks" data-ref="seriespicks">${seriesQuickBtns}</div>` : ""}
                </div>
                <div class="swr-bookedit__field">
                    <span class="swr-bookedit__label">阅读状态与收藏</span>
                    <div class="swr-bookedit__pills">
                        ${statusBtns}
                        <button type="button" class="swr-bookedit__pill swr-bookedit__pill--fav${curFav ? " is-on" : ""}" data-m="toggle-fav">${ico("star")}<span>${curFav ? "已收藏" : "收藏"}</span></button>
                    </div>
                </div>
                <label class="swr-bookedit__field">
                    <span class="swr-bookedit__label">简介 / 备注</span>
                    <textarea class="swr-input swr-bookedit__textarea" data-f="desc" rows="3" maxlength="600" placeholder="记录这本书的简介、来源或阅读备注…">${esc(book.desc || "")}</textarea>
                </label>
            </div>
        </div>
        <div class="swr-modal__foot">
            <span class="swr-modal__hint">支持拖拽或粘贴（⌘V / Ctrl+V）图片更换封面</span>
            <div class="swr-bookedit__fbtns">
                <button type="button" class="swr-btn" data-m="cancel">取消</button>
                <button type="button" class="swr-btn swr-btn--primary" data-m="save">保存修改</button>
            </div>
        </div>
    `, { bookedit: true });

    const previewEl = mask.querySelector('[data-ref="preview"]');
    const fileInput = mask.querySelector('[data-ref="file"]');
    const dropEl = mask.querySelector('.swr-bookedit__drop');
    const clearBtn = mask.querySelector('[data-m="clear-cover"]');
    const saveBtn = mask.querySelector('[data-m="save"]');
    const titleInput = mask.querySelector('[data-f="title"]');
    const authorInput = mask.querySelector('[data-f="author"]');
    const pubInput = mask.querySelector('[data-f="publisher"]');
    const catInput = mask.querySelector('[data-f="category"]');
    const seriesInput = mask.querySelector('[data-f="series"]');
    const descInput = mask.querySelector('[data-f="desc"]');
    const swatchesEl = mask.querySelector('[data-ref="swatches"]');

    let saving = false;

    const shownCover = () => coverAction === "clear" ? nativeCoverPath(book) : (coverAction === "keep" ? book.cover : "");
    const hasCustomCover = () => (coverAction === "set" && !!previewObjUrl) || !!shownCover();

    const renderPreview = () => {
        if (coverAction === "set" && previewObjUrl) {
            previewEl.innerHTML = `<img src="${previewObjUrl}" alt="封面预览">`;
        } else if (shownCover()) {
            previewEl.innerHTML = `<img src="${esc(coverUrl({ ...book, cover: shownCover() }))}" alt="${esc(book.title || "")}">`;
        } else {
            const draft = {
                title: (titleInput.value || "").trim() || book.title || "未命名书籍",
                author: (authorInput.value || "").trim(),
                format: book.format,
                coverPalette: curPalette
            };
            previewEl.innerHTML = generatedCoverHTML(draft);
        }
        /* 「恢复原生封面」始终可点：即使当前已是生成封面，也可回到 EPUB 原生封面 */
        if (clearBtn) clearBtn.disabled = false;
        swatchesEl.querySelectorAll("[data-pal]").forEach((btn) => {
            btn.classList.toggle("is-on", !hasCustomCover() && curPalette >= 0 && Number(btn.dataset.pal) === curPalette);
        });
    };

    const setPendingCover = (blob, ext) => {
        if (previewObjUrl) URL.revokeObjectURL(previewObjUrl);
        pendingBlob = blob;
        pendingExt = ext || "jpg";
        previewObjUrl = URL.createObjectURL(blob);
        coverAction = "set";
        renderPreview();
    };

    const handleImageFile = async (file) => {
        if (!file) return;
        try {
            const res = await processCoverFile(file);
            setPendingCover(res.blob, res.ext);
        } catch (e) {
            swrToast((e && e.message) || "图片处理失败", "error");
        }
    };

    const cleanup = () => {
        if (previewObjUrl) { URL.revokeObjectURL(previewObjUrl); previewObjUrl = ""; }
        document.removeEventListener("keydown", onKey, true);
        document.removeEventListener("paste", onPaste, true);
        closeModal(mask);
    };

    const doSave = async () => {
        if (saving) return;
        const title = (titleInput.value || "").trim();
        if (!title) {
            swrToast("书名不能为空", "error");
            titleInput.focus();
            return;
        }
        saving = true;
        saveBtn.disabled = true;
        saveBtn.textContent = "保存中…";
        try {
            await app.updateBookMeta(book, {
                title,
                author: authorInput.value || "",
                publisher: pubInput.value || "",
                category: catInput ? (catInput.value || "") : "",
                series: seriesInput ? (seriesInput.value || "") : "",
                desc: descInput.value || "",
                status: curStatus,
                fav: curFav,
                coverPalette: curPalette,
                coverAction,
                coverBlob: pendingBlob,
                coverExt: pendingExt
            });
            cleanup();
        } catch (e) {
            saving = false;
            saveBtn.disabled = false;
            saveBtn.textContent = "保存修改";
            swrToast("保存失败：" + ((e && e.message) || e), "error");
        }
    };

    const onKey = (e) => {
        if (e.key === "Escape") { e.stopPropagation(); cleanup(); }
        else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); doSave(); }
    };

    const onPaste = (e) => {
        const items = e.clipboardData && e.clipboardData.items;
        if (!items) return;
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (it && it.kind === "file" && /^image\//i.test(it.type || "")) {
                e.preventDefault();
                handleImageFile(it.getAsFile());
                return;
            }
        }
    };

    titleInput.addEventListener("input", () => { if (!hasCustomCover()) renderPreview(); });
    authorInput.addEventListener("input", () => { if (!hasCustomCover()) renderPreview(); });
    const syncCatPicks = () => {
        const v = (catInput && catInput.value || "").trim();
        mask.querySelectorAll("[data-ecat]").forEach((b) => b.classList.toggle("is-on", b.dataset.ecat === v));
    };
    if (catInput) catInput.addEventListener("input", syncCatPicks);
    const syncSeriesPicks = () => {
        const v = (seriesInput && seriesInput.value || "").trim();
        mask.querySelectorAll("[data-eseries]").forEach((b) => b.classList.toggle("is-on", b.dataset.eseries === v));
    };
    if (seriesInput) seriesInput.addEventListener("input", syncSeriesPicks);

    fileInput.addEventListener("change", () => {
        const f = fileInput.files && fileInput.files[0];
        fileInput.value = "";
        if (f) handleImageFile(f);
    });

    dropEl.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropEl.classList.add("is-drag");
    });
    dropEl.addEventListener("dragleave", () => dropEl.classList.remove("is-drag"));
    dropEl.addEventListener("drop", (e) => {
        e.preventDefault();
        dropEl.classList.remove("is-drag");
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) handleImageFile(f);
    });

    mask.addEventListener("mousedown", (e) => { if (e.target === mask) cleanup(); });
    mask.addEventListener("click", async (e) => {
        const ecatBtn = e.target.closest("[data-ecat]");
        if (ecatBtn && catInput) {
            const val = ecatBtn.dataset.ecat || "";
            catInput.value = (catInput.value.trim() === val) ? "" : val;
            syncCatPicks();
            return;
        }
        const esBtn = e.target.closest("[data-eseries]");
        if (esBtn && seriesInput) {
            const val = esBtn.dataset.eseries || "";
            seriesInput.value = (seriesInput.value.trim() === val) ? "" : val;
            syncSeriesPicks();
            return;
        }
        const stBtn = e.target.closest("[data-st]");
        if (stBtn) {
            curStatus = stBtn.dataset.st;
            mask.querySelectorAll("[data-st]").forEach((b) => b.classList.toggle("is-on", b.dataset.st === curStatus));
            return;
        }
        const palBtn = e.target.closest("[data-pal]");
        if (palBtn) {
            curPalette = Number(palBtn.dataset.pal);
            if (!Number.isInteger(curPalette)) return;
            /* 任何状态下选默认色 = 使用生成封面：清掉上传预览，强制刷新预览 */
            if (coverAction === "set" && previewObjUrl) {
                URL.revokeObjectURL(previewObjUrl);
                previewObjUrl = "";
                pendingBlob = null;
            }
            coverAction = "generate";
            renderPreview();
            swrToast("已选默认封面色，点「保存修改」生效");
            return;
        }
        const act = e.target.closest("[data-m]");
        if (!act) return;
        const m = act.dataset.m;
        if (m === "cancel") cleanup();
        else if (m === "save") doSave();
        else if (m === "pick-cover") fileInput.click();
        else if (m === "clear-cover") {
            if (previewObjUrl) { URL.revokeObjectURL(previewObjUrl); previewObjUrl = ""; }
            pendingBlob = null;
            curPalette = -1;
            coverAction = "clear";
            renderPreview();
        } else if (m === "toggle-fav") {
            curFav = !curFav;
            act.classList.toggle("is-on", curFav);
            const sp = act.querySelector("span");
            if (sp) sp.textContent = curFav ? "已收藏" : "收藏";
        } else if (m === "pdf-cover") {
            if (act.disabled) return;
            act.disabled = true;
            const sp = act.querySelector("span");
            const oldText = sp ? sp.textContent : "";
            if (sp) sp.textContent = "截取中…";
            try {
                const res = await capturePdfFirstPageCover(book);
                setPendingCover(res.blob, res.ext);
                swrToast("已截取 PDF 首页作为封面预览");
            } catch (err) {
                swrToast("截取失败：" + ((err && err.message) || err), "error");
            } finally {
                act.disabled = false;
                if (sp) sp.textContent = oldText;
            }
        }
    });

    document.addEventListener("keydown", onKey, true);
    document.addEventListener("paste", onPaste, true);
    renderPreview();
    setTimeout(() => { try { titleInput.focus(); titleInput.select(); } catch (e) { /* ignore */ } }, 30);
}

function confirmDialog(app, opts) {
    return new Promise((resolve) => {
        const mask = openModalBox(`
            <div class="swr-modal__head">
                <div class="swr-modal__titles">
                    <div class="swr-modal__title">${esc(opts.title || "确认操作")}</div>
                    ${opts.message ? `<div class="swr-modal__sub">${esc(opts.message)}</div>` : ""}
                </div>
                <button type="button" class="swr-modal__x" data-m="cancel">${ico("close")}</button>
            </div>
            <div class="swr-modal__foot swr-modal__foot--end">
                <button type="button" class="swr-btn" data-m="cancel">取消</button>
                <button type="button" class="swr-btn ${opts.danger ? "swr-btn--danger" : "swr-btn--primary"}" data-m="ok">${esc(opts.okText || "确定")}</button>
            </div>`, { small: true });
        let done = false;
        const fin = (v) => {
            if (done) return;
            done = true;
            document.removeEventListener("keydown", onKey, true);
            closeModal(mask);
            resolve(v);
        };
        const onKey = (e) => {
            if (e.key === "Escape") { e.stopPropagation(); fin(false); }
            else if (e.key === "Enter") { e.preventDefault(); fin(true); }
        };
        mask.addEventListener("mousedown", (e) => { if (e.target === mask) fin(false); });
        mask.addEventListener("click", (e) => {
            const b = e.target.closest("[data-m]");
            if (!b) return;
            fin(b.dataset.m === "ok");
        });
        document.addEventListener("keydown", onKey, true);
        setTimeout(() => { try { mask.querySelector('[data-m="ok"]').focus(); } catch (e) { /* ignore */ } }, 30);
    });
}

function promptDialog(app, opts) {
    return new Promise((resolve) => {
        const withColor = !!opts.colorDefault;
        const mask = openModalBox(`
            <div class="swr-modal__head">
                <div class="swr-modal__titles">
                    <div class="swr-modal__title">${esc(opts.title || "输入")}</div>
                    ${opts.message ? `<div class="swr-modal__sub">${esc(opts.message)}</div>` : ""}
                </div>
                <button type="button" class="swr-modal__x" data-m="cancel">${ico("close")}</button>
            </div>
            <div class="swr-modalfield"><input type="text" class="swr-input" data-f="name" maxlength="12" placeholder="${esc(opts.namePlaceholder || "")}" value="${esc(opts.defaultValue || "")}"></div>
            ${withColor ? `<div class="swr-modalfield swr-colorpick">
                <input type="color" data-f="color" value="${esc(opts.colorDefault)}">
                <div class="swr-colorpick__tx"><b>强调色</b><span>选一个喜欢的颜色，其余浅色底会自动搭配</span></div>
                <code data-f="hex">${esc(opts.colorDefault)}</code>
            </div>` : ""}
            <div class="swr-modal__foot swr-modal__foot--end">
                <button type="button" class="swr-btn" data-m="cancel">取消</button>
                <button type="button" class="swr-btn swr-btn--primary" data-m="ok">${esc(opts.okText || "确定")}</button>
            </div>`);
        const nameInput = mask.querySelector('[data-f="name"]');
        const colorInput = mask.querySelector('[data-f="color"]');
        const hexCode = mask.querySelector('[data-f="hex"]');
        let done = false;
        const fin = (v) => {
            if (done) return;
            done = true;
            clearTimeout(attachTimer);
            document.removeEventListener("keydown", onKey, true);
            document.removeEventListener("mousedown", onDown, true);
            closeModal(mask);
            resolve(v);
        };
        const submit = () => {
            const name = String(nameInput.value || "").trim();
            if (!name) { try { nameInput.focus(); } catch (e) { /* ignore */ } return; }
            const out = { name };
            if (withColor) out.color = String(colorInput.value || opts.colorDefault || "#4b55c8").toLowerCase();
            fin(out);
        };
        const onKey = (e) => {
            if (e.key === "Escape") { e.stopPropagation(); fin(null); }
            else if (e.key === "Enter" && (e.target === nameInput || e.target === colorInput)) { e.preventDefault(); submit(); }
        };
        const onDown = (e) => { if (e.target === mask) fin(null); };
        mask.addEventListener("click", (e) => {
            const b = e.target.closest("[data-m]");
            if (!b) return;
            if (b.dataset.m === "ok") submit();
            else fin(null);
        });
        if (colorInput) {
            colorInput.addEventListener("input", () => { if (hexCode) hexCode.textContent = colorInput.value; });
        }
        document.addEventListener("keydown", onKey, true);
        const attachTimer = setTimeout(() => { /* attach backdrop after open to avoid immediate close */ if (!done) document.addEventListener("mousedown", onDown, true); }, 0);
        setTimeout(() => {
            try {
                nameInput.focus();
                if (opts.defaultValue) nameInput.select();
            } catch (e) { /* ignore */ }
        }, 30);
    });
}

/* 选择笔记本：返回 notebookId 或 null，同时可选保存文件夹路径 */
function pickNotebookDialog(app, notebooks) {
    return new Promise((resolve) => {
        const mask = openModalBox(`
            <div class="swr-modal__head">
                <div class="swr-modal__titles">
                    <div class="swr-modal__title">保存到哪个笔记本？</div>
                    <div class="swr-modal__sub">选一次之后会记住，下次直接存入；可在「设置 → 读书笔记」里修改笔记本和文件夹层级。</div>
                </div>
                <button type="button" class="swr-modal__x" data-m="cancel">${ico("close")}</button>
            </div>
            <input type="text" class="swr-input" data-nb-path value="${esc((app && app.config && app.config.notePath) || "")}" placeholder="文件夹路径（可选，如 /读书笔记/文学，留空放根目录）" style="width:100%;margin-bottom:10px" />
            <div class="swr-picklist">${notebooks.map((n) => `<button type="button" class="swr-pickrow" data-nb="${esc(n.id)}">${ico("folder")}<span>${esc(n.name)}</span></button>`).join("")}</div>`, { small: true });
        let done = false;
        const fin = (v) => {
            if (done) return;
            done = true;
            document.removeEventListener("keydown", onKey, true);
            closeModal(mask);
            resolve(v);
        };
        const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); fin(null); } };
        mask.addEventListener("mousedown", (e) => { if (e.target === mask) fin(null); });
        mask.addEventListener("click", (e) => {
            const nb = e.target.closest("[data-nb]");
            if (nb) {
                const pathInput = mask.querySelector("[data-nb-path]");
                if (pathInput && app) app.updateConfig({ notePath: normalizeNotePath(pathInput.value) });
                fin(nb.dataset.nb);
                return;
            }
            if (e.target.closest('[data-m="cancel"]')) fin(null);
        });
        document.addEventListener("keydown", onKey, true);
    });
}

/* ---------------- 外观弹窗 ---------------- */

function openAppearance(app) {
    const mask = openModalBox(`
        <div class="swr-modal__head">
            <span class="swr-setcard__ico">${ico("palette")}</span>
            <div class="swr-modal__titles">
                <div class="swr-modal__title">外观</div>
                <div class="swr-modal__sub">夜间模式与主题色，改动立即生效；更多排版选项在「设置」里</div>
            </div>
            <button type="button" class="swr-modal__x" data-m="close">${ico("close")}</button>
        </div>
        <div class="swr-look">
            <div class="swr-look__row"><div class="swr-look__label">显示模式</div><div class="swr-seg--pill" data-part="modes">${themeModeChipsHTML(app)}</div></div>
            <div class="swr-look__row"><div class="swr-look__label">整体风格</div><div class="swr-skins" data-part="styles">${styleHTML(app.config)}</div></div>
            <div class="swr-look__row"><div class="swr-look__label">主题色</div><div class="swr-skins" data-part="skins">${skinsHTML(app.config)}</div></div>
        </div>`, { look: true });
    mask.classList.add("swr-modal--look");
    const refresh = () => {
        const m = mask.querySelector('[data-part="modes"]');
        const s = mask.querySelector('[data-part="skins"]');
        const st = mask.querySelector('[data-part="styles"]');
        if (m) m.innerHTML = themeModeChipsHTML(app);
        if (st) st.innerHTML = styleHTML(app.config);
        if (s) s.innerHTML = skinsHTML(app.config);
    };
    mask.addEventListener("mousedown", (e) => { if (e.target === mask) closeModal(mask); });
    mask.addEventListener("click", async (e) => {
        if (e.target.closest('[data-m="close"]')) { closeModal(mask); return; }
        const el = e.target.closest("[data-act]");
        if (!el) return;
        const act = el.dataset.act;
        if (act === "set-mode") { app.updateConfig({ themeMode: el.dataset.mode }); refresh(); }
        else if (act === "set-skin") { app.pickSkin(el.dataset.skin); refresh(); }
        else if (act === "set-style") { app.pickStyle(el.dataset.style); refresh(); }
        else if (act === "skin-add") { await app.addSkinFlow(); refresh(); }
        else if (act === "skin-rename") { await app.renameSkinFlow(el.dataset.skin); refresh(); }
        else if (act === "skin-del") { await app.deleteSkinFlow(el.dataset.skin); refresh(); }
    });
}

function themeModeChipsHTML(app) {
    const cur = app.config.themeMode;
    return THEME_MODES.map((m) => `<button type="button" class="${cur === m.key ? "is-on" : ""}" data-act="set-mode" data-mode="${m.key}">${m.label}</button>`).join("");
}

/* ---------------- 导出为思源笔记 ---------------- */

function sanitizeDocTitle(t) {
    return String(t || "读书笔记").replace(/[\\/:*?"<>|#^[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "读书笔记";
}

const booksWritingNotes = new WeakSet();

function bookNotePath(app, book) {
    const title = sanitizeDocTitle(`《${book.title}》读书笔记`);
    const suffix = " · " + sanitizeDocTitle(book.id).slice(0, 30);
    return buildNoteDocPath(app.config.notePath, title.slice(0, 80 - suffix.length) + suffix);
}

function bindBookNotes(book, docId, marks) {
    const sameDocument = docId && docId === book.noteDocId;
    const ids = sameDocument ? (book.syncedMarkIds || []) : [];
    const versions = sameDocument ? (book.syncedMarkVersions || {}) : {};
    book.noteDocId = docId;
    book.syncedMarkIds = Array.from(new Set(ids.concat(marks.map((mark) => mark.id))));
    book.syncedMarkVersions = { ...versions, ...Object.fromEntries(marks.map((mark) => [mark.id, mark.updatedAt || mark.createdAt || 0])) };
}

async function exportNotesFlow(app, opts) {
    opts = opts || {};
    const scope = opts.scope || "all";
    const all = app.marks.filter((m) => app.getBook(m.bookId));
    const marks = (scope === "book" ? all.filter((m) => m.bookId === opts.bookId) : all).map((m) => ({ ...m }));
    if (!marks.length) { swrToast("还没有划线可以导出", "error"); return; }
    if (!app.plugin.notebooks || !app.plugin.notebooks.length) await app.loadNotebooks();
    const nbs = app.notebooks || [];
    if (!nbs.length) { swrToast("没有可用的笔记本，请先打开一个思源工作空间", "error"); return; }
    let nb = app.config.noteNotebook;
    if (!nb || !nbs.some((n) => n.id === nb)) {
        nb = await pickNotebookDialog(app, nbs);
        if (!nb) return;
        app.updateConfig({ noteNotebook: nb });
    }
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    let docTitle;
    let md = "";
    let book = null;
    if (scope === "book") {
        book = app.getBook(opts.bookId);
        if (!book) { swrToast("找不到这本书了", "error"); return; }
        docTitle = `《${book.title}》读书笔记`;
        md += `# 《${book.title}》读书笔记\n\n`;
        md += `> 作者：${book.author || "未知作者"} · 导出于 ${dateStr} · 共 ${marks.length} 条\n\n`;
        md += buildBookMarksMd(app, book, marks);
    } else {
        docTitle = `读书笔记 · ${dateStr}`;
        md += `# 读书笔记 · ${dateStr}\n\n> 共 ${marks.length} 条划线，来自 ${new Set(marks.map((m) => m.bookId)).size} 本书\n\n`;
        const order = [];
        marks.forEach((m) => { if (order.indexOf(m.bookId) < 0) order.push(m.bookId); });
        order.forEach((bid) => {
            const book = app.getBook(bid);
            if (!book) return;
            const list = marks.filter((m) => m.bookId === bid);
            md += `## 《${book.title}》\n\n> ${book.author || "未知作者"} · ${list.length} 条\n\n`;
            md += buildBookMarksMd(app, book, list);
        });
    }
    if (book && booksWritingNotes.has(book)) { swrToast("正在写入这本书的笔记，请稍候"); return; }
    if (book) booksWritingNotes.add(book);
    try {
        const docPath = book ? bookNotePath(app, book) : buildNoteDocPath(app.config.notePath, docTitle);
        const docId = await apiCreateDocWithMd(nb, docPath, md);
        if (book && docId) {
            bindBookNotes(book, docId, marks);
            book.updatedAt = Date.now();
            await app.saveBooksNow();
        }
        swrToast(`已导出为思源笔记：${docPath}`, "ok", 2600);
        try {
            if (docId) openTab({ app: app.plugin.app, doc: { id: docId } });
        } catch (e) { /* 打开失败不影响导出结果 */ }
    } catch (e) {
        swrToast("导出失败：" + ((e && e.message) || e), "error", 3600);
    } finally {
        if (book) booksWritingNotes.delete(book);
    }
}

function buildBookMarksMd(app, book, marks) {
    const sorted = marks.slice().sort((a, b) => (a.ch - b.ch) || (a.sb - b.sb) || (a.so - b.so) || (a.createdAt - b.createdAt));
    let md = "";
    let lastCh = -1;
    sorted.forEach((m) => {
        if (m.ch !== lastCh) {
            lastCh = m.ch;
            const chLabel = (book && book.format === "pdf") ? `第 ${Number(m.ch) + 1} 页` : chapterTitleOf(book, m.ch);
            md += `### ${chLabel}\n\n`;
        }
        const quote = String(m.text || "").replace(/\r/g, "").split("\n").map((ln) => "> " + ln).join("\n");
        const jumpUrl = buildSwrJumpUrl(book.id, m.ch, m.id);
        md += `${quote}\n>\n> [↩ 回到书房原文](${jumpUrl})\n\n`;
        if (m.note && m.note.trim()) {
            md += `**想法：** ${m.note.trim().replace(/\r/g, "").replace(/\n/g, "  \n")}\n\n`;
        }
    });
    return md;
}

async function syncBookNotesToSiyuan(app, book) {
    if (!book) return;
    const marks = app.marks.filter((m) => m.bookId === book.id).map((m) => ({ ...m }));
    if (!marks.length) { swrToast("这本书还没有划线可以同步", "error"); return; }
    if (!app.plugin.notebooks || !app.plugin.notebooks.length) await app.loadNotebooks();
    const nbs = app.notebooks || [];
    if (!nbs.length) { swrToast("没有可用的笔记本，请先打开一个思源工作空间", "error"); return; }
    let nb = app.config.noteNotebook;
    if (!nb || !nbs.some((n) => n.id === nb)) {
        nb = await pickNotebookDialog(app, nbs);
        if (!nb) return;
        app.updateConfig({ noteNotebook: nb });
    }
    const now = new Date();
    const ts = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    const docTitle = `《${book.title}》读书笔记`;
    const docPath = bookNotePath(app, book);
    if (booksWritingNotes.has(book)) { swrToast("正在写入这本书的笔记，请稍候"); return; }
    booksWritingNotes.add(book);
    try {
        const targetId = await apiBlockExists(book.noteDocId) ? book.noteDocId : "";
        if (targetId) {
            const syncedSet = new Set(book.syncedMarkIds || []);
            const versions = book.syncedMarkVersions || {};
            const added = marks.filter((m) => !syncedSet.has(m.id));
            const revised = marks.filter((m) => syncedSet.has(m.id)
                && (m.updatedAt || 0) > (Object.hasOwn(versions, m.id) ? versions[m.id] : (m.createdAt || 0)));
            if (!added.length && !revised.length) {
                swrToast("思源笔记已是最新，正在打开绑定文档", "ok", 2200);
                try { openTab({ app: app.plugin.app, doc: { id: targetId } }); } catch (e) { /* ignore */ }
                return;
            }
            let appendMd = `---\n\n> 同步于 ${ts}\n\n`;
            if (added.length) appendMd += `## 新增划线（${added.length} 条）\n\n` + buildBookMarksMd(app, book, added);
            if (revised.length) appendMd += `## 已更新的批注（${revised.length} 条）\n\n` + buildBookMarksMd(app, book, revised);
            await apiAppendBlock(targetId, appendMd);
            bindBookNotes(book, targetId, added.concat(revised));
            book.updatedAt = Date.now();
            await app.saveBooksNow();
            swrToast(`已同步到思源笔记 · 新增 ${added.length} 条，更新 ${revised.length} 条`, "ok", 2600);
            try { openTab({ app: app.plugin.app, doc: { id: targetId } }); } catch (e) { /* ignore */ }
        } else {
            const md = `# ${docTitle}\n\n> 作者：${book.author || "未知作者"} · 首次同步于 ${ts} · 共 ${marks.length} 条\n\n` + buildBookMarksMd(app, book, marks);
            const docId = await apiCreateDocWithMd(nb, docPath, md);
            bindBookNotes(book, docId, marks);
            book.updatedAt = Date.now();
            await app.saveBooksNow();
            swrToast(`已创建并绑定思源笔记：${docPath}`, "ok", 2600);
            try { if (docId) openTab({ app: app.plugin.app, doc: { id: docId } }); } catch (e) { /* ignore */ }
        }
    } catch (e) {
        swrToast("同步失败：" + ((e && e.message) || e), "error", 3600);
    } finally {
        booksWritingNotes.delete(book);
    }
}

/* ===== 50-reader.js ===== */
/* ================================================================== *
 * ReaderView：阅读页（目录 / 书页 / 划线 / 想法 / 书签 / 搜索 / 朗读 / 排版）
 * ================================================================== */

function offsetAt(block, node, off) {
    let sum = 0;
    const w = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
        if (n === node) { sum += Math.min(off, n.nodeValue.length); break; }
        if (node.nodeType === 1 && node.contains(n)) {
            let c = n;
            while (c.parentNode !== node) c = c.parentNode;
            const idx = Array.prototype.indexOf.call(node.childNodes, c);
            if (idx >= off) break;
            sum += n.nodeValue.length;
            continue;
        }
        const rel = n.compareDocumentPosition(node);
        if (rel & Node.DOCUMENT_POSITION_PRECEDING) break;
        sum += n.nodeValue.length;
    }
    return sum;
}

function wrapTextRange(block, start, end, mark, cls, attrName, attrVal) {
    if (!(end > start)) return;
    const segs = [];
    const w = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let n;
    let pos = 0;
    while ((n = w.nextNode())) {
        const len = n.nodeValue.length;
        const a = pos, b = pos + len;
        pos = b;
        if (b <= start || a >= end) continue;
        segs.push({ node: n, s: Math.max(start, a) - a, e: Math.min(end, b) - a });
    }
    segs.forEach(({ node, s, e }) => {
        if (s >= e || !node.parentNode) return;
        try {
            const r = document.createRange();
            r.setStart(node, s);
            r.setEnd(node, e);
            const mk = document.createElement("mark");
            mk.className = cls;
            mk.dataset[attrName] = attrVal;
            r.surroundContents(mk);
        } catch (err) { /* ignore */ }
    });
}

function applyMarkToDOM(chapterEl, mark) {
    if (!chapterEl || !mark) return;
    for (let b = mark.sb; b <= mark.eb; b++) {
        const block = chapterEl.querySelector(`[data-b="${b}"]`);
        if (!block) continue;
        const full = block.textContent || "";
        const start = b === mark.sb ? mark.so : 0;
        const end = b === mark.eb ? mark.eo : full.length;
        if (end <= start) continue;
        wrapTextRange(block, start, end, mark, `swr-hl swr-hl--${mark.color}`, "hlid", mark.id);
    }
}

function unwrapEl(el) {
    const parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
}

function removeMarkFromDOM(chapterEl, markId) {
    if (!chapterEl) return;
    const escId = (window.CSS && CSS.escape) ? CSS.escape(markId) : markId;
    const els = Array.from(chapterEl.querySelectorAll(`mark.swr-hl[data-hlid="${escId}"]`));
    els.forEach(unwrapEl);
    const blocks = new Set(els.map((e) => e.closest("[data-b]")).filter(Boolean));
    blocks.forEach((b) => { try { b.normalize(); } catch (e) { /* ignore */ } });
}

function blockHTML(b, i) {
    const inner = b.h || "";
    switch (b.t) {
        case "hr": return `<div class="swr-b swr-b--hr" data-b="${i}"></div>`;
        case "table": return `<div class="swr-b swr-b--table" data-b="${i}">${inner}</div>`;
        case "blockquote": return `<blockquote class="swr-b swr-b--blockquote" data-b="${i}">${inner}</blockquote>`;
        case "li": return `<div class="swr-b swr-b--li" data-b="${i}">${inner}</div>`;
        case "pre": return `<pre class="swr-b swr-b--pre" data-b="${i}">${inner}</pre>`;
        case "figcaption": return `<div class="swr-b swr-b--figcaption" data-b="${i}">${inner}</div>`;
        case "h1": case "h2": case "h3": case "h4": case "h5": case "h6":
            return `<${b.t} class="swr-b swr-b--${b.t}" data-b="${i}">${inner}</${b.t}>`;
        default:
            return `<p class="swr-b swr-b--p" data-b="${i}">${inner}</p>`;
    }
}

function highlightSnippet(snippet, start, len) {
    const a = Math.max(0, start - 26);
    const b = Math.min(snippet.length, a + 88);
    const part = snippet.slice(a, b);
    const rel = start - a;
    return (a > 0 ? "…" : "") + esc(part.slice(0, rel)) + "<mark>" + esc(part.slice(rel, rel + len)) + "</mark>" + esc(part.slice(rel + len)) + (b < snippet.length ? "…" : "");
}

function copyText(text) {
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(String(text || "")).catch(() => fallbackCopy(text));
            return;
        }
    } catch (e) { /* ignore */ }
    fallbackCopy(text);
}
function fallbackCopy(text) {
    try {
        const ta = document.createElement("textarea");
        ta.value = String(text || "");
        ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
    } catch (e) { /* ignore */ }
}

class ReaderView {
    constructor(app, book) {
        this.app = app;
        this.book = book;
        this.rootEl = null;
        this.stageEl = null;
        this.chapterEl = null;
        this.src = null;
        this.chapters = [];
        this.chIdx = 0;
        this.blocks = [];
        this.blockCache = new Map();
        this.imgCache = new Map();
        this.loading = false;
        this.errorState = false;
        this.pdfMode = false;
        this.pdfReflow = false;
        this.pdfUrl = "";
        this.pdfDoc = null;
        this.pdfPageCount = 0;
        this.pdfCurPage = 0;
        this._pdfRendered = new Set();
        this._pdfRendering = new Set();
        this._pdfSpreadCache = new Map();
        this._pdfSpreadInflight = new Map();
        this._pdfIO = null;
        this._pdfReflowCache = null;
        this._pdfOutline = [];
        this._pdfFallback = false;
        this.tocOpen = false;
        this.marksOpen = false;
        this.marksTab = "marks";
        this.pendingSel = null;
        this.pendingSelRect = null;
        this.popMarkId = null;
        this.curF = 0;
        this.tts = { on: false, idx: 0, utt: null, seq: 0 };
        this.search = { open: false, q: "", results: [], token: 0 };
        this._binds = [];
        this._saveProgTimer = null;
        this._noteT = null;
        this._searchT = null;
        this._scrollRaf = 0;
        this._trackTimer = null;
        this._trackLast = Date.now();
        this._rendered = false;
        this._spreadActive = false;
        this._stageRO = null;
        this._roT = null;
        this._jumpBack = null;
        this._chapterChars = 0;
        this._scrubbing = false;
        this._scrubRatio = 0;
        this._scrubDoneAt = 0;
    }

    /* ---------------- 生命周期 ---------------- */

    async open(opts) {
        opts = opts || {};
        this.renderShell();
        this.bind();
        const book = this.book;
        const hasCh = opts.ch !== undefined && opts.ch !== null;
        this.chIdx = hasCh ? opts.ch : (book.progress.c || 0);
        this.restoreF = hasCh ? 0 : (book.progress.f || 0);
        this.renderTypePop();

        if (book.format === "pdf") {
            this.pdfMode = true;
            this.pdfReflow = false;
            this.chapters = [{ t: "PDF 文档", l: 0, c: 0 }];
            let targetPage = hasCh ? opts.ch : (book.progress.c || 0);
            if (opts.markId) {
                const mk = this.app.getMark(opts.markId);
                if (mk && mk.bookId === book.id) targetPage = mk.ch;
            }
            this.applyPaperAttrs();
            await this.setupPdf(targetPage);
            this.renderMarksPanel();
            this.updateHeader();
            this.updateHeaderButtons();
            this.startTracking();
            if (opts.markId) {
                setTimeout(() => {
                    const hl = this.stageEl && this.stageEl.querySelector(`.swr-pdfhl[data-mark="${opts.markId}"]`);
                    if (hl) {
                        hl.classList.add("is-flash");
                        setTimeout(() => hl.classList.remove("is-flash"), 1400);
                    }
                }, 260);
            }
            return;
        }

        await this.loadSource();
        this.chIdx = clamp(this.chIdx, 0, Math.max(0, this.chapters.length - 1));
        let markId = opts.markId || "";
        if (markId) {
            const m = this.app.getMark(markId);
            if (m && m.bookId === book.id) this.chIdx = clamp(m.ch, 0, Math.max(0, this.chapters.length - 1));
            else markId = "";
        }
        this.renderToc();
        this.renderMarksPanel();
        this.applyPaperAttrs();
        await this.showChapter(this.chIdx, { f: this.restoreF, markId, find: opts.find || null });
        this.markAsReading();
        this.updateHeaderButtons();
        this.startTracking();
    }

    destroy() {
        try { clearInterval(this._trackTimer); this.flushTracking(); } catch (e) { /* ignore */ }
        try {
            if (this._rendered && !this.errorState && !this.loading) {
                if (this.pdfMode && this._scrollRaf) this.onPdfScroll();
                this.saveProgressNow();
            }
        } catch (e) { /* ignore */ }
        this.closeSearchPop();
        try { clearTimeout(this._saveProgTimer); clearTimeout(this._noteT); clearTimeout(this._selT); clearTimeout(this._roT); clearTimeout(this._headHideT); clearTimeout(this._footHideT); clearTimeout(this._loadSpinT); clearTimeout(this._pdfResizeT); if (this._scrollRaf) { cancelAnimationFrame(this._scrollRaf); this._scrollRaf = 0; } } catch (e) { /* ignore */ }
        try { if (this._stageRO) this._stageRO.disconnect(); } catch (e) { /* ignore */ }
        this._stageRO = null;
        try { if (this._pdfIO) this._pdfIO.disconnect(); } catch (e) { /* ignore */ }
        this._pdfIO = null;
        clearTimeout(this._pdfPrewarmT);
        this.clearPdfSpreadCache();
        try { if (this.pdfDoc && this.pdfDoc.destroy) this.pdfDoc.destroy(); } catch (e) { /* ignore */ }
        this.pdfDoc = null;
        try { if (this._scrollRaf) cancelAnimationFrame(this._scrollRaf); } catch (e) { /* ignore */ }
        try { this.stopTTS(); } catch (e) { /* ignore */ }
        this._unbind();
        if (this.selbar && this.selbar.parentNode) this.selbar.remove();
        if (this.markpop && this.markpop.parentNode) this.markpop.remove();
        if (this.imgCache) {
            this.imgCache.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) { /* ignore */ } });
            this.imgCache.clear();
        }
        this.selbar = null;
        this.markpop = null;
        this.rootEl = null;
        this.stageEl = null;
        this.chapterEl = null;
    }

    on(target, type, fn, opts) {
        target.addEventListener(type, fn, opts || false);
        this._binds.push([target, type, fn, opts || false]);
    }

    _unbind() {
        (this._binds || []).forEach(([t, type, fn, opts]) => { try { t.removeEventListener(type, fn, opts); } catch (e) { /* ignore */ } });
        this._binds = [];
    }

    renderShell() {
        const book = this.book;
        const root = this.app.root;
        root.dataset.page = "reader";
        root.dataset.paper = this.app.config.paper;
        applyReaderVars(this.app.config);
        const barStyle = this.app.config.barStyle || "mist";
        root.innerHTML = `<div class="swr-reader" data-swr-reader data-barstyle="${esc(barStyle)}">
            <header class="swr-rhead">
                <div class="swr-rhead__left">
                    <button type="button" class="swr-rhead__back" data-act="close-reader" aria-label="返回书架" title="返回书架">${ico("chevL")}<span>书架</span></button>
                    <button type="button" class="swr-ibtn swr-rhead__toc" data-act="r-toc" title="目录（T）">${ico("list")}</button>
                    <div class="swr-rhead__titles">
                        <div class="swr-rhead__title" title="${esc(book.title)}">${esc(book.title)}</div>
                        <div class="swr-rhead__sub" data-r="sub"></div>
                    </div>
                </div>
                <div class="swr-rhead__spacer"></div>
                <div class="swr-rsearch" data-swr-rsearch hidden>
                    <input type="text" data-r="searchinput" placeholder="在书中搜索…" autocomplete="off" spellcheck="false">
                    <button type="button" class="swr-rsearch__x" data-act="r-search-close" title="关闭搜索">${ico("close")}</button>
                </div>
                <div class="swr-seg swr-rhead__tools">
                    ${book.format === "pdf" ? `<button type="button" class="swr-rhead__modebtn swr-rhead__spreadbtn" data-act="pdf-toggle-spread" title="切换双页整版翻页 / 单页滚动">双页</button><button type="button" class="swr-rhead__modebtn" data-act="pdf-toggle-reflow" title="切换重排视图 / 原版视图">重排</button>` : ""}
                    <button type="button" class="swr-ibtn" data-act="r-marks" title="划线与书签（N）">${ico("note")}</button>
                    <button type="button" class="swr-ibtn" data-act="r-search" title="书中搜索（F）">${ico("search")}</button>
                    <button type="button" class="swr-ibtn" data-act="r-tts" title="朗读本章">${ico("volume")}</button>
                    <button type="button" class="swr-ibtn" data-act="r-bm" title="当前位置加书签">${ico("bookmark")}</button>
                    <button type="button" class="swr-ibtn" data-act="r-type" title="排版与纸色">${ico("type")}</button>
                    ${book.format === "pdf" ? `<button type="button" class="swr-ibtn swr-rhead__pdfopen" data-act="pdf-open" title="在新窗口打开原文件">${ico("bookOpen")}</button>` : ""}
                </div>
            </header>
            <div class="swr-rbody">
                <aside class="swr-toc${this.tocOpen ? "" : " is-closed"}" data-swr-toc>
                    <div class="swr-panel-mini__head"><b>目录</b><span data-r="toccount"></span><button type="button" class="swr-panel-mini__x" data-act="r-toc" title="收起目录">${ico("chevL")}</button></div>
                    <div class="swr-toc__list" data-r="toclist"></div>
                </aside>
                <main class="swr-stage" data-swr-stage>
                    <div class="swr-loading"><span class="swr-spin"></span><span>正在打开…</span></div>
                </main>
                <aside class="swr-marks is-closed" data-swr-marks>
                    <div class="swr-panel-mini__head"><b>划线</b><span data-r="markscount"></span><button type="button" class="swr-panel-mini__x" data-act="r-marks" title="收起">${ico("chevR")}</button></div>
                    <div class="swr-mtabs">
                        <button type="button" data-act="marks-tab" data-tab="marks" class="is-on">划线</button>
                        <button type="button" data-act="marks-tab" data-tab="bookmarks">书签</button>
                    </div>
                    <div class="swr-marks__list" data-r="markslist"></div>
                </aside>
            </div>
            <footer class="swr-rfoot">
                <button type="button" class="swr-rfoot__back" data-act="jump-back" data-r="jumpback" hidden></button>
                <button type="button" class="swr-rfoot__btn" data-act="ch-prev">${ico("chevL")} 上一章</button>
                <div class="swr-rfoot__track" data-act="seek" data-r="ptrack"><div class="swr-rfoot__pins" data-r="ppins"></div><i data-r="pfill" style="width:0%"></i><b data-r="pthumb" style="left:0%"></b><div class="swr-rfoot__tip" data-r="ptip" aria-hidden="true"></div></div>
                <button type="button" class="swr-rfoot__pct" data-act="cycle-pct" data-r="pct" title="点击切换：全书进度 / 本章预计剩余时间 / 章节计数">0%</button>
                <button type="button" class="swr-rfoot__btn" data-act="ch-next">下一章 ${ico("chevR")}</button>
            </footer>
            <div class="swr-mini-pct" data-r="minipct"></div>
            <div class="swr-typepop is-hidden" data-swr-typepop></div>
        </div>`;
        this.rootEl = root.querySelector("[data-swr-reader]");
        this.stageEl = root.querySelector("[data-swr-stage]");
        this._trackEl = this.rootEl.querySelector('[data-r="ptrack"]');
        this._pinsEl = this.rootEl.querySelector('[data-r="ppins"]');
        this._tipEl = this.rootEl.querySelector('[data-r="ptip"]');
        this._jumpBackEl = this.rootEl.querySelector('[data-r="jumpback"]');
        this._fillEl = this.rootEl.querySelector('[data-r="pfill"]');
        this._thumbEl = this.rootEl.querySelector('[data-r="pthumb"]');
        this._pctEl = this.rootEl.querySelector('[data-r="pct"]');
        this._miniPctEl = this.rootEl.querySelector('[data-r="minipct"]');
        this._subEl = this.rootEl.querySelector('[data-r="sub"]');
        this._prevBtn = this.rootEl.querySelector('.swr-rfoot [data-act="ch-prev"]');
        this._nextBtn = this.rootEl.querySelector('.swr-rfoot [data-act="ch-next"]');
        this._spreadCache = null;
        this._lastTocCh = -1;

        /* 挂在 body 上的浮层（避免被根容器的 container-type 影响 fixed 定位） */
        this.selbar = document.createElement("div");
        this.selbar.className = "swr-selbar is-hidden";
        this.selbar.innerHTML = HL_COLORS.map((c) => `<button type="button" class="swr-selbar__dot swr-c-${c.key}" data-sel="hl" data-color="${c.key}" title="${c.name}划线"></button>`).join("")
            + `<span class="swr-selbar__sep"></span>`
            + `<button type="button" class="swr-selbar__btn" data-sel="note">${ico("edit")}想法</button>`
            + `<button type="button" class="swr-selbar__btn" data-sel="copy">${ico("copy")}复制</button>`
            + `<button type="button" class="swr-selbar__btn" data-sel="quote" title="带出处复制引文">${ico("quote")}引文</button>`
            + `<button type="button" class="swr-selbar__btn" data-sel="siyuan" title="存入思源笔记">${ico("doc")}存笔记</button>`
            + `<button type="button" class="swr-selbar__btn" data-sel="lookup" title="在思源笔记中检索该词条">${ico("search")}查思源</button>`;
        document.body.appendChild(this.selbar);

        this.markpop = document.createElement("div");
        this.markpop.className = "swr-pop is-hidden";
        document.body.appendChild(this.markpop);
    }

    bind() {
        const rootEl = this.rootEl;
        this.on(rootEl, "mousedown", (e) => { if (e.button === 0 && this.marginTurnDir(e) !== 0) e.preventDefault(); });
        this.on(rootEl, "click", (e) => this.onClick(e));
        this.on(rootEl, "input", (e) => this.onInput(e));
        this.on(rootEl, "scroll", (e) => { if (e.target === this.stageEl) this.onStageScroll(); }, true);
        this.on(rootEl, "mouseup", (e) => this.onMouseUp(e));
        this.on(rootEl, "keydown", (e) => this.onKeyDown(e));
        this.on(rootEl, "wheel", (e) => this.onWheel(e), { passive: false });
        this.on(rootEl, "mousemove", (e) => {
            const rect = rootEl.getBoundingClientRect();
            const y = e.clientY - rect.top;
            const fromBottom = rect.bottom - e.clientY;
            const t = e.target;
            const inSide = !!(t && t.closest && t.closest(".swr-toc, .swr-marks"));
            const inHead = (!inSide && y <= 58) || !!(t && t.closest && t.closest(".swr-rhead, .swr-rhead__tools, .swr-typepop, .swr-searchpop"));
            const inFoot = this._scrubbing || (!this._pdfFallback && ((!inSide && fromBottom <= 52) || !!(t && t.closest && t.closest(".swr-rfoot"))));
            if (inHead) {
                clearTimeout(this._headHideT); this._headHideT = null;
                rootEl.classList.add("is-head-on");
            } else if (rootEl.classList.contains("is-head-on") && !this._headHideT) {
                this._headHideT = setTimeout(() => { this._headHideT = null; if (this.rootEl) this.rootEl.classList.remove("is-head-on"); }, 340);
            }
            if (inFoot) {
                clearTimeout(this._footHideT); this._footHideT = null;
                rootEl.classList.add("is-foot-on");
            } else if (rootEl.classList.contains("is-foot-on") && !this._footHideT) {
                this._footHideT = setTimeout(() => { this._footHideT = null; if (this.rootEl) this.rootEl.classList.remove("is-foot-on"); }, 340);
            }
            if (this.stageEl) this.stageEl.classList.toggle("is-margin-nav", !inHead && !inFoot && this.marginTurnDir(e) !== 0);
        });
        this.on(rootEl, "mouseleave", () => {
            clearTimeout(this._headHideT);
            this._headHideT = setTimeout(() => { this._headHideT = null; if (this.rootEl) this.rootEl.classList.remove("is-head-on"); }, 240);
            if (!this._scrubbing) {
                clearTimeout(this._footHideT);
                this._footHideT = setTimeout(() => { this._footHideT = null; if (this.rootEl) this.rootEl.classList.remove("is-foot-on"); }, 240);
            }
            if (this.stageEl) this.stageEl.classList.remove("is-margin-nav");
        });
        if (this._trackEl) {
            const track = this._trackEl;
            const ratioOf = (ev) => {
                const r = track.getBoundingClientRect();
                return clamp((ev.clientX - r.left) / Math.max(1, r.width), 0, 1);
            };
            const previewAt = (ratio) => {
                const loc = this.ratioToLoc(ratio);
                this.showTrackTip(loc.pct, loc.title, `${loc.pct}%`);
            };
            this.on(track, "mousemove", (e) => {
                if (this.pdfMode || this._scrubbing) return;
                const pin = e.target && e.target.closest && e.target.closest(".swr-rfoot__pin");
                if (pin) {
                    const p = parseFloat(pin.dataset.pct || "0");
                    this.showTrackTip(p, pin.dataset.label || "", pin.dataset.kind === "bm" ? "书签" : "划线");
                    return;
                }
                previewAt(ratioOf(e));
            });
            this.on(track, "mouseleave", () => {
                if (!this._scrubbing) this.hideTrackTip();
            });
            this.on(track, "mousedown", (e) => {
                if (this.pdfMode || e.button !== 0) return;
                if (e.target && e.target.closest && e.target.closest(".swr-rfoot__pin")) return;
                e.preventDefault();
                this._scrubbing = true;
                this._scrubRatio = ratioOf(e);
                track.classList.add("is-scrubbing");
                clearTimeout(this._footHideT); this._footHideT = null;
                rootEl.classList.add("is-foot-on");
                const applyVisual = (ratio) => {
                    const pct = ratio * 100;
                    if (this._fillEl) this._fillEl.style.width = pct.toFixed(2) + "%";
                    if (this._thumbEl) this._thumbEl.style.left = pct.toFixed(2) + "%";
                    previewAt(ratio);
                };
                applyVisual(this._scrubRatio);
                const onMove = (ev) => {
                    if (!this._scrubbing) return;
                    this._scrubRatio = ratioOf(ev);
                    applyVisual(this._scrubRatio);
                };
                const onUp = () => {
                    window.removeEventListener("mousemove", onMove);
                    window.removeEventListener("mouseup", onUp);
                    if (!this._scrubbing) return;
                    this._scrubbing = false;
                    this._scrubDoneAt = Date.now();
                    track.classList.remove("is-scrubbing");
                    this.hideTrackTip();
                    this.jumpByRatio(this._scrubRatio);
                };
                window.addEventListener("mousemove", onMove);
                window.addEventListener("mouseup", onUp);
            });
        }
        this.on(this.selbar, "mousedown", (e) => e.preventDefault());
        this.on(this.selbar, "click", (e) => this.onSelbarClick(e));
        this.on(this.markpop, "click", (e) => this.onMarkPopClick(e));
        this.on(this.markpop, "input", (e) => this.onMarkPopInput(e));
        this.on(document, "mousedown", (e) => this.onDocDown(e), true);
        this.on(document, "keydown", (e) => this.onDocKey(e), true);
        // 键盘选词（Shift+方向键）或双击选词也会触发划词条
        this.on(document, "selectionchange", () => {
            if (this.pdfMode || !this.chapterEl || !this.rootEl) return;
            clearTimeout(this._selT);
            this._selT = setTimeout(() => { if (this.rootEl && this.chapterEl) this.checkSelection(); }, 140);
        });
        this.on(window, "resize", () => {
            this.hideSelbar(); this.closeMarkPop();
            this.invalidateSpread();
            clearTimeout(this._roT);
            this._roT = setTimeout(() => this.syncLayout(), 90);
        });
        if (typeof ResizeObserver !== "undefined" && this.stageEl) {
            this._stageRO = new ResizeObserver(() => {
                if (!this.rootEl || !this.rootEl.isConnected || this.pdfMode) return;
                this.invalidateSpread();
                clearTimeout(this._roT);
                this._roT = setTimeout(() => this.syncLayout(), 70);
            });
            this._stageRO.observe(this.stageEl);
        }
    }

    /* ---------------- 数据源 ---------------- */

    async loadSource() {
        const book = this.book;
        const cached = this.app.parseCache.get(book.id);
        if (book.format === "epub") {
            let ep = cached && cached.epub;
            if (!ep) {
                const buf = await fetchBookBuffer(book);
                ep = await parseEpub(buf);
                this.app.parseCache.set(book.id, { epub: ep });
            }
            this.src = { kind: "epub", ep };
            this.chapters = ep.toc;
        } else if (book.format === "txt") {
            let text = cached && cached.text;
            if (text === undefined) {
                const buf = await fetchBookBuffer(book);
                text = decodeTxt(buf);
                this.app.parseCache.set(book.id, { text });
            }
            const chs = splitTxtChapters(text);
            this.src = { kind: "txt", text, chs };
            this.chapters = chs.map((c, i) => ({ t: c.t, l: 0, c: i, a: "" }));
        } else if (book.format === "md") {
            let text = cached && cached.text;
            if (text === undefined) {
                const buf = await fetchBookBuffer(book);
                text = decodeTxt(buf);
                this.app.parseCache.set(book.id, { text });
            }
            const chs = splitMdChapters(text);
            this.src = { kind: "md", text, chs };
            this.chapters = chs.map((c, i) => ({ t: c.title, l: 0, c: i, a: "" }));
        } else {
            throw new Error("暂不支持阅读这种格式");
        }
        if (!this.chapters.length) this.chapters = [{ t: "正文", l: 0, c: 0, a: "" }];
        // 用运行时目录更新书籍里保存的目录（TXT/MD 修正旧数据；无内置目录的 EPUB 用正文标题得到的章名）
        book.chapters = this.chapters.map((c) => ({ t: c.t, l: c.l, c: c.c, a: "" }));
        book.chapterCount = (this.src.kind === "epub" && this.src.ep && this.src.ep.chapters) ? this.src.ep.chapters.length : this.chapters.length;
    }

    async getBlocks(index) {
        const s = this.src;
        if (!s) return [];
        if (s.kind === "epub") {
            if (this.blockCache.has(index)) return this.blockCache.get(index);
            const blocks = await epubChapterBlocks(s.ep, index, this.imgCache);
            this.blockCache.set(index, blocks);
            return blocks;
        }
        if (s.kind === "txt") {
            const ch = s.chs[index];
            return ch ? txtChapterBlocks(s.text, ch) : [];
        }
        if (s.kind === "md") {
            const ch = s.chs[index];
            return ch ? mdBlocks(s.text.slice(ch.start, ch.end)) : [];
        }
        if (s.kind === "pdf-reflow") {
            const ch = s.chs[index];
            return ch ? ch.blocks : [];
        }
        return [];
    }

    chapterTitle(index) {
        const found = this.chapters.find((c) => c.c === index);
        if (found && found.t) return found.t;
        const stored = (this.book.chapters || []).find((c) => Number(c.c) === Number(index));
        if (stored && stored.t) return stored.t;
        return "第 " + (index + 1) + " 章";
    }

    /* ---------------- 渲染章节 ---------------- */

    showStageLoading() {
        if (!this.stageEl) return;
        this.stageEl.innerHTML = `<div class="swr-loading"><span class="swr-spin"></span><span>正在载入章节…</span></div>`;
    }

    showError(e) {
        this.errorState = true;
        this.loading = false;
        if (this.stageEl) {
            this.stageEl.innerHTML = `<div class="swr-paper__err">${ico("info")}<div>无法打开这本书：${esc((e && e.message) || e)}</div><button type="button" class="swr-chapter__btn" data-act="close-reader">返回书架</button></div>`;
        }
    }

    async showChapter(index, opts) {
        opts = opts || {};
        if (this.loading) return;
        if (!this.src) return;
        index = clamp(index, 0, Math.max(0, this.chapters.length - 1));
        this.loading = true;
        this.hideSelbar();
        this.pendingSel = null;
        this.closeMarkPop();
        this.closeSearchPop();
        this.stopTTS();
        this.chIdx = index;
        clearTimeout(this._loadSpinT);
        this._loadSpinT = setTimeout(() => { if (this.loading) this.showStageLoading(); }, 80);
        let blocks;
        try {
            blocks = await this.getBlocks(index);
        } catch (e) {
            clearTimeout(this._loadSpinT);
            this.loading = false;
            this.showError(e);
            return;
        }
        clearTimeout(this._loadSpinT);
        this.blocks = blocks || [];
        this.renderChapterDOM(this.blocks, index);
        this.loading = false;
        this._rendered = true;
        this.errorState = false;
        const stage = this.stageEl;
        requestAnimationFrame(() => {
            if (!stage || !stage.isConnected) return;
            if (opts.markId) {
                if (!this.scrollToMark(opts.markId, true)) {
                    const m = this.app.getMark(opts.markId);
                    if (m && m.ch === this.chIdx) { stage.scrollTop = 0; stage.scrollLeft = 0; }
                }
            } else if (opts.find) {
                this.applyFind(opts.find);
            } else {
                this.applyFraction(opts.f);
            }
            this.updateChrome();
            this.renderToc();
            this.renderMarksPanel();
            this.saveProgressDebounced();
        });
        this.updateHeader();
    }

    renderChapterDOM(blocks, index) {
        const stage = this.stageEl;
        if (!stage) return;
        const title = this.chapterTitle(index);
        const first = blocks[0];
        const isFallbackTitle = /^第\s*\d+\s*节$/.test(String(title || "").trim());
        const skipTitle = isFallbackTitle || ((this.src && (this.src.kind === "epub" || this.src.kind === "md")) && first && /^h[1-3]$/.test(first.t));
        const last = index >= this.chapters.length - 1;
        const cleanNavTitle = (i) => {
            const t = String(this.chapterTitle(i) || "").trim();
            return (!t || /^第\s*\d+\s*节$/.test(t)) ? "" : t;
        };
        const prevT = index > 0 ? cleanNavTitle(index - 1) : "";
        const nextT = !last ? cleanNavTitle(index + 1) : "";
        const body = blocks.length ? blocks.map((b, i) => blockHTML(b, i)).join("") : `<p class="swr-b swr-b--p">（这一章没有文字内容）</p>`;
        stage.innerHTML = `<div class="swr-pageclip"><div class="swr-paper">
            ${skipTitle ? "" : `<h1 class="swr-chapter__title">${esc(title)}</h1>`}
            <div class="swr-chapter" data-ch="${index}">${body}</div>
            <div class="swr-chapter__end">
                <div class="swr-chapter__endmark">${last ? "全书完" : "本章完"}</div>
                <div class="swr-chapter__endbtns${index > 0 ? " is-pair" : ""}">
                    ${index > 0 ? `<button type="button" class="swr-chapter__btn swr-chapter__btn--prev" data-act="ch-prev"><span class="swr-chapter__btn-k">${ico("chevL")}<span>上一章</span></span>${prevT ? `<span class="swr-chapter__btn-t">${esc(prevT)}</span>` : ""}</button>` : ""}
                    ${last ? `<button type="button" class="swr-chapter__btn swr-chapter__btn--next swr-chapter__btn--done" data-act="mark-finished"><span class="swr-chapter__btn-k">${ico("check")}<span>标记为已读完</span></span></button>` : `<button type="button" class="swr-chapter__btn swr-chapter__btn--next" data-act="ch-next"><span class="swr-chapter__btn-k"><span>下一章</span>${ico("chevR")}</span>${nextT ? `<span class="swr-chapter__btn-t">${esc(nextT)}</span>` : ""}</button>`}
                </div>
            </div>
        </div></div>`;
        this.spreadPage = 0;
        this._spreadCache = null;
        this.chapterEl = stage.querySelector(".swr-chapter");
        this._chapterChars = (this.chapterEl ? this.chapterEl.textContent : "").replace(/\\s+/g, "").length;
        this.applyMarks();
    }

    applyMarks() {
        if (!this.chapterEl) return;
        const list = this.app.marks.filter((m) => m.bookId === this.book.id && m.ch === this.chIdx);
        list.forEach((m) => applyMarkToDOM(this.chapterEl, m));
    }

    clearMarksDOM() {
        if (!this.chapterEl) return;
        const els = Array.from(this.chapterEl.querySelectorAll("mark.swr-hl"));
        els.forEach(unwrapEl);
        this.chapterEl.querySelectorAll("[data-b]").forEach((b) => { try { b.normalize(); } catch (e) { /* ignore */ } });
    }

    applyPaperAttrs() {
        const root = this.app.root;
        if (root) root.dataset.paper = this.app.config.paper;
        if (this.rootEl) this.rootEl.dataset.barstyle = this.app.config.barStyle || "mist";
        applyReaderVars(this.app.config);
    }

    /* ---------------- 翻章 / 进度 ---------------- */

    goChapter(n) {
        if (this.pdfMode) {
            if (this._pdfFallback || !this.pdfPageCount) return;
            const dir = n > this.chIdx ? 1 : -1;
            if (this.isPdfSpread()) { this.stepPdfSpread(dir); return; }
            const target = this.pdfCurPage + dir;
            if (target < 0) { swrToast("已经是第一页了", "info", 1300); return; }
            if (target >= this.pdfPageCount) { swrToast("已经是最后一页了", "info", 1300); return; }
            this.scrollToPdfPage(target);
            return;
        }
        if (this.loading) return;
        if (n < 0) { swrToast("已经是第一章了", "info", 1300); return; }
        if (n >= this.chapters.length) { swrToast("已经是最后一章了", "info", 1300); return; }
        this.showChapter(n, {});
    }

    invalidateSpread() {
        this._spreadCache = null;
    }

    /* 双页摊开时按整版 GPU 平滑换页，单栏时按屏纵向滚动；缓存布局尺寸避免每次翻页触发重排 */
    spreadInfo(force) {
        const stage = this.stageEl;
        if (!stage) return null;
        if (!force && this._spreadCache && this._spreadCache.paper && this._spreadCache.paper.isConnected) {
            return this._spreadCache;
        }
        const paper = stage.querySelector(".swr-paper");
        if (!paper) { this._spreadCache = null; return null; }
        const cs = getComputedStyle(paper);
        if (cs.columnCount !== "2") {
            if (paper.style.transform) paper.style.transform = "";
            paper.classList.remove("is-jumping");
            this._spreadCache = null;
            return null;
        }
        const gap = parseFloat(cs.columnGap) || 0;
        const padL = parseFloat(cs.paddingLeft) || 0;
        const padR = parseFloat(cs.paddingRight) || 0;
        const contentW = Math.max(1, paper.clientWidth - padL - padR);
        const step = Math.max(120, contentW + gap);
        const rawW = Math.max(contentW, paper.scrollWidth - padL - padR);
        const pages = Math.max(1, Math.ceil((rawW - 2) / step));
        const info = { paper, step, max: pages - 1, padL };
        this._spreadCache = info;
        return info;
    }

    setSpreadPage(p, knownInfo, opts) {
        const info = knownInfo || this.spreadInfo();
        if (!info) { this._spreadActive = false; return 0; }
        this._spreadActive = true;
        this.spreadPage = clamp(Math.round(Number(p) || 0), 0, info.max);
        const instant = !!(opts && opts.instant);
        if (instant) info.paper.classList.add("is-jumping");
        const x = this.spreadPage ? Math.round(this.spreadPage * info.step) : 0;
        info.paper.style.transform = `translate3d(${-x}px, 0, 0)`;
        if (instant) {
            requestAnimationFrame(() => {
                if (info.paper && info.paper.isConnected) info.paper.classList.remove("is-jumping");
            });
        }
        if (this.rootEl && this.rootEl.isConnected) {
            this.updateChrome({ mode: "spread", max: info.max, cur: this.spreadPage, scrollable: info.max > 0 });
            this.saveProgressDebounced();
        }
        return this.spreadPage;
    }

    syncLayout() {
        if (!this.rootEl || !this.rootEl.isConnected || this.pdfMode || this.loading) return;
        const wasSpread = this._spreadActive;
        const f = typeof this.curF === "number" ? this.curF : 0;
        const info = this.spreadInfo(true);
        if (info) {
            const targetPage = wasSpread ? (info.max > 0 ? Math.round(info.max * f) : 0) : Math.round(info.max * f);
            this.setSpreadPage(targetPage, info, { instant: true });
        } else {
            this._spreadActive = false;
            if (wasSpread && f > 0) this.applyFraction(f);
            this.updateChrome();
        }
    }

    stageMetrics() {
        const info = this.spreadInfo();
        if (info) {
            this._spreadActive = true;
            if (this.spreadPage == null) this.spreadPage = 0;
            this.spreadPage = clamp(this.spreadPage, 0, info.max);
            return { mode: "spread", max: info.max, cur: this.spreadPage, step: info.step, scrollable: info.max > 0 };
        }
        this._spreadActive = false;
        const stage = this.stageEl;
        if (!stage) return null;
        const maxY = Math.max(0, stage.scrollHeight - stage.clientHeight);
        return { mode: "scroll", max: maxY, cur: stage.scrollTop, step: Math.max(120, Math.round(stage.clientHeight * 0.9)), scrollable: maxY > 4 };
    }

    applyFraction(f) {
        const stage = this.stageEl;
        const m = this.stageMetrics();
        if (!stage || !m) return;
        const k = clamp(Number(f) || 0, 0, 1);
        if (m.mode === "spread") {
            this.setSpreadPage(Math.round(m.max * k), null, { instant: true });
        } else {
            stage.scrollTop = Math.round(m.max * k);
        }
    }

    /* 把指定元素所在版面直接切出来（跳划线/搜索结果/朗读定位用） */
    revealElement(el, opts) {
        if (!el) return;
        const info = this.spreadInfo();
        if (info) {
            try {
                const pr = info.paper.getBoundingClientRect();
                const er = el.getBoundingClientRect();
                const x = er.left - pr.left;
                const pitch = info.step / 2;
                const colIdx = Math.max(0, Math.floor((x - info.padL) / pitch));
                this.setSpreadPage(Math.floor(colIdx / 2), info);
                return;
            } catch (e) { /* ignore */ }
        }
        try { el.scrollIntoView(opts || { block: "center", behavior: "auto" }); } catch (e) { /* ignore */ }
    }

    /* 翻一页：本章还有内容时直接换下一页，已经到最后一页才切到上一章/下一章 */
    turnPage(dir) {
        if (this.loading) return;
        if (this.pdfMode) {
            if (!this.isPdfSpread()) return;
            this.hideSelbar();
            this.pendingSel = null;
            this.clearSelection();
            this.stepPdfSpread(dir > 0 ? 1 : -1);
            return;
        }
        this.hideSelbar();
        this.pendingSel = null;
        this.clearSelection();
        const info = this.spreadInfo();
        if (info) {
            this._spreadActive = true;
            const cur = clamp(this.spreadPage == null ? 0 : this.spreadPage, 0, info.max);
            if (dir > 0 && cur < info.max) { this.setSpreadPage(cur + 1, info); return; }
            if (dir < 0 && cur > 0) { this.setSpreadPage(cur - 1, info); return; }
            this.goChapter(this.chIdx + dir);
            return;
        }
        this._spreadActive = false;
        const m = this.stageMetrics();
        const stage = this.stageEl;
        if (stage && m && m.scrollable) {
            const cur = stage.scrollTop;
            if (dir > 0 && cur < m.max - 4) {
                stage.scrollTop = Math.min(m.max, cur + m.step);
                return;
            }
            if (dir < 0 && cur > 4) {
                stage.scrollTop = Math.max(0, cur - m.step);
                return;
            }
        }
        this.goChapter(this.chIdx + dir);
    }

    /* 双页摊开：仅左右滑动（触摸板横向手势）翻整版，单栏保留原生纵向滚动 */
    onWheel(e) {
        if (!this.rootEl || this.loading) return;
        if (this.app.readerView !== this) return;
        const stage = this.stageEl;
        if (!stage || !stage.contains(e.target)) return;
        if (e.ctrlKey) return;
        const pdfSp = this.isPdfSpread();
        if (this.pdfMode && !pdfSp) return;
        if (!pdfSp && !this._spreadActive) return;
        const dx = e.deltaX, dy = e.deltaY;
        const isHoriz = Math.abs(dx) >= Math.abs(dy);
        if (pdfSp && !isHoriz) {
            const canScrollY = stage.scrollHeight > stage.clientHeight + 4;
            if (canScrollY) {
                const atTop = stage.scrollTop <= 1;
                const atBot = stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 2;
                if ((dy > 0 && !atBot) || (dy < 0 && !atTop)) return;
            }
        }
        const primary = pdfSp ? (isHoriz ? dx : dy) : dx;
        if (!pdfSp && (Math.abs(dx) < 0.4 || !isHoriz)) return;
        if (pdfSp && Math.abs(primary) < 0.8) return;
        e.preventDefault();
        const now = performance.now();
        const dir = Math.sign(primary);
        const abs = Math.abs(primary);
        const gap = now - (this._wheelLast || 0);
        const reversed = this._wheelDir && dir !== this._wheelDir;
        // 停顿 110ms 或反向：直接视作新手势
        if (gap > 110 || reversed) {
            this._wheelAcc = 0;
            this._wheelLocked = false;
            this._wheelRise = 0;
        } else if (this._wheelLocked) {
            // 先走完这次手势的加速/峰值；进入惯性衰减后，只有连续两帧明显再加速才算新手势
            if (abs > (this._wheelPeak || 0)) {
                this._wheelPeak = abs;
                this._wheelDec = 0;
            } else {
                this._wheelDec = (this._wheelDec || 0) + 1;
            }
            const prev = this._wheelLastAbs || 0;
            const rising = (this._wheelDec || 0) >= 2 && abs > Math.max(prev * 1.35, prev + 1.5);
            this._wheelRise = rising ? (this._wheelRise || 0) + 1 : 0;
            const newFlick = (this._wheelDec || 0) >= 2 && abs >= 6 && (
                (this._wheelRise || 0) >= 2 || abs >= Math.max(12, prev * 3)
            );
            if (newFlick && now - (this._wheelTurnAt || 0) >= 120) {
                this._wheelAcc = 0;
                this._wheelLocked = false;
                this._wheelRise = 0;
            } else {
                this._wheelLast = now;
                this._wheelLastAbs = abs;
                return;
            }
        }
        this._wheelLast = now;
        this._wheelLastAbs = abs;
        if (this._wheelLocked) return;
        this._wheelDir = dir;
        this._wheelAcc = (this._wheelAcc || 0) + primary;
        if (Math.abs(this._wheelAcc) >= (pdfSp ? 18 : 3)) {
            this._wheelAcc = 0;
            this._wheelLocked = true;
            this._wheelPeak = abs;
            this._wheelDec = 0;
            this._wheelRise = 0;
            this._wheelTurnAt = now;
            this.turnPage(dir);
        }
    }

    currentBookPct(f) {
        const frac = clamp(typeof f === "number" ? f : (this.curF || 0), 0, 1);
        return this.chapters.length <= 1 ? frac * 100 : clamp(((this.chIdx + frac) / this.chapters.length) * 100, 0, 100);
    }

    ratioToLoc(ratio) {
        const n = Math.max(1, this.chapters.length);
        const total = clamp(ratio, 0, 1) * n;
        let ch = Math.floor(total);
        let f = total - ch;
        if (ch >= n) { ch = n - 1; f = 1; }
        const raw = String(this.chapterTitle(ch) || "").trim();
        const title = (!raw || /^第\\s*\\d+\\s*节$/.test(raw)) ? `第 ${ch + 1} 章` : raw;
        return { ch, f, pct: Math.round(clamp(ratio, 0, 1) * 100), title };
    }

    showTrackTip(pct, label, sub) {
        const tip = this._tipEl || (this.rootEl && this.rootEl.querySelector('[data-r="ptip"]'));
        const track = this._trackEl || (this.rootEl && this.rootEl.querySelector('[data-r="ptrack"]'));
        if (!tip || !track) return;
        tip.innerHTML = `<span class="swr-rfoot__tip-t">${esc(String(label || "").slice(0, 28))}</span>${sub ? `<span class="swr-rfoot__tip-s">${esc(sub)}</span>` : ""}`;
        tip.style.left = clamp(Number(pct) || 0, 6, 94).toFixed(2) + "%";
        track.classList.add("is-tip-on");
    }

    hideTrackTip() {
        const track = this._trackEl || (this.rootEl && this.rootEl.querySelector('[data-r="ptrack"]'));
        if (track) track.classList.remove("is-tip-on");
    }

    recordJumpOrigin(targetCh, targetF) {
        if (this.pdfMode || !this.chapters.length) return;
        const curF = this.curF || 0;
        const sameCh = targetCh === this.chIdx;
        if (sameCh && typeof targetF === "number" && Math.abs(targetF - curF) < 0.08) return;
        this._jumpBack = { ch: this.chIdx, f: curF, pct: Math.round(this.currentBookPct(curF)) };
        this.renderJumpBack();
    }

    renderJumpBack() {
        const btn = this._jumpBackEl || (this.rootEl && this.rootEl.querySelector('[data-r="jumpback"]'));
        if (!btn) return;
        if (!this._jumpBack) {
            btn.hidden = true;
            return;
        }
        const jb = this._jumpBack;
        btn.innerHTML = `<span>↩ 回到 ${jb.pct}%</span>`;
        btn.title = `返回跳转前位置（${this.chapterTitle(jb.ch)} · ${jb.pct}%）`;
        btn.hidden = false;
    }

    jumpBack() {
        const jb = this._jumpBack;
        if (!jb) return;
        this._jumpBack = null;
        this.renderJumpBack();
        if (jb.ch === this.chIdx) {
            this.applyFraction(jb.f);
            this.updateChrome();
        } else {
            this.showChapter(jb.ch, { f: jb.f });
        }
    }

    jumpByRatio(ratio) {
        if (this.pdfMode || !this.chapters.length) return;
        const loc = this.ratioToLoc(ratio);
        this.recordJumpOrigin(loc.ch, loc.f);
        if (loc.ch === this.chIdx) {
            this.applyFraction(loc.f);
            this.updateChrome();
        } else {
            this.showChapter(loc.ch, { f: loc.f });
        }
    }

    seekTo(e) {
        if (this.pdfMode) {
            if (this._pdfFallback || !this.pdfPageCount) return;
            const track = e.target.closest(".swr-rfoot__track");
            if (!track) return;
            const r = track.getBoundingClientRect();
            const ratio = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
            const pageIdx = Math.round(ratio * Math.max(0, this.pdfPageCount - 1));
            this.scrollToPdfPage(pageIdx);
            return;
        }
        if (Date.now() - (this._scrubDoneAt || 0) < 250) return;
        if (e.target && e.target.closest && e.target.closest(".swr-rfoot__pin")) return;
        const track = e.target.closest(".swr-rfoot__track");
        if (!track) return;
        const r = track.getBoundingClientRect();
        const ratio = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
        this.jumpByRatio(ratio);
    }

    cyclePctMode() {
        const next = ((Number(this.app.config.pctMode) || 0) + 1) % 3;
        this.app.updateConfig({ pctMode: next }, true);
        this.updateChrome();
    }

    formatPctText(pct, f, isSpread, metrics) {
        const mode = Number(this.app.config.pctMode) || 0;
        if (mode === 1) {
            if (f >= 0.98) return "本章已读完";
            const chars = this._chapterChars || 0;
            if (chars > 0) {
                const rem = Math.max(0, Math.round(chars * (1 - f)));
                const mins = Math.max(1, Math.ceil(rem / 420));
                return `本章约剩 ${mins} 分钟`;
            }
            return `本章 ${Math.round(f * 100)}%`;
        }
        if (mode === 2) {
            return `第 ${this.chIdx + 1}/${Math.max(1, this.chapters.length)} 章`;
        }
        return isSpread && metrics && metrics.max > 0
            ? `${metrics.cur + 1}/${metrics.max + 1} · ${Math.round(pct)}%`
            : Math.round(pct) + "%";
    }

    renderTrackPins() {
        const box = this._pinsEl || (this.rootEl && this.rootEl.querySelector('[data-r="ppins"]'));
        if (!box) return;
        if (this.pdfMode || !this.chapters.length) { box.innerHTML = ""; return; }
        const n = Math.max(1, this.chapters.length);
        const items = [];
        const bms = this.app.bookmarks.filter((b) => b.bookId === this.book.id);
        for (const b of bms) {
            const p = clamp(((b.ch + clamp(b.f || 0, 0, 1)) / n) * 100, 0.5, 99.5);
            items.push({ kind: "bm", id: b.id, pct: p, label: (b.snippet || b.title || "书签").trim() });
        }
        const marks = this.app.marks.filter((m) => m.bookId === this.book.id);
        for (const m of marks) {
            const fEst = (m.ch === this.chIdx && this.blocks.length)
                ? clamp((m.sb || 0) / Math.max(1, this.blocks.length), 0.05, 0.95)
                : 0.5;
            const p = clamp(((m.ch + fEst) / n) * 100, 0.5, 99.5);
            const hex = (HL_COLORS.find((c) => c.key === m.color) || HL_COLORS[0]).hex;
            items.push({ kind: "hl", id: m.id, pct: p, color: hex, label: (m.text || "划线").trim() });
        }
        items.sort((a, b) => (a.kind === b.kind ? a.pct - b.pct : (a.kind === "bm" ? -1 : 1)));
        const placed = [];
        for (const it of items) {
            if (placed.length >= 48) break;
            if (placed.some((x) => Math.abs(x.pct - it.pct) < 0.85)) continue;
            placed.push(it);
        }
        box.innerHTML = placed.map((it) => it.kind === "bm"
            ? `<button type="button" class="swr-rfoot__pin swr-rfoot__pin--bm" style="left:${it.pct.toFixed(2)}%" data-act="jump-bm" data-bm="${esc(it.id)}" data-kind="bm" data-pct="${it.pct.toFixed(2)}" data-label="${esc(it.label.slice(0, 36))}"></button>`
            : `<button type="button" class="swr-rfoot__pin swr-rfoot__pin--hl" style="left:${it.pct.toFixed(2)}%;--pin-c:${it.color}" data-act="jump-mark" data-m="${esc(it.id)}" data-kind="hl" data-pct="${it.pct.toFixed(2)}" data-label="${esc(it.label.slice(0, 36))}"></button>`
        ).join("");
    }

    onStageScroll() {
        if (this._scrollRaf) return;
        this._scrollRaf = requestAnimationFrame(() => {
            this._scrollRaf = 0;
            if (this.pdfMode) {
                this.onPdfScroll();
            } else {
                this.updateChrome();
                this.saveProgressDebounced();
            }
        });
    }

    /* 当前章内的阅读比例；整章不足一屏时视为已看到末尾 */
    stageFraction() {
        const stage = this.stageEl;
        const m = this.stageMetrics();
        if (!stage || !m) return { f: 0, scrollable: false };
        return { f: m.scrollable ? clamp(m.cur / m.max, 0, 1) : 1, scrollable: m.scrollable };
    }

    updateChrome(metrics) {
        if (!this.rootEl || this.pdfMode) return;
        const stage = this.stageEl;
        if (!stage) return;
        const isSpread = metrics && metrics.mode === "spread";
        const sf = isSpread
            ? { f: metrics.scrollable ? clamp(metrics.cur / metrics.max, 0, 1) : 1, scrollable: metrics.scrollable }
            : this.stageFraction();
        const f = sf.f;
        this.curF = f;
        const pct = this.currentBookPct(f);
        const fill = this._fillEl || this.rootEl.querySelector('[data-r="pfill"]');
        const thumb = this._thumbEl || this.rootEl.querySelector('[data-r="pthumb"]');
        const pctEl = this._pctEl || this.rootEl.querySelector('[data-r="pct"]');
        const miniPctEl = this._miniPctEl || this.rootEl.querySelector('[data-r="minipct"]');
        if (!this._scrubbing) {
            if (fill) fill.style.width = pct.toFixed(2) + "%";
            if (thumb) thumb.style.left = pct.toFixed(2) + "%";
        }
        const pctText = this.formatPctText(pct, f, isSpread, metrics);
        if (pctEl) pctEl.textContent = pctText;
        if (miniPctEl) miniPctEl.textContent = pctText;
        this.updateHeader();
        if (this.chIdx >= this.chapters.length - 1 && f >= 0.985 && this.book.status !== "finished" && this.blocks.length && (sf.scrollable || this.chapters.length > 1)) {
            this.book.status = "finished";
            this.book.progress = { c: this.chIdx, f: 1, p: 100 };
            this.book.lastReadAt = Date.now();
            this.app.saveBooksNow();
            this.updateHeaderButtons();
            swrToast(`已读完《${this.book.title}》`, "ok", 2600);
        }
    }

    updateHeader() {
        if (!this.rootEl) return;
        const sub = this._subEl || this.rootEl.querySelector('[data-r="sub"]');
        if (sub) {
            const author = this.book.author || "未知作者";
            if (this.pdfMode) {
                const spPages = this.isPdfSpread() ? this.getPdfSpreadPages(this.pdfCurPage) : [this.pdfCurPage];
                const pageSpan = spPages.length > 1 ? `${spPages[0] + 1}–${spPages[1] + 1}` : `${(spPages[0] || 0) + 1}`;
                sub.textContent = this.pdfPageCount > 0
                    ? `${author} · 第 ${pageSpan} / ${this.pdfPageCount} 页`
                    : `${author} · PDF`;
            } else {
                const t = this.chapterTitle(this.chIdx);
                const isFallbackTitle = /^第\s*\d+\s*节$/.test(String(t || "").trim());
                sub.textContent = (isFallbackTitle ? author : `${author} · ${t}`).slice(0, 90);
            }
        }
        const prev = this._prevBtn || this.rootEl.querySelector('.swr-rfoot [data-act="ch-prev"]');
        const next = this._nextBtn || this.rootEl.querySelector('.swr-rfoot [data-act="ch-next"]');
        if (this.pdfMode && !this._pdfFallback) {
            const spPages = this.isPdfSpread() ? this.getPdfSpreadPages(this.pdfCurPage) : [this.pdfCurPage];
            const lastShown = spPages[spPages.length - 1] || 0;
            if (prev) { prev.innerHTML = `${ico("chevL")} 上一页`; prev.disabled = (spPages[0] || 0) <= 0; }
            if (next) { next.innerHTML = `下一页 ${ico("chevR")}`; next.disabled = lastShown >= Math.max(0, this.pdfPageCount - 1); }
        } else {
            if (prev) { prev.innerHTML = `${ico("chevL")} 上一章`; prev.disabled = this.chIdx <= 0; }
            if (next) { next.innerHTML = `下一章 ${ico("chevR")}`; next.disabled = this.pdfMode || this.chIdx >= this.chapters.length - 1; }
        }
        const activeTocKey = this.pdfMode ? this.pdfCurPage : this.chIdx;
        if (this.tocListEl && this._lastTocCh !== activeTocKey) {
            this._lastTocCh = activeTocKey;
            this.tocListEl.querySelectorAll(".swr-toc__item").forEach((x) => x.classList.toggle("is-on", +x.dataset.c === activeTocKey));
        }
        this.updateHeaderButtons();
    }

    updateHeaderButtons() {
        if (!this.rootEl) return;
        const set = (act, on) => {
            const b = this.rootEl.querySelector(`.swr-rhead [data-act="${act}"]`);
            if (b) b.classList.toggle("is-on", !!on);
        };
        set("r-toc", this._pdfFallback ? false : this.tocOpen);
        set("r-marks", this.marksOpen);
        set("r-search", this.search.open);
        set("r-tts", this.tts && this.tts.on);
        const ttsBtn = this.rootEl.querySelector('.swr-rhead__tools [data-act="r-tts"]');
        if (ttsBtn) ttsBtn.innerHTML = ico(this.tts && this.tts.on ? "volumeX" : "volume");
        set("r-bm", !!this.currentBookmark());
        const spreadBtn = this.rootEl.querySelector('[data-act="pdf-toggle-spread"]');
        if (spreadBtn) {
            const on = this.isPdfSpread();
            spreadBtn.hidden = !this.pdfMode || !!this._pdfFallback;
            spreadBtn.textContent = on ? "双页" : "单页";
            spreadBtn.classList.toggle("is-on", on);
            spreadBtn.title = on ? "当前：双页整版翻页（点击切换单页滚动）" : "当前：单页滚动（点击切换双页整版翻页）";
        }
        const modeBtn = this.rootEl.querySelector('[data-act="pdf-toggle-reflow"]');
        if (modeBtn) {
            modeBtn.textContent = this.pdfReflow ? "原版" : "重排";
            modeBtn.classList.toggle("is-on", !!this.pdfReflow);
            modeBtn.title = this.pdfReflow ? "切回原版沉浸式 PDF 视图" : "切换为 EPUB 风格重排视图（文字型 PDF）";
        }
    }

    saveProgressDebounced() {
        clearTimeout(this._saveProgTimer);
        this._saveProgTimer = setTimeout(() => this.saveProgressNow(), 500);
    }

    saveProgressNow() {
        if (this.pdfMode) {
            if (this._pdfFallback || !this.pdfPageCount) return;
            const pct = clamp(Math.round(((this.pdfCurPage + 1) / this.pdfPageCount) * 100), 0, 100);
            this.book.progress = { c: this.pdfCurPage, f: 0, p: pct };
            this.book.lastReadAt = Date.now();
            if (pct >= 100 && this.book.status !== "finished") this.book.status = "finished";
            else if (this.book.status === "unread" || this.book.status === "want") this.book.status = "reading";
            this.app.saveBooks();
            return;
        }
        if (this.errorState || !this._rendered) return;
        const stage = this.stageEl;
        if (!stage) return;
        const f = this.stageFraction().f;
        const book = this.book;
        if (this.pdfReflow && this.src && this.src.kind === "pdf-reflow" && this.pdfPageCount > 0) {
            const curCh = this.src.chs && this.src.chs[this.chIdx];
            const startP = curCh ? (curCh.startPage || 0) : this.pdfCurPage;
            const endP = curCh ? Math.max(startP, curCh.endPage || startP) : startP;
            const mappedPage = clamp(Math.round(startP + f * (endP - startP)), 0, Math.max(0, this.pdfPageCount - 1));
            const pct = clamp(Math.round(((mappedPage + 1) / this.pdfPageCount) * 100), 0, 100);
            this.pdfCurPage = mappedPage;
            book.progress = { c: mappedPage, f: 0, p: pct };
            book.lastReadAt = Date.now();
            this.app.saveBooks();
            return;
        }
        const pct = this.chapters.length <= 1 ? f * 100 : clamp(((this.chIdx + f) / this.chapters.length) * 100, 0, 100);
        book.progress = { c: this.chIdx, f: Math.round(f * 1000) / 1000, p: Math.round(pct * 10) / 10 };
        book.lastReadAt = Date.now();
        this.app.saveBooks();
    }

    markAsReading() {
        const book = this.book;
        if (book.status === "unread" || book.status === "want") {
            book.status = "reading";
            this.app.saveBooksNow();
        } else {
            book.lastReadAt = Date.now();
            this.app.saveBooks();
        }
    }

    async finishBook() {
        this.book.status = "finished";
        this.book.updatedAt = Date.now();
        await this.app.saveBooksNow();
        this.updateHeaderButtons();
        this.renderMarksPanel();
        swrToast(`已把《${this.book.title}》标为已读完`, "ok", 2000);
    }

    /* ---------------- 阅读时长 ---------------- */

    startTracking() {
        this._trackLast = Date.now();
        this._trackTimer = setInterval(() => this.flushTracking(), 15000);
    }

    flushTracking() {
        const now = Date.now();
        const dt = Math.round((now - (this._trackLast || now)) / 1000);
        this._trackLast = now;
        if (!(dt > 0) || dt > 120) return;
        if (document.visibilityState && document.visibilityState !== "visible") return;
        if (!this.rootEl || !this.rootEl.isConnected) return;
        this.app.addReadingSeconds(dt);
    }

    /* ---------------- 目录 / 划线面板 ---------------- */

    renderToc() {
        if (!this.rootEl) return;
        const list = this.rootEl.querySelector('[data-r="toclist"]');
        if (!list) return;
        this.tocListEl = list;
        const tocList = (this.src && this.src.kind === "epub" && this.src.ep && this.src.ep.tocRaw && this.src.ep.tocRaw.length)
            ? this.src.ep.tocRaw
            : this.chapters;
        const countEl = this.rootEl.querySelector('[data-r="toccount"]');
        if (countEl) countEl.textContent = this.pdfMode && !this._pdfOutline.length ? `共 ${tocList.length} 页` : `共 ${tocList.length} 章`;
        const curKey = this.pdfMode ? this.pdfCurPage : this.chIdx;
        const items = tocList.slice(0, 1500).map((c) => `<button type="button" class="swr-toc__item${c.c === curKey ? " is-on" : ""}" data-level="${clamp(c.l || 0, 0, 2)}" data-act="jump-ch" data-c="${c.c}" title="${esc(c.t)}">${esc(c.t)}</button>`).join("");
        list.innerHTML = items || `<div class="swr-blank">这本书没有目录</div>`;
        const on = list.querySelector(".is-on");
        if (on) { try { on.scrollIntoView({ block: "nearest" }); } catch (e) { /* ignore */ } }
    }

    toggleToc() {
        if (this._pdfFallback) return;
        this.tocOpen = !this.tocOpen;
        const toc = this.rootEl.querySelector("[data-swr-toc]");
        if (toc) toc.classList.toggle("is-closed", !this.tocOpen);
        if (this.tocOpen) this.renderToc();
        this.updateHeaderButtons();
    }

    toggleMarks() {
        if (this.pdfMode) return;
        this.marksOpen = !this.marksOpen;
        const el = this.rootEl.querySelector("[data-swr-marks]");
        if (el) el.classList.toggle("is-closed", !this.marksOpen);
        if (this.marksOpen) this.renderMarksPanel();
        this.updateHeaderButtons();
    }

    renderMarksPanel() {
        if (!this.rootEl) return;
        this.renderTrackPins();
        const marks = this.app.marks.filter((m) => m.bookId === this.book.id).sort((a, b) => (a.ch - b.ch) || (a.sb - b.sb) || (a.so - b.so));
        const bms = this.app.bookmarks.filter((b) => b.bookId === this.book.id).sort((a, b) => (a.ch - b.ch) || (a.f - b.f));
        const countEl = this.rootEl.querySelector('[data-r="markscount"]');
        if (countEl) countEl.textContent = `${marks.length} 划 · ${bms.length} 签`;
        const tabBtns = Array.from(this.rootEl.querySelectorAll(".swr-mtabs button"));
        if (tabBtns.length >= 2) {
            tabBtns[0].textContent = `划线 ${marks.length}`;
            tabBtns[1].textContent = `书签 ${bms.length}`;
            tabBtns.forEach((b) => b.classList.toggle("is-on", b.dataset.tab === this.marksTab));
        }
        const list = this.rootEl.querySelector('[data-r="markslist"]');
        if (!list) return;
        if (this.marksTab === "bookmarks") {
            list.innerHTML = bms.length ? bms.map((b) => `<div class="swr-mrow" data-act="jump-bm" data-bm="${esc(b.id)}" title="跳到书签位置">
                <div class="swr-mrow__quote">${esc(b.snippet || b.title || "书签")}</div>
                <div class="swr-mrow__meta">${esc(b.title || "")} · ${esc(fmtTime(b.createdAt))}</div>
                <button type="button" class="swr-mrow__x" data-act="bm-del" data-bm="${esc(b.id)}" title="删除书签">${ico("close")}</button>
            </div>`).join("") : `<div class="swr-blank">还没有书签。点顶栏的书签图标，记下现在读到的位置。</div>`;
            return;
        }
        list.innerHTML = marks.length ? marks.map((m) => {
            const hex = (HL_COLORS.find((c) => c.key === m.color) || HL_COLORS[0]).hex;
            return `<div class="swr-mrow" data-act="jump-mark" data-m="${esc(m.id)}" title="回到划线处" style="--hl:${hex}">
                <i class="swr-mrow__dot"></i>
                <div class="swr-mrow__quote">${esc(m.text)}</div>
                ${m.note && m.note.trim() ? `<div class="swr-mrow__note">${esc(m.note.trim())}</div>` : ""}
                <div class="swr-mrow__meta">${esc(this.chapterTitle(m.ch))}</div>
                <button type="button" class="swr-mrow__x" data-act="mark-del" data-m="${esc(m.id)}" title="删除划线">${ico("close")}</button>
            </div>`;
        }).join("") : `<div class="swr-blank">选中书页里的文字，就能划线或写想法。</div>`;
    }

    deleteMark(markId) {
        const m = this.app.getMark(markId);
        if (!m) return;
        this.app.removeMarkById(markId);
        if (this.pdfMode) this.renderPdfHighlightsOnPage(m.ch + 1);
        else if (m.ch === this.chIdx) removeMarkFromDOM(this.chapterEl, markId);
        if (this.popMarkId === markId) this.closeMarkPop();
        this.renderMarksPanel();
        swrToast("已删除划线", "info", 1400);
    }

    jumpToMark(mark) {
        if (!mark) return;
        if (this.pdfMode) {
            this.scrollToPdfPage(mark.ch);
            setTimeout(() => {
                const hl = this.stageEl && this.stageEl.querySelector(`.swr-pdfhl[data-mark="${mark.id}"]`);
                if (hl) {
                    hl.classList.add("is-flash");
                    setTimeout(() => hl.classList.remove("is-flash"), 1400);
                }
            }, 220);
            return;
        }
        this.recordJumpOrigin(mark.ch, null);
        if (mark.ch === this.chIdx && this.chapterEl) {
            if (this.scrollToMark(mark.id, true)) return;
        }
        this.showChapter(mark.ch, { markId: mark.id });
    }

    scrollToMark(markId, flash) {
        if (!this.chapterEl) return false;
        const escId = (window.CSS && CSS.escape) ? CSS.escape(markId) : markId;
        const els = Array.from(this.chapterEl.querySelectorAll(`mark.swr-hl[data-hlid="${escId}"]`));
        if (!els.length) return false;
        this.revealElement(els[0], { block: "center", behavior: "auto" });
        if (flash) {
            els.forEach((el) => {
                el.classList.add("is-flash");
                setTimeout(() => { try { el.classList.remove("is-flash"); } catch (e) { /* ignore */ } }, 1300);
            });
        }
        return true;
    }

    /* ---------------- 书签 ---------------- */

    currentBookmark() {
        if (this.pdfMode || !this.stageEl) return null;
        const f = this.stageFraction().f;
        return this.app.bookmarks.find((b) => b.bookId === this.book.id && b.ch === this.chIdx && Math.abs(b.f - f) < 0.03) || null;
    }

    toggleBookmarkHere() {
        if (this.pdfMode) { swrToast("PDF 暂不支持书签", "info", 1600); return; }
        const exist = this.currentBookmark();
        if (exist) { this.deleteBookmark(exist.id); return; }
        const stage = this.stageEl;
        const f = this.stageFraction().f;
        let snippet = "";
        if (this.chapterEl) {
            const sr = stage.getBoundingClientRect();
            const blocks = Array.from(this.chapterEl.querySelectorAll("[data-b]"));
            for (const el of blocks) {
                if (el.getBoundingClientRect().bottom > sr.top + 12) {
                    snippet = String(el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 90);
                    if (snippet) break;
                }
            }
        }
        const bm = {
            id: uid("bm"), bookId: this.book.id, ch: this.chIdx, f: Math.round(f * 1000) / 1000,
            title: this.chapterTitle(this.chIdx), snippet, createdAt: Date.now()
        };
        this.app.bookmarks.push(bm);
        this.app.saveBookmarksNow();
        this.marksTab = "bookmarks";
        if (this.marksOpen) this.renderMarksPanel();
        this.updateHeaderButtons();
        swrToast("已添加书签", "ok", 1500);
    }

    deleteBookmark(id) {
        const i = this.app.bookmarks.findIndex((b) => b.id === id);
        if (i >= 0) this.app.bookmarks.splice(i, 1);
        this.app.saveBookmarksNow();
        this.renderMarksPanel();
        this.updateHeaderButtons();
        swrToast("已移除书签", "info", 1400);
    }

    jumpToBookmark(bm) {
        if (!bm) return;
        this.recordJumpOrigin(bm.ch, bm.f);
        if (bm.ch === this.chIdx && this.stageEl) {
            this.applyFraction(bm.f);
            this.updateChrome();
            return;
        }
        this.showChapter(bm.ch, { f: bm.f });
    }

    /* ---------------- 划词选区 ---------------- */

    onMouseUp(e) {
        if (this.pdfMode) {
            if (this._pdfFallback) return;
            setTimeout(() => this.checkPdfSelection(), 10);
            return;
        }
        if (!this.chapterEl) return;
        const t = e.target;
        if (t && t.closest && (t.closest("mark.swr-hl") || t.closest(".swr-chapter__end"))) return;
        setTimeout(() => this.checkSelection(), 10);
    }

    checkPdfSelection() {
        if (!this.pdfMode || !this.stageEl || !this.rootEl || !this.rootEl.isConnected) { this.hideSelbar(); return; }
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) { this.hideSelbar(); this.pendingSel = null; return; }
        const range = sel.getRangeAt(0);
        if (!this.stageEl.contains(range.startContainer) || !this.stageEl.contains(range.endContainer)) { this.hideSelbar(); this.pendingSel = null; return; }
        const text = String(sel.toString() || "").replace(/\s+/g, " ").trim();
        if (!text) { this.hideSelbar(); return; }
        let rect;
        try { rect = range.getBoundingClientRect(); } catch (e) { rect = null; }
        if (!rect || (!rect.width && !rect.height)) { this.hideSelbar(); return; }
        const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
        const pageEl = startEl && startEl.closest ? startEl.closest(".swr-pdfpage") : null;
        const pIdx = pageEl ? Math.max(0, (parseInt(pageEl.dataset.page, 10) || 1) - 1) : this.pdfCurPage;
        const pdfRects = [];
        if (pageEl) {
            const pr = pageEl.getBoundingClientRect();
            if (pr.width > 10 && pr.height > 10) {
                const rawRects = Array.from(range.getClientRects() || []);
                rawRects.forEach((cr) => {
                    if (cr.width < 2 || cr.height < 2) return;
                    const x1 = clamp((cr.left - pr.left) / pr.width, 0, 1);
                    const y1 = clamp((cr.top - pr.top) / pr.height, 0, 1);
                    const x2 = clamp((cr.right - pr.left) / pr.width, 0, 1);
                    const y2 = clamp((cr.bottom - pr.top) / pr.height, 0, 1);
                    if (x2 - x1 > 0.002 && y2 - y1 > 0.002) {
                        pdfRects.push({
                            x: Math.round(x1 * 10000) / 10000,
                            y: Math.round(y1 * 10000) / 10000,
                            w: Math.round((x2 - x1) * 10000) / 10000,
                            h: Math.round((y2 - y1) * 10000) / 10000
                        });
                    }
                });
            }
        }
        if (this.selbar) this.selbar.classList.add("swr-selbar--pdf");
        this.pendingSel = { ch: pIdx, sb: 0, so: 0, eb: 0, eo: 0, text: text.slice(0, 2000), isPdf: true, pdfRects };
        this.pendingSelRect = rect;
        this.showSelbar(rect);
    }

    closestBlock(node) {
        let el = node && node.nodeType === 1 ? node : (node ? node.parentNode : null);
        while (el && el !== this.chapterEl) {
            if (el.dataset && el.dataset.b !== undefined) return el;
            el = el.parentNode;
        }
        return null;
    }

    checkSelection() {
        if (this.selbar) this.selbar.classList.remove("swr-selbar--pdf");
        if (!this.chapterEl || !this.rootEl || !this.rootEl.isConnected) { this.hideSelbar(); return; }
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) { this.hideSelbar(); this.pendingSel = null; return; }
        const range = sel.getRangeAt(0);
        const chap = this.chapterEl;
        if (!chap.contains(range.startContainer) || !chap.contains(range.endContainer)) { this.hideSelbar(); this.pendingSel = null; return; }
        const sbEl = this.closestBlock(range.startContainer);
        const ebEl = this.closestBlock(range.endContainer);
        if (!sbEl || !ebEl) { this.hideSelbar(); return; }
        let sb = +sbEl.dataset.b, eb = +ebEl.dataset.b;
        let so = offsetAt(sbEl, range.startContainer, range.startOffset);
        let eo = offsetAt(ebEl, range.endContainer, range.endOffset);
        if (sb > eb || (sb === eb && so > eo)) { const tb = sb; sb = eb; eb = tb; const to = so; so = eo; eo = to; }
        if (sb === eb && eo <= so) { this.hideSelbar(); return; }
        const text = String(sel.toString() || "").replace(/\s+/g, " ").trim();
        if (!text) { this.hideSelbar(); return; }
        let rect;
        try { rect = range.getBoundingClientRect(); } catch (e) { rect = null; }
        if (!rect || (!rect.width && !rect.height)) {
            const el = ebEl;
            rect = el.getBoundingClientRect();
        }
        if (this.stageEl) {
            const sr = this.stageEl.getBoundingClientRect();
            if (rect.right < sr.left + 2 || rect.left > sr.right - 2 || rect.bottom < sr.top + 2 || rect.top > sr.bottom - 2) {
                this.hideSelbar();
                this.pendingSel = null;
                return;
            }
        }
        this.pendingSel = { ch: this.chIdx, sb, so, eb, eo, text: text.slice(0, 2000) };
        this.pendingSelRect = rect;
        this.showSelbar(rect);
    }

    showSelbar(rect) {
        const bar = this.selbar;
        if (!bar) return;
        bar.classList.remove("is-hidden");
        bar.style.left = "0px";
        bar.style.top = "0px";
        const bw = bar.offsetWidth, bh = bar.offsetHeight;
        let left = rect.left + (rect.width || 0) / 2 - bw / 2;
        left = clamp(left, 8, Math.max(8, window.innerWidth - bw - 8));
        let top = rect.top - bh - 10;
        if (top < 8) top = rect.bottom + 10;
        bar.style.left = Math.round(left) + "px";
        bar.style.top = Math.round(top) + "px";
    }

    hideSelbar() {
        if (this.selbar) this.selbar.classList.add("is-hidden");
    }

    clearSelection() {
        try { window.getSelection().removeAllRanges(); } catch (e) { /* ignore */ }
    }

    onSelbarClick(e) {
        const b = e.target.closest("[data-sel]");
        if (!b) return;
        const mode = b.dataset.sel;
        const sel = this.pendingSel;
        if (!sel) { this.hideSelbar(); return; }
        const rect = this.pendingSelRect || null;
        if (mode === "hl") {
            const m = this.createMark(sel, b.dataset.color || "yellow", "");
            if (this.pdfMode) this.renderPdfHighlightsOnPage(m.ch + 1);
            else applyMarkToDOM(this.chapterEl, m);
            this.app.saveMarks();
            this.hideSelbar();
            this.clearSelection();
            this.renderMarksPanel();
            this.pendingSel = null;
        } else if (mode === "note") {
            const m = this.createMark(sel, "yellow", "");
            if (this.pdfMode) this.renderPdfHighlightsOnPage(m.ch + 1);
            else applyMarkToDOM(this.chapterEl, m);
            this.app.saveMarks();
            this.hideSelbar();
            this.clearSelection();
            this.renderMarksPanel();
            this.pendingSel = null;
            this.openMarkPop(m.id, rect, true);
        } else if (mode === "lookup") {
            this.hideSelbar();
            this.clearSelection();
            this.pendingSel = null;
            openTermLookupModal(this.app, sel.text);
        } else if (mode === "copy") {
            copyText(sel.text);
            swrToast("已复制", "ok", 1300);
            this.hideSelbar();
            this.clearSelection();
            this.pendingSel = null;
        } else if (mode === "quote") {
            copyText(this.formatSelectionQuote(sel));
            swrToast("已复制引文", "ok", 1500);
            this.hideSelbar();
            this.clearSelection();
            this.pendingSel = null;
        } else if (mode === "siyuan") {
            this.hideSelbar();
            this.clearSelection();
            this.pendingSel = null;
            this.saveSelectionToSiyuan(sel);
        } else if (mode === "tts") {
            this.hideSelbar();
            this.pendingSel = null;
            this.speakText(sel.text);
        }
    }

    selectionChapterTitle(ch) {
        if (this.pdfMode) return `第 ${Number(ch) + 1} 页`;
        const found = (this.book && this.book.chapters || []).find((c) => Number(c.c) === Number(ch));
        const raw = found && found.t ? String(found.t).trim() : "";
        if (!raw || /^第\s*\d+\s*节$/.test(raw)) return "";
        return raw;
    }

    formatSelectionQuote(sel) {
        const text = String((sel && sel.text) || "").trim();
        const title = (this.book && this.book.title) || "未命名书籍";
        const author = (this.book && this.book.author) ? String(this.book.author).trim() : "";
        const chTitle = this.selectionChapterTitle(sel.ch);
        const src = (author ? author + " " : "") + `《${title}》` + (chTitle ? ` · ${chTitle}` : "");
        return `“${text}”\n—— ${src}`;
    }

    async saveSelectionToSiyuan(sel) {
        const text = String((sel && sel.text) || "").trim();
        if (!text) return;
        const app = this.app;
        if (!app.notebooks || !app.notebooks.length) await app.loadNotebooks();
        const nbs = app.notebooks || [];
        if (!nbs.length) { swrToast("没有可用的笔记本，请先打开一个思源工作空间", "error"); return; }
        let nb = app.config.noteNotebook;
        if (!nb || !nbs.some((n) => n.id === nb)) {
            nb = await pickNotebookDialog(app, nbs);
            if (!nb) return;
            app.updateConfig({ noteNotebook: nb });
        }
        const book = this.book;
        const title = (book && book.title) || "未命名书籍";
        const docTitle = `《${title}》读书笔记`;
        const docPath = bookNotePath(app, book);
        const now = new Date();
        const ts = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
        const chTitle = this.selectionChapterTitle(sel.ch);
        const meta = chTitle ? `${chTitle} · ${ts}` : `《${title}》 · ${ts}`;
        const jumpUrl = buildSwrJumpUrl(book.id, sel.ch, "");
        const quoteLines = text.replace(/\r/g, "").split("\n").map((ln) => "> " + ln).join("\n");
        const entryMd = `${quoteLines}\n>\n> —— ${meta} · [↩ 回到书房原文](${jumpUrl})`;
        if (booksWritingNotes.has(book)) { swrToast("正在写入这本书的笔记，请稍候"); return; }
        booksWritingNotes.add(book);
        try {
            const targetId = await apiBlockExists(book.noteDocId) ? book.noteDocId : "";
            if (targetId) {
                await apiAppendBlock(targetId, entryMd);
                swrToast("已追加到本书的思源笔记", "ok", 2200);
            } else {
                const header = `# ${docTitle}\n\n> 作者：${(book && book.author) || "未知作者"}\n\n`;
                const docId = await apiCreateDocWithMd(nb, docPath, header + entryMd + "\n");
                bindBookNotes(book, docId, []);
                await app.saveBooksNow();
                swrToast(`已存入思源笔记：${docPath}`, "ok", 2200);
            }
        } catch (e) {
            swrToast("存入失败：" + ((e && e.message) || e), "error", 3200);
        } finally {
            booksWritingNotes.delete(book);
        }
    }

    createMark(sel, color, note) {
        const m = {
            id: uid("m"),
            bookId: this.book.id,
            ch: sel.ch, sb: sel.sb, so: sel.so, eb: sel.eb, eo: sel.eo,
            text: String(sel.text || "").slice(0, 2000),
            note: String(note || ""),
            color: HL_COLORS.some((c) => c.key === color) ? color : "yellow",
            pdfRects: Array.isArray(sel.pdfRects) && sel.pdfRects.length ? sel.pdfRects : undefined,
            createdAt: Date.now(), updatedAt: Date.now()
        };
        this.app.marks.push(m);
        return m;
    }

    /* ---------------- 划线详情浮层 ---------------- */

    openMarkPop(markId, rect, focusNote) {
        const m = this.app.getMark(markId);
        if (!m || !this.markpop) return;
        this.popMarkId = markId;
        const hex = (HL_COLORS.find((c) => c.key === m.color) || HL_COLORS[0]).hex;
        const pop = this.markpop;
        pop.innerHTML = `<div class="swr-pop__row">
                <span class="swr-pop__label">划线颜色</span>
                ${HL_COLORS.map((c) => `<button type="button" class="swr-pop__dot swr-c-${c.key}${c.key === m.color ? " is-on" : ""}" data-pop="color" data-color="${c.key}" title="${c.name}"></button>`).join("")}
                <button type="button" class="swr-pop__btn swr-pop__btn--danger" data-pop="del" title="删除划线" style="margin-left:auto">${ico("trash")}</button>
            </div>
            <div class="swr-pop__quote" style="--hl:${hex}">${esc(m.text)}</div>
            <textarea data-pop="note" placeholder="写点想法…（自动保存）" rows="3">${esc(m.note || "")}</textarea>
            <div class="swr-pop__row swr-pop__row--end">
                <button type="button" class="swr-pop__btn" data-pop="copy">${ico("copy")} 复制原文</button>
                <button type="button" class="swr-pop__btn" data-pop="close">完成</button>
            </div>`;
        pop.classList.remove("is-hidden");
        this.positionPop(pop, rect);
        if (focusNote) {
            const ta = pop.querySelector("textarea");
            if (ta) setTimeout(() => { try { ta.focus(); } catch (e) { /* ignore */ } }, 40);
        }
    }

    positionPop(pop, rect) {
        const r = rect || { left: window.innerWidth / 2, top: window.innerHeight / 2, right: window.innerWidth / 2, bottom: window.innerHeight / 2, width: 0, height: 0 };
        pop.style.left = "0px";
        pop.style.top = "0px";
        const pw = pop.offsetWidth, ph = pop.offsetHeight;
        let left = r.left + ((r.width || 0) / 2) - pw / 2;
        left = clamp(left, 10, Math.max(10, window.innerWidth - pw - 10));
        let top = r.bottom + 10;
        if (top + ph > window.innerHeight - 10) top = r.top - ph - 10;
        if (top < 10) top = clamp(window.innerHeight - ph - 10, 10, window.innerHeight - ph - 10);
        pop.style.left = Math.round(left) + "px";
        pop.style.top = Math.max(10, Math.round(top)) + "px";
    }

    closeMarkPop() {
        this.popMarkId = null;
        if (this.markpop) this.markpop.classList.add("is-hidden");
    }

    onMarkPopClick(e) {
        const b = e.target.closest("[data-pop]");
        if (!b) return;
        const act = b.dataset.pop;
        const m = this.app.getMark(this.popMarkId);
        if (act === "close") { this.closeMarkPop(); return; }
        if (!m) { this.closeMarkPop(); return; }
        if (act === "color") {
            const color = b.dataset.color;
            if (!color || color === m.color) return;
            m.color = color;
            m.updatedAt = Date.now();
            this.app.saveMarksNow();
            this.closeMarkPop();
            this.rerenderMarksInPlace();
            this.renderMarksPanel();
        } else if (act === "del") {
            this.deleteMark(m.id);
        } else if (act === "copy") {
            copyText(m.text);
            swrToast("已复制原文", "ok", 1300);
        }
    }

    onMarkPopInput(e) {
        const ta = e.target.closest('textarea[data-pop="note"]');
        if (!ta) return;
        const m = this.app.getMark(this.popMarkId);
        if (!m) return;
        const note = ta.value.slice(0, 4000);
        if (note === m.note) return;
        m.note = note;
        m.updatedAt = Math.max(Date.now(), (m.updatedAt || 0) + 1);
        this.app.saveMarks();
        clearTimeout(this._noteT);
        this._noteT = setTimeout(() => {
            this.renderMarksPanel();
            if (this.pdfMode && this.renderPdfHighlightsOnPage) {
                this.renderPdfHighlightsOnPage((m.ch || 0) + 1);
            }
        }, 350);
    }

    /* 重新着色划线：清掉旧 mark 再按数据重画，保留滚动位置 */
    rerenderMarksInPlace() {
        if (this.pdfMode && this.stageEl && this.renderPdfHighlightsOnPage) {
            this.stageEl.querySelectorAll(".swr-pdfpage[data-page]").forEach((p) => {
                this.renderPdfHighlightsOnPage(Number(p.dataset.page));
            });
            return;
        }
        if (!this.chapterEl) return;
        const stage = this.stageEl;
        const top = stage ? stage.scrollTop : 0;
        const left = stage ? stage.scrollLeft : 0;
        this.clearMarksDOM();
        this.applyMarks();
        if (stage) { stage.scrollTop = top; stage.scrollLeft = left; }
    }

    /* ---------------- 排版浮层 ---------------- */

    renderTypePop() {
        const tp = this.rootEl && this.rootEl.querySelector("[data-swr-typepop]");
        if (!tp) return;
        tp.innerHTML = this.typePopHTML();
    }

    typePopHTML() {
        const cfg = this.app.config;
        const seg = (items, cur, act, attr) => items.map((it) => `<button type="button" class="${String(cur) === String(it.key) ? "is-on" : ""}" data-act="${act}" data-${attr}="${it.key}">${it.name}</button>`).join("");
        return `<div class="swr-typerow"><label>字号</label><div class="swr-typerow__ctl">
                <div class="swr-seg--pill"><button type="button" data-act="tp-font-dec">A−</button><button type="button" data-act="tp-font-inc" style="font-weight:700">A＋</button></div>
                <span class="swr-field__val">${cfg.fontSize} px</span>
            </div></div>
            <div class="swr-typerow"><label>行距</label><div class="swr-typerow__ctl"><div class="swr-seg--pill">${seg(LINE_OPTS, cfg.lineHeight, "tp-line", "line")}</div></div></div>
            <div class="swr-typerow"><label>页宽</label><div class="swr-typerow__ctl"><div class="swr-seg--pill">${seg(WIDTH_OPTS, cfg.pageWidth, "tp-width", "width")}</div></div></div>
            <div class="swr-typerow"><label>字体</label><div class="swr-typerow__ctl"><div class="swr-seg--pill">${seg(FONT_OPTS, cfg.font, "tp-font", "font")}</div></div></div>
            <div class="swr-typerow"><label>纸色</label><div class="swr-typerow__ctl"><div class="swr-paperpick">${PAPER_OPTS.map((p) => `<button type="button" class="${cfg.paper === p.key ? "is-on" : ""}" data-act="tp-paper" data-paper="${p.key}"><i style="--sw:${p.sw}"></i>${p.name}</button>`).join("")}</div></div></div>
            <div class="swr-typerow"><label>顶底栏</label><div class="swr-typerow__ctl"><div class="swr-seg--pill swr-seg--wrap">${seg(BAR_STYLE_OPTS, cfg.barStyle || "mist", "tp-barstyle", "barstyle")}</div></div></div>
            <div class="swr-typerow"><label>段落</label><div class="swr-typerow__ctl"><div class="swr-seg--pill">
                <button type="button" class="${cfg.indent ? "is-on" : ""}" data-act="tp-indent">首行缩进</button>
                <button type="button" class="${cfg.justify ? "is-on" : ""}" data-act="tp-justify">两端对齐</button>
            </div></div></div>
            <div class="swr-typepop__foot"><span>改动会自动保存</span><button type="button" class="swr-typepop__reset" data-act="tp-reset">恢复默认</button></div>`;
    }

    syncChromePin() {
        if (!this.rootEl) return;
        const tp = this.rootEl.querySelector("[data-swr-typepop]");
        const pinned = !!(this._pdfFallback || this.search.open || (tp && !tp.classList.contains("is-hidden")));
        this.rootEl.classList.toggle("is-head-pin", pinned);
    }

    toggleTypePop() {
        const tp = this.rootEl && this.rootEl.querySelector("[data-swr-typepop]");
        if (!tp) return;
        const show = tp.classList.contains("is-hidden");
        if (show) { this.renderTypePop(); tp.classList.remove("is-hidden"); }
        else tp.classList.add("is-hidden");
        this.syncChromePin();
    }

    onTypeAct(act, el) {
        const cfg = this.app.config;
        const upd = (patch) => { this.app.updateConfig(patch); };
        switch (act) {
            case "tp-font-dec": upd({ fontSize: clamp(cfg.fontSize - 1, 13, 30) }); break;
            case "tp-font-inc": upd({ fontSize: clamp(cfg.fontSize + 1, 13, 30) }); break;
            case "tp-line": upd({ lineHeight: Number(el.dataset.line) || 1.9 }); break;
            case "tp-width": upd({ pageWidth: Number(el.dataset.width) || 720 }); break;
            case "tp-font": upd({ font: el.dataset.font }); break;
            case "tp-paper": upd({ paper: el.dataset.paper || "follow" }); break;
            case "tp-barstyle": upd({ barStyle: el.dataset.barstyle || "mist" }); break;
            case "tp-indent": upd({ indent: !cfg.indent }); break;
            case "tp-justify": upd({ justify: !cfg.justify }); break;
            case "tp-reset": upd({ font: "song", fontSize: 18, lineHeight: 1.9, pageWidth: 720, indent: true, justify: true, paper: "follow", barStyle: "mist" }); break;
            default: break;
        }
    }

    onConfigChange() {
        this.applyPaperAttrs();
        this.invalidateSpread();
        const tp = this.rootEl && this.rootEl.querySelector("[data-swr-typepop]");
        if (tp && !tp.classList.contains("is-hidden")) this.renderTypePop();
        if (this.pdfMode && !this._pdfFallback) {
            clearTimeout(this._pdfResizeT);
            this._pdfResizeT = setTimeout(() => this.relayoutPdfPages(), 160);
        } else if (!this.pdfMode && !this.loading && this.rootEl && this.rootEl.isConnected) {
            requestAnimationFrame(() => this.syncLayout());
        }
    }

    /* ---------------- 书中搜索 ---------------- */

    toggleSearch() {
        if (this.pdfMode) { swrToast("PDF 暂不支持书内搜索", "info", 1600); return; }
        if (this.search.open) this.closeSearch();
        else this.openSearch();
    }

    openSearch() {
        this.search.open = true;
        const box = this.rootEl.querySelector("[data-swr-rsearch]");
        if (!box) return;
        box.hidden = false;
        const inp = box.querySelector("input");
        if (inp) {
            try { inp.focus(); inp.select(); } catch (e) { /* ignore */ }
            if (inp.value.trim()) this.doSearch(inp.value);
        }
        this.updateHeaderButtons();
        this.syncChromePin();
    }

    closeSearch() {
        this.search.open = false;
        const box = this.rootEl.querySelector("[data-swr-rsearch]");
        if (box) box.hidden = true;
        this.closeSearchPop();
        this.updateHeaderButtons();
        this.syncChromePin();
    }

    closeSearchPop() {
        clearTimeout(this._searchT);
        this._searchT = null;
        this.search.token++;
        this.search.results = [];
        const pop = this.rootEl && this.rootEl.querySelector(".swr-searchpop");
        if (pop) pop.remove();
    }

    showSearchPop(html) {
        if (!this.rootEl) return;
        let pop = this.rootEl.querySelector(".swr-searchpop");
        if (!pop) {
            pop = document.createElement("div");
            pop.className = "swr-searchpop";
            this.rootEl.appendChild(pop);
        }
        pop.innerHTML = html;
    }

    async doSearch(q) {
        if (!this.search.open) return;
        this.closeSearchPop();
        q = String(q || "").trim();
        this.search.q = q;
        if (!q) return;
        const token = this.search.token;
        this.showSearchPop(`<div class="swr-searchpop__head">“${esc(q)}”</div><div class="swr-searchpop__empty"><span class="swr-spin"></span> 正在搜索…</div>`);
        const lower = q.toLowerCase();
        const results = [];
        const max = 80;
        const limit = Math.min(this.chapters.length, 400);
        for (let i = 0; i < limit && results.length < max; i++) {
            let blocks;
            try { blocks = await this.getBlocks(i); } catch (e) { continue; }
            if (token !== this.search.token) return;
            for (let bi = 0; bi < blocks.length && results.length < max; bi++) {
                const b = blocks[bi];
                if (b.t === "hr") continue;
                const txt = stripTags(b.h).replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/\s+/g, " ");
                const pos = txt.toLowerCase().indexOf(lower);
                if (pos >= 0) results.push({ ch: i, bi, start: pos, len: q.length, snippet: txt, title: this.chapterTitle(i) });
            }
        }
        if (token !== this.search.token) return;
        this.search.results = results;
        this.renderSearchPop();
    }

    renderSearchPop() {
        const q = this.search.q;
        const rs = this.search.results;
        if (!rs.length) {
            this.showSearchPop(`<div class="swr-searchpop__head">“${esc(q)}”</div><div class="swr-searchpop__empty">没有找到相关内容</div>`);
            return;
        }
        this.showSearchPop(`<div class="swr-searchpop__head">找到 ${rs.length}${rs.length >= 80 ? "+" : ""} 处 · 点击跳转</div>
            <div class="swr-searchpop__list">${rs.map((r, i) => `<button type="button" class="swr-searchpop__row" data-act="find-jump" data-i="${i}">
                <span class="swr-searchpop__ch">${esc(r.title)}</span>
                <span class="swr-searchpop__snip">${highlightSnippet(r.snippet, r.start, r.len)}</span>
            </button>`).join("")}</div>`);
    }

    applyFind(f) {
        if (!this.chapterEl || !f) return;
        if (typeof f === "string") {
            const kw = f.trim().toLowerCase();
            if (!kw) return;
            const blocks = this.chapterEl.querySelectorAll("[data-b]");
            for (let i = 0; i < blocks.length; i++) {
                const blk = blocks[i];
                const full = blk.textContent || "";
                const idx = full.toLowerCase().indexOf(kw);
                if (idx >= 0) {
                    wrapTextRange(blk, idx, idx + kw.length, null, "swr-findhit", "findhit", "1");
                    const hit = blk.querySelector(".swr-findhit");
                    if (hit) this.revealElement(hit, { block: "center", behavior: "auto" });
                    return;
                }
            }
            return;
        }
        const block = this.chapterEl.querySelector(`[data-b="${f.bi}"]`);
        if (!block) return;
        const full = block.textContent || "";
        const start = clamp(f.start, 0, full.length);
        const end = clamp(f.start + f.len, start, full.length);
        wrapTextRange(block, start, end, null, "swr-findhit", "findhit", "1");
        const hit = block.querySelector(".swr-findhit");
        if (hit) { this.revealElement(hit, { block: "center", behavior: "auto" }); }
    }

    /* ---------------- 朗读 ---------------- */

    toggleTTS() {
        if (this.pdfMode) { swrToast("PDF 暂不支持朗读", "info", 1600); return; }
        if (this.tts.on) { this.stopTTS(); return; }
        if (typeof window.speechSynthesis === "undefined") { swrToast("当前环境不支持语音朗读", "error"); return; }
        this.startTTS();
    }

    startTTS() {
        if (!this.chapterEl || !this.blocks.length) { swrToast("这一章没有可朗读的文字", "info"); return; }
        this.tts.on = true;
        this.tts.seq++;
        const sr = this.stageEl.getBoundingClientRect();
        let start = 0;
        for (let i = 0; i < this.blocks.length; i++) {
            const el = this.chapterEl.querySelector(`[data-b="${i}"]`);
            if (el && el.getBoundingClientRect().bottom > sr.top + 6) { start = i; break; }
            if (el) start = i;
        }
        this.tts.idx = start;
        this.updateHeaderButtons();
        swrToast("开始朗读本章，再点一次可停止", "info", 1800);
        this.speakNext();
    }

    speakNext() {
        if (!this.tts.on) return;
        const blocks = this.blocks;
        while (this.tts.idx < blocks.length) {
            const text = stripTags(blocks[this.tts.idx].h || "").trim();
            if (text) break;
            this.tts.idx++;
        }
        if (this.tts.idx >= blocks.length) { this.stopTTS(); return; }
        const el = this.chapterEl && this.chapterEl.querySelector(`[data-b="${this.tts.idx}"]`);
        if (el) {
            this.chapterEl.querySelectorAll(".swr-tts-on").forEach((x) => x.classList.remove("swr-tts-on"));
            el.classList.add("swr-tts-on");
            try {
                const r = el.getBoundingClientRect();
                const sr = this.stageEl.getBoundingClientRect();
                if (r.top < sr.top + 40 || r.bottom > sr.bottom - 40) this.revealElement(el, { block: "center", behavior: "smooth" });
            } catch (e) { /* ignore */ }
        }
        const text = stripTags(blocks[this.tts.idx].h || "").replace(/&nbsp;/g, " ").trim();
        const seq = ++this.tts.seq;
        let u;
        try {
            u = new SpeechSynthesisUtterance(text.slice(0, 1200));
            u.lang = "zh-CN";
            u.rate = 1;
            u.onend = () => { if (!this.tts.on || seq !== this.tts.seq) return; this.tts.idx++; this.speakNext(); };
            u.onerror = () => { if (!this.tts.on || seq !== this.tts.seq) return; this.stopTTS(); };
            this.tts.utt = u;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(u);
        } catch (e) {
            this.stopTTS();
        }
    }

    speakText(text) {
        if (typeof window.speechSynthesis === "undefined") { swrToast("当前环境不支持语音朗读", "error"); return; }
        try {
            if (this.tts.on) this.stopTTS();
            const u = new SpeechSynthesisUtterance(String(text || "").slice(0, 1200));
            u.lang = "zh-CN";
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(u);
        } catch (e) { /* ignore */ }
    }

    stopTTS() {
        if (!this.tts) return;
        const was = this.tts.on;
        this.tts.on = false;
        this.tts.seq++;
        this.tts.utt = null;
        try { if (typeof window.speechSynthesis !== "undefined") window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        if (this.chapterEl) this.chapterEl.querySelectorAll(".swr-tts-on").forEach((x) => x.classList.remove("swr-tts-on"));
        if (was) this.updateHeaderButtons();
    }

    /* ---------------- PDF（沉浸式原版 + 一键重排） ---------------- */

    static getPdfDocOptions(url) {
        const base = ReaderView._pdfjsBase || "/stage/protyle/js/pdf/";
        return {
            url,
            cMapUrl: base + "cmaps/",
            cMapPacked: true,
            standardFontDataUrl: base + "standard_fonts/",
            wasmUrl: base + "wasm/",
            iccUrl: base + "iccs/",
            useSystemFonts: true
        };
    }

    async loadPdfJsLib() {
        if (ReaderView._pdfjsLib && ReaderView._pdfjsLib.getDocument) return ReaderView._pdfjsLib;
        if (ReaderView._pdfjsPromise) return ReaderView._pdfjsPromise;
        ReaderView._pdfjsPromise = (async () => {
            const esmCandidates = [
                ["/stage/protyle/js/pdf/pdf.min.mjs", "/stage/protyle/js/pdf/pdf.worker.min.mjs", "/stage/protyle/js/pdf/"],
                ["/stage/protyle/js/pdf/build/pdf.mjs", "/stage/protyle/js/pdf/build/pdf.worker.mjs", "/stage/protyle/js/pdf/"]
            ];
            for (const [src, worker, base] of esmCandidates) {
                try {
                    const mod = await import(src);
                    const lib = (mod && mod.getDocument) ? mod : (mod && mod.default && mod.default.getDocument ? mod.default : null);
                    if (lib) {
                        if (lib.GlobalWorkerOptions) lib.GlobalWorkerOptions.workerSrc = worker;
                        ReaderView._pdfjsBase = base;
                        ReaderView._pdfjsLib = lib;
                        return lib;
                    }
                } catch (e) { /* try next */ }
            }
            const scriptCandidates = [
                ["/stage/protyle/js/pdf/pdf.min.js", "/stage/protyle/js/pdf/pdf.worker.min.js", "/stage/protyle/js/pdf/"],
                ["/stage/protyle/js/pdf/build/pdf.js", "/stage/protyle/js/pdf/build/pdf.worker.js", "/stage/protyle/js/pdf/"]
            ];
            for (const [src, worker, base] of scriptCandidates) {
                try {
                    await new Promise((resolve, reject) => {
                        const s = document.createElement("script");
                        s.src = src;
                        s.onload = resolve;
                        s.onerror = reject;
                        document.head.appendChild(s);
                    });
                    if (window.pdfjsLib && window.pdfjsLib.getDocument) {
                        if (window.pdfjsLib.GlobalWorkerOptions) window.pdfjsLib.GlobalWorkerOptions.workerSrc = worker;
                        ReaderView._pdfjsBase = base;
                        ReaderView._pdfjsLib = window.pdfjsLib;
                        return window.pdfjsLib;
                    }
                } catch (e) { /* try next */ }
            }
            return null;
        })();
        return ReaderView._pdfjsPromise;
    }

    async resolvePdfOutline(pdfDoc) {
        const out = [];
        try {
            const raw = await pdfDoc.getOutline();
            const walk = async (items, level) => {
                for (const it of (items || [])) {
                    let pageIdx = -1;
                    try {
                        let dest = it.dest;
                        if (typeof dest === "string") dest = await pdfDoc.getDestination(dest);
                        if (Array.isArray(dest) && dest[0]) {
                            pageIdx = await pdfDoc.getPageIndex(dest[0]);
                        }
                    } catch (e) { /* ignore */ }
                    if (pageIdx >= 0) out.push({ t: String(it.title || `第 ${pageIdx + 1} 页`).trim(), l: clamp(level, 0, 2), c: pageIdx, a: "" });
                    if (it.items && it.items.length) await walk(it.items, level + 1);
                }
            };
            if (raw && raw.length) await walk(raw, 0);
        } catch (e) { /* ignore */ }
        return out;
    }

    async setupPdf(startPage) {
        const stage = this.stageEl;
        const rd = this.rootEl;
        this.pdfMode = true;
        this.pdfReflow = false;
        this._pdfFallback = false;
        if (rd) {
            rd.classList.add("swr-reader--pdf");
            rd.classList.remove("swr-reader--pdf-fallback", "swr-reader--pdf-reflow");
        }
        const foot = rd && rd.querySelector(".swr-rfoot");
        if (foot) foot.style.display = "";
        const tools = rd && rd.querySelector(".swr-rhead__tools");
        if (tools) tools.style.display = "";
        const url = PUBLIC_ROOT + "/books/" + encodeURIComponent(String(this.book.file).split("/").pop()) + "?v=" + (this.book.addedAt || 0);
        this.pdfUrl = url;
        if (stage) {
            stage.classList.remove("swr-stage--spread", "swr-stage--pdf-spread");
            stage.classList.add("swr-stage--pdf", "swr-stage--pdf-canvas");
            stage.innerHTML = `<div class="swr-loading"><span class="swr-spin"></span><span>正在渲染 PDF…</span></div>`;
        }
        try {
            if (!this.pdfDoc) {
                const pdfjs = await this.loadPdfJsLib();
                if (!pdfjs) throw new Error("PDF.js unavailable");
                const pdfOpts = ReaderView.getPdfDocOptions(url);
                try {
                    const task = pdfjs.getDocument(pdfOpts);
                    this.pdfDoc = await task.promise;
                } catch (firstErr) {
                    try {
                        const task = pdfjs.getDocument({ ...pdfOpts, disableRange: true, disableStream: true });
                        this.pdfDoc = await task.promise;
                    } catch (secondErr) {
                        const res = await fetch(url);
                        if (!res.ok) throw secondErr;
                        const buf = await res.arrayBuffer();
                        const dataOpts = { ...pdfOpts, data: new Uint8Array(buf) };
                        delete dataOpts.url;
                        const task = pdfjs.getDocument(dataOpts);
                        this.pdfDoc = await task.promise;
                    }
                }
                this.pdfPageCount = this.pdfDoc.numPages || 0;
                this._pdfOutline = await this.resolvePdfOutline(this.pdfDoc);
            }
            if (!this.rootEl || !this.rootEl.isConnected || !this.pdfMode) return;
            if (this._pdfOutline.length) {
                this.chapters = this._pdfOutline;
            } else {
                this.chapters = Array.from({ length: this.pdfPageCount }, (_, i) => ({ t: `第 ${i + 1} 页`, l: 0, c: i, a: "" }));
            }
            this.pdfCurPage = clamp(Number(startPage) || 0, 0, Math.max(0, this.pdfPageCount - 1));
            await this.mountPdfPages();
            if (!this.rootEl || !this.rootEl.isConnected || !this.pdfMode) return;
            this._rendered = true;
            this.renderToc();
            this.syncPdfChrome();
            if (!this.isPdfSpread() && this.pdfCurPage > 0) this.scrollToPdfPage(this.pdfCurPage, true);
            this.markAsReading();
        } catch (err) {
            try { console.warn("[swc-reader] PDF 渲染失败，已回退系统预览", err); } catch (e) { /* ignore */ }
            this.enterPdfFallback("内置 PDF 渲染器暂不可用，已切换系统预览");
            this.markAsReading();
        }
    }

    enterPdfFallback(msg) {
        const stage = this.stageEl;
        const rd = this.rootEl;
        const url = this.pdfUrl || "";
        this._pdfFallback = true;
        if (rd) rd.classList.add("swr-reader--pdf-fallback");
        const foot = rd && rd.querySelector(".swr-rfoot");
        if (foot) foot.style.display = "none";
        const toc = rd && rd.querySelector("[data-swr-toc]");
        if (toc) toc.classList.add("is-closed");
        if (stage) {
            stage.classList.remove("swr-stage--pdf-canvas", "swr-stage--pdf-spread");
            stage.innerHTML = `<div class="swr-pdfwrap">
                <iframe class="swr-pdf" src="${esc(url)}#toolbar=1&view=FitH" title="${esc(this.book.title)}"></iframe>
                <div class="swr-pdfnote"><span>${esc(msg || "内置 PDF 渲染器暂不可用，已切换系统预览")}</span><button type="button" data-act="pdf-open">在新窗口打开</button></div>
            </div>`;
        }
    }

    isPdfSpread() {
        return !!(this.pdfMode && !this._pdfFallback && this.app.config.pdfSpread !== false);
    }

    getPdfSpreadPages(pageIdx) {
        const n = this.pdfPageCount || 0;
        if (n <= 0) return [];
        const idx = clamp(Number(pageIdx) || 0, 0, n - 1);
        if (idx === 0 || n === 1) return [0];
        const left = idx % 2 === 1 ? idx : idx - 1;
        return left + 1 < n ? [left, left + 1] : [left];
    }

    stepPdfSpread(dir) {
        if (!this.isPdfSpread() || !this.pdfPageCount) return;
        const curPages = this.getPdfSpreadPages(this.pdfCurPage);
        const left = curPages[0] || 0;
        let target = left;
        if (dir > 0) {
            target = left === 0 ? 1 : left + 2;
            if (target >= this.pdfPageCount) { swrToast("已经是最后一页了", "info", 1300); return; }
        } else {
            if (left <= 0) { swrToast("已经是第一页了", "info", 1300); return; }
            target = left <= 1 ? 0 : left - 2;
        }
        this.showPdfSpread(target, dir);
    }

    async togglePdfSpread() {
        if (!this.pdfMode || this._pdfFallback || !this.pdfDoc) return;
        const next = !this.isPdfSpread();
        this.app.updateConfig({ pdfSpread: next }, true);
        await this.mountPdfPages();
        if (!next && this.pdfCurPage > 0) this.scrollToPdfPage(this.pdfCurPage, true);
        this.syncPdfChrome();
        swrToast(next ? "已切换双页整版翻页" : "已切换单页滚动", "info", 1400);
    }

    async mountPdfPages() {
        const stage = this.stageEl;
        if (!stage || !this.pdfDoc) return;
        if (this._pdfIO) { try { this._pdfIO.disconnect(); } catch (e) { /* ignore */ } this._pdfIO = null; }
        this._pdfRendered.clear();
        this._pdfRendering.clear();
        if (this.isPdfSpread()) {
            stage.classList.add("swr-stage--pdf-spread");
            stage.classList.remove("swr-stage--pdf-canvas");
            stage.scrollTop = 0;
            await this.showPdfSpread(this.pdfCurPage, 0);
            return;
        }
        stage.classList.remove("swr-stage--pdf-spread");
        stage.classList.add("swr-stage--pdf-canvas");
        const firstPage = await this.pdfDoc.getPage(1);
        const vp0 = firstPage.getViewport({ scale: 1 });
        const aspect = vp0.height / Math.max(1, vp0.width);
        const targetW = clamp(Number(this.app.config.pageWidth) || 760, 520, Math.max(520, stage.clientWidth - 64));
        const estH = Math.round(targetW * aspect);
        const html = [];
        for (let i = 1; i <= this.pdfPageCount; i++) {
            html.push(`<div class="swr-pdfpage" data-page="${i}" style="height:${estH}px"><canvas class="swr-pdfpage__canvas"></canvas><div class="swr-pdfpage__text"></div><span class="swr-pdfpage__num">${i} / ${this.pdfPageCount}</span></div>`);
        }
        stage.innerHTML = `<div class="swr-pdflist">${html.join("")}</div>`;
        this._pdfIO = new IntersectionObserver((entries) => {
            for (const ent of entries) {
                if (ent.isIntersecting) {
                    const p = parseInt(ent.target.dataset.page, 10);
                    if (p) this.renderPdfPage(p, ent.target);
                }
            }
        }, { root: stage, rootMargin: "1500px 0px" });
        stage.querySelectorAll(".swr-pdfpage").forEach((el) => this._pdfIO.observe(el));
    }

    clearPdfSpreadCache() {
        if (this._pdfSpreadCache) {
            this._pdfSpreadCache.forEach((entry) => {
                if (entry && entry.canvas) { entry.canvas.width = 0; entry.canvas.height = 0; }
            });
            this._pdfSpreadCache.clear();
        }
        if (this._pdfSpreadInflight) this._pdfSpreadInflight.clear();
    }

    async getPdfSpreadPageEntry(pIdx, maxSlotW, availH, dpr) {
        if (!this.pdfDoc) return null;
        const key = `${pIdx}:${maxSlotW}x${availH}@${dpr}`;
        if (this._pdfSpreadCache && this._pdfSpreadCache.has(key)) {
            const hit = this._pdfSpreadCache.get(key);
            if (hit && hit.canvas && hit.canvas.width > 0 && hit.canvas.height > 0) {
                this._pdfSpreadCache.delete(key);
                this._pdfSpreadCache.set(key, hit);
                return hit;
            }
            this._pdfSpreadCache.delete(key);
        }
        if (this._pdfSpreadInflight && this._pdfSpreadInflight.has(key)) {
            return this._pdfSpreadInflight.get(key);
        }
        const task = (async () => {
            const page = await this.pdfDoc.getPage(pIdx + 1);
            const baseVp = page.getViewport({ scale: 1 });
            const maxH = Math.max(320, availH);
            const scale = Math.min(maxSlotW / Math.max(1, baseVp.width), maxH / Math.max(1, baseVp.height));
            const vp = page.getViewport({ scale });
            const w = Math.max(1, Math.round(vp.width));
            const h = Math.max(1, Math.round(vp.height));
            const canvas = document.createElement("canvas");
            canvas.className = "swr-pdfpage__canvas";
            canvas.width = Math.max(1, Math.round(vp.width * dpr));
            canvas.height = Math.max(1, Math.round(vp.height * dpr));
            canvas.style.width = w + "px";
            canvas.style.height = h + "px";
            await renderPdfPageToCanvas(page, canvas, vp, dpr);
            let tc = null;
            if (page.getTextContent) {
                try { tc = await page.getTextContent(); } catch (e) { tc = null; }
            }
            const entry = { key, pIdx, w, h, scale, vp, canvas, tc };
            if (this._pdfSpreadCache) {
                this._pdfSpreadCache.set(key, entry);
                while (this._pdfSpreadCache.size > 12) {
                    const firstKey = this._pdfSpreadCache.keys().next().value;
                    const old = this._pdfSpreadCache.get(firstKey);
                    if (old && old.canvas && !old.canvas.isConnected) {
                        old.canvas.width = 0;
                        old.canvas.height = 0;
                    }
                    this._pdfSpreadCache.delete(firstKey);
                }
            }
            return entry;
        })().finally(() => {
            if (this._pdfSpreadInflight) this._pdfSpreadInflight.delete(key);
        });
        if (this._pdfSpreadInflight) this._pdfSpreadInflight.set(key, task);
        return task;
    }

    buildPdfSpreadPageEl(entry) {
        const el = document.createElement("div");
        el.className = "swr-pdfpage is-ready";
        el.dataset.page = String(entry.pIdx + 1);
        el.style.width = entry.w + "px";
        el.style.height = entry.h + "px";
        const canvas = entry.canvas;
        canvas.className = "swr-pdfpage__canvas";
        canvas.style.width = entry.w + "px";
        canvas.style.height = entry.h + "px";
        el.appendChild(canvas);
        const textLayer = document.createElement("div");
        textLayer.className = "swr-pdfpage__text";
        if (entry.tc && entry.tc.items) {
            const frag = document.createDocumentFragment();
            const lib = ReaderView._pdfjsLib || window.pdfjsLib;
            for (const item of entry.tc.items) {
                if (!item.str) continue;
                const span = document.createElement("span");
                span.textContent = item.str;
                const tx = (lib && lib.Util && lib.Util.transform) ? lib.Util.transform(entry.vp.transform, item.transform) : null;
                if (tx) {
                    const fh = Math.hypot(tx[2], tx[3]) || (item.height * entry.scale) || 12;
                    span.style.left = tx[4].toFixed(1) + "px";
                    span.style.top = (tx[5] - fh).toFixed(1) + "px";
                    span.style.fontSize = Math.max(6, fh).toFixed(1) + "px";
                    if (item.width > 0) span.style.width = (item.width * entry.scale).toFixed(1) + "px";
                }
                frag.appendChild(span);
            }
            textLayer.appendChild(frag);
        }
        el.appendChild(textLayer);
        this.renderPdfHighlightsOnPage(entry.pIdx + 1, el);
        const num = document.createElement("span");
        num.className = "swr-pdfpage__num";
        num.textContent = `${entry.pIdx + 1} / ${this.pdfPageCount}`;
        el.appendChild(num);
        return el;
    }

    prewarmPdfSpreadNeighbors(pages, availW, availH, dpr) {
        if (!this.isPdfSpread() || !this.pdfDoc || !pages.length) return;
        const left = pages[0] || 0;
        const targets = [];
        const nextLeft = left === 0 ? 1 : left + 2;
        if (nextLeft < this.pdfPageCount) targets.push(...this.getPdfSpreadPages(nextLeft));
        if (left > 0) {
            const prevLeft = left <= 1 ? 0 : left - 2;
            targets.push(...this.getPdfSpreadPages(prevLeft));
        }
        clearTimeout(this._pdfPrewarmT);
        this._pdfPrewarmT = setTimeout(() => {
            if (!this.isPdfSpread() || !this.pdfDoc) return;
            for (const pIdx of targets) {
                const pList = this.getPdfSpreadPages(pIdx);
                const slotW = pList.length === 2 ? Math.floor(availW / 2) : Math.min(availW, Math.round(availH * 0.92));
                this.getPdfSpreadPageEntry(pIdx, slotW, availH, dpr).catch(() => {});
            }
        }, 60);
    }

    async showPdfSpread(pageIdx, dir) {
        const stage = this.stageEl;
        if (!stage || !this.pdfDoc || !this.isPdfSpread()) return;
        const pages = this.getPdfSpreadPages(pageIdx);
        if (!pages.length) return;
        const token = (this._pdfSpreadToken = (this._pdfSpreadToken || 0) + 1);
        if (stage.clientWidth < 100 || stage.clientHeight < 100) {
            await new Promise((r) => requestAnimationFrame(r));
            if (token !== this._pdfSpreadToken || !this.isPdfSpread() || !stage.isConnected) return;
        }
        const availW = Math.max(360, stage.clientWidth - 20);
        const availH = Math.max(320, stage.clientHeight - 12);
        const maxSlotW = pages.length === 2 ? Math.floor(availW / 2) : Math.min(availW, Math.round(availH * 0.92));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.pdfCurPage = pages[0];
        this.syncPdfChrome();
        this.saveProgressDebounced();

        const entries = await Promise.all(pages.map((pIdx) =>
            this.getPdfSpreadPageEntry(pIdx, maxSlotW, availH, dpr).catch((err) => { try { console.warn("[swc-reader] PDF 双页渲染失败", pIdx + 1, err); } catch (_) { /* ignore */ } return null; })
        ));
        if (token !== this._pdfSpreadToken || !this.isPdfSpread() || !stage.isConnected) return;
        if (entries.every((e) => !e)) {
            this.enterPdfFallback("PDF 页面渲染异常，已切换系统预览");
            return;
        }

        const spread = document.createElement("div");
        const turnCls = dir > 0 ? " is-turn-next" : (dir < 0 ? " is-turn-prev" : "");
        const pairCls = pages.length === 2 ? " is-pair" : " is-single";
        spread.className = `swr-pdfspread${pairCls}${turnCls}`;
        for (const entry of entries) {
            if (entry) spread.appendChild(this.buildPdfSpreadPageEl(entry));
        }
        stage.innerHTML = "";
        stage.appendChild(spread);
        stage.scrollTop = 0;

        this.prewarmPdfSpreadNeighbors(pages, availW, availH, dpr);
    }

    prunePdfCache(centerPage) {
        if (!this.stageEl || this._pdfRendered.size <= 36) return;
        const pages = [...this._pdfRendered].sort((a, b) => Math.abs(b - centerPage) - Math.abs(a - centerPage));
        for (const p of pages) {
            if (this._pdfRendered.size <= 28) break;
            if (Math.abs(p - centerPage) <= 12 || this._pdfRendering.has(p)) continue;
            const el = this.stageEl.querySelector(`.swr-pdfpage[data-page="${p}"]`);
            if (el) {
                el.classList.remove("is-ready");
                const c = el.querySelector(".swr-pdfpage__canvas");
                if (c) { c.width = 0; c.height = 0; }
            }
            this._pdfRendered.delete(p);
        }
    }

    async renderPdfPage(pageNum, pageEl) {
        if (!this.pdfDoc || !this.pdfMode || !pageEl || !pageEl.isConnected) return;
        if (this._pdfRendered.has(pageNum) || this._pdfRendering.has(pageNum)) return;
        this._pdfRendering.add(pageNum);
        try {
            const page = await this.pdfDoc.getPage(pageNum);
            if (!this.pdfMode || !pageEl.isConnected) return;
            const cssW = Math.max(320, pageEl.clientWidth || (Number(this.app.config.pageWidth) || 760));
            const baseVp = page.getViewport({ scale: 1 });
            const scale = cssW / Math.max(1, baseVp.width);
            const vp = page.getViewport({ scale });
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            pageEl.style.height = Math.round(vp.height) + "px";
            const canvas = pageEl.querySelector(".swr-pdfpage__canvas");
            if (canvas) {
                pageEl.classList.remove("is-ready");
                canvas.width = Math.max(1, Math.round(vp.width * dpr));
                canvas.height = Math.max(1, Math.round(vp.height * dpr));
                canvas.style.width = Math.max(1, Math.round(vp.width)) + "px";
                canvas.style.height = Math.max(1, Math.round(vp.height)) + "px";
                await renderPdfPageToCanvas(page, canvas, vp, dpr);
                if (!this.pdfMode || !pageEl.isConnected) return;
                pageEl.classList.add("is-ready");
            }
            this._pdfRendered.add(pageNum);
            this.prunePdfCache(pageNum);
            const textLayer = pageEl.querySelector(".swr-pdfpage__text");
            if (textLayer && page.getTextContent) {
                const tc = await page.getTextContent();
                if (!this.pdfMode || !pageEl.isConnected) return;
                const frag = document.createDocumentFragment();
                const lib = ReaderView._pdfjsLib || window.pdfjsLib;
                for (const item of (tc.items || [])) {
                    if (!item.str) continue;
                    const span = document.createElement("span");
                    span.textContent = item.str;
                    const tx = (lib && lib.Util && lib.Util.transform) ? lib.Util.transform(vp.transform, item.transform) : null;
                    if (tx) {
                        const fh = Math.hypot(tx[2], tx[3]) || (item.height * scale) || 12;
                        const left = tx[4];
                        const top = tx[5] - fh;
                        span.style.left = left.toFixed(1) + "px";
                        span.style.top = top.toFixed(1) + "px";
                        span.style.fontSize = Math.max(6, fh).toFixed(1) + "px";
                        if (item.width > 0) span.style.width = (item.width * scale).toFixed(1) + "px";
                    }
                    frag.appendChild(span);
                }
                textLayer.innerHTML = "";
                textLayer.appendChild(frag);
            }
            this.renderPdfHighlightsOnPage(pageNum, pageEl);
        } catch (e) {
            try { console.warn("[swc-reader] PDF 第 " + pageNum + " 页渲染失败", e); } catch (_) { /* ignore */ }
        } finally {
            this._pdfRendering.delete(pageNum);
        }
    }

    renderPdfHighlightsOnPage(pageNum, pageEl) {
        if (!this.pdfMode || !this.stageEl) return;
        const target = pageEl || this.stageEl.querySelector(`.swr-pdfpage[data-page="${pageNum}"]`);
        if (!target) return;
        let layer = target.querySelector(".swr-pdfpage__hls");
        if (!layer) {
            layer = document.createElement("div");
            layer.className = "swr-pdfpage__hls";
            target.appendChild(layer);
        }
        const pIdx = Math.max(0, Number(pageNum) - 1);
        const list = this.app.marks.filter((m) => m.bookId === this.book.id && m.ch === pIdx && Array.isArray(m.pdfRects) && m.pdfRects.length);
        if (!list.length) { layer.innerHTML = ""; return; }
        layer.innerHTML = list.map((m) => {
            const hex = (HL_COLORS.find((c) => c.key === m.color) || HL_COLORS[0]).hex;
            const hasNote = !!(m.note && m.note.trim());
            return m.pdfRects.map((r, idx) =>
                `<div class="swr-pdfhl${hasNote && idx === 0 ? " has-note" : ""}" data-mark="${esc(m.id)}" style="--hl:${hex};left:${(r.x * 100).toFixed(2)}%;top:${(r.y * 100).toFixed(2)}%;width:${(r.w * 100).toFixed(2)}%;height:${(r.h * 100).toFixed(2)}%" title="${esc(hasNote ? m.note.trim() : "点击查看或编辑批注")}"></div>`
            ).join("");
        }).join("");
    }

    relayoutPdfPages() {
        if (!this.pdfMode || this._pdfFallback || !this.stageEl) return;
        if (this.isPdfSpread()) {
            this.showPdfSpread(this.pdfCurPage, 0);
            return;
        }
        const cur = this.pdfCurPage;
        this._pdfRendered.clear();
        this._pdfRendering.clear();
        const stage = this.stageEl;
        const pages = stage.querySelectorAll(".swr-pdfpage");
        const sRect = stage.getBoundingClientRect();
        pages.forEach((el) => {
            el.classList.remove("is-ready");
            const r = el.getBoundingClientRect();
            if (r.bottom >= sRect.top - 700 && r.top <= sRect.bottom + 700) {
                const p = parseInt(el.dataset.page, 10);
                if (p) this.renderPdfPage(p, el);
            }
        });
        this.scrollToPdfPage(cur, true);
    }

    scrollToPdfPage(pageIdx, instant) {
        if (!this.stageEl || !this.pdfPageCount) return;
        pageIdx = clamp(pageIdx, 0, this.pdfPageCount - 1);
        if (this.isPdfSpread()) {
            this.showPdfSpread(pageIdx, 0);
            return;
        }
        const el = this.stageEl.querySelector(`.swr-pdfpage[data-page="${pageIdx + 1}"]`);
        if (el) {
            this.stageEl.scrollTo({ top: Math.max(0, el.offsetTop - 20), behavior: instant ? "auto" : "smooth" });
            this.pdfCurPage = pageIdx;
            this.syncPdfChrome();
            this.saveProgressDebounced();
        }
    }

    onPdfScroll() {
        if (!this.stageEl || !this.pdfPageCount || this.isPdfSpread()) return;
        const st = this.stageEl.scrollTop + this.stageEl.clientHeight * 0.28;
        const pages = this.stageEl.querySelectorAll(".swr-pdfpage");
        let cur = this.pdfCurPage;
        for (let i = 0; i < pages.length; i++) {
            const el = pages[i];
            if (el.offsetTop <= st) cur = i;
            else break;
        }
        if (cur !== this.pdfCurPage) {
            this.pdfCurPage = cur;
            this.syncPdfChrome();
            this.saveProgressDebounced();
        }
    }

    syncPdfChrome() {
        if (!this.rootEl || !this.pdfMode || this._pdfFallback) return;
        const spPages = this.isPdfSpread() ? this.getPdfSpreadPages(this.pdfCurPage) : [this.pdfCurPage];
        const lastShown = spPages[spPages.length - 1] || 0;
        const pct = this.pdfPageCount > 1 ? (lastShown / (this.pdfPageCount - 1)) * 100 : 100;
        const fill = this._fillEl || this.rootEl.querySelector('[data-r="pfill"]');
        const thumb = this._thumbEl || this.rootEl.querySelector('[data-r="pthumb"]');
        const pctEl = this._pctEl || this.rootEl.querySelector('[data-r="pct"]');
        const miniPctEl = this._miniPctEl || this.rootEl.querySelector('[data-r="minipct"]');
        if (fill) fill.style.width = pct.toFixed(2) + "%";
        if (thumb) thumb.style.left = pct.toFixed(2) + "%";
        const pageSpan = spPages.length > 1 ? `${spPages[0] + 1}–${spPages[1] + 1}` : `${(spPages[0] || 0) + 1}`;
        const label = `${pageSpan}/${this.pdfPageCount} · ${Math.round(((lastShown + 1) / Math.max(1, this.pdfPageCount)) * 100)}%`;
        if (pctEl) pctEl.textContent = label;
        if (miniPctEl) miniPctEl.textContent = label;
        this.updateHeader();
    }

    extractPdfPageLines(items, pageH) {
        const rawItems = (items || []).filter((it) => it && it.str && it.str.trim()).map((it) => {
            const x = (it.transform && it.transform[4]) || 0;
            const y = (it.transform && it.transform[5]) || 0;
            const h = Math.abs((it.transform && it.transform[3]) || it.height || 12);
            const w = Math.max(0, Number(it.width) || (it.str.length * h * 0.6));
            return { str: it.str, x, y, h, right: x + w };
        });
        if (!rawItems.length) return [];
        rawItems.sort((a, b) => (Math.abs(b.y - a.y) > Math.min(a.h, b.h) * 0.45) ? (b.y - a.y) : (a.x - b.x));
        const lines = [];
        let cur = null;
        for (const it of rawItems) {
            if (!cur || Math.abs(it.y - cur.y) > Math.max(3.5, Math.min(cur.h, it.h) * 0.48)) {
                cur = { y: it.y, h: it.h, x: it.x, right: it.right, items: [it] };
                lines.push(cur);
            } else {
                cur.items.push(it);
                if (it.x < cur.x) cur.x = it.x;
                if (it.right > cur.right) cur.right = it.right;
                if (it.h > cur.h) cur.h = it.h;
            }
        }
        return lines.map((ln) => {
            ln.items.sort((a, b) => a.x - b.x);
            let s = "";
            let prevRight = null;
            for (const it of ln.items) {
                if (prevRight !== null) {
                    const dx = it.x - prevRight;
                    const needSpace = dx > ln.h * 0.32 && /[A-Za-z0-9]$/.test(s) && /^[A-Za-z0-9]/.test(it.str);
                    if (needSpace) s += " ";
                }
                s += it.str;
                prevRight = it.right;
            }
            s = s
                .replace(/\s+/g, " ")
                .replace(/([\u4e00-\u9fff，。！？；：、（）《》「」“”‘’【】])\s+([\u4e00-\u9fff，。！？；：、（）《》「」“”‘’【】])/g, "$1$2")
                .replace(/([\u4e00-\u9fff（《「“])\s+([A-Za-z0-9≥≤±%·])/g, "$1$2")
                .replace(/([A-Za-z0-9%·])\s+([\u4e00-\u9fff）》」”，。！？；：、])/g, "$1$2")
                .replace(/(\d+\.)\s+(\d+)/g, "$1$2")
                .trim();
            return { y: ln.y, h: ln.h, x: ln.x, right: ln.right, text: s, pageH: pageH || 842 };
        }).filter((ln) => ln.text);
    }

    joinPdfText(a, b) {
        if (!a) return b;
        if (!b) return a;
        const cjkJoin = /[\u4e00-\u9fff，。！？；：、（）《》「」“”‘’【】—…]$/.test(a) || /^[\u4e00-\u9fff，。！？；：、（）《》「」“”‘’【】—…]/.test(b);
        return cjkJoin ? (a + b) : (a + " " + b);
    }

    isPdfHeadingLine(ln, bodyH) {
        const t = ln.text;
        if (!t || t.length > 42) return false;
        if (/[。，；、]$/.test(t)) return false;
        if (ln.h >= bodyH * 1.18 && t.length <= 36) return true;
        if (/^(第[一二三四五六七八九十百千0-9]+[章节篇部条]|附件\s*\d+|\d+(?:\.\d+){0,3}\s+[\u4e00-\u9fffA-Za-z]|[一二三四五六七八九十]+、[\u4e00-\u9fffA-Za-z])/.test(t) && t.length <= 34) {
            return true;
        }
        return false;
    }

    buildPdfChapterBlocks(pageLineLists, bodyH, normalGap, bodyLeft, bodyRight) {
        const blocks = [];
        let buf = "";
        let prevLn = null;
        const flush = () => {
            const t = buf.trim();
            if (t) blocks.push({ t: "p", h: esc(t), text: t });
            buf = "";
        };
        for (let p = 0; p < pageLineLists.length; p++) {
            const lines = pageLineLists[p] || [];
            for (let i = 0; i < lines.length; i++) {
                const ln = lines[i];
                const isFirstOnPage = (i === 0);
                const isHeading = this.isPdfHeadingLine(ln, bodyH);
                const indented = ln.x > bodyLeft + bodyH * 1.15;
                if (isHeading) {
                    flush();
                    blocks.push({ t: "h2", h: esc(ln.text), text: ln.text });
                    prevLn = null;
                    continue;
                }
                let shouldBreak = false;
                if (!buf) {
                    shouldBreak = false;
                } else if (indented) {
                    shouldBreak = true;
                } else if (isFirstOnPage) {
                    // 跨页衔接：若上一页最后一句已完整句末标点结尾，才分段；否则自然拼回同一段
                    shouldBreak = /[。！？.!?：:”」》]$/.test(buf);
                } else if (prevLn) {
                    const gap = prevLn.y - ln.y;
                    const prevShort = prevLn.right < bodyRight - bodyH * 2.4;
                    const prevEnded = /[。！？.!?：:”」》）)]$/.test(prevLn.text);
                    if (gap > normalGap * 1.38) shouldBreak = true;
                    else if (prevShort && prevEnded) shouldBreak = true;
                }
                if (shouldBreak) flush();
                buf = this.joinPdfText(buf, ln.text);
                prevLn = ln;
            }
        }
        flush();
        return blocks;
    }

    async buildPdfReflowData() {
        if (this._pdfReflowCache) return this._pdfReflowCache;
        if (!this.pdfDoc) return null;
        const total = this.pdfPageCount;
        const rawPageLines = [];
        const edgeFreq = new Map();
        const allHeights = [];
        const allLefts = [];
        const allRights = [];
        const allGaps = [];
        let totalChars = 0;
        for (let i = 1; i <= total; i++) {
            if (i === 1 || i % 10 === 0) {
                const spin = this.stageEl && this.stageEl.querySelector(".swr-loading span:last-child");
                if (spin) spin.textContent = `正在提取文字重排 (${i}/${total})…`;
            }
            try {
                const page = await this.pdfDoc.getPage(i);
                const pageH = page.getViewport({ scale: 1 }).height || 842;
                const tc = await page.getTextContent();
                const lines = this.extractPdfPageLines(tc.items || [], pageH);
                rawPageLines.push(lines);
                for (let k = 0; k < lines.length; k++) {
                    const ln = lines[k];
                    const inEdge = ln.y > pageH * 0.91 || ln.y < pageH * 0.09;
                    if (inEdge && ln.text.length <= 48) {
                        const norm = ln.text.replace(/\d+/g, "#").trim();
                        edgeFreq.set(norm, (edgeFreq.get(norm) || 0) + 1);
                    }
                    if (!inEdge) {
                        totalChars += ln.text.length;
                        if (ln.text.length >= 10) {
                            allHeights.push(ln.h);
                            allLefts.push(ln.x);
                            allRights.push(ln.right);
                        }
                        if (k > 0) {
                            const g = lines[k - 1].y - ln.y;
                            if (g > ln.h * 0.8 && g < ln.h * 3.2) allGaps.push(g);
                        }
                    }
                }
            } catch (e) {
                rawPageLines.push([]);
            }
        }
        if (totalChars < 30) return { chs: [], totalChars };
        const median = (arr, fallback) => {
            if (!arr.length) return fallback;
            const s = arr.slice().sort((a, b) => a - b);
            return s[Math.floor(s.length / 2)];
        };
        const quantile = (arr, q, fallback) => {
            if (!arr.length) return fallback;
            const s = arr.slice().sort((a, b) => a - b);
            return s[clamp(Math.floor(s.length * q), 0, s.length - 1)];
        };
        const bodyH = median(allHeights, 12);
        const normalGap = median(allGaps, bodyH * 1.65);
        const bodyLeft = quantile(allLefts, 0.2, 60);
        const bodyRight = quantile(allRights, 0.85, 520);

        // 过滤页眉、页脚与孤立页码
        const cleanPageLines = rawPageLines.map((lines) => lines.filter((ln) => {
            const t = ln.text;
            if (/^[-—–·\s]*\d{1,4}[-—–·\s]*$/.test(t)) return false;
            const inEdge = ln.y > ln.pageH * 0.91 || ln.y < ln.pageH * 0.09;
            if (inEdge && t.length <= 48) {
                const norm = t.replace(/\d+/g, "#").trim();
                if ((edgeFreq.get(norm) || 0) >= 2 || total <= 3) return false;
            }
            return true;
        }));

        const chs = [];
        const outlinePages = [];
        const seen = new Set();
        for (const o of (this._pdfOutline || [])) {
            if (!seen.has(o.c) && o.c >= 0 && o.c < total) { seen.add(o.c); outlinePages.push(o); }
        }
        outlinePages.sort((a, b) => a.c - b.c);
        if (outlinePages.length >= 2) {
            if (outlinePages[0].c > 0) outlinePages.unshift({ t: "前言 / 封面", l: 0, c: 0 });
            for (let i = 0; i < outlinePages.length; i++) {
                const start = outlinePages[i].c;
                const end = i + 1 < outlinePages.length ? outlinePages[i + 1].c : total;
                const blocks = this.buildPdfChapterBlocks(cleanPageLines.slice(start, end), bodyH, normalGap, bodyLeft, bodyRight);
                if (blocks.length) chs.push({ title: outlinePages[i].t, startPage: start, endPage: end - 1, blocks });
            }
        } else {
            const step = total <= 12 ? total : 10;
            for (let start = 0; start < total; start += step) {
                const end = Math.min(total, start + step);
                const blocks = this.buildPdfChapterBlocks(cleanPageLines.slice(start, end), bodyH, normalGap, bodyLeft, bodyRight);
                if (blocks.length) {
                    const title = step >= total ? (this.book.title || "正文") : `第 ${start + 1}–${end} 页`;
                    chs.push({ title, startPage: start, endPage: end - 1, blocks });
                }
            }
        }
        this._pdfReflowCache = { chs, totalChars };
        return this._pdfReflowCache;
    }

    async togglePdfReflow() {
        if (this._pdfFallback || !this.pdfDoc) {
            swrToast("当前 PDF 无法提取重排", "info", 1800);
            return;
        }
        if (this.pdfReflow) {
            const curCh = this.src && this.src.chs && this.src.chs[this.chIdx];
            const targetPage = curCh ? (curCh.startPage || 0) : this.pdfCurPage;
            this.hideSelbar();
            this.closeSearch();
            this.stopTTS();
            this.src = null;
            this.chapterEl = null;
            await this.setupPdf(targetPage);
            swrToast("已切回原版沉浸式 PDF 视图", "ok", 1500);
            return;
        }
        if (this.stageEl) {
            this.stageEl.innerHTML = `<div class="swr-loading"><span class="swr-spin"></span><span>正在提取文字重排…</span></div>`;
        }
        const curPage = this.pdfCurPage;
        const data = await this.buildPdfReflowData();
        if (!this.rootEl || !this.rootEl.isConnected) return;
        if (!data || !data.chs || !data.chs.length) {
            swrToast("该 PDF 为扫描图片版，无可选文字，已保持原版视图", "info", 2600);
            await this.setupPdf(curPage);
            return;
        }
        clearTimeout(this._pdfPrewarmT);
        if (this._pdfIO) { try { this._pdfIO.disconnect(); } catch (e) { /* ignore */ } this._pdfIO = null; }
        this.pdfMode = false;
        this.pdfReflow = true;
        if (this.rootEl) {
            this.rootEl.classList.remove("swr-reader--pdf", "swr-reader--pdf-fallback");
            this.rootEl.classList.add("swr-reader--pdf-reflow");
        }
        if (this.stageEl) this.stageEl.classList.remove("swr-stage--pdf", "swr-stage--pdf-canvas", "swr-stage--pdf-spread");
        if (this.selbar) this.selbar.classList.remove("swr-selbar--pdf");
        this.src = { kind: "pdf-reflow", chs: data.chs };
        this.chapters = data.chs.map((c, i) => ({ t: c.title, l: 0, c: i, a: "" }));
        this.book.chapters = this.chapters.map((c) => ({ t: c.t, l: c.l, c: c.c, a: "" }));
        let targetCh = 0;
        for (let i = 0; i < data.chs.length; i++) {
            if (curPage >= data.chs[i].startPage && curPage <= data.chs[i].endPage) { targetCh = i; break; }
        }
        this.renderToc();
        this.renderMarksPanel();
        this.applyPaperAttrs();
        await this.showChapter(targetCh, { f: 0 });
        this.updateHeaderButtons();
        swrToast("已切换为 EPUB 风格重排视图", "ok", 1500);
    }

    /* ---------------- 事件 ---------------- */

    onClick(e) {
        const t = e.target;
        if (!t || !t.closest) return;
        /* 划线直接点开详情 */
        const mk = t.closest("mark.swr-hl");
        if (mk && this.chapterEl && this.chapterEl.contains(mk)) {
            e.preventDefault();
            e.stopPropagation();
            this.hideSelbar();
            const id = mk.dataset.hlid;
            if (id) this.openMarkPop(id, mk.getBoundingClientRect(), false);
            return;
        }
        const pdfMk = t.closest(".swr-pdfhl");
        if (pdfMk && this.stageEl && this.stageEl.contains(pdfMk)) {
            e.preventDefault();
            e.stopPropagation();
            this.hideSelbar();
            const id = pdfMk.dataset.mark;
            if (id) this.openMarkPop(id, pdfMk.getBoundingClientRect(), false);
            return;
        }
        const delBtn = t.closest('[data-act="mark-del"]');
        if (delBtn) { e.stopPropagation(); this.deleteMark(delBtn.dataset.m); return; }
        const bmX = t.closest('[data-act="bm-del"]');
        if (bmX) { e.stopPropagation(); this.deleteBookmark(bmX.dataset.bm); return; }
        const el = t.closest("[data-act]");
        if (!el) {
            if (Date.now() - (this._dismissedAt || 0) < 350) return;
            const sel = window.getSelection && window.getSelection();
            if (sel && !sel.isCollapsed && sel.toString().trim()) return;
            const dir = this.marginTurnDir(e);
            if (dir) { e.preventDefault(); this.turnPage(dir); }
            return;
        }
        const act = el.dataset.act;
        if (act.indexOf("tp-") === 0) { this.onTypeAct(act, el); return; }
        switch (act) {
            case "close-reader": this.app.closeReader(); break;
            case "r-toc": this.toggleToc(); break;
            case "r-marks": this.toggleMarks(); break;
            case "r-search": this.toggleSearch(); break;
            case "r-search-close": this.closeSearch(); break;
            case "r-tts": this.toggleTTS(); break;
            case "r-bm": this.toggleBookmarkHere(); break;
            case "r-type": this.toggleTypePop(); break;
            case "ch-prev": this.goChapter(this.chIdx - 1); break;
            case "ch-next": this.goChapter(this.chIdx + 1); break;
            case "jump-ch": {
                const c = parseInt(el.dataset.c, 10);
                if (this.pdfMode && !this._pdfFallback) {
                    if (Number.isFinite(c)) this.scrollToPdfPage(c);
                } else if (Number.isFinite(c) && c !== this.chIdx) {
                    this.recordJumpOrigin(c, 0);
                    this.showChapter(c, {});
                }
                break;
            }
            case "jump-back": this.jumpBack(); break;
            case "cycle-pct": this.cyclePctMode(); break;
            case "jump-mark": {
                e.stopPropagation();
                const m = this.app.getMark(el.dataset.m);
                if (m) this.jumpToMark(m);
                break;
            }
            case "mark-del": this.deleteMark(el.dataset.m); break;
            case "jump-bm": {
                e.stopPropagation();
                const bm = this.app.bookmarks.find((b) => b.id === el.dataset.bm);
                if (bm) this.jumpToBookmark(bm);
                break;
            }
            case "bm-del": this.deleteBookmark(el.dataset.bm); break;
            case "marks-tab":
                this.marksTab = el.dataset.tab === "bookmarks" ? "bookmarks" : "marks";
                this.renderMarksPanel();
                break;
            case "mark-finished": this.finishBook(); break;
            case "seek": this.seekTo(e); break;
            case "find-jump": {
                const r = this.search.results[+el.dataset.i];
                if (r) {
                    this.recordJumpOrigin(r.ch, null);
                    this.showChapter(r.ch, { find: r });
                }
                break;
            }
            case "pdf-toggle-spread":
                this.togglePdfSpread();
                break;
            case "pdf-toggle-reflow":
                this.togglePdfReflow();
                break;
            case "pdf-open": {
                try {
                    const w = window.open(this.pdfUrl, "_blank");
                    if (!w) swrToast("浏览器阻止了新窗口，请右键复制地址打开", "info", 2200);
                } catch (err) { swrToast("无法打开新窗口", "error"); }
                break;
            }
            default: break;
        }
    }

    onInput(e) {
        const t = e.target;
        if (t && t.matches && t.matches('[data-r="searchinput"]')) {
            this.closeSearchPop();
            const v = t.value;
            if (v.trim()) this._searchT = setTimeout(() => this.doSearch(v), 280);
        }
    }

    onKeyDown(e) {
        const t = e.target;
        if (e.key === "Enter" && !e.isComposing && t && t.matches && t.matches('[data-r="searchinput"]')) {
            e.preventDefault();
            const q = t.value.trim();
            if (q === this.search.q && this.search.results.length) {
                const r = this.search.results[0];
                this.showChapter(r.ch, { find: r });
            } else {
                this.doSearch(q);
            }
        }
    }

    marginTurnDir(e) {
        if (this.loading || !this.stageEl) return 0;
        const t = e.target;
        if (!t || !this.stageEl.contains(t)) return 0;
        if (t.closest && t.closest("a, button, input, textarea, select, mark, img, .swr-chapter__end, .swr-rhead, .swr-rfoot, .swr-toc, .swr-marks, .swr-typepop, .swr-searchpop")) return 0;
        if (this.pdfMode) {
            if (!this.isPdfSpread()) return 0;
            const sr = this.stageEl.getBoundingClientRect();
            const spread = this.stageEl.querySelector(".swr-pdfspread");
            const edge = Math.max(56, sr.width * 0.14);
            if (spread) {
                const br = spread.getBoundingClientRect();
                if (e.clientX < Math.max(br.left, sr.left + edge)) return -1;
                if (e.clientX > Math.min(br.right, sr.right - edge)) return 1;
            } else {
                if (e.clientX < sr.left + edge) return -1;
                if (e.clientX > sr.right - edge) return 1;
            }
            return 0;
        }
        const paper = this.stageEl.querySelector(".swr-paper");
        if (!paper) return 0;
        const box = this._spreadActive ? (this.stageEl.querySelector(".swr-pageclip") || paper) : paper;
        const br = box.getBoundingClientRect();
        const cs = getComputedStyle(paper);
        const padL = parseFloat(cs.paddingLeft) || 0;
        const padR = parseFloat(cs.paddingRight) || 0;
        if (e.clientX < br.left + padL) return -1;
        if (e.clientX > br.right - padR) return 1;
        return 0;
    }

    onDocDown(e) {
        const t = e.target;
        if (!this.rootEl || !this.rootEl.isConnected) return;
        let dismissed = false;
        if (this.selbar && !this.selbar.classList.contains("is-hidden") && !this.selbar.contains(t)) {
            this.hideSelbar();
            this.pendingSel = null;
            dismissed = true;
        }
        if (this.markpop && !this.markpop.classList.contains("is-hidden") && !this.markpop.contains(t) && !(t.closest && (t.closest("mark.swr-hl") || t.closest(".swr-pdfhl")))) {
            this.closeMarkPop();
            dismissed = true;
        }
        const tp = this.rootEl.querySelector("[data-swr-typepop]");
        if (tp && !tp.classList.contains("is-hidden") && !tp.contains(t) && !(t.closest && t.closest('.swr-rhead__tools [data-act="r-type"]'))) {
            tp.classList.add("is-hidden");
            this.syncChromePin();
            dismissed = true;
        }
        const sp = this.rootEl.querySelector(".swr-searchpop");
        if (sp && !sp.contains(t) && !(t.closest && (t.closest("[data-swr-rsearch]") || t.closest('.swr-rhead__tools [data-act="r-search"]')))) {
            this.closeSearchPop();
            dismissed = true;
        }
        if (this.tocOpen && !this._pdfFallback) {
            const toc = this.rootEl.querySelector("[data-swr-toc]");
            if (toc && !toc.contains(t) && !(t.closest && t.closest('[data-act="r-toc"]'))) {
                this.tocOpen = false;
                toc.classList.add("is-closed");
                this.updateHeaderButtons();
                dismissed = true;
            }
        }
        if (dismissed) this._dismissedAt = Date.now();
    }

    onDocKey(e) {
        if (!this.rootEl || !this.rootEl.isConnected) return;
        if (this.app.readerView !== this) return;
        const tag = (e.target && e.target.tagName || "").toLowerCase();
        const typing = tag === "input" || tag === "textarea" || (e.target && e.target.isContentEditable);
        if (e.key === "Escape") {
            if (this.selbar && !this.selbar.classList.contains("is-hidden")) { this.hideSelbar(); this.pendingSel = null; return; }
            if (this.markpop && !this.markpop.classList.contains("is-hidden")) { this.closeMarkPop(); return; }
            if (this.rootEl.querySelector(".swr-searchpop")) { this.closeSearchPop(); if (typing) this.closeSearch(); return; }
            const tp = this.rootEl.querySelector("[data-swr-typepop]");
            if (tp && !tp.classList.contains("is-hidden")) { tp.classList.add("is-hidden"); this.syncChromePin(); return; }
            if (typing) { if (e.target.matches && e.target.matches('[data-r="searchinput"]')) this.closeSearch(); return; }
            if (this.app.readerView === this) this.app.closeReader();
            return;
        }
        if (typing) return;
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (this.pdfMode) {
            if (this._pdfFallback) return;
            if (e.key === "ArrowLeft" || e.key === "PageUp") {
                e.preventDefault();
                if (this.isPdfSpread()) this.stepPdfSpread(-1);
                else this.scrollToPdfPage(this.pdfCurPage - 1);
            } else if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && this.isPdfSpread())) {
                e.preventDefault();
                if (this.isPdfSpread()) this.stepPdfSpread(1);
                else this.scrollToPdfPage(this.pdfCurPage + 1);
            } else if (e.key === "t" || e.key === "T") {
                this.toggleToc();
            }
            return;
        }
        if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); this.turnPage(-1); }
        else if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); this.turnPage(1); }
        else if (e.key === "t" || e.key === "T") { this.toggleToc(); }
        else if (e.key === "n" || e.key === "N") { this.toggleMarks(); }
        else if (e.key === "f" || e.key === "F") { this.toggleSearch(); }
    }
}

/* ===== 60-plugin.js ===== */
/* ================================================================== *
 * 插件入口：加载数据、注册页签 / 顶栏 / 命令、主题跟随、卸载清理
 * ================================================================== */

class SwcReaderPlugin extends Plugin {
    async onload() {
        this._unloaded = false;
        this._apps = new Map();
        this._cfgTimer = null;
        this._themeTimer = null;
        this.notebooks = [];
        this.books = [];
        this.marks = [];
        this.bookmarks = [];
        this.stats = normalizeStats(null);
        this.config = normalizeConfig(null);

        this.addIcons(TAB_ICON_SVG);

        /* ---- 读取数据（Storage） ---- */
        let rawCfg = null;
        try { rawCfg = await this.loadData(CONFIG_FILE); } catch (e) { rawCfg = null; }
        this._firstRun = !rawCfg || typeof rawCfg !== "object";
        this.config = normalizeConfig(rawCfg);
        if (this._firstRun) await this.saveConfigNow();
        try { this.books = normalizeBooks(await this.loadData(BOOKS_FILE)).books; } catch (e) { this.books = []; }
        try { this.marks = normalizeMarks(await this.loadData(MARKS_FILE)).marks; } catch (e) { this.marks = []; }
        try { this.bookmarks = normalizeBookmarks(await this.loadData(BOOKMARKS_FILE)).bookmarks; } catch (e) { this.bookmarks = []; }
        try { this.stats = normalizeStats(await this.loadData(STATS_FILE)); } catch (e) { this.stats = normalizeStats(null); }

        applyThemeToDoc(this.config);

        /* ---- 页签 / 顶栏 / 命令 ---- */
        const plugin = this;
        this.addTab({
            type: TAB_TYPE,
            init() {
                plugin.mountTab(this.element);
            },
            beforeDestroy() {
                plugin.unmountTab(this.element);
            },
            destroy() { /* noop */ }
        });

        this.addTopBar({
            id: "swc-reader",
            icon: TOPBAR_ICON,
            title: this.tabTitle(),
            position: "left",
            callback: () => this.openReader()
        });

        this.addCommand({
            langKey: "openReader",
            hotkey: "",
            callback: () => this.openReader()
        });
        this.addCommand({
            langKey: "openNotes",
            hotkey: "",
            callback: () => {
                this.openReader();
                setTimeout(() => {
                    this._apps.forEach((app) => {
                        try { if (app && app.root) app.setView("notes"); } catch (e) { /* ignore */ }
                    });
                }, 420);
            }
        });

        /* 双向跳转：拦截思源笔记里的 swc-reader://open?book=... 链接 */
        this._onJumpClick = (e) => {
            if (this._unloaded) return;
            const a = e.target && e.target.closest ? e.target.closest('a[href^="swc-reader://"], [data-type="a"][data-href^="swc-reader://"]') : null;
            if (!a) return;
            const href = a.getAttribute("href") || a.getAttribute("data-href") || "";
            if (!href.startsWith("swc-reader://")) return;
            e.preventDefault();
            e.stopPropagation();
            try {
                const qs = href.split("?")[1] || "";
                const sp = new URLSearchParams(qs);
                const bookId = sp.get("book") || "";
                const chRaw = sp.get("ch");
                const markId = sp.get("mark") || "";
                if (bookId) this.openReaderAndJump({ bookId, ch: chRaw !== null ? (parseInt(chRaw, 10) || 0) : undefined, markId });
            } catch (err) { /* ignore */ }
        };
        document.addEventListener("click", this._onJumpClick, true);

        /* 跟随思源明暗：定时核对（思源切主题后立刻重算强调色） */
        this._themeTimer = setInterval(() => {
            if (this._unloaded) return;
            if (this.config.themeMode === "auto" || this.config.skin === SYSTEM_SKIN_KEY
                || (this.config.skin === "skyroom" && this.config.editorialSkin === SYSTEM_SKIN_KEY)
                || (this.config.skin === "glass" && this.config.glassSkin === SYSTEM_SKIN_KEY)) {
                try { applyThemeToDoc(this.config); } catch (e) { /* ignore */ }
            }
        }, 3000);
    }

    onunload() {
        this._unloaded = true;
        if (this._onJumpClick) { document.removeEventListener("click", this._onJumpClick, true); this._onJumpClick = null; }
        clearInterval(this._themeTimer);
        this._themeTimer = null;
        clearTimeout(this._cfgTimer);
        try { this.saveConfigNow(); } catch (e) { /* ignore */ }
        this._apps.forEach((app) => { try { app.destroy(); } catch (e) { /* ignore */ } });
        this._apps.clear();
        try { closeDD(); } catch (e) { /* ignore */ }
        try { closeMenu(); } catch (e) { /* ignore */ }
        document.querySelectorAll(".swr-modal, .swr-menu, .swr-dd-portal, .swr-toasts, .swr-selbar, .swr-pop").forEach((n) => n.remove());
    }

    tabTitle() {
        const i18n = this.i18n || {};
        return i18n.tabTitle || PLUGIN_TITLE;
    }

    /* ---------------- 页签挂载 ---------------- */

    mountTab(element) {
        if (!element) return;
        this.unmountTab(element);
        const app = new ReaderApp(this, element);
        this._apps.set(element, app);
        try {
            app.mount();
        } catch (e) {
            console.error("[swc-reader] mount failed:", e);
            element.innerHTML = `<div class="swr-root"><div class="swr-empty">书房初始化失败：${esc((e && e.message) || e)}</div></div>`;
        }
    }

    unmountTab(element) {
        const app = this._apps.get(element);
        if (!app) return;
        this._apps.delete(element);
        try { app.destroy(); } catch (e) { /* ignore */ }
    }

    openReaderAndJump(opts) {
        this.openReader();
        const tryJump = (retries) => {
            if (this._unloaded) return;
            let app = null;
            this._apps.forEach((a) => { if (a && a.root) app = a; });
            if (app) {
                app.openBook(opts.bookId, { ch: opts.ch, markId: opts.markId });
            } else if (retries > 0) {
                setTimeout(() => tryJump(retries - 1), 160);
            }
        };
        setTimeout(() => tryJump(12), 180);
    }

    openReader() {
        try {
            return openTab({
                app: this.app,
                custom: {
                    id: this.name + TAB_TYPE,
                    title: this.tabTitle(),
                    icon: "swrBook",
                    data: {}
                },
                removeCurrentTab: false
            });
        } catch (e) {
            try { swrToast("打开书房失败：" + ((e && e.message) || e), "error", 3000); } catch (e2) { /* ignore */ }
            return null;
        }
    }

    /* ---------------- 数据写入（Storage） ---------------- */

    saveConfigNow() {
        clearTimeout(this._cfgTimer);
        this._cfgTimer = null;
        return this.saveData(CONFIG_FILE, this.config).catch(() => { /* ignore */ });
    }

    saveConfigDebounced() {
        clearTimeout(this._cfgTimer);
        this._cfgTimer = setTimeout(() => { this.saveConfigNow(); }, 350);
    }

    saveBooksNow() {
        return this.saveData(BOOKS_FILE, { books: this.books }).catch(() => { /* ignore */ });
    }

    saveMarksNow() {
        return this.saveData(MARKS_FILE, { marks: this.marks }).catch(() => { /* ignore */ });
    }

    saveBookmarksNow() {
        return this.saveData(BOOKMARKS_FILE, { bookmarks: this.bookmarks }).catch(() => { /* ignore */ });
    }

    saveStatsNow() {
        return this.saveData(STATS_FILE, this.stats).catch(() => { /* ignore */ });
    }
}

module.exports = SwcReaderPlugin;
