<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";

const STORAGE_KEY = "smtc2web-ui-theme";

const options = [
  { id: "reka", label: "Reka UI", note: "简洁界面" },
  { id: "endfield", label: "终末地", note: "工业风味" },
];

const current = ref("reka");
const open = ref(false);
const root = ref(null);

function normalize(id) {
  return id === "endfield" ? "endfield" : "reka";
}

function themeColor(id) {
  if (id === "endfield") return "#161616";
  return document.documentElement.classList.contains("dark")
    ? "#0e1013"
    : "#f7f8fa";
}

function apply(id) {
  current.value = normalize(id);
  if (typeof document === "undefined") return;
  document.documentElement.dataset.uiTheme = current.value;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", themeColor(current.value));
}

function choose(id) {
  apply(id);
  open.value = false;
  try {
    localStorage.setItem(STORAGE_KEY, current.value);
  } catch {
    // storage may be unavailable (private mode / disabled cookies)
  }
}

function onDocumentClick(event) {
  if (root.value && !root.value.contains(event.target)) open.value = false;
}

function onKeydown(event) {
  if (event.key === "Escape") open.value = false;
}

onMounted(() => {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  apply(saved ?? document.documentElement.dataset.uiTheme ?? "reka");
  document.addEventListener("click", onDocumentClick);
  document.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onDocumentClick);
  document.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <div ref="root" class="ui-theme-switch">
    <button
      class="ui-theme-trigger"
      type="button"
      :aria-expanded="open"
      aria-haspopup="menu"
      :aria-label="`界面风格：${current === 'reka' ? 'Reka UI' : '终末地'}`"
      @click="open = !open"
    >
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 3a9 9 0 1 0 0 18h1.5a1.5 1.5 0 0 0 1.06-2.56 1.5 1.5 0 0 1 1.06-2.56H18a4 4 0 0 0 4-4c0-5-4.5-9-10-9Zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3.5 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"
        />
      </svg>
      <span class="ui-theme-current">{{
        current === "reka" ? "Reka" : "终末地"
      }}</span>
    </button>

    <div v-if="open" class="ui-theme-menu" role="menu">
      <button
        v-for="option in options"
        :key="option.id"
        class="ui-theme-option"
        :class="{ active: current === option.id }"
        type="button"
        role="menuitemradio"
        :aria-checked="current === option.id"
        @click="choose(option.id)"
      >
        <span class="ui-theme-option-label">{{ option.label }}</span>
        <span class="ui-theme-option-note">{{ option.note }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.ui-theme-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.ui-theme-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--rk-switch-fg);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.ui-theme-trigger:hover {
  background: var(--rk-switch-trigger-hover);
}

.ui-theme-trigger:focus-visible {
  outline: 2px solid var(--rk-switch-accent);
  outline-offset: 1px;
}

.ui-theme-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 30;
  min-width: 168px;
  padding: 6px;
  border: 1px solid var(--rk-switch-border);
  border-radius: 10px;
  background: var(--rk-switch-panel);
  box-shadow: 0 8px 24px rgb(0 0 0 / 14%);
}

.ui-theme-option {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--rk-switch-text);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}

.ui-theme-option:hover {
  background: var(--rk-switch-menu-hover);
}

.ui-theme-option.active {
  background: var(--rk-switch-active-bg);
  color: var(--rk-switch-active-fg);
}

.ui-theme-option-label {
  font-size: 0.8125rem;
  font-weight: 600;
}

.ui-theme-option-note {
  font-size: 0.6875rem;
  opacity: 0.75;
}

/* 顶栏项目较多时只留图标，避免切换按钮被挤出可视区 */
@media (max-width: 1180px) {
  .ui-theme-current {
    display: none;
  }
}
</style>
