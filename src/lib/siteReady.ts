/** Resolves when the loader has finished and handed over to the hero. */
let resolve: () => void = () => {}
export const siteReady = new Promise<void>((r) => {
  resolve = r
})
export const markSiteReady = () => resolve()
