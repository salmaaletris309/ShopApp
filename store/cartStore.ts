import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

type CartItem = {
  id: string
  name: string
  price: number
  image_url: string
  quantity: number
}

type CartState = {
  items: CartItem[]
  addItem: (product: Omit<CartItem, 'quantity'>) => void
  removeItem: (id: string) => void
  increaseQuantity: (id: string) => void
  decreaseQuantity: (id: string) => void
  clearCart: () => void
}

// From Zustand docs: create() with persist middleware
// persist saves the store to AsyncStorage so cart survives app restarts
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      // Add item to cart — if already exists, increase quantity
      addItem: (product) => {
        const existing = get().items.find((item) => item.id === product.id)
        if (existing) {
          set({
            items: get().items.map((item) =>
              item.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            ),
          })
        } else {
          set({ items: [...get().items, { ...product, quantity: 1 }] })
        }
      },

      // Remove item from cart completely
      removeItem: (id) => {
        set({ items: get().items.filter((item) => item.id !== id) })
      },

      // Increase quantity by 1
      increaseQuantity: (id) => {
        set({
          items: get().items.map((item) =>
            item.id === id ? { ...item, quantity: item.quantity + 1 } : item
          ),
        })
      },

      // Decrease quantity by 1 — remove if quantity reaches 0
      decreaseQuantity: (id) => {
        const item = get().items.find((item) => item.id === id)
        if (item && item.quantity === 1) {
          set({ items: get().items.filter((i) => i.id !== id) })
        } else {
          set({
            items: get().items.map((item) =>
              item.id === id ? { ...item, quantity: item.quantity - 1 } : item
            ),
          })
        }
      },

      // Clear all items from cart
      clearCart: () => set({ items: [] }),
    }),
    {
      // From Zustand persist docs: name is the AsyncStorage key
      name: 'cart-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)