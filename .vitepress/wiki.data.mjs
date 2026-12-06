import fs from "node:fs";
import path from "node:path";
import { createContentLoader } from "vitepress";

// 每页的字数与标题在构建时读一次，索引页上就是真实数据
function readPage(url) {
  try {
    const file = path.join(process.cwd(), `${url.replace(/^\//, "")}.md`);
    const raw = fs.readFileSync(file, "utf8");
    const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    const heading = body.match(/^#\s+(.+)$/m)?.[1];
    return {
      chars: body.replace(/\s/g, "").length,
      title: heading ? heading.replace(/[*_`]/g, "").trim() : "",
    };
  } catch {
    return { chars: 0, title: "" };
  }
}

export default createContentLoader("wiki/**/*.md", {
  includeSrc: false,
  render: false,
  excerpt: false,
  transform(rawData) {
    return rawData
      .filter((page) => page.url !== "/wiki/")
      .map((page) => ({ ...page, ...readPage(page.url) }));
  },
});
