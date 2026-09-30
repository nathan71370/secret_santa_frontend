<script setup lang="ts">
import { computed } from 'vue'
import { hue, initials } from '@/utils/avatar'

const props = withDefaults(defineProps<{ pseudo: string; size?: 'sm' | 'md' | 'lg' | 'xl' }>(), { size: 'md' })
const style = computed(() => ({ '--h': String(hue(props.pseudo)) }))
</script>

<template>
  <span class="avatar" :class="`avatar--${size}`" :style="style" aria-hidden="true">{{ initials(pseudo) }}</span>
</template>

<style scoped>
.avatar {
  --size: 44px;
  display: inline-grid;
  place-items: center;
  flex: none;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  /* Teinte assombrie : initiales blanches ≥ 4,75:1 même au point le plus clair, pour toute teinte (pire cas : jaune, h≈60) */
  background: radial-gradient(circle at 30% 25%, hsl(var(--h) 45% 32%), hsl(var(--h) 45% 20%));
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.25), 0 0 0 2px rgb(7 13 26 / 0.8), 0 0 0 3px hsl(var(--h) 40% 50% / 0.5);
  color: #fff;
  font: 700 calc(var(--size) * 0.36) / 1 var(--font-body);
  letter-spacing: 0.02em;
  text-shadow: 0 1px 2px rgb(0 0 0 / 0.35);
  user-select: none;
}
.avatar--sm { --size: 32px; }
.avatar--lg { --size: 64px; }
.avatar--xl { --size: 96px; }
</style>
