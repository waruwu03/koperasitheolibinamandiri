import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Tabs } from 'expo-router';
import { useAppStore } from '../store/useStore';
import axios from 'axios';
import { LogOut, Home, Send, Wallet, Download, WifiOff } from 'lucide-react-native';
import * as Network from 'expo-network';
import * as Notifications from 'expo-notifications';
import { useOfflineStore } from '../store/offlineStore';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const API_URL = 'http://localhost:3000';

export default function RootLayout() {
  const { user, setUser } = useAppStore();
  const { queue, removeTransaction } = useOfflineStore();
  const [username, setUsername] = useState('budi');
  const [isOffline, setIsOffline] = useState(false);

  // Setup Network Listener & Auto Sync
  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    
    const checkNetworkAndSync = async () => {
      try {
        const state = await Network.getNetworkStateAsync();
        setIsOffline(!state.isConnected);
        
        if (state.isConnected && queue.length > 0) {
          // Attempt to sync offline queue
          for (const tx of queue) {
            try {
              const payload = {
                type: tx.type,
                customerId: tx.customerId,
                amount: tx.amount,
                latitude: tx.latitude,
                longitude: tx.longitude
              };
              await axios.post(`${API_URL}/api/transactions`, payload);
              removeTransaction(tx.id);
              
              // Local notification for successful sync
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: "Sinkronisasi Berhasil",
                  body: `Data ${tx.type} Rp ${tx.amount} telah dikirim ke server.`,
                },
                trigger: null,
              });
            } catch (err) {
              console.log('Sync failed for tx', tx.id);
            }
          }
        }
      } catch (err) {
        console.log('Network check failed', err);
      }
    };

    interval = setInterval(checkNetworkAndSync, 10000); // Check every 10s
    checkNetworkAndSync();

    return () => clearInterval(interval);
  }, [queue]);

  const handleLogin = async () => {
    try {
      const response = await axios.post(`${API_URL}/api/auth/login`, {
        username,
        password: username
      });
      if (response.data.success) {
        setUser(response.data.user, response.data.accessToken);
        
        // Setup axios default header
        axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.accessToken}`;
      } else {
        Alert.alert('Gagal', 'Username atau password salah.');
      }
    } catch (e) {
      Alert.alert('Koneksi Gagal', 'Tidak dapat terhubung ke server. Pastikan server menyala.');
    }
  };

  // On mount, if user exists and has token, set it
  React.useEffect(() => {
    const state = useAppStore.getState();
    if (state.token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${state.token}`;
    }
  }, []);

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Koperasi Mobile</Text>
        <Text style={styles.subtitle}>Portal Petugas Lapangan</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Username (contoh: budi)"
          placeholderTextColor="#64748b"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        
        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Masuk Kerja</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      {isOffline && (
        <View style={{ backgroundColor: '#ef4444', padding: 8, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' }}>
          <WifiOff size={16} color="#fff" style={{ marginRight: 8 }} />
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>Offline Mode - Data akan disinkronisasi saat online ({queue.length} antrian)</Text>
        </View>
      )}
      <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#020617' },
        headerTintColor: '#ffffff',
        tabBarStyle: { backgroundColor: '#020617', borderTopColor: '#1e293b' },
        tabBarActiveTintColor: '#10b981',
        tabBarInactiveTintColor: '#64748b',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <Home size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="storting"
        options={{
          title: 'Storting',
          tabBarIcon: ({ color }) => <Download size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="dropan"
        options={{
          title: 'Dropan',
          tabBarIcon: ({ color }) => <Send size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="kas"
        options={{
          title: 'Kas & Tabungan',
          tabBarIcon: ({ color }) => <Wallet size={24} color={color} />,
        }}
      />
    </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#10b981',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 32,
  },
  input: {
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    color: '#ffffff',
    marginBottom: 16,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#10b981',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#020617',
    fontWeight: 'bold',
    fontSize: 16,
  }
});
