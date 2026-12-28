<template lang="pug">
.dj-page.showcase

  v-btn(to="/" variant="text" color="primary").home-btn
    i.fas.fa-arrow-left.mr-2
    | Home

  .page-header
    .header-eyebrow Boulder, Colorado
    h1.header-title DJ Skyfly
    p.header-sub DJ sets from Skyler Fly-Wilson. DJing since 2010, starting on Way High Radio.
    .header-actions
      v-btn(color="primary" variant="elevated" href="#contact") Ask about booking
      v-btn(color="primary" variant="outlined" to="/visuals") Visuals and lighting

  v-divider.my-4

  .content-wrap
    h2.section-title Book a set
    v-card.info-card
      v-card-text
        p.card-body Tell me the date, the place and the kind of event, and we can talk about a set. If you want visuals or lighting with the music, I do those too.

    h2.section-title Around the decks
    v-row
      v-col(v-for="item in background" :key="item.title" cols="12" md="4")
        v-card.info-card
          v-card-title.card-title {{ item.title }}
          v-card-text
            p.card-body {{ item.text }}

    //- Placeholders: replace before this page is published
    h2.section-title Style
    .todo-slot To add: genres and style

    h2.section-title Mixes
    v-row
      v-col(v-for="n in 2" :key="n" cols="12" md="6")
        .todo-slot To add: mix {{ n }} (link or audio file)

    h2.section-title Photos
    v-row
      v-col(v-for="n in 3" :key="n" cols="12" sm="4")
        .todo-slot To add: photo of DJ Skyfly playing

  Contact
</template>

<script setup>
useHead({ title: "DJ Skyfly" });

const background = [
  { title: "Radio", text: "Started DJing on Way High Radio in 2010. Now its Technical Director." },
  { title: "Live sound", text: "I have run sound at Boulder area venues, including Shine, The Laughing Goat and The Caribou Room." },
  { title: "Stage and studio", text: "Stage Manager at Frozen Dead Guy Days 2017 and 2018. Tracked, mixed and mastered at Kodiak Lake Studios." },
];
</script>

<style src="~/assets/sass/showcase.sass" lang="sass"></style>
