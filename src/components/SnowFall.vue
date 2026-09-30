<script setup lang="ts">
// Flocons générés une fois ; positions et durées aléatoires via variables CSS.
// Les plus gros flocons tombent plus vite et sont moins flous : effet de profondeur.
const flakes = Array.from({ length: 36 }, (_, i) => {
  const depth = Math.random()
  return {
    id: i,
    style: {
      '--x': `${Math.random() * 100}vw`,
      '--drift': `${(Math.random() - 0.5) * 12}vw`,
      '--size': `${2 + depth * 3}px`,
      '--duration': `${30 - depth * 16}s`,
      '--delay': `${-Math.random() * 30}s`,
      '--opacity': String(0.2 + depth * 0.5),
      '--blur': `${(1 - depth) * 1.2}px`,
    },
  }
})
</script>

<template>
  <div class="snow" aria-hidden="true">
    <span v-for="f in flakes" :key="f.id" class="flake" :style="f.style" />
  </div>
</template>

<style scoped>
.snow { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.flake {
  position: absolute;
  top: -10px;
  left: var(--x);
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: #fff;
  opacity: var(--opacity);
  filter: blur(var(--blur));
  will-change: transform;
  animation: fall var(--duration) linear var(--delay) infinite;
}
@keyframes fall {
  to { transform: translate(var(--drift), 105vh); }
}
@media (prefers-reduced-motion: reduce) {
  .snow { display: none; }
}
</style>
