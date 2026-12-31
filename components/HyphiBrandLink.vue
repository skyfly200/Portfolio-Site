<template lang="pug">
a.hyphi-brand-link(href="https://hyphi.art" target="_blank" rel="noopener noreferrer")
  img.hyphi-brand-link__logo(src="/ColorLogo.svg" alt="")
  span.hyphi-brand-link__text
    span.hyphi-brand-link__cta Check out my new Lighting Brand
    span.hyphi-brand-link__name HYPHI
</template>

<script>
export default {
  name: "HyphiBrandLink"
}
</script>

<style lang="sass" scoped>
// Colors from hyphi.art: --bg, --text, --border, --accent (orange), --accent2 (purple)
.hyphi-brand-link
  display: inline-flex
  align-items: center
  gap: .6rem
  padding: .5rem .9rem .5rem .7rem
  border-radius: 8px
  border: 1px solid #2a2a3a
  background: #0a0a0f
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35)
  text-decoration: none
  transition: border-color 0.2s, box-shadow 0.2s

  &:hover
    border-color: #7b5cfa
    box-shadow: 0 0 18px rgba(123, 92, 250, 0.45)

  &__logo
    width: 34px
    height: 34px
    flex-shrink: 0

  &__text
    display: flex
    flex-direction: column
    gap: .15rem

  &__cta
    font-size: .68rem
    line-height: 1.2
    color: #e8e8f0
    letter-spacing: .03em

  &__name
    align-self: flex-start
    font-size: 1.5rem
    line-height: 1.1
    letter-spacing: .12em
    background: linear-gradient(135deg, #ff6b35, #7b5cfa)
    -webkit-background-clip: text
    -webkit-text-fill-color: transparent
    background-clip: text
    filter: drop-shadow(0 0 6px rgba(255, 107, 53, 0.35))
</style>
