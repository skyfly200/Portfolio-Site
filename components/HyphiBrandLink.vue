<template lang="pug">
a.hyphi-brand-link(href="https://hyphi.art" target="_blank" rel="noopener noreferrer")
  span.hyphi-brand-link__cta My new brand
  span.hyphi-brand-link__brand
    img.hyphi-brand-link__logo(src="/ColorLogo.svg" alt="")
    span.hyphi-brand-link__name
      span(v-for="(letter, i) in letters" :key="i" :style="{ color: letter.color }") {{ letter.char }}
</template>

<script>
export default {
  name: "HyphiBrandLink",
  // One solid color per letter, stepping from hyphi.art's orange to its purple.
  // A CSS gradient clipped to the text did not paint here: only its shadow showed.
  data: () => ({
    letters: [
      { char: "H", color: "#ff6b35" },
      { char: "Y", color: "#de6766" },
      { char: "P", color: "#bd6498" },
      { char: "H", color: "#9c60c9" },
      { char: "I", color: "#7b5cfa" }
    ]
  })
}
</script>

<style lang="sass" scoped>
// Colors from hyphi.art: --bg, --text, --border, --accent (orange), --accent2 (purple)
.hyphi-brand-link
  display: inline-flex
  flex-direction: column
  align-items: center
  gap: .3rem
  padding: .5rem .9rem .55rem
  border-radius: 8px
  border: 1px solid #2a2a3a
  background: #0a0a0f
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35)
  text-decoration: none
  transition: border-color 0.2s, box-shadow 0.2s

  &:hover
    border-color: #7b5cfa
    box-shadow: 0 0 18px rgba(123, 92, 250, 0.45)

  &__brand
    display: flex
    align-items: center
    gap: .5rem

  // The drawn mark fills about 80% of its box, so 30px matches the capitals
  &__logo
    width: 30px
    height: 30px
    flex-shrink: 0

  &__cta
    font-size: .68rem
    line-height: 1.2
    color: #e8e8f0
    letter-spacing: .03em

  &__name
    font-size: 2rem
    line-height: 1
    letter-spacing: .12em
    margin-right: -.12em // the last letter's spacing would push the row off center
    filter: drop-shadow(0 0 6px rgba(255, 107, 53, 0.35))
</style>
