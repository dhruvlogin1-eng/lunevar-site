import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DELIVERY, FREE_DELIVERY_FROM, lineInfo, type LineId } from './products'

/*
 * Cart and demo orders live ONLY in this browser's localStorage. Nothing is
 * sent anywhere. Storage can be unavailable (private mode, blocked), so every
 * access is guarded and the shop still works in memory.
 */
const CART_KEY = 'lunevar-cart-v1'
const ORDERS_KEY = 'lunevar-orders-v1'

export type Cart = Partial<Record<LineId, number>>

export interface Order {
  code: string
  name: string
  lines: Array<{ id: LineId; qty: number }>
  total: number
  placedAt: string
}

type View = 'cart' | 'checkout' | 'confirmation'

interface CartValue {
  cart: Cart
  count: number
  subtotal: number
  delivery: number
  total: number
  add: (id: LineId, qty: number) => void
  setQty: (id: LineId, qty: number) => void
  remove: (id: LineId) => void
  open: boolean
  view: View
  openCart: (view?: View) => void
  closeCart: () => void
  setView: (view: View) => void
  lastOrder: Order | null
  placeOrder: (name: string) => Order
}

const CartContext = createContext<CartValue | null>(null)

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable: keep working in memory */
  }
}

/** e.g. LNV-4K7Q (no 0/O/1/I to avoid misreading). */
function orderCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  return `LNV-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`
}

const MAX_QTY = 99

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>(() => read<Cart>(CART_KEY, {}))
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<View>('cart')
  const [lastOrder, setLastOrder] = useState<Order | null>(null)

  useEffect(() => write(CART_KEY, cart), [cart])

  const setQty = useCallback((id: LineId, qty: number) => {
    setCart((c) => {
      const next = { ...c }
      const q = Math.max(0, Math.min(MAX_QTY, Math.round(qty)))
      if (q === 0) delete next[id]
      else next[id] = q
      return next
    })
  }, [])

  const add = useCallback((id: LineId, qty: number) => {
    setCart((c) => ({ ...c, [id]: Math.min(MAX_QTY, (c[id] ?? 0) + qty) }))
  }, [])

  const remove = useCallback((id: LineId) => setQty(id, 0), [setQty])

  const placeOrder = useCallback(
    (name: string) => {
      const lines = (Object.entries(cart) as Array<[LineId, number]>).map(([id, qty]) => ({ id, qty }))
      const sub = lines.reduce((s, l) => s + lineInfo(l.id).unit * l.qty, 0)
      const order: Order = {
        code: orderCode(),
        name,
        lines,
        total: sub + (sub >= FREE_DELIVERY_FROM || sub === 0 ? 0 : DELIVERY),
        placedAt: new Date().toISOString(),
      }
      write(ORDERS_KEY, [order, ...read<Order[]>(ORDERS_KEY, [])].slice(0, 20))
      setLastOrder(order)
      setCart({})
      setView('confirmation')
      return order
    },
    [cart],
  )

  const value = useMemo<CartValue>(() => {
    const entries = Object.entries(cart) as Array<[LineId, number]>
    const count = entries.reduce((n, [, q]) => n + q, 0)
    const subtotal = entries.reduce((s, [id, q]) => s + lineInfo(id).unit * q, 0)
    const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY
    return {
      cart,
      count,
      subtotal,
      delivery,
      total: subtotal + delivery,
      add,
      setQty,
      remove,
      open,
      view,
      openCart: (v: View = 'cart') => {
        setView(v)
        setOpen(true)
      },
      closeCart: () => {
        setOpen(false)
        if (view === 'confirmation') setView('cart')
      },
      setView,
      lastOrder,
      placeOrder,
    }
  }, [cart, add, setQty, remove, open, view, lastOrder, placeOrder])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
