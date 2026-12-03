<template>
  <a-tag :color="entry?.tag || 'blue'">{{
    entry?.label || getKindLabel(value)
  }}</a-tag>
</template>
<script setup>
import { computed } from "vue";
import { getKindOptions, getKindLabel } from "../utils/api";
const props = defineProps({ value: [String, Number] });
const entry = computed(() =>
  getKindOptions().find((item) => String(item.value) === String(props.value)),
);
</script>
