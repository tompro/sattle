<script setup lang="ts">
// Camera QR scanner (in-browser, works in PWA and Capacitor WebView via
// getUserMedia). Emits `decode` with the scanned text; parent decides what
// the payload means (invoice, note, address...).
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { start, type Camera } from '@forgesworn/qr/camera';

const emit = defineEmits<{ decode: [text: string]; error: [message: string] }>();

const videoEl = ref<HTMLVideoElement | null>(null);
const starting = ref(true);
let scanner: Camera | undefined;

onMounted(() => {
  if (!videoEl.value) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    starting.value = false;
    emit('error', 'No camera available on this device.');
    return;
  }
  scanner = start(
    videoEl.value,
    (text) => {
      // A Quasar dialog can stay mounted during its exit transition.
      scanner?.stop();
      emit('decode', text);
    },
    {
      onStream() {
        starting.value = false;
      },
      onError(err) {
        starting.value = false;
        emit('error', err instanceof Error ? err.message : 'Camera access failed.');
      },
    },
  );
});

onBeforeUnmount(() => scanner?.stop());
</script>

<template>
  <div class="scanner-box">
    <video ref="videoEl" muted playsinline />
    <div v-if="starting" class="scanner-overlay">Starting camera…</div>
    <div v-else class="scan-guide" aria-hidden="true" />
  </div>
</template>

<style scoped>
.scanner-box {
  position: relative;
  width: 100%;
  max-width: 320px;
  margin: 0 auto;
  border-radius: 8px;
  overflow: hidden;
  background: #001616;
}
video {
  width: 100%;
  display: block;
}
.scan-guide {
  position: absolute;
  inset: 12%;
  border: 2px solid #55ffcc;
  border-radius: 8px;
  pointer-events: none;
}
.scanner-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #55ffcc;
}
</style>
