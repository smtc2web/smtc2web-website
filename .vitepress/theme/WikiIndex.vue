<script setup>
import { data } from "../wiki.data.mjs";

// 子文件夹即分组，这里只补中文标题与英文标签
const folders = {
  guide: { zh: "指南", en: "Guides" },
  "breaking-changes": { zh: "破坏性变更", en: "Breaking changes" },
  "reverse-report": { zh: "逆向报告", en: "Reverse reports" },
  "audit-report": { zh: "审查报告", en: "Audit reports" },
  "": { zh: "其他", en: "Other" },
};

// /wiki/guide/compile -> guide；/wiki/compile -> ""（根目录）
function folderOf(url) {
  const rest = url.replace(/^\/wiki\/?/, "").replace(/\/$/, "");
  const index = rest.indexOf("/");
  return index === -1 ? "" : rest.slice(0, index);
}

const rank = (key) => {
  const index = Object.keys(folders).indexOf(key);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
};

const buckets = new Map();
for (const page of data) {
  const key = folderOf(page.url);
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(page);
}

const groups = [...buckets.entries()]
  .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
  .map(([key, pages]) => ({
    zh: folders[key]?.zh ?? key,
    en: folders[key]?.en ?? key,
    items: pages
      .slice()
      .sort((a, b) => a.url.localeCompare(b.url))
      .map((page) => ({
        zh: page.title || key,
        href: page.url,
        chars: page.chars,
      })),
  }));

const total = groups.reduce((sum, group) => sum + group.items.length, 0);

const totalChars = groups
  .flatMap((group) => group.items)
  .reduce((sum, item) => sum + item.chars, 0);
</script>

<template>
  <p class="ef-field wiki-ledger">
    共 {{ total }} 篇 │ {{ totalChars.toLocaleString("zh-CN") }} 字
  </p>

  <template v-for="group in groups" :key="group.zh">
    <h2 class="ef-group-head">
      <span class="ef-pair">
        <span class="ef-eyebrow slash">{{ group.en }}</span>
        <span>{{ group.zh }}</span>
      </span>
      <span class="ef-field">{{ group.items.length }} 篇</span>
    </h2>
    <ol class="ef-records">
      <li v-for="item in group.items" :key="item.href">
        <a class="ef-record is-short" :href="item.href">
          <span class="name ef-read">{{ item.zh }}</span>
          <span class="ef-field">{{
            item.chars
              ? `${item.chars.toLocaleString("zh-CN")} 字`
              : ""
          }}</span>
        </a>
      </li>
    </ol>
  </template>
</template>

<style scoped>
.wiki-ledger {
  margin: 0 0 1.5rem;
}
</style>
