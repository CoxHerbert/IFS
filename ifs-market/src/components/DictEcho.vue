<template>
  <view class="dict-echo" :class="tagClass"><slot :label="label">{{ label }}</slot></view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { getKindLabel, getKindOptions } from '@/utils/market'
import type { DictOption } from '@/types/market'

interface Props {
  dictType?: string
  value?: string | number
  options?: DictOption[] | null
  fallback?: string
}
const props = withDefaults(defineProps<Props>(), {
  dictType: 'market_listing_kind',
  value: '',
  options: null,
  fallback: ''
})

const entry = computed(() => {
  const options = props.options || (props.dictType === 'market_listing_kind' ? getKindOptions() : [])
  return options.find(item => String(item.value ?? item.dictValue ?? item.dict_value) === String(props.value))
})
const label = computed(() => {
  const dictLabel = entry.value?.label ?? entry.value?.dictLabel ?? entry.value?.dict_label
  if (dictLabel != null && dictLabel !== '') return dictLabel
  if (props.dictType === 'market_listing_kind') return getKindLabel(props.value) || props.fallback || String(props.value ?? '')
  return props.fallback || String(props.value ?? '')
})
const tagClass = computed(() => `tag-${entry.value?.tag ?? entry.value?.listClass ?? entry.value?.list_class ?? 'default'}`)
</script>

<style scoped>
.dict-echo{display:inline-flex;align-items:center;padding:6rpx 14rpx;border-radius:10rpx;font-size:22rpx;line-height:1.4;background:#edf2f7;color:#718096;white-space:nowrap}
.tag-blue{background:#eaf2ff;color:#246bdb}.tag-orange{background:#fff3e8;color:#e78324}.tag-green{background:#e8f7ef;color:#24955b}.tag-red,.tag-danger{background:#fff0ef;color:#d95757}
</style>

