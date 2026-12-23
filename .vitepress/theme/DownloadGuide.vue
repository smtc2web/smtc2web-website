<script setup>
import { computed, onMounted, ref } from "vue";
import { useData } from "vitepress";

const { frontmatter } = useData();

const version = computed(() =>
  String(frontmatter.value.version ?? "").replace(/^v/i, "")
);

const steps = [
  { id: "platform", no: "01", label: "系统" },
  { id: "arch", no: "02", label: "架构" },
  { id: "format", no: "03", label: "安装包" },
  { id: "result", no: "04", label: "下载" },
];

const platforms = [
  {
    id: "windows",
    label: "Windows",
    note: "Windows 10 / 11",
    arches: [
      { id: "x86_64", label: "x86_64", note: "64 位 Intel / AMD" },
      { id: "arm64", label: "Arm64", note: "ARM 设备" },
    ],
    formats: [{ id: "exe", label: ".exe", note: "安装包" }],
  },
  {
    id: "linux",
    label: "Linux",
    note: "amd64 / aarch64",
    arches: [
      { id: "x86_64", label: "x86_64", note: "amd64" },
      { id: "arm64", label: "Arm64", note: "aarch64" },
    ],
    formats: [
      { id: "deb", label: ".deb", note: "Debian / Ubuntu" },
      { id: "rpm", label: ".rpm", note: "Fedora / openSUSE" },
      { id: "appimage", label: ".AppImage", note: "免安装" },
    ],
  },
];

const step = ref(0);
const platformId = ref("windows");
const archId = ref("x86_64");
const formatId = ref("exe");

const platform = computed(
  () => platforms.find((item) => item.id === platformId.value) ?? platforms[0]
);
const arch = computed(
  () =>
    platform.value.arches.find((item) => item.id === archId.value) ??
    platform.value.arches[0]
);
const format = computed(
  () =>
    platform.value.formats.find((item) => item.id === formatId.value) ??
    platform.value.formats[0]
);

function choosePlatform(id) {
  platformId.value = id;
  const next = platforms.find((item) => item.id === id);
  if (!next) return;
  if (!next.arches.some((item) => item.id === archId.value)) {
    archId.value = next.arches[0].id;
  }
  if (!next.formats.some((item) => item.id === formatId.value)) {
    formatId.value = next.formats[0].id;
  }
}

function goTo(index) {
  step.value = Math.max(0, Math.min(index, steps.length - 1));
}

function fileName() {
  const v = version.value;
  const arm = arch.value.id === "arm64";
  if (platformId.value === "windows") {
    return `smtc2web_${v}_${arm ? "arm64" : "x64"}-setup.exe`;
  }
  if (formatId.value === "deb") {
    return `smtc2web_${v}_${arm ? "arm64" : "amd64"}.deb`;
  }
  if (formatId.value === "rpm") {
    return `smtc2web-${v}-1.${arm ? "aarch64" : "x86_64"}.rpm`;
  }
  return `smtc2web_${v}_${arm ? "aarch64" : "amd64"}.AppImage`;
}

const file = computed(fileName);
const officialUrl = computed(
  () => `https://download.smtc2web.org/v${version.value}/${file.value}`
);
const githubUrl = computed(
  () =>
    `https://github.com/smtc2web/smtc2web/releases/download/v${version.value}/${file.value}`
);

onMounted(() => {
  const ua = navigator.userAgent || "";
  if (/Linux/i.test(ua) && !/Android/i.test(ua)) choosePlatform("linux");
  if (/arm64|aarch64/i.test(ua)) archId.value = "arm64";
});
</script>

