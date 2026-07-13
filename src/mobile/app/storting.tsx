import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useAppStore } from '../store/useStore';
import { useOfflineStore } from '../store/offlineStore';
import axios from 'axios';
import { Download, MapPin, Camera, Image as ImageIcon } from 'lucide-react-native';
import * as Location from 'expo-location';
import * as Network from 'expo-network';

const API_URL = 'http://localhost:3000';

export default function StortingScreen() {
  const { user } = useAppStore();
  const { addTransaction } = useOfflineStore();
  const [customerId, setCustomerId] = useState('');
  const [amount, setAmount] = useState('');
  const [metode, setMetode] = useState<'Tunai' | 'Transfer'>('Tunai');
  const [notes, setNotes] = useState('');
  const [photoEvidenceUrl, setPhotoEvidenceUrl] = useState<string | null>(null);
  
  // Mock GPS Location
  const [gps, setGps] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Ditolak', 'Izin akses lokasi diperlukan untuk absensi petugas.');
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setGps({ 
        lat: location.coords.latitude, 
        lng: location.coords.longitude 
      });
    })();
  }, []);

  const handleSaveStorting = async () => {
    if (!customerId || !amount) {
      Alert.alert('Error', 'ID Nasabah dan Nominal wajib diisi.');
      return;
    }

    const payload = {
      id: `local-${Date.now()}`,
      customerId,
      karyawanId: user?.id || '',
      tipe: 'storting' as const,
      jumlah: Number(amount),
      metode,
      tanggal: new Date().toISOString().split('T')[0],
      gpsLatitude: gps?.lat,
      gpsLongitude: gps?.lng,
      photoEvidenceUrl,
      notes
    };

    const network = await Network.getNetworkStateAsync();

    if (!network.isConnected) {
      addTransaction({ type: 'STORTING', customerId, amount: Number(amount), latitude: gps?.lat, longitude: gps?.lng });
      Alert.alert('Disimpan Lokal', 'Karena koneksi terputus, transaksi disimpan di memori HP (Offline-First).');
      resetForm();
      return;
    }

    try {
      const { id, ...apiPayload } = payload;
      const response = await axios.post(`${API_URL}/api/transactions`, apiPayload);
      if (response.data.success) {
        Alert.alert('Berhasil', 'Angsuran berhasil disinkronisasi. Saldo nasabah dan kas berkurang otomatis.');
        resetForm();
      } else {
        Alert.alert('Gagal', response.data.message || 'Gagal menyimpan.');
      }
    } catch (e) {
      Alert.alert('Server Error', 'Disimpan ke antrean lokal karena server tidak merespons.');
      addTransaction({ type: 'STORTING', customerId, amount: Number(amount), latitude: gps?.lat, longitude: gps?.lng });
      resetForm();
    }
  };

  const resetForm = () => {
    setCustomerId('');
    setAmount('');
    setNotes('');
    setPhotoEvidenceUrl(null);
  };

  const simulateUpload = (type: 'photo' | 'transfer') => {
    setPhotoEvidenceUrl(`https://dummyimage.com/600x400/0f172a/10b981&text=${type}`);
    Alert.alert('Upload Berhasil', 'Foto berhasil disematkan.');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Download size={28} color="#10b981" />
        <Text style={styles.title}>Input Angsuran</Text>
      </View>
      <Text style={styles.subtitle}>Catat angsuran / storting dari lapangan</Text>

      <View style={styles.card}>
        
        {/* GPS Indicator */}
        <View style={styles.gpsContainer}>
          <MapPin size={14} color="#38bdf8" />
          <Text style={styles.gpsText}>
            {gps ? `Lokasi Aktif: ${gps.lat}, ${gps.lng}` : 'Mencari lokasi GPS...'}
          </Text>
        </View>

        <Text style={styles.label}>Cari Nasabah (ID / Nama)</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: NSB-123 atau Budi"
          placeholderTextColor="#475569"
          value={customerId}
          onChangeText={setCustomerId}
        />

        <Text style={styles.label}>Nominal Angsuran (Rp)</Text>
        <TextInput
          style={styles.input}
          placeholder="Misal: 50000"
          placeholderTextColor="#475569"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />

        <Text style={styles.label}>Metode Pembayaran</Text>
        <View style={styles.row}>
          <TouchableOpacity 
            style={[styles.radioBtn, metode === 'Tunai' && styles.radioBtnActive]}
            onPress={() => setMetode('Tunai')}
          >
            <Text style={[styles.radioText, metode === 'Tunai' && styles.radioTextActive]}>Tunai</Text>
          </TouchableOpacity>
          <View style={{ width: 12 }} />
          <TouchableOpacity 
            style={[styles.radioBtn, metode === 'Transfer' && styles.radioBtnActive]}
            onPress={() => setMetode('Transfer')}
          >
            <Text style={[styles.radioText, metode === 'Transfer' && styles.radioTextActive]}>Transfer</Text>
          </TouchableOpacity>
        </View>

        {/* Upload Buttons */}
        <View style={styles.uploadRow}>
          <TouchableOpacity style={styles.uploadBtn} onPress={() => simulateUpload('photo')}>
            <Camera size={20} color="#94a3b8" />
            <Text style={styles.uploadText}>Ambil Foto</Text>
          </TouchableOpacity>
          <View style={{ width: 12 }} />
          <TouchableOpacity style={styles.uploadBtn} onPress={() => simulateUpload('transfer')}>
            <ImageIcon size={20} color="#94a3b8" />
            <Text style={styles.uploadText}>Bukti TF</Text>
          </TouchableOpacity>
        </View>
        {photoEvidenceUrl && (
          <Text style={styles.successText}>✓ Berkas terlampir</Text>
        )}

        <Text style={styles.label}>Catatan (Opsional)</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
          placeholder="Misal: Titip ke istrinya"
          placeholderTextColor="#475569"
          multiline
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveStorting}>
          <Text style={styles.saveBtnText}>Simpan Transaksi</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#020617',
    padding: 20,
    paddingBottom: 40
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginLeft: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
  },
  gpsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0c4a6e',
    padding: 8,
    borderRadius: 8,
    marginBottom: 16,
  },
  gpsText: {
    color: '#38bdf8',
    fontSize: 12,
    marginLeft: 8,
    fontWeight: '500'
  },
  label: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 14,
    color: '#ffffff',
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
  },
  radioBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  radioBtnActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  radioText: {
    color: '#94a3b8',
    fontWeight: '600',
  },
  radioTextActive: {
    color: '#020617',
  },
  uploadRow: {
    flexDirection: 'row',
    marginTop: 16,
  },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  uploadText: {
    color: '#94a3b8',
    marginLeft: 8,
    fontWeight: '500',
  },
  successText: {
    color: '#10b981',
    fontSize: 12,
    marginTop: 8,
    fontWeight: '600'
  },
  saveBtn: {
    backgroundColor: '#10b981',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 32,
  },
  saveBtnText: {
    color: '#020617',
    fontWeight: 'bold',
    fontSize: 16,
  }
});
