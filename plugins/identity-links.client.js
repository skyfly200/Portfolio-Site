// Netlify Identity emails link to the home page. Send those links to /timeline.
export default defineNuxtPlugin(() => {
  const { hash, pathname } = window.location
  if (pathname !== '/timeline' && /^#(invite|recovery|confirmation|email_change)_token=/.test(hash)) {
    window.location.replace('/timeline' + hash)
  }
})