<template>
  <section class="ef-download-guide" aria-labelledby="download-guide-title">
    <div class="dg-head">
      <div>
        <p class="ef-eyebrow slash">Download guide</p>
        <h3 id="download-guide-title">选择适合你的安装包</h3>
      </div>
      <p class="ef-field dg-version">v{{ version }}</p>
    </div>

    <ol class="dg-progress" aria-label="下载步骤">
      <li v-for="(item, index) in steps" :key="item.id">
        <button
          type="button"
          class="dg-progress-item"
          :class="{
            'is-active': step === index,
            'is-done': step > index,
          }"
          :aria-current="step === index ? 'step' : undefined"
          :disabled="index > step"
          @click="goTo(index)"
        >
          <span class="ef-field">{{ item.no }}</span>
          <span>{{ item.label }}</span>
        </button>
      </li>
    </ol>

    <Transition name="dg-swap" mode="out-in">
      <div :key="step" class="dg-panel">
        <fieldset v-if="step === 0" class="dg-step">
          <legend>你的系统是？</legend>
          <div class="dg-options">
            <button
              v-for="item in platforms"
              :key="item.id"
              type="button"
              class="dg-option"
              :aria-pressed="item.id === platformId"
              @click="choosePlatform(item.id)"
            >
              <span class="dg-option-label">{{ item.label }}</span>
              <span class="dg-option-note">{{ item.note }}</span>
            </button>
          </div>
        </fieldset>

        <fieldset v-else-if="step === 1" class="dg-step">
          <legend>你的设备架构是？</legend>
          <div class="dg-options">
            <button
              v-for="item in platform.arches"
              :key="item.id"
              type="button"
              class="dg-option"
              :aria-pressed="item.id === arch.id"
              @click="archId = item.id"
            >
              <span class="dg-option-label">{{ item.label }}</span>
              <span class="dg-option-note">{{ item.note }}</span>
            </button>
          </div>
        </fieldset>

        <fieldset v-else-if="step === 2" class="dg-step">
          <legend>选择安装包格式</legend>
          <div class="dg-options">
            <button
              v-for="item in platform.formats"
              :key="item.id"
              type="button"
              class="dg-option"
              :aria-pressed="item.id === format.id"
              @click="formatId = item.id"
            >
              <span class="dg-option-label">{{ item.label }}</span>
              <span class="dg-option-note">{{ item.note }}</span>
            </button>
          </div>
        </fieldset>

        <div v-else class="dg-result">
          <div class="dg-result-info">
            <p class="ef-eyebrow slash">Selected</p>
            <p class="dg-filename">{{ file }}</p>
            <ul class="ef-facts ef-field dg-facts">
              <li>{{ platform.label }}</li>
              <li>{{ arch.label }} · {{ arch.note }}</li>
              <li>{{ format.label }}</li>
            </ul>
          </div>
          <div class="ef-actions dg-actions">
            <a class="ef-btn go" :href="officialUrl"
              >官方下载站<span class="sub">推荐</span></a
            >
            <a class="ef-btn" :href="githubUrl">GitHub</a>
          </div>
        </div>
      </div>
    </Transition>

    <div class="dg-nav">
      <button
        v-if="step > 0"
        type="button"
        class="ef-btn small"
        @click="goTo(step - 1)"
      >
        上一步
      </button>
      <span v-if="step < steps.length - 1" class="ef-field dg-hint"
        >已选好时点击下一步</span
      >
      <button
        v-if="step < steps.length - 1"
        type="button"
        class="ef-btn go small"
        @click="goTo(step + 1)"
      >
        下一步
      </button>
    </div>
  </section>
</template>

<style scoped>
.ef-download-guide {
  margin: 1.25rem 0 2rem;
  padding: 1.25rem;
  border: 1px solid var(--ef-rule);
  background: var(--ef-panel);
  border-radius: var(--dg-radius, 0);
  animation: dg-in 0.35s var(--ef-snap) both;
}

.dg-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-bottom: 1rem;
}

.dg-head h3 {
  margin: 0.2rem 0 0;
  font-family: var(--ef-font-ui);
  font-size: 1.125rem;
  font-weight: 800;
  line-height: 1.4;
  color: var(--ef-ink);
}

.dg-version {
  margin: 0;
}

.dg-progress {
  display: flex;
  flex-wrap: wrap;
  margin: 0 0 1.1rem;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--ef-rule);
  border-bottom: 1px solid var(--ef-rule);
}

.dg-progress li {
  display: block;
  flex: 1 1 0;
  min-width: 4.5rem;
  margin: 0;
  padding: 0;
}

/* 压过正文 ol 的自动编号与缩进（style.css / reka.css 会作用到 .vp-doc 内的所有 ol） */
#app .vp-doc .dg-progress {
  margin: 0 0 1.1rem;
  padding: 0;
  list-style: none;
  counter-reset: none;
}

#app .vp-doc .dg-progress > li {
  display: block;
  position: static;
  margin: 0;
  padding: 0;
  counter-increment: none;
}

#app .vp-doc .dg-progress > li::before {
  content: none;
}

.dg-progress-item {
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  width: 100%;
  padding: 0.55rem 0.45rem;
  border: 0;
  background: transparent;
  color: var(--ef-ink-2);
  font-family: var(--ef-font-ui);
  font-size: var(--ef-t-field);
  font-weight: 600;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  transition:
    color 0.16s var(--ef-ease),
    background-color 0.16s var(--ef-ease);
}

.dg-progress-item::after {
  content: "";
  position: absolute;
  inset: auto 0 0 0;
  height: 2px;
  background: var(--ef-trace);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.25s var(--ef-snap);
}

