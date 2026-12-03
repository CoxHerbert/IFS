<template>
  <section class="page-intro">
    <div>
      <div class="eyebrow">IFS · 海运供需平台</div>
      <h1>{{ title }}</h1>
      <p>{{ description }}</p>
    </div>
    <a-tag color="blue">信息撮合 · 安心联系</a-tag>
  </section>
</template>
<script setup>
defineProps({ title: String, description: String });
</script>
