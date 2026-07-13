import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useAppStore } from '../store/useStore';
import { LogOut, Wifi, WifiOff, RefreshCw } from 'lucide-react-native';

const API_URL = 'http://localhost:3000';

export default function Dashboard() {
  const { user, logout, isOnline, setOnlineStatus, offlineQueue, syncQueue } = useAppStore();

  const handleSync = async () => {
    if (!isOnline) {
      Alert.alert('Offline', 'Anda harus online untuk melakukan sinkronisasi.');
      return;
    }
    try {
      await syncQueue(API_URL);
      Alert.alert('Sukses', 'Semua antrean offline berhasil disinkronkan!');
    } catch (e) {
      Alert.alert('Gagal', 'Terjadi kesalahan saat menyinkronkan data.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>Halo, {user?.name}</Text>
          <Text style={styles.subtitle}>Wilayah: {user?.routes.join(', ') || 'Semua Rute'}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <LogOut size={20} color="#f43f5e" />
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Status Sinyal / Jaringan</Text>
          {isOnline ? <Wifi size={24} color="#10b981" /> : <WifiOff size={24} color="#f59e0b" />}
        </View>
        
        <Text style={[styles.statusText, { color: isOnline ? '#10b981' : '#f59e0b' }]}>
          {isOnline ? 'Terhubung (Sinkronisasi Otomatis)' : 'Terputus (Mode Offline Aktif)'}
        </Text>
        
        <TouchableOpacity 
          style={[styles.toggleBtn, { backgroundColor: isOnline ? '#334155' : '#10b981' }]}
          onPress={() => setOnlineStatus(!isOnline)}
        >
          <Text style={styles.buttonText}>{isOnline ? 'Simulasikan Hilang Sinyal' : 'Simulasikan Sinyal Pulih'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Antrean Offline SQLite</Text>
        <View style={styles.queueContainer}>
          <Text style={styles.queueCount}>{offlineQueue.length}</Text>
          <Text style={styles.queueLabel}>Transaksi tertunda</Text>
        </View>
        
        {offlineQueue.length > 0 && (
          <TouchableOpacity style={styles.syncBtn} onPress={handleSync}>
            <RefreshCw size={18} color="#020617" style={{ marginRight: 8 }} />
            <Text style={styles.buttonTextBlack}>Sinkronkan Sekarang</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#020617',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  welcome: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  logoutBtn: {
    padding: 8,
    backgroundColor: '#0f172a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b'
  },
  card: {
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#f8fafc',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
  },
  toggleBtn: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  buttonTextBlack: {
    color: '#020617',
    fontWeight: 'bold',
  },
  queueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 8,
    marginBottom: 16,
  },
  queueCount: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#38bdf8',
    marginRight: 12,
  },
  queueLabel: {
    fontSize: 14,
    color: '#94a3b8',
  },
  syncBtn: {
    backgroundColor: '#38bdf8',
    padding: 14,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  }
});