.dg-progress-item.is-active,
.dg-progress-item.is-done {
  color: var(--ef-ink);
}

.dg-progress-item.is-active::after,
.dg-progress-item.is-done::after {
  transform: none;
}

.dg-progress-item:not(:disabled):hover {
  background-color: var(--ef-chip);
  color: var(--ef-ink);
}

.dg-progress-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.dg-panel {
  min-height: 7.5rem;
}

.dg-step {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.dg-step legend {
  padding: 0;
  font-family: var(--ef-font-ui);
  font-size: var(--ef-t-ui);
  font-weight: 700;
  line-height: 1.5;
  color: var(--ef-ink);
}

.dg-options {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.65rem;
}

.dg-option {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.1rem;
  min-width: 7.5rem;
  padding: 0.45rem 1rem 0.45rem 0.65rem;
  border: 0;
  border-radius: var(--dg-radius, 0);
  background-color: var(--ef-chip);
  clip-path: polygon(
    0 0,
    calc(100% - var(--ef-cut)) 0,
    100% var(--ef-cut),
    100% 100%,
    0 100%
  );
  color: var(--ef-ink);
  font-family: var(--ef-font-ui);
  text-align: left;
  cursor: pointer;
  transition:
    background-color 0.16s var(--ef-ease),
    color 0.16s var(--ef-ease),
    transform 0.1s;
}

.dg-option:hover,
.dg-option[aria-pressed="true"] {
  background-color: var(--ef-signal);
  color: var(--ef-on-signal);
}

.dg-option:active {
  transform: translateY(1px) scale(0.985);
}

.dg-option:focus-visible {
  outline-offset: -4px;
}

.dg-option-label {
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 1.4;
}

.dg-option-note {
  font-size: 0.72rem;
  font-stretch: var(--ef-wide);
  line-height: 1.35;
  opacity: 0.72;
}

.dg-result {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
}

@media (min-width: 720px) {
  .dg-result {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
  }
}

.dg-filename {
  margin: 0.35rem 0 0.55rem;
  font-family: var(--ef-font-mono);
  font-size: 0.8125rem;
  line-height: 1.6;
  color: var(--ef-ink);
  overflow-wrap: anywhere;
}

.dg-facts {
  margin: 0;
}

.dg-actions {
  margin: 0;
}

.dg-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.6rem;
  margin-top: 1.1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--ef-rule);
}

.dg-hint {
  margin: 0 auto 0 0;
}

.dg-swap-enter-active,
.dg-swap-leave-active {
  transition:
    opacity 0.16s var(--ef-ease),
    transform 0.16s var(--ef-ease);
}

.dg-swap-enter-from {
  opacity: 0;
  transform: translateX(8px);
}

.dg-swap-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}

:global(html[data-ui-theme="reka"]) .ef-download-guide {
  --dg-radius: var(--ui-radius-md);
  border-color: var(--ui-border);
  box-shadow: var(--ui-shadow-sm);
}

:global(html[data-ui-theme="reka"]) .dg-head h3 {
  font-weight: 600;
}

:global(html[data-ui-theme="reka"]) .dg-progress {
  border-color: var(--ui-border);
}

:global(html[data-ui-theme="reka"]) .dg-progress-item {
  border-radius: var(--ui-radius-sm) var(--ui-radius-sm) 0 0;
}

:global(html[data-ui-theme="reka"]) .dg-progress-item.is-active {
  color: var(--ui-accent);
}

:global(html[data-ui-theme="reka"]) .dg-progress-item::after {
  background: var(--ui-accent);
}

:global(html[data-ui-theme="reka"]) .dg-progress-item:not(:disabled):hover {
  background-color: var(--ui-bg-secondary);
  color: var(--ui-text-primary);
}

:global(html[data-ui-theme="reka"]) .dg-progress-item.is-active:hover {
  color: var(--ui-accent);
}

:global(html[data-ui-theme="reka"]) .dg-option {
  background-color: var(--ui-bg-secondary);
  border-radius: var(--ui-radius-sm);
}

:global(html[data-ui-theme="reka"]) .dg-option:hover,
:global(html[data-ui-theme="reka"]) .dg-option[aria-pressed="true"] {
  background-color: var(--ui-accent);
  color: var(--ui-bg-primary);
}

:global(html[data-ui-theme="reka"]) .dg-nav {
  border-top-color: var(--ui-border);
}

@keyframes dg-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-download-guide {
    animation: none;
  }

  .dg-progress-item,
  .dg-progress-item::after,
  .dg-option,
  .dg-swap-enter-active,
  .dg-swap-leave-active {
    transition: none;
  }
}
</style>
