<template>
  <button class="floating-share" open-type="share" aria-label="分享小程序"><text class="share-icon">↗</text><text>分享</text></button>
</template>
<style scoped>
.floating-share { position: fixed; z-index: 40; right: 12px; top: 110px; display: flex; align-items: center; justify-content: center; gap: 5px; width: auto; height: 36px; margin: 0; padding: 0 13px; color: #7651b3; background: rgba(255,255,255,.96); border: 1px solid #eee5f5; border-radius: 20px; box-shadow: 0 4px 14px rgba(82,43,113,.12); font-size: 13px; line-height: 36px; }
.floating-share::after { border: 0; }
.floating-share:active { opacity: .75; }
.share-icon { font-size: 18px; }
</style>
