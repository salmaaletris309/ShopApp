import React, { useState, useEffect } from 'react'
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native'
import { supabase } from '../lib/supabase'
import ProductListScreen from './ProductListScreen'
import AddProductScreen from './AddProductScreen'
import BarcodeScannerScreen from './BarcodeScannerScreen'
import CartScreen from './CartScreen'
import { useCartStore } from '../store/cartStore'

export default function HomeScreen() {
  const [screen, setScreen] = useState<'home' | 'add' | 'scan' | 'cart'>('home')
  const [refresh, setRefresh] = useState(0)
  const [role, setRole] = useState<string | null>(null)
  const { items } = useCartStore()

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0)

  useEffect(() => {
    fetchRole()
  }, [])

  async function fetchRole() {
    // Get the current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // Fetch their role from the profiles table
    // From Supabase docs: .eq() to filter by id, .single() to get one row
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!error && data) {
      setRole(data.role)
    }
  }

  if (screen === 'add') {
    return (
      <AddProductScreen
        onBack={() => {
          setScreen('home')
          setRefresh(prev => prev + 1)
        }}
      />
    )
  }

  if (screen === 'scan') {
    return <BarcodeScannerScreen onBack={() => setScreen('home')} />
  }

  if (screen === 'cart') {
    return <CartScreen onBack={() => setScreen('home')} />
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerButtons}>
          <TouchableOpacity onPress={() => setScreen('scan')}>
            <Text style={styles.headerButton}>📷 Scan</Text>
          </TouchableOpacity>
          {/* Only show Add button if user is admin */}
          {role === 'admin' && (
            <TouchableOpacity onPress={() => setScreen('add')}>
              <Text style={styles.headerButton}>+ Add</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity onPress={() => setScreen('cart')}>
            <Text style={styles.headerButton}>
              🛒 Cart {cartCount > 0 ? `(${cartCount})` : ''}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => supabase.auth.signOut()}>
            <Text style={styles.signOut}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
      <ProductListScreen refresh={refresh} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 8,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerButtons: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  headerButton: { color: '#1a1a1a', fontWeight: '700', fontSize: 14 },
  signOut: { color: '#e53935', fontWeight: '600', fontSize: 14 },
})