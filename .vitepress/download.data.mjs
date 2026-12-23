import { createContentLoader } from "vitepress";

// 最新版本信息只从 download.md 的 frontmatter 读取
export default createContentLoader("download.md", {
  includeSrc: false,
  render: false,
  excerpt: false,
  transform(rawData) {
    const frontmatter = rawData[0]?.frontmatter ?? {};
    return {
      version: frontmatter.version ?? "",
      date: frontmatter.date ?? "",
      changelog: frontmatter.changelog ?? "/posts/",
    };
  },
});
