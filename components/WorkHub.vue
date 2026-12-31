<template lang="pug">
// Combined work section: skills, resumes and hiring in one place
.work-hub#work
  .work-hub__inner
    header.work-hub__header(data-aos="fade")
      h2 What I do
      p Pick an area to see the projects or read the resume.

    .work-hub__cards#skills
      article.work-hub__card(v-for="area in areas" :key="area.name" data-aos="fade-up")
        i.work-hub__icon(:class="['fas', area.icon]" aria-hidden="true")
        h3 {{ area.name }}
        p {{ area.summary }}
        NuxtLink.work-hub__projects(:to="area.to" :aria-label="`See ${area.name} projects`")
          span See projects
          i.fas.fa-arrow-right(aria-hidden="true")
        .work-hub__resumes
          span Resume:
          a(v-for="resume in area.resumes" :key="resume.label" :href="resume.href" target="_blank" rel="noopener" :aria-label="`${resume.label} resume (opens in a new tab)`")
            span {{ resume.label }}
            i.fas.fa-external-link-alt(aria-hidden="true")

    .work-hub__hire#resume(data-aos="fade")
      p Need something built or fixed? Hire me.
      .work-hub__hire-links
        NuxtLink(to="/engineering")
          span Engineering services
          small(v-if="showPricing") $100 to $200 / hr
        NuxtLink(to="/services")
          span Tech help &amp; tutoring
          small(v-if="showPricing") $30 to $150 / hr
</template>

<script>
const doc = id => `https://docs.google.com/document/d/${id}/edit?usp=sharing`;

export default {
  name: "work-hub",
  setup() {
    return { showPricing: useShowPricing() };
  },
  data: () => ({
    areas: [
      {
        name: "Software",
        icon: "fa-code",
        to: "/software",
        summary: "Full-stack web apps, on-chain generative art, servers and open-source tools.",
        resumes: [
          { label: "Software & IT", href: doc("1eOP-9JIYIdzsZDjC8GpUtUooQatW6zjNYp13QWB6wqc") },
          { label: "Web3", href: doc("1zUutU1to6t_TuzwV2zGfHN0kTeCDZ00fRqHvL5A_n-Y") }
        ]
      },
      {
        name: "Hardware",
        icon: "fa-microchip",
        to: "/hardware",
        summary: "Circuit boards, LEDs, sensors, radio, audio and solar.",
        resumes: [
          { label: "Hardware", href: doc("1YRo70HkkRz94AQ7oEAPIKkPbyw5t5kzFkKZDYlIV0Lw") }
        ]
      },
      {
        name: "Multimedia",
        icon: "fa-camera",
        to: "/multimedia",
        summary: "Photo, video and audio, plus 3D design and printing.",
        resumes: [
          { label: "Multimedia", href: doc("1SrNxaV6kmGSgyJfo2iXVY9L-e66pVPKJBvSu4CQSrsk") }
        ]
      }
    ]
  })
};
</script>

<style lang="sass">
.work-hub
  width: 100%
  padding: 72px 20px
  background-color: #141414
  color: #fff
  text-align: left
  @include card-depth(3)

  .work-hub__inner
    max-width: 1080px
    margin: 0 auto

  p, a, span, small
    font-family: 'Raleway', sans-serif

  h2, h3
    font-family: 'Nixie One', sans-serif
    font-weight: 400
    line-height: 1.2
    margin: 0

  .work-hub__header
    margin-bottom: 32px
    h2
      font-size: clamp(2rem, 5vw, 2.75rem)
      margin-bottom: 10px
    p
      font-size: 1.05rem
      color: #cfcfcf
      margin: 0

  .work-hub__cards
    display: grid
    grid-template-columns: repeat(3, minmax(0, 1fr))
    gap: 20px
    @media (max-width: 900px)
      grid-template-columns: 1fr

  .work-hub__card
    display: flex
    flex-direction: column
    gap: 14px
    padding: 28px
    background: #212121
    border: 1px solid #383838
    border-radius: 14px
    .work-hub__icon
      font-size: 2rem
      color: #ff9a66
      align-self: flex-start
    h3
      font-size: 1.9rem
    p
      flex-grow: 1
      font-size: 1rem
      line-height: 1.6
      color: #cfcfcf
      margin: 0

  a
    text-shadow: none

  a.work-hub__projects
    display: flex
    align-items: center
    justify-content: center
    gap: 10px
    min-height: 48px
    border-radius: 8px
    background: #BD4000
    color: #fff
    font-weight: 600
    &:hover
      background: #8F3000
      color: #fff

  .work-hub__resumes
    display: flex
    flex-wrap: wrap
    align-items: center
    column-gap: 18px
    min-height: 44px
    > span
      font-size: 0.95rem
      color: #bdbdbd
    a
      display: inline-flex
      align-items: center
      gap: 6px
      min-height: 44px
      font-size: 0.95rem
      color: #ff9a66
      i
        font-size: 0.75em
      &:hover
        color: #ffc2a1

  .work-hub__hire
    display: flex
    flex-wrap: wrap
    align-items: center
    gap: 20px
    margin-top: 32px
    padding-top: 24px
    border-top: 1px solid #383838
    > p
      flex: 1 1 280px
      font-size: 1.15rem
      margin: 0

  .work-hub__hire-links
    display: flex
    flex-wrap: wrap
    gap: 12px
    flex: 1 1 320px
    a
      flex: 1 1 200px
      display: flex
      flex-direction: column
      align-items: center
      justify-content: center
      min-height: 48px
      padding: 6px 22px
      border: 1px solid #ff9a66
      border-radius: 8px
      color: #ff9a66
      font-weight: 600
      small
        font-weight: 400
        color: #cfcfcf
      &:hover
        background: rgba(255, 154, 102, 0.12)
        color: #ffc2a1

  a:focus-visible
    outline: 3px solid #fff
    outline-offset: 3px
</style>
