<template lang="pug">
.visuals-page.showcase

  v-btn(to="/" variant="text" color="primary").home-btn
    i.fas.fa-arrow-left.mr-2
    | Home

  .page-header
    .header-eyebrow VJ, projection mapping and lighting
    h1.header-title Visuals &amp; Light
    p.header-sub Live visuals, projection mapping and custom LED lighting.
    .header-actions
      v-btn(color="primary" variant="elevated" href="#contact") Get in touch
      v-btn(color="primary" variant="outlined" to="/dj") DJ Skyfly

  v-divider.my-4

  .content-wrap
    h2.section-title Bright Waves, my visuals tool
    v-card.info-card
      v-card-text
        p.card-body I build my own browser tool for live visuals. It has nearly 200 sketches and filters, and a node editor called Patch with two decks and a crossfader. Visuals react to sound and beats, and take control from MIDI, OSC, Art-Net or a phone.
        p.card-body.mt-3 For projection, Patch sends its output to a fullscreen or pop-out window. Polygon, mask and portal nodes map it by hand onto surfaces.
      v-card-actions.card-actions
        v-btn(color="primary" variant="elevated" href="https://bw.skylerfly.com/" target="_blank") Open Bright Waves
        v-btn(color="primary" variant="outlined" href="https://bw.skylerfly.com/#/patch" target="_blank") Patch editor
        v-btn(color="primary" variant="outlined" href="https://bw.skylerfly.com/#/mix" target="_blank") Mixer
        v-btn(color="primary" variant="text" href="https://github.com/skyfly200/algorithmic-sketchbook" target="_blank")
          i.fab.fa-github.mr-2
          | Code

    v-row.mt-1
      v-col(v-for="shot in screenshots" :key="shot.src" cols="12" sm="6")
        v-card.info-card
          img.media(:src="shot.src" :alt="shot.alt" loading="lazy")

    h2.section-title Light in motion
    v-row
      v-col(v-for="clip in clips" :key="clip.name" cols="12" sm="6")
        v-card.info-card
          video.media(
            controls loop playsinline preload="none"
            :muted.prop="true"
            :poster="`/images/showcase/${clip.name}-poster.jpg`"
            :aria-label="clip.title"
            v-intersect="onVideoIntersect"
          )
            source(:src="`/images/showcase/${clip.name}.mp4`" type="video/mp4")
          v-card-title.card-title {{ clip.title }}

    h2.section-title Built pieces
    v-row
      v-col(v-for="piece in pieces" :key="piece.name" cols="12" sm="6" md="4")
        v-card.info-card
          img.media(:src="`/images/showcase/${piece.name}.jpg`" :alt="piece.title" loading="lazy")
          v-card-title.card-title {{ piece.title }}
    .header-actions
      v-btn(color="primary" variant="tonal" to="/lighting") Full lighting timeline

    h2.section-title Tools
    .chips
      v-chip(v-for="tool in tools" :key="tool" variant="outlined") {{ tool }}

    //- Placeholder: replace before this page is published
    h2.section-title Projection mapping shows
    .todo-slot To add: photos or video of your projection mapping, with event names and dates

  Contact
</template>

<script setup>
useHead({ title: "Visuals & Light" });

const screenshots = [
  { src: "/images/front-end/bright-waves.png", alt: "Bright Waves sketch gallery" },
  { src: "/images/front-end/bright-waves-3.jpg", alt: "Liquid light show sketch" },
  { src: "/images/front-end/bright-waves-2.jpg", alt: "Self-similar fractals sketch" },
  { src: "/images/front-end/bright-waves-4.jpg", alt: "Neon sign sketch" },
];

const clips = [
  { name: "art-net", title: "LED strips driven from a computer over Art-Net" },
  { name: "wled-panel", title: "LED matrix panel running WLED" },
  { name: "tower-of-power", title: "Animated LED Tower of Power, laser-cut acrylic" },
  { name: "led-rose", title: "LED origami rose" },
];

const pieces = [
  { name: "light-painting-love", title: "Light painting" },
  { name: "light-painting-statue", title: "Light painting" },
  { name: "light-tube", title: "LED light tube" },
  { name: "tube-cube", title: "Geometric LED building kit" },
  { name: "phi-lamp", title: "Phi cylinder lamp" },
  { name: "glow-flora", title: "Glow Flora flower lamp" },
  { name: "origami-lily", title: "LED lily origami fixture" },
];

const tools = ["Bright Waves", "MadMapper", "Resolume", "After Effects", "Art-Net", "DMX", "WLED", "Addressable LEDs"];

function onVideoIntersect(isIntersecting, entries) {
  const video = entries[0].target;
  if (isIntersecting) video.play().catch(() => {});
  else video.pause();
}
</script>

<style src="~/assets/sass/showcase.sass" lang="sass"></style>
