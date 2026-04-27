import React, { useState, useEffect } from 'react'
import { View, ActivityIndicator } from 'react-native'
import { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import LoginScreen from './screens/LoginScreen'
import OTPScreen from './screens/OTPScreen'
import HomeScreen from './screens/HomeScreen'
import ForgotPasswordScreen from './screens/ForgotPasswordScreen'
import ResetPasswordScreen from './screens/ResetPasswordScreen'

type Screen = 'login' | 'otp' | 'forgot' | 'reset'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentScreen, setCurrentScreen] = useState<Screen>('login')
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        if (!session) {
          setCurrentScreen('login')
          setPendingEmail(null)
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    )
  }

  if (session) return <HomeScreen />

  if (currentScreen === 'otp' && pendingEmail) {
    return (
      <OTPScreen
        email={pendingEmail}
        onBack={() => {
          setPendingEmail(null)
          setCurrentScreen('login')
        }}
      />
    )
  }

  if (currentScreen === 'forgot') {
    return (
      <ForgotPasswordScreen
        onOtpSent={(email) => {
          setPendingEmail(email)
          setCurrentScreen('reset')
        }}
        onBack={() => setCurrentScreen('login')}
      />
    )
  }

  if (currentScreen === 'reset' && pendingEmail) {
    return (
      <ResetPasswordScreen
        email={pendingEmail}
        onBack={() => setCurrentScreen('forgot')}
      />
    )
  }

  return (
    <LoginScreen
      onSignUp={(email) => {
        setPendingEmail(email)
        setCurrentScreen('otp')
      }}
      onForgotPassword={() => setCurrentScreen('forgot')}
    />
  )
}