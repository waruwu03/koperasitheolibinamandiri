import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useAppStore } from '../store/useStore';
import { useOfflineStore } from '../store/offlineStore';
import axios from 'axios';
import { Send, MapPin, Camera, Image as ImageIcon } from 'lucide-react-native';
import * as Location from 'expo-location';
import * as Network from 'expo-network';

const API_URL = 'http://localhost:3000';

export default function DropanScreen() {
  const { user } = useAppStore();
  const { addTransaction } = useOfflineStore();
  const [customerId, setCustomerId] = useState('');
  const [amount, setAmount] = useState('');
  const [adm, setAdm] = useState('');
  const [tabungan, setTabungan] = useState('');
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerAlamat, setNewCustomerAlamat] = useState('');
  const [newCustomerTipe, setNewCustomerTipe] = useState<'M' | 'T'>('M');
  const [notes, setNotes] = useState('');
  const [photoEvidenceUrl, setPhotoEvidenceUrl] = useState<string | null>(null);
  const [gps, setGps] = useState<{ lat: number | null; lng: number | null }>({ lat: null, lng: null });

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Ditolak', 'Izin akses lokasi diperlukan untuk koordinat pencairan.');
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setGps({ 
        lat: location.coords.latitude, 
        lng: location.coords.longitude 
      });
    })();
  }, []);

  // Kalkulasi on the fly
  const numAmount = Number(amount) || 0;
  const numAdm = Number(adm) || 0;
  const numTab = Number(tabungan) || 0;
  const nominalDiterima = numAmount - numAdm - numTab;

  const handleSaveDropan = async () => {
    if ((!isNewCustomer && !customerId) || !amount) {
      Alert.alert('Error', 'ID Nasabah (atau data nasabah baru) dan Nominal Pinjaman wajib diisi.');
      return;
    }

    const payload = {
      id: `local-${Date.now()}`,
      customerId: isNewCustomer ? '' : customerId,
      karyawanId: user?.id || '',
      tipe: 'dropan' as const,
      jumlah: numAmount,
      metode: 'Tunai',
      tanggal: new Date().toISOString().split('T')[0],
      gpsLatitude: gps.lat,
      gpsLongitude: gps.lng,
      adm: numAdm,
      tabungan: numTab,
      notes,
      photoEvidenceUrl,
      ...(isNewCustomer && {
        newCustomerName,
        newCustomerAlamat,
        newCustomerTipe
      })
    };

    const network = await Network.getNetworkStateAsync();

    if (!network.isConnected) {
      addTransaction({ type: 'DROPAN', customerId: isNewCustomer ? '' : customerId, amount: numAmount, latitude: gps.lat || undefined, longitude: gps.lng || undefined });
      Alert.alert('Disimpan Lokal', 'Transaksi Dropan disimpan sementara di HP.');
      resetForm();
      return;
    }

    try {
      const { id, ...apiPayload } = payload;
      const response = await axios.post(`${API_URL}/api/transactions`, apiPayload);
      if (response.data.success) {
        Alert.alert('Berhasil', 'Pencairan Dropan berhasil diproses.');
        resetForm();
      } else {
        Alert.alert('Gagal', response.data.message || 'Terjadi kesalahan.');
      }
    } catch (e) {
      Alert.alert('Server Error', 'Sistem offline, data dialihkan ke antrean.');
      addTransaction({ type: 'DROPAN', customerId: isNewCustomer ? '' : customerId, amount: numAmount, latitude: gps.lat || undefined, longitude: gps.lng || undefined });
      resetForm();
    }
  };

  const simulateUpload = (type: 'photo' | 'doc') => {
    setPhotoEvidenceUrl(`https://dummyimage.com/600x400/0f172a/38bdf8&text=${type}`);
    Alert.alert('Upload Berhasil', 'Dokumen / Foto berhasil disematkan.');
  };

  const resetForm = () => {
    setCustomerId('');
    setAmount('');
    setAdm('');
    setTabungan('');
    setNewCustomerName('');
    setNewCustomerAlamat('');
    setIsNewCustomer(false);
    setNotes('');
    setPhotoEvidenceUrl(null);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Send size={28} color="#38bdf8" />
        <Text style={styles.title}>Input Dropan</Text>
      </View>
      <Text style={styles.subtitle}>Pencairan pinjaman baru untuk nasabah</Text>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Nasabah Baru?</Text>
          <TouchableOpacity 
            style={[styles.smallBtn, isNewCustomer ? styles.smallBtnActive : null]}
            onPress={() => setIsNewCustomer(!isNewCustomer)}
          >
            <Text style={[styles.smallBtnText, isNewCustomer ? styles.smallBtnTextActive : null]}>
              {isNewCustomer ? 'Ya, Nasabah Baru' : 'Tidak (Existing)'}
            </Text>
          </TouchableOpacity>
        </View>

        {isNewCustomer ? (
          <>
            <Text style={styles.label}>Nama Nasabah</Text>
            <TextInput style={styles.input} placeholderTextColor="#475569" value={newCustomerName} onChangeText={setNewCustomerName} />
            
            <Text style={styles.label}>Alamat & Rute</Text>
            <TextInput style={styles.input} placeholderTextColor="#475569" value={newCustomerAlamat} onChangeText={setNewCustomerAlamat} />
            
            <Text style={styles.label}>Tipe Pinjaman</Text>
            <View style={styles.row}>
              <TouchableOpacity style={[styles.radioBtn, newCustomerTipe === 'M' && styles.radioBtnActive]} onPress={() => setNewCustomerTipe('M')}>
                <Text style={[styles.radioText, newCustomerTipe === 'M' && styles.radioTextActive]}>Mingguan (M)</Text>
              </TouchableOpacity>
              <View style={{ width: 8 }} />
              <TouchableOpacity style={[styles.radioBtn, newCustomerTipe === 'T' && styles.radioBtnActive]} onPress={() => setNewCustomerTipe('T')}>
                <Text style={[styles.radioText, newCustomerTipe === 'T' && styles.radioTextActive]}>Tempo (T)</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.label}>ID Nasabah Lama</Text>
            <TextInput style={styles.input} placeholder="NSB-XXX" placeholderTextColor="#475569" value={customerId} onChangeText={setCustomerId} />
          </>
        )}

        <View style={{ height: 16 }} />
        
        <Text style={styles.label}>Jumlah Pinjaman / Dropan (Rp)</Text>
        <TextInput style={styles.input} keyboardType="numeric" placeholderTextColor="#475569" value={amount} onChangeText={setAmount} />
        
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Administrasi</Text>
            <TextInput style={styles.input} keyboardType="numeric" placeholder="0" placeholderTextColor="#475569" value={adm} onChangeText={setAdm} />
          </View>
          <View style={{ width: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Potongan Tabungan</Text>
            <TextInput style={styles.input} keyboardType="numeric" placeholder="0" placeholderTextColor="#475569" value={tabungan} onChangeText={setTabungan} />
          </View>
        </View>

        {/* Highlighted Result */}
        <View style={styles.resultBox}>
          <Text style={styles.resultLabel}>Nominal Diterima Bersih</Text>
          <Text style={styles.resultAmount}>Rp {nominalDiterima.toLocaleString('id-ID')}</Text>
        </View>

        <Text style={styles.label}>Upload Dokumen (Perjanjian/Foto)</Text>
        <View style={styles.uploadRow}>
          <TouchableOpacity style={styles.uploadBtn} onPress={() => simulateUpload('photo')}>
            <Camera size={20} color="#94a3b8" />
            <Text style={styles.uploadText}>Foto Nasabah</Text>
          </TouchableOpacity>
          <View style={{ width: 12 }} />
          <TouchableOpacity style={styles.uploadBtn} onPress={() => simulateUpload('doc')}>
            <ImageIcon size={20} color="#94a3b8" />
            <Text style={styles.uploadText}>Dokumen</Text>
          </TouchableOpacity>
        </View>
        {photoEvidenceUrl && (
          <Text style={styles.successText}>✓ Berkas dokumen siap dikirim</Text>
        )}

        <Text style={styles.label}>Catatan Khusus (Opsional)</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
          placeholder="Misal: Janji angsuran tiap Senin sore"
          placeholderTextColor="#475569"
          multiline
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveDropan}>
          <Text style={styles.saveBtnText}>Simpan Dropan</Text>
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
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  smallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  smallBtnActive: {
    backgroundColor: '#38bdf8',
    borderColor: '#38bdf8',
  },
  smallBtnText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: 'bold',
  },
  smallBtnTextActive: {
    color: '#020617',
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
    backgroundColor: '#38bdf8',
    borderColor: '#38bdf8',
  },
  radioText: {
    color: '#94a3b8',
    fontWeight: '600',
  },
  radioTextActive: {
    color: '#020617',
  },
  resultBox: {
    marginTop: 16,
    backgroundColor: '#0c4a6e',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0284c7',
    alignItems: 'center'
  },
  resultLabel: {
    color: '#7dd3fc',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4
  },
  resultAmount: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
    fontFamily: 'monospace'
  },
  uploadRow: {
    flexDirection: 'row',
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
    fontSize: 12
  },
  successText: {
    color: '#38bdf8',
    fontSize: 12,
    marginTop: 8,
    fontWeight: '600'
  },
  saveBtn: {
    backgroundColor: '#38bdf8',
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
