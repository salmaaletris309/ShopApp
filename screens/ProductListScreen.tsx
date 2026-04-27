import React, { useState, useEffect } from 'react'
import { useCartStore } from '../store/cartStore'
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
} from 'react-native'
import { supabase } from '../lib/supabase'

const { width } = Dimensions.get('window')
const CARD_WIDTH = (width - 48) / 2

type Product = {
  id: string
  name: string
  price: number
  category: string
  image_url: string
  description: string
}

const BANNER_IMAGE = 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800'

export default function ProductListScreen({ refresh }: { refresh?: number }) {  const [products, setProducts] = useState<Product[]>([])
  const [filtered, setFiltered] = useState<Product[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [loading, setLoading] = useState(true)
  const { addItem } = useCartStore()

  useEffect(() => {
    fetchProducts()
  }, [refresh])

  async function fetchProducts() {
    setLoading(true)
    const { data, error } = await supabase
      .from('products')
      .select('*')

    if (error) {
      console.error('Error fetching products:', error.message)
      setLoading(false)
      return
    }

    if (data) {
      setProducts(data)
      setFiltered(data)
      const uniqueCategories = ['All', ...new Set(data.map((p: Product) => p.category))]
      setCategories(uniqueCategories)
    }
    setLoading(false)
  }

  function handleCategoryFilter(category: string) {
    setSelectedCategory(category)
    if (category === 'All') {
      setFiltered(products)
    } else {
      setFiltered(products.filter((p) => p.category === category))
    }
  }

  function renderProduct({ item, index }: { item: Product; index: number }) {
  const isLeftCard = index % 2 === 0
  return (
    <View style={[styles.card, isLeftCard ? { marginRight: 8 } : { marginLeft: 8 }]}>
      <Image
        source={{ uri: item.image_url }}
        style={styles.cardImage}
        resizeMode="cover"
      />
      <View style={styles.cardInfo}>
        <Text style={styles.cardCategory}>{item.category}</Text>
        <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.cardPrice}>EGP {item.price}</Text>
        <TouchableOpacity
          style={styles.addToCartButton}
          onPress={() => addItem({
            id: item.id,
            name: item.name,
            price: item.price,
            image_url: item.image_url,
          })}
        >
          <Text style={styles.addToCartText}>+ Add to Cart</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

  const ListHeader = () => (
    <View>
      {/* Hero Banner */}
      <View style={styles.banner}>
        <Image
          source={{ uri: BANNER_IMAGE }}
          style={styles.bannerImage}
          resizeMode="cover"
        />
        <View style={styles.bannerOverlay}>
          <Text style={styles.bannerTag}>NEW ARRIVALS</Text>
          <Text style={styles.bannerTitle}>Shop the{'\n'}Latest Trends</Text>
          <TouchableOpacity style={styles.bannerButton}>
            <Text style={styles.bannerButtonText}>Shop Now →</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Category Filter */}
      <Text style={styles.sectionTitle}>Categories</Text>
      <FlatList
        data={categories}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item}
        style={styles.categoryList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.categoryButton,
              selectedCategory === item && styles.categoryButtonActive,
            ]}
            onPress={() => handleCategoryFilter(item)}
          >
            <Text
              style={[
                styles.categoryText,
                selectedCategory === item && styles.categoryTextActive,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        )}
      />

      <Text style={styles.sectionTitle}>All Products</Text>
    </View>
  )

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1a1a1a" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderProduct}
        numColumns={2}
        columnWrapperStyle={styles.row}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <Text style={styles.empty}>No products found.</Text>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Banner
  banner: { width: '100%', height: 260, marginBottom: 20 },
  bannerImage: { width: '100%', height: '100%' },
  bannerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  bannerTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 2,
    marginBottom: 6,
  },
  bannerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 12,
    lineHeight: 32,
  },
  bannerButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  bannerButtonText: { fontSize: 13, fontWeight: '700', color: '#1a1a1a' },

  // Section title
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 12,
    paddingHorizontal: 16,
  },

  // Categories
  categoryList: { marginBottom: 20, flexGrow: 0, paddingHorizontal: 16 },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 8,
  },
  categoryButtonActive: {
    backgroundColor: '#1a1a1a',
    borderColor: '#1a1a1a',
  },
  categoryText: { fontSize: 13, color: '#444' },
  categoryTextActive: { color: '#fff', fontWeight: '600' },

  // Product grid
  list: { paddingBottom: 24 },
  row: { paddingHorizontal: 16, marginBottom: 16 },
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  addToCartButton: {
  backgroundColor: '#1a1a1a',
  borderRadius: 6,
  padding: 8,
  alignItems: 'center',
  marginTop: 8,
},
addToCartText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cardImage: { width: '100%', height: 160 },
  cardInfo: { padding: 10 },
  cardCategory: { fontSize: 11, color: '#2089dc', fontWeight: '600', marginBottom: 2 },
  cardName: { fontSize: 14, fontWeight: '700', color: '#1a1a1a', marginBottom: 4 },
  cardPrice: { fontSize: 14, fontWeight: '700', color: '#1a1a1a' },

  empty: { textAlign: 'center', color: '#999', marginTop: 40 },
})