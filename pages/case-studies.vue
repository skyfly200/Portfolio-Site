<template lang="pug">
.hire-page.case-studies.skill

  .page-nav
    v-btn(href="/" variant="text" color="primary" size="small")
      i.fas.fa-arrow-left.mr-2
      | Home
    .nav-links
      v-btn(to="/engineering" variant="text" color="primary" size="small") Engineering
      v-btn(to="/services" variant="text" color="primary" size="small") IT Services

  .hero
    .hero-glow
    .hero-inner
      .hero-icon(data-aos="zoom-in")
        i.fas.fa-chart-line
      .hero-eyebrow(data-aos="fade-up") Results & Impact
      h1.hero-title(data-aos="fade-up" data-aos-delay="80") Case Studies
      p.hero-sub(data-aos="fade-up" data-aos-delay="160") Real problems, technical solutions, and measurable outcomes.

  .content-wrap
    v-card.study-card.mb-10(v-for="study in studies" :key="study.title" data-aos="fade-up")
      v-img.study-banner(v-if="study.image && !failedImages[study.title]" :src="study.image" @error="failedImages[study.title] = true" height="240" cover)
      v-card-text
        .study-eyebrow {{ study.context }}
        h2.study-title {{ study.title }}

        v-divider.my-4

        .study-section.mb-6
          .study-label The Challenge
          p.study-text {{ study.challenge }}

        .study-section.mb-6
          .study-label The Solution
          ul.solution-list(v-if="Array.isArray(study.solution)")
            li.study-text(v-for="point in study.solution" :key="point") {{ point }}
          p.study-text(v-else) {{ study.solution }}

        .study-figures.mb-6(v-if="study.figures")
          img.study-figure(v-for="figure in study.figures" :key="figure.src" :src="figure.src" :alt="figure.alt" :width="figure.width" :height="figure.height" loading="lazy")

        .outcome-box
          .study-label The Outcome
          p.study-text {{ study.outcome }}

    .cross-cta(data-aos="fade-up")
      .cta-label Interested in working together?
      p.cta-body If you have a technical challenge that needs solving, from network infrastructure to smart contract security, custom tooling, or web development, get in touch.
      v-btn(color="primary" variant="elevated" href="mailto:skyler@skylerfly.com" size="large")
        i.fas.fa-envelope.mr-2
        span Get In Touch

</template>

