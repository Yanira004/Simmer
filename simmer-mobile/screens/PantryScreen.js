import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import AddPantryModal from '../components/AddPantryModal';
import EditPantryModal from '../components/EditPantryModal';
import { COLORS } from '../constants/colors';
import { API_BASE_URL, CURRENT_USER_ID } from '../constants/api';

export default function PantryScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const fetchPantry = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/pantry/user/${CURRENT_USER_ID}`);
      const data = await response.json();
      setItems(data);
    } catch (error) {
      console.error('Error fetching pantry:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchPantry();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchPantry();
  };

  const confirmDelete = (item) => {
    Alert.alert(
      'Remove Ingredient',
      `Are you sure you want to remove ${item.ingredientName} from your pantry?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDelete(item.id),
        },
      ]
    );
  };

  const handleDelete = async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/pantry/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete item.');
      }
      fetchPantry();
    } catch (error) {
      console.error('Error deleting pantry item:', error);
      Alert.alert('Error', 'Could not delete ingredient.');
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.7}
      onPress={() => setEditingItem(item)}
    >
      <View style={styles.leftInfo}>
        <View style={styles.titleRow}>
          <Text style={styles.ingredientName}>
          {item.ingredientName}
          <Text style={styles.quantityInline}>
            {` - ${item.quantity} ${item.unitName}`}
          </Text>
        </Text>
        </View>

        <Text style={styles.caloriesText}>{item.calories} kcal / 100g</Text>
        {item.expirationDate && (
          <Text style={styles.expirationText}>Exp: {item.expirationDate}</Text>
        )}
      </View>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => confirmDelete(item)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="trash-outline" size={20} color={COLORS.accent} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Your pantry is empty</Text>
            <Text style={styles.emptySubtitle}>
              Add ingredients to start tracking what you have at home.
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setAddModalVisible(true)}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      <AddPantryModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onAdded={fetchPantry}
      />

      <EditPantryModal
        visible={!!editingItem}
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onUpdated={fetchPantry}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: 16,
    paddingBottom: 90,
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    //backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: 16,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  leftInfo: {
    flex: 1,
    marginRight: 12,
  },
  ingredientName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  caloriesText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  expirationText: {
    fontSize: 12,
    color: COLORS.accent,
    marginTop: 4,
    fontWeight: '500',
  },
  rightSection: {
    alignItems: 'flex-end',
    gap: 8,
  },
  quantityBadge: {
    backgroundColor: COLORS.surface,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  quantityText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  quantityInline: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.primary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    padding: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 80,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
});