import { useSmoothScroll } from './lib/smoothScroll'
import { Hero } from './sections/Hero'
import { FlavourWorlds } from './sections/FlavourWorlds'
import { Ingredients } from './sections/Ingredients'
import { Pour } from './sections/Pour'
import { Shop } from './sections/Shop'
import { Footer } from './sections/Footer'
import { Loader } from './sections/Loader'
import { DemoMode, demoParams } from './demo/DemoMode'

const demo = demoParams()
import { CartProvider } from './shop/CartContext'
import { CartButton } from './shop/CartButton'
import { CartDrawer } from './shop/CartDrawer'

export function App() {
  useSmoothScroll()

  return (
    <CartProvider>
      <CartButton />
      <main>
        <Hero />
        <FlavourWorlds />
        <Ingredients />
        <Pour />
        <Shop />
      </main>
      <Footer />
      <CartDrawer />
      <Loader />
      {demo.on && <DemoMode short={demo.short} />}
    </CartProvider>
  )
}