<script>
export default {
  name: "caseStudies",
  data: () => ({
    // Drop matching files into public/images/case-studies/ and they appear
    // automatically; until then each card renders without a banner.
    failedImages: {},
    studies: [
      {
        context: "Music Venue · Nederland, CO",
        title: "Caribou Room — Full Network & Lighting Modernization",
        image: "/images/case-studies/caribou-room.jpg",
        challenge: "The Caribou Room had the bones of a solid infrastructure — building-wide ethernet wiring and a reliable CenturyLink fiber connection — but none of it was being used effectively. WiFi relied on two older, slow routers that couldn't cover the building adequately, the point-of-sale system ran on an aging router that had started glitching mid-service, and their Lutron Radio RA lighting hub was an early manufactured unit that shipped with insufficient RAM, leaving it permanently stuck and unable to take any later firmware updates. The venue had no way to prioritize bandwidth across different use cases.",
        solution: [
          "Designed and deployed a distributed WiFi network using existing ethernet runs, anchored by a high-powered core router to manage throughput across all access points",
          "Replaced the failing POS router with a reliable model, isolating that network for stability",
          "Identified a Lutron hardware limitation — early-manufactured hubs shipped with insufficient RAM and couldn't take later firmware updates — and worked with Lutron to secure a free upgrade to the latest Radio RA 3 platform",
          "Configured the new hub using Lutron's toolset, restoring app and device integrations and enabling the latest firmware",
          "Configured QoS rules and per-network bandwidth limits to protect the highest-priority systems",
        ],
        outcome: "Venue-wide WiFi coverage, a stable POS system that no longer dropped during service, and a fully modernized Radio RA 3 lighting system with restored app and device integrations — all leveraging infrastructure they already owned.",
      },
      {
        context: "Wireless ISP · Nederland, CO",
        title: "Nedernet — Network Automation, Monitoring & Channel Planning",
        image: "/images/case-studies/nedernet.jpg",
        challenge: "Nedernet is a small wireless ISP serving mountain communities in and around Nederland, Colorado using a network of nearly 500 Ubiquiti 5GHz WiFi links. As a licensed operator, they had the right to unlock the UNII reserved frequency bands on their devices — access to additional channels that significantly reduced interference in denser parts of the network. But the unlock process required rolling back each device's firmware to an older version exposing the unlock UI, performing the unlock, then re-flashing to the latest firmware: five to ten minutes per device across a fleet of hundreds, with no reliable way to verify unlock status beforehand. The team's visibility into device health was limited to old custom-built tools with only basic information, firmware updates were manual and disruptive, and the network's channel assignments had grown inconsistent — some out of compliance with FCC 5GHz specifications.",
        solution: [
          "Unlock Automation: Discovered the underlying unlock command line tool existed in every firmware version — not just older ones. Built a script that SSHes directly into a device and pushes the unlock key in seconds, with no firmware rollback required. Supported bulk operation across entire IP ranges and could audit devices to verify unlock status before any channel changes.",
          "AirControl Deployment: Installed and configured Ubiquiti's AirControl software, replacing limited custom-built tools with a real-time dashboard of every device on the network — service quality, signal levels, and device health — plus scheduled bulk firmware updates at 4 AM with minimal customer disruption.",
          "Channel Planning Tool: Built a custom React tool to visualize frequency band usage for any given area, showing which channels were in use, at what bandwidth, and how they overlapped — making interference-free planning concrete rather than guesswork.",
          "Network-Wide Replanning: Used the new unlock capability, network visibility, and visualization tool to re-plan channel assignments across the entire network, reducing interference in dense areas and fixing inconsistencies with FCC 5GHz channel specifications.",
        ],
        outcome: "Five-to-ten minute per-device unlock operations became seconds. Forty to eighty hours of potential manual work across a fleet of ~500 devices was eliminated. The team gained real-time visibility into network health they had never had before, firmware updates stopped being a customer-disrupting gamble, and the channel plan went from an ad-hoc patchwork to a clean, interference-reduced, FCC-compliant design.",
      },
      {
        context: "Ethereum Generative Art · TinyBoxes & ArtBlocks",
        title: "On-Chain Randomness Vulnerability & Solution",
        figures: [
          {
            src: "/images/case-studies/randomness-1-steering.svg",
            width: 720,
            height: 980,
            alt: "How the random value could be steered. The hash used the mint count, which you can read from the contract, the block number, which you know in advance, and the minter address, which you choose with CREATE2. So you can see the art before you mint it.",
          },
          {
            src: "/images/case-studies/randomness-2-minting.svg",
            width: 720,
            height: 1090,
            alt: "Minting from a chosen address. 1: find 12 salts off chain, one for each of the next blocks. 2: send them to your factory in one transaction. 3: the factory uses CREATE2 to put a minter contract at the chosen address. 4: the minter buys the token. 5: the token goes to your wallet and the minter deletes itself. If someone else mints first, it stops.",
          },
          {
            src: "/images/case-studies/randomness-3-omnipotent-artist.svg",
            width: 720,
            height: 1280,
            alt: "The Omnipotent Artist: a lit crystal ball shows Chromie Squiggle #1116 by Snowfro on Art Blocks, locked on block +7, with small dim balls for blocks +5, +6, +8 and +9. Three things lock it in: the block number, token ID #1116, and a minting address picked with CREATE2. 801 hues, one of only two according to Art Blocks. A made-up dream mint: a Hyper Pipe with a perfect spectrum.",
          },
        ],
        challenge: "Generative art projects like ArtBlocks relied on a random seed at mint time to produce each token's unique artwork. The randomness source combined the block number, token ID, and minting address. Unlike a block hash — which is only known once a block is confirmed — the block number is fully predictable well in advance. This meant anyone could pre-compute exactly what output they would get from any given mint with no time pressure whatsoever: the inputs were public, the formula was public, and the result was entirely deterministic. No specialized hardware or speed advantage required — just the math.",
        solution: "To demonstrate the severity, I built two tools. The first, Omnipotent Artist, let anyone visualize exactly what token they would mint in any upcoming block. The second used Ethereum's CREATE2 opcode to deploy a contract to a precisely calculated address, then use that contract to execute the mint — making the minting address a controllable input, allowing iteration through potential addresses until finding one that produced exactly the desired token. To prove the real-world stakes, I demonstrated the exploit against ArtBlocks' Chromie Squiggles on testnet, generating pieces of greater rarity than some that had sold for millions of dollars. Rather than use Chainlink VRF — which would introduce an oracle dependency and async callback — I built a fully on-chain solution using data points that change unpredictably block-to-block as a byproduct of organic user activity: token supplies of assets like DAI and USDC that are constantly minted and burned in unrelated transactions. By reading several of these intractable, ever-shifting values into the randomness calculation, the seed becomes impossible to predict in advance.",
        outcome: "I brought the vulnerability to ArtBlocks' attention along with proof-of-concept exploits demonstrating exactly how their first-generation contracts could be gamed. They adopted the improved randomness system into their later contract generations — ensuring the integrity of randomness for generative art projects across their entire platform.",
      },
      {
        context: "Ethereum Generative Art · Collaboration with Nate Alex",
        title: "TinyBoxes — On-Chain SVG Compression, Animation & User Configuration",
        image: "/images/case-studies/tinyboxes.jpg",
        challenge: "TinyBoxes started as a generative art concept by Nate Alex — a Solidity script that randomly shuffled layered boxes to produce unique compositions. The original implementation stored the entire SVG output directly on-chain as a blob for each token. The result was prohibitively expensive: minting a single piece cost between $1,000 and $2,000 in gas fees just to store the SVG. At that price, the project simply couldn't ship.",
        solution: "Looking at the SVG output, I noticed massive redundancy — the structure was always the same patterns of elements with only certain values changing. It was a templating problem, or a special-case compression problem. I rebuilt the system around an on-chain renderer: a Solidity contract that takes a token's stored options and random seed and generates the complete SVG on demand using free read functions. Solidity has essentially no useful string handling primitives, so I built custom string parsing tooling from scratch and created a library of functions for each templated SVG chunk — constructing rectangles, applying animations, assembling layers. With storage costs solved, I expanded what the system could do: user-configurable parameters let minters set the bounds and feel of their piece while the algorithm made precise choices within those constraints, a UI let users explore the generative space before committing, and animations were added to bring the shapes to life — all cheap to include once storage overhead was gone.",
        outcome: "Minting went from $1,000–$2,000 per token in storage gas to a total on-chain footprint of just 256 bits — a single Ethereum data block, the same storage cost as any standard NFT. The full SVG including animations renders on demand for free. What started as an unshippable project became a fully on-chain generative art system with user collaboration, dynamic output, and near-zero storage overhead.",
      },
    ],
  }),
};
</script>

