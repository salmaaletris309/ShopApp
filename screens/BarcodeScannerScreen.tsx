import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native'
import { CameraView, Camera } from 'expo-camera'
import { supabase } from '../lib/supabase'

type Product = {
  id: string
  name: string
  price: number
  category: string
  image_url: string
  description: string
  barcode: string
}

type Props = {
  onBack: () => void
}

export default function BarcodeScannerScreen({ onBack }: Props) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)
  const [scanned, setScanned] = useState(false)
  const [loading, setLoading] = useState(false)
  const [product, setProduct] = useState<Product | null>(null)

  useEffect(() => {
    // From expo-camera docs: Camera.requestCameraPermissionsAsync()
    async function requestPermission() {
      const { status } = await Camera.requestCameraPermissionsAsync()
      setHasPermission(status === 'granted')
    }
    requestPermission()
  }, [])

  // From expo-camera docs: onBarcodeScanned gives { type, data }
  async function handleBarCodeScanned({ data }: { type: string; data: string }) {
    setScanned(true)
    setLoading(true)

    // Search products table for matching barcode
    // From Supabase docs: .eq() filters by column value, .single() returns one row
    const { data: foundProduct, error } = await supabase
      .from('products')
      .select('*')
      .eq('barcode', data)
      .single()

    if (error || !foundProduct) {
      Alert.alert(
        'Not found',
        `No product found for barcode: ${data}`,
        [{ text: 'Scan Again', onPress: () => setScanned(false) }]
      )
      setLoading(false)
      return
    }

    setProduct(foundProduct)
    setLoading(false)
  }

  // Permission not yet determined
  if (hasPermission === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.message}>Requesting camera permission...</Text>
      </View>
    )
  }

  // Permission denied
  if (hasPermission === false) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>No access to camera.</Text>
        <TouchableOpacity style={styles.button} onPress={onBack}>
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    )
  }

  // Product found — show details
  if (product) {
    return (
      <View style={styles.container}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Product Found</Text>

        <Image
          source={{ uri: product.image_url }}
          style={styles.productImage}
          resizeMode="cover"
        />

        <View style={styles.productInfo}>
          <Text style={styles.productName}>{product.name}</Text>
          <Text style={styles.productCategory}>{product.category}</Text>
          <Text style={styles.productDescription}>{product.description}</Text>
          <Text style={styles.productPrice}>EGP {product.price}</Text>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            setProduct(null)
            setScanned(false)
          }}
        >
          <Text style={styles.buttonText}>Scan Another</Text>
        </TouchableOpacity>
      </View>
    )
  }

  // Scanner view
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Scan Barcode</Text>
      <Text style={styles.subtitle}>Point camera at a product barcode</Text>

      {/* From expo-camera docs: CameraView with barcode scanning */}
      <CameraView
        style={styles.scanner}
        barcodeScannerSettings={{
          barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39', 'upc_a', 'upc_e'],
        }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      />

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Looking up product...</Text>
        </View>
      )}

      {scanned && !loading && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => setScanned(false)}
        >
          <Text style={styles.buttonText}>Tap to Scan Again</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  backButton: { marginTop: 40, marginBottom: 16 },
  backText: { fontSize: 16, color: '#2089dc' },
  title: { fontSize: 24, fontWeight: '700', color: '#1a1a1a', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 20 },
  scanner: {
    width: '100%',
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  loadingText: { color: '#fff', marginTop: 12, fontSize: 16 },
  message: { fontSize: 16, color: '#666', marginTop: 12, textAlign: 'center' },
  productImage: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    marginBottom: 16,
  },
  productInfo: { marginBottom: 24 },
  productName: { fontSize: 22, fontWeight: '700', color: '#1a1a1a', marginBottom: 4 },
  productCategory: { fontSize: 14, color: '#2089dc', marginBottom: 8 },
  productDescription: { fontSize: 14, color: '#666', marginBottom: 12 },
  productPrice: { fontSize: 20, fontWeight: '700', color: '#1a1a1a' },
  button: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
})