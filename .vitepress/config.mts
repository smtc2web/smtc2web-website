import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vitepress";
import type { Plugin } from "vite";
import llmstxt from "vitepress-plugin-llms";

const siteUrl = "https://smtc2web.org";
const feedMeta = {
  title: "smtc2web 博客",
  description: "一个直播时显示正在播放音乐的小工具",
  language: "zh-cn",
};
const feedMetaEn = {
  title: "smtc2web Blog",
  description: "A small tool that shows what music is playing while you livestream",
  language: "en-us",
};

// Wiki 页面调整了地址后，旧地址要 301 到新地址，避免外链断掉。
// 新增一条时：from 写旧地址，to 写新地址。from 不带 .html 时，
// 生成规则会顺带补上 .html 版本，让 cleanUrls 地址和直接访问 .html 的地址都生效。
const wikiRedirects = [
  { from: "/wiki/compile", to: "/wiki/guide/compile" },
  { from: "/wiki/change-fonts", to: "/wiki/guide/change-fonts" },
  { from: "/wiki/smtc-protocol-list", to: "/wiki/guide/smtc-protocol-list" },
  { from: "/wiki/theme-dev-guide", to: "/wiki/guide/theme-dev-guide" },
  // 2026-05-03 4277d24「重构编译安装说明」把 windows 一页并进了编译页
  { from: "/wiki/compile/windows", to: "/wiki/guide/compile" },
];

let renderMarkdown: ((markdown: string) => string) | undefined;

function escapeXml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[
        c
      ]!
  );
}

