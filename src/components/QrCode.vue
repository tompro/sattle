<script setup lang="ts">
// QR display for invoices and bearer notes. White frame matches the
// lnurl-wallet design language (scanners need the quiet zone).
import { computed } from 'vue';
import { encode, toSvg } from '@forgesworn/qr';

const props = withDefaults(
  defineProps<{
    value: string;
    size?: number;
  }>(),
  { size: 220 },
);

const src = computed(() => {
  const svg = toSvg(encode(props.value, { ecc: 'M' }));
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
});
</script>

<template>
  <div class="qr-frame">
    <img :src="src" :width="size" :height="size" alt="QR code" />
  </div>
</template>

<style scoped>
.qr-frame {
  display: inline-block;
  padding: 6px;
  background: #ffffff;
  border-radius: 8px;
  line-height: 0;
}
</style>
