import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from '../lib/supabase'

export default function AddProductScreen({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [imageUri, setImageUri] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Pick image from gallery
  // Following expo-image-picker docs: requestMediaLibraryPermissionsAsync + launchImageLibraryAsync
  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photo library.')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    })

    if (!result.canceled) {
      setImageUri(result.assets[0].uri)
    }
  }

  // Take photo with camera
  // Following expo-image-picker docs: requestCameraPermissionsAsync + launchCameraAsync
  async function pickFromCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your camera.')
      return
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    })

    if (!result.canceled) {
      setImageUri(result.assets[0].uri)
    }
  }

  // Upload image to Supabase Storage and save product to DB
  // Following Supabase Storage docs: storage.from().upload()
  async function handleSubmit() {
    if (!name || !price || !category || !description || !imageUri) {
      Alert.alert('Missing fields', 'Please fill in all fields and select an image.')
      return
    }

    setLoading(true)

    try {
      // Step 1: create file path
      const fileName = `${Date.now()}.jpg`
      const filePath = `public/${fileName}`

      // Step 2: convert image URI to ArrayBuffer (iOS compatible)
      const response = await fetch(imageUri)
      const arrayBuffer = await response.arrayBuffer()

      // Step 3: upload to Supabase Storage
      // From Supabase docs: supabase.storage.from('bucket').upload(path, file)
      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, arrayBuffer, {
          contentType: 'image/jpeg',
          upsert: true,
        })

      if (uploadError) {
        Alert.alert('Upload failed', uploadError.message)
        setLoading(false)
        return
      }

      // Step 4: get the public URL of the uploaded image
      // From Supabase docs: supabase.storage.from('bucket').getPublicUrl(path)
      const { data: urlData } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath)

      const imageUrl = urlData.publicUrl

      // Step 5: save product to the database
      // From Supabase docs: supabase.from('table').insert()
      const { error: insertError } = await supabase
        .from('products')
        .insert({
          name,
          price: parseFloat(price),
          category,
          description,
          image_url: imageUrl,
        })

      if (insertError) {
        Alert.alert('Save failed', insertError.message)
        setLoading(false)
        return
      }

      Alert.alert('Success', 'Product added successfully!')
      onBack()
    } catch (error) {
      Alert.alert('Error', String(error))
    }

    setLoading(false)
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Add Product</Text>

      {/* Image preview */}
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="cover" />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>No image selected</Text>
        </View>
      )}

      {/* Image picker buttons */}
      <View style={styles.imageButtons}>
        <TouchableOpacity style={styles.imageButton} onPress={pickFromGallery}>
          <Text style={styles.imageButtonText}>📷 Gallery</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.imageButton} onPress={pickFromCamera}>
          <Text style={styles.imageButtonText}>📸 Camera</Text>
        </TouchableOpacity>
      </View>

      {/* Product details inputs */}
      <Text style={styles.label}>Product Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="e.g. Running Shoes"
      />

      <Text style={styles.label}>Price (EGP)</Text>
      <TextInput
        style={styles.input}
        value={price}
        onChangeText={setPrice}
        placeholder="e.g. 299"
        keyboardType="numeric"
      />

      <Text style={styles.label}>Category</Text>
      <TextInput
        style={styles.input}
        value={category}
        onChangeText={setCategory}
        placeholder="e.g. Shoes"
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={description}
        onChangeText={setDescription}
        placeholder="Describe the product..."
        multiline
        numberOfLines={4}
      />

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Add Product</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 24, paddingBottom: 48 },
  backButton: { marginBottom: 16, marginTop: 40 },
  backText: { fontSize: 16, color: '#2089dc' },
  title: { fontSize: 26, fontWeight: '700', color: '#1a1a1a', marginBottom: 20 },
  preview: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    marginBottom: 12,
  },
  placeholder: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderStyle: 'dashed',
  },
  placeholderText: { color: '#999', fontSize: 14 },
  imageButtons: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  imageButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  imageButtonText: { fontSize: 14, fontWeight: '600', color: '#1a1a1a' },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 16,
    backgroundColor: '#fafafa',
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  button: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})