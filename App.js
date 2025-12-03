import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, FlatList, TouchableOpacity, TextInput, Modal, StyleSheet, Alert } from 'react-native';

// === YOUR BIN INFO ===
const BIN_URL = "https://api.jsonbin.io/v3/b/692fe00743b1c97be9d46343";
const API_KEY = "$2a$10$Bqjf5Iu9Mn0i27kCvjO3h.ayIMzeKYXGIg2kVVjIbC7Sd2BITlsJe";

export default function App() {
  const [page, setPage] = useState('home');
  const [items, setItems] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState('addItem');
  const [currentItemId, setCurrentItemId] = useState(null);
  const [textInput, setTextInput] = useState('');
  const [numberInput, setNumberInput] = useState('');
  const [distDestination, setDistDestination] = useState('');
  const [distDate, setDistDate] = useState('');

  // Load stock immediately and then auto-refresh every 5 seconds
  useEffect(() => {
    loadItems();
    const interval = setInterval(() => {
      loadItems();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadItems = async () => {
    try {
      const res = await fetch(BIN_URL + "/latest", {
        headers: { "X-Master-Key": API_KEY }
      });
      const data = await res.json();
      setItems(data.record || []);
    } catch (err) {
      console.log(err);
      Alert.alert('Error', 'Unable to load stock from the cloud.');
    }
  };

  // Save stock to cloud
  const saveItems = async (newItems) => {
    try {
      const res = await fetch(BIN_URL, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Master-Key": API_KEY
        },
        body: JSON.stringify(newItems)
      });
      if (!res.ok) throw new Error("Failed to save");
      setItems(newItems);
    } catch (err) {
      console.log(err);
      Alert.alert('Error', 'Unable to save stock to the cloud.');
    }
  };

  const generateId = () => Date.now().toString();

  const openAddItem = () => {
    setModalMode('addItem');
    setTextInput('');
    setNumberInput('');
    setModalVisible(true);
  };

  const openEditItem = (item) => {
    setModalMode('editItem');
    setCurrentItemId(item.id);
    setTextInput(item.name);
    setNumberInput(item.quantity.toString());
    setModalVisible(true);
  };

  const openAddIncoming = (item) => {
    setModalMode('addIncoming');
    setCurrentItemId(item.id);
    setNumberInput('');
    setModalVisible(true);
  };

  const openDistribute = (item) => {
    setModalMode('distribute');
    setCurrentItemId(item.id);
    setNumberInput('');
    setDistDestination('');
    setDistDate('');
    setModalVisible(true);
  };

  const handleSubmit = () => {
    let newItems = [...items];

    if (modalMode === 'addItem') {
      if (!textInput) { Alert.alert('Error', 'Enter a product name'); return; }
      const newItem = { id: generateId(), name: textInput, quantity: parseInt(numberInput) || 0 };
      newItems = [newItem, ...items];
    } else if (modalMode === 'editItem') {
      newItems = items.map(it => it.id === currentItemId ? { ...it, name: textInput, quantity: parseInt(numberInput) || 0 } : it);
    } else if (modalMode === 'addIncoming') {
      const addQty = parseInt(numberInput) || 0;
      newItems = items.map(it => it.id === currentItemId ? { ...it, quantity: it.quantity + addQty } : it);
    } else if (modalMode === 'distribute') {
      const distQty = parseInt(numberInput) || 0;
      const item = items.find(it => it.id === currentItemId);
      if (!item || distQty > item.quantity) { Alert.alert('Error', 'Not enough stock'); return; }
      newItems = items.map(it => it.id === currentItemId ? { ...it, quantity: it.quantity - distQty } : it);
    }

    saveItems(newItems);
    setModalVisible(false);
  };

  const renderItem = ({ item }) => (
    <View style={styles.row}>
      <TouchableOpacity style={{ flex: 1 }} onPress={() => openEditItem(item)}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemQuantity}>Total: {item.quantity}</Text>
      </TouchableOpacity>
      <View style={styles.rowButtons}>
        <TouchableOpacity style={styles.smallBtn} onPress={() => openAddIncoming(item)}>
          <Text style={styles.btnText}>+ Incoming</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.smallBtn, { backgroundColor: '#ff7b00' }]} onPress={() => openDistribute(item)}>
          <Text style={styles.btnText}>Distribute</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderPage = () => {
    if (page === 'home') {
      return (
        <View style={styles.home}>
          <TouchableOpacity style={styles.homeBtn} onPress={() => setPage('totals')}>
            <Text style={styles.homeBtnText}>Stock Totals</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.homeBtn} onPress={() => setPage('incoming')}>
            <Text style={styles.homeBtnText}>Add Incoming</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.homeBtn} onPress={() => setPage('distributions')}>
            <Text style={styles.homeBtnText}>Distributions</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{ fontWeight: '700', fontSize: 18 }}>
            {page === 'totals' ? 'Stock Totals' : page === 'incoming' ? 'Add Incoming' : 'Distributions'}
          </Text>
          {page === 'totals' && (
            <TouchableOpacity style={styles.addBtn} onPress={openAddItem}>
              <Text style={{ color: '#fff' }}>+ Add Product</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => setPage('home')}>
            <Text style={{ color: '#ff7b00', fontWeight: '700' }}>Home</Text>
          </TouchableOpacity>
        </View>
        <FlatList data={items} keyExtractor={it => it.id} renderItem={renderItem} />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Samaritin's Feet</Text>
        <Text style={styles.subHeader}>STOCK MANAGEMENT</Text>
      </View>
      {renderPage()}

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalWrap}>
          <View style={styles.modal}>
            {(modalMode === 'addItem' || modalMode === 'editItem') && (
              <>
                <TextInput placeholder="Product name" value={textInput} onChangeText={setTextInput} style={styles.input} />
                <TextInput placeholder="Quantity" value={numberInput} onChangeText={setNumberInput} keyboardType="number-pad" style={styles.input} />
              </>
            )}
            {(modalMode === 'addIncoming' || modalMode === 'distribute') && (
              <TextInput placeholder="Quantity" value={numberInput} onChangeText={setNumberInput} keyboardType="number-pad" style={styles.input} />
            )}
            {modalMode === 'distribute' && (
              <>
                <TextInput placeholder="Destination" value={distDestination} onChangeText={setDistDestination} style={styles.input} />
                <TextInput placeholder="Date" value={distDate} onChangeText={setDistDate} style={styles.input} />
              </>
            )}
            <TouchableOpacity style={[styles.button, modalMode === 'distribute' ? { backgroundColor: '#ff7b00' } : { backgroundColor: '#2d9a4a' }]} onPress={handleSubmit}>
              <Text style={{ color: '#fff' }}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={{ marginTop: 10, alignSelf: 'center' }}>
              <Text style={{ color: '#666' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff8f0' },
  header: { padding: 20, backgroundColor: '#ff7b00', alignItems: 'center' },
  headerText: { fontSize: 24, fontWeight: '700', color: '#fff' },
  subHeader: { fontSize: 16, color: '#fff', marginTop: 4 },
  home: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  homeBtn: { backgroundColor: '#ff7b00', padding: 20, borderRadius: 12, marginVertical: 8, width: '70%', alignItems: 'center' },
  homeBtnText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  addBtn: { backgroundColor: '#ff7b00', padding: 8, borderRadius: 8 },
  row: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  itemName: { fontSize: 16, fontWeight: '600' },
  itemQuantity: { color: '#666' },
  rowButtons: { flexDirection: 'row', marginLeft: 12 },
  smallBtn: { backgroundColor: '#2d9a4a', padding: 6, borderRadius: 6, marginRight: 8 },
  btnText: { color: '#fff' },
  modalWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.3)' },
  modal: { backgroundColor: '#fff', padding: 16, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, marginVertical: 6 },
  button: { padding: 12, borderRadius: 8, alignItems: 'center' }
});