<style lang="sass">
@use "@/assets/sass/hire.sass" as *

.case-studies
  --accent: #a855f7
  --accent-2: #7627D0

  .content-wrap
    max-width: 900px

  .study-card
    position: relative
    background: rgba(255,255,255,0.035) !important
    border: 1px solid rgba(255,255,255,0.08) !important
    border-radius: 16px !important
    overflow: hidden
    transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s
    &:hover
      border-color: color-mix(in srgb, var(--accent) 45%, transparent) !important
      transform: translateY(-3px)
      box-shadow: 0 14px 40px color-mix(in srgb, var(--accent) 20%, transparent) !important

  .study-figures
    display: flex
    flex-direction: column
    align-items: center
    gap: 16px

  .study-figure
    display: block
    width: 100%
    max-width: 520px
    height: auto

  .study-banner
    border-bottom: 1px solid rgba(255,255,255,0.08)

  .study-eyebrow
    font-family: 'Nixie One', sans-serif
    font-size: 0.8rem
    letter-spacing: 0.2em
    text-transform: uppercase
    color: var(--accent)
    margin-bottom: 8px

  h2.study-title
    font-family: 'Nixie One', sans-serif
    font-size: clamp(1.2rem, 3vw, 1.6rem)
    font-weight: 700
    color: white
    margin: 0 0 4px

  .study-label
    font-family: 'Nixie One', sans-serif
    font-size: 0.75rem
    letter-spacing: 0.18em
    text-transform: uppercase
    color: var(--accent)
    margin-bottom: 10px

  .study-text
    font-family: 'Raleway', sans-serif
    font-size: 0.95rem
    line-height: 1.85
    opacity: 0.85
    margin: 0

  .solution-list
    padding-left: 1.2em
    margin: 0
    li.study-text
      margin-bottom: 10px
      &:last-child
        margin-bottom: 0

  .outcome-box
    background: color-mix(in srgb, var(--accent-2) 14%, transparent)
    border: 1px solid color-mix(in srgb, var(--accent-2) 32%, transparent)
    border-radius: 10px
    padding: 16px 20px
</style>
