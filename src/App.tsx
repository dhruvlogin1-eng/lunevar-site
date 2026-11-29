import { useSmoothScroll } from './lib/smoothScroll'
import { Hero } from './sections/Hero'
import { FlavourWorlds } from './sections/FlavourWorlds'
import { Ingredients } from './sections/Ingredients'
import { Pour } from './sections/Pour'
import { Shop } from './sections/Shop'
import { Footer } from './sections/Footer'

export function App() {
  useSmoothScroll()

  return (
    <>
      <main>
        <Hero />
        <FlavourWorlds />
        <Ingredients />
        <Pour />
        <Shop />
      </main>
      <Footer />
    </>
  )
}
