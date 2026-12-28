<template lang="pug">
client-only
  TimelineApp(@enter="entered = true")
</template>

<script setup>
import { ref } from 'vue'

// Signed out, the title and the tags say nothing about what is here.
const entered = ref(false)
useHead(() => ({ title: entered.value ? 'Timeline' : 'Sign in', meta: [{ name: 'robots', content: 'noindex, nofollow' }] }))
</script>
