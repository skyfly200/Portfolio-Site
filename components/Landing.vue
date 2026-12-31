<template lang="pug">
// Landing Section
.landing-wrapper
  .landing
    .landing-content
      ClientOnly
        .landing-name(data-aos="fade" data-aos-delay="200")
          h1 Skyler
          h1 &nbsp;Fly-Wilson

        .landing-caption(data-aos="fade-up" data-aos-delay="400")
          h2.magic-line
            span.magic-line__text Multidisciplinary Magic
            span.magic-line__track(aria-hidden="true")
              i.fas.fa-magic.fa-sm
            span.magic-line__sparkle(v-for="n in 4" :key="n" aria-hidden="true")

        .landing-statement(data-aos="fade-up" data-aos-delay="600")
          h3 "Any sufficiently advanced technology is indistinguishable from magic"
          h4 Arthur C. Clarke

  a.scroll-hint(href="#welcome")
    i.fas.fa-angle-down.fa-3x
</template>

<script>
export default {
  components: {}
};
</script>

<style lang="sass" scoped>
// style an arrow bouncing to hint at scrolling to view more content
.scroll-hint
  @extend .flex-box-center
  margin-top: -15vh
  width: 100%
  a
    text-decoration: none
  i
    opacity: 0
    animation: 2s ease-in-out 1.5s infinite scroll-hint

// landing Styles
.landing-wrapper
  height: 100vh
  background-image: url('/images/bkg.jpg')
  background-size: cover
  z-index: 0
  .scroll-hint
    color: #FFF

  .landing
    height: 100%
    background-color: rgba(0,0,0, 0.7)

    .landing-content
      height: 100%
      display: flex
      text-align: center
      flex-direction: column
      align-items: center
      justify-content: center
      color: #FFF

      .landing-name
        display: flex
        justify-content: center
        width: 100%
        h1
          line-height: 1.2
          padding: 0px
          margin: 0px
          font-size: 60px
          text-shadow: 0px 1px 3px rgba(0,0,0,1)

          @media (max-width: 600px)
            font-size: 50px

          @media (max-width: 500px)
            font-size: 40px

        @media (max-width: 400px)
          flex-direction: column

      .landing-caption
        margin-top: 10px
        text-shadow: 0px 1px 1px rgba(0,0,0,1)
        text-align: center
        width: 100%
        h2
          margin: 0px
          padding: 0px
          @media (max-width: 500px)
            margin-top: 5px
            font-size: min(1.9em, 7vw)
          @media (max-width: 400px)
            margin-top: 10px
            font-size: min(1.8em, 7vw)

      .landing-statement
        margin: 50px

        @media (max-width: 500px)
          flex-wrap: wrap
          h3
            font-size: 1.5em

// The wand slides to the end of the line and reveals the words behind it.
// The styles here are the finished state, so the line shows with no animation too.
// Longer than the h2 rule above, which would otherwise remove the wand's space
.landing-wrapper .landing .landing-content .landing-caption h2.magic-line
  display: inline-block
  position: relative
  white-space: nowrap
  padding-right: 1.2em

.magic-line__text
  display: inline-block

.magic-line__track
  position: absolute
  inset: 0
  display: flex
  align-items: center
  justify-content: flex-end
  pointer-events: none

// Small four-point stars that flash once behind the wand, then stay gone.
.magic-line__sparkle
  position: absolute
  width: 0.5em
  height: 0.5em
  background: #ffe9a8
  clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%)
  opacity: 0
  pointer-events: none

  &:nth-of-type(3)
    left: 16%
    top: -0.25em
    animation-delay: 0.95s
  &:nth-of-type(4)
    left: 43%
    bottom: -0.3em
    animation-delay: 1.1s
  &:nth-of-type(5)
    left: 68%
    top: -0.35em
    animation-delay: 1.25s
  &:nth-of-type(6)
    right: -0.1em
    top: -0.2em
    animation-delay: 1.5s

@media (prefers-reduced-motion: no-preference)
  .magic-line__sparkle
    animation: magic-sparkle 0.6s ease-out both
  .magic-line__text
    animation: magic-reveal 0.9s ease-in-out 0.7s both
  .magic-line__track
    animation: magic-wand 0.9s ease-in-out 0.7s both

@media (prefers-reduced-motion: reduce)
  .landing-content .landing-caption[data-aos]
    opacity: 1 !important
    transform: none !important
    transition: none !important

@keyframes magic-reveal
  from
    clip-path: inset(-20% 100% -20% -5%)
  to
    clip-path: inset(-20% -5% -20% -5%)

@keyframes magic-wand
  from
    opacity: 0
    transform: translateX(calc(-100% + 1em))
  15%
    opacity: 1
  to
    opacity: 1
    transform: translateX(0)

@keyframes magic-sparkle
  from
    opacity: 0
    transform: scale(0.2)
  40%
    opacity: 1
    transform: scale(1) rotate(45deg)
  to
    opacity: 0
    transform: scale(0.4) rotate(90deg)

@keyframes scroll-hint
  0%
    opacity: 0
    transform: scale(0.1)
  12%
    opacity: 1
    transform: scale(1.3)
  25%
    transform: translateY(0vh)
  100%
    opacity: 1
    transform: translateY(20vh)
</style>