function plainText(markdown: string) {
  return markdown
    .replace(/^---[\s\S]*?\r?\n---/, "")
    .replace(/^\s*#\s+.*(?:\r?\n|$)/, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`[\]()!]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

function generateFeed(
  srcDir: string,
  outDir: string,
  meta: { title: string; description: string; language: string },
  feedFile: string,
  includeFile: (file: string) => boolean
) {
  const postsDir = path.join(srcDir, "posts");
  const items = fs
    .readdirSync(postsDir)
    .filter((file) => file.endsWith(".md") && includeFile(file))
    .map((file) => {
      const fullPath = path.join(postsDir, file);
      const raw = fs.readFileSync(fullPath, "utf8");
      const block = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
      const frontmatter: Record<string, string> = {};
      for (const line of block.split(/\r?\n/)) {
        const kv = line.match(/^(\w+):\s*(.+)$/);
        if (kv)
          frontmatter[kv[1]] = kv[2]
            .trim()
            .replace(/^"(.*)"$/, "$1")
            .replace(/^'(.*)'$/, "$1");
      }
      const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
      const url = `${siteUrl}/posts/${file.replace(/\.md$/, "")}`;
      const html = renderMarkdown ? renderMarkdown(body) : `<p>${plainText(raw)}</p>`;
      return {
        title: frontmatter.title ?? file,
        html: html.replace(/<a class="header-anchor"[^>]*>[\s\S]*?<\/a>/g, ""),
        date: frontmatter.date ? new Date(frontmatter.date) : fs.statSync(fullPath).mtime,
        url,
      };
    })
    .sort((a, b) => +b.date - +a.date);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(meta.title)}</title>
    <link>${siteUrl}/posts/</link>
    <description>${escapeXml(meta.description)}</description>
    <language>${meta.language}</language>
    <atom:link href="${siteUrl}/${feedFile}" rel="self" type="application/rss+xml"/>
${items
  .map(
    (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${item.url}</link>
      <guid isPermaLink="true">${item.url}</guid>
      <pubDate>${item.date.toUTCString()}</pubDate>
      <description>${escapeXml(item.html)}</description>
    </item>`
  )
  .join("\n")}
  </channel>
</rss>
`;
  fs.writeFileSync(path.join(outDir, feedFile), xml, "utf8");
  console.log(`✓ RSS generated ${feedFile} (${items.length} posts)`);
}

// Cloudflare Pages 的 _redirects 里，/wiki/compile 这样的规则只精确匹配那段路径，
// 所以 cleanUrls 的地址和带 .html 的地址都要各占一行。
function generateRedirects(outDir: string) {
  const lines = wikiRedirects.flatMap(({ from, to }) =>
    from.endsWith(".html")
      ? [`${from} ${to} 301`]
      : [`${from} ${to} 301`, `${from}.html ${to} 301`]
  );
  fs.writeFileSync(
    path.join(outDir, "_redirects"),
    `${lines.join("\n")}\n`,
    "utf8"
  );
  console.log(
    `✓ redirects generated _redirects (${wikiRedirects.length} paths)`
  );
}

// 开发服务器读不到 _redirects（那是 Cloudflare 的东西），旧地址会落到 404 页。
// 这里按同样的 wikiRedirects 表在 Vite 开发服务器里自己发 301；
// 生产环境不生效，交给部署时的 _redirects。
function devRedirects(): Plugin {
  return {
    name: "dev-wiki-redirects",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [pathname, search = ""] = (req.url ?? "").split("?");
        const redirect = wikiRedirects.find(
          ({ from }) => pathname === from || pathname === `${from}.html`
        );
        if (!redirect) return next();
        // 用 Vite 的模块加载确认目标页存在，别把访问者送去 404
        try {
          const page = await server.transformRequest(
            `${redirect.to.replace(/^\//, "")}.md`
          );
          if (!page?.code.includes("__pageData")) return next();
        } catch {
          return next();
        }
        res.statusCode = 301;
        res.setHeader("Location", redirect.to + (search ? `?${search}` : ""));
        res.end();
      });
    },
  };
}

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: "smtc2web",
  description: "一个直播时显示正在播放音乐的小工具",
  lang: "zh-CN",
  head: [
    ["meta", { name: "theme-color", content: "#161616" }],
    // 首帧前定好界面风格，避免先闪一下终末地配色再切到 Reka。
    [
      "script",
      {},
      'try{var t=localStorage.getItem("smtc2web-ui-theme");document.documentElement.dataset.uiTheme=t==="endfield"?"endfield":"reka"}catch(e){document.documentElement.dataset.uiTheme="reka"}',
    ],
    ["link", { rel: "icon", type: "image/png", href: "/pics/favicon.png" }],
    ["link", { rel: "apple-touch-icon", href: "/pics/favicon.png" }],
    [
      "link",
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "smtc2web 博客",
        href: "/feed.xml",
      },
    ],
    [
      "link",
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "smtc2web Blog",
        href: "/feed.en.xml",
      },
    ],
  ],
  buildEnd(siteConfig) {
    generateFeed(
      siteConfig.srcDir,
      siteConfig.outDir,
      feedMeta,
      "feed.xml",
      (file) => file !== "index.md" && !file.endsWith(".en.md")
    );
    generateFeed(
      siteConfig.srcDir,
      siteConfig.outDir,
      feedMetaEn,
      "feed.en.xml",
      (file) => file.endsWith(".en.md") && file !== "index.en.md"
    );
    generateRedirects(siteConfig.outDir);
  },
  vite: {
    plugins: [devRedirects(), llmstxt()],
  },
  markdown: {
    config(md) {
      renderMarkdown = (markdown) => md.render(markdown);
    },
  },
  sitemap: {
    hostname: "https://smtc2web.org",
  },
  lastUpdated: true,
  cleanUrls: true,
  srcExclude: ["AGENTS.md", "scripts/**"],
  themeConfig: {
    logo: "/pics/favicon.png",
    editLink: {
      pattern: "https://github.com/smtc2web/smtc2web-website/edit/master/:path",
      text: "在 GitHub 上编辑此页",
    },
    lastUpdated: {
      text: "最后更新",
    },
    docFooter: {
      prev: "上一篇",
      next: "下一篇",
    },
    outline: {
      level: [2, 3],
      label: "本页目录",
    },
    sidebarMenuLabel: "目录",
    returnToTopLabel: "回到顶部",
    darkModeSwitchLabel: "外观",
    lightModeSwitchTitle: "切换到浅色",
    darkModeSwitchTitle: "切换到深色",
    langMenuLabel: "语言",
    externalLinkIcon: false,
    notFound: {
      title: "页面不存在",
      quote: "这个地址没有对应的页面。可以从首页或 Wiki 重新找一下。",
      linkLabel: "回到首页",
      linkText: "回到首页",
    },
    // https://vitepress.dev/reference/default-theme-config
    nav: [
      { text: "主页", link: "/" },
      { text: "软件截图", link: "/screenshots" },
      { text: "博客", link: "/posts/" },
      { text: "主题商店", link: "https://themes.smtc2web.org" },
      { text: "关于", link: "/about" },
      { text: "隐私政策", link: "/privacy" },
      { text: "联系我", link: "/contact" },
      { text: "下载", link: "/download" },
      {
        text: "Wiki",
        items: [
          { text: "官方 Wiki", link: "/wiki" },
          { text: "DeepWiki", link: "https://deepwiki.com/smtc2web/smtc2web" },
        ],
      },
    ],
    footer: {
      message:
        '基于 <a href="https://github.com/smtc2web/smtc2web">MIT 许可</a> 发布',
      copyright: "Copyright © 2025–2026 AkarinLiu",
    },
    sidebar: {
      "/posts/": [
        {
          text: "博客",
          items: [{ text: "所有文章", link: "/posts/" }],
        },
      ],
      "/wiki/": [
        {
          text: "Wiki",
          items: [
            { text: "编译", link: "/wiki/guide/compile.md" },
            { text: "更改字体", link: "/wiki/guide/change-fonts.md" },
            { text: "SMTC 协议适配列表", link: "/wiki/guide/smtc-protocol-list.md" },
            { text: "主题开发指南", link: "/wiki/guide/theme-dev-guide.md" },
            { text: "SSE 实时推送", link: "/wiki/guide/sse.md" },
          ],
        },
      ],
    },

    search: {
      provider: "local",
      options: {
        translations: {
          button: {
            buttonText: "搜索",
            buttonAriaLabel: "搜索",
          },
          modal: {
            displayDetails: "显示详细列表",
            resetButtonTitle: "清空搜索",
            backButtonTitle: "关闭搜索",
            noResultsText: "没有找到结果：",
            footer: {
              selectText: "选择",
              selectKeyAriaLabel: "回车",
              navigateText: "切换",
              navigateUpKeyAriaLabel: "上箭头",
              navigateDownKeyAriaLabel: "下箭头",
              closeText: "关闭",
              closeKeyAriaLabel: "Esc",
            },
          },
        },
      },
    },

    socialLinks: [
      { icon: "github", link: "https://github.com/smtc2web/smtc2web" },
      { icon: "zulip", link: "https://smtc2web.zulipchat.com" },
      {
        icon: {
          svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path fill="currentColor" d="M400 32H48C21.49 32 0 53.49 0 80v352c0 26.51 21.49 48 48 48h352c26.51 0 48-21.49 48-48V80c0-26.51-21.49-48-48-48zM112 416c-26.51 0-48-21.49-48-48s21.49-48 48-48s48 21.49 48 48s-21.49 48-48 48zm157.533 0h-34.335c-6.011 0-11.051-4.636-11.442-10.634c-5.214-80.05-69.243-143.92-149.123-149.123c-5.997-.39-10.633-5.431-10.633-11.441v-34.335c0-6.535 5.468-11.777 11.994-11.425c110.546 5.974 198.997 94.536 204.964 204.964c.352 6.526-4.89 11.994-11.425 11.994zm103.027 0h-34.334c-6.161 0-11.175-4.882-11.427-11.038c-5.598-136.535-115.204-246.161-251.76-251.76C68.882 152.949 64 147.935 64 141.774V107.44c0-6.454 5.338-11.664 11.787-11.432c167.83 6.025 302.21 141.191 308.205 308.205c.232 6.449-4.978 11.787-11.432 11.787z"/></svg>',
        },
        link: "/feed.xml",
        ariaLabel: "RSS",
      },
    ],
  },
});
