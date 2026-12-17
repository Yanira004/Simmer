import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  BackHandler,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { API_BASE_URL, CURRENT_USER_ID } from '../constants/api';

export default function RecipesScreen({ navigation, route }) {
  const [recipes, setRecipes] = useState([]);
  const [matchMode, setMatchMode] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [allergens, setAllergens] = useState([]);
  const [excludedAllergenIds, setExcludedAllergenIds] = useState([]);
  const [showAllergenFilter, setShowAllergenFilter] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAllergens = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/allergens`);

        if (res.ok) {
          const data = await res.json();
          setAllergens(data);
        }
      } catch (err) {
      }
    };
    fetchAllergens();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (route?.params?.matchPantry) {
      setMatchMode(true);
      navigation.setParams({ matchPantry: undefined });
    }
  }, [route?.params?.matchPantry]);

  useFocusEffect(
  useCallback(() => {
    const onBackPress = () => {
      if (searchQuery.length > 0 || excludedAllergenIds.length > 0 || showAllergenFilter) {
        setSearchQuery('');
        setDebouncedSearch('');
        setExcludedAllergenIds([]);
        setShowAllergenFilter(false);
        return true; 
      }
      return false; 
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [searchQuery, excludedAllergenIds, showAllergenFilter])
  );

  const fetchRecipes = useCallback(
    async (isRefresh = false) => {
      let endpoint = '';
      try {
        if (!isRefresh) setLoading(true);
        setError(null);

        const baseUrl = matchMode
          ? `${API_BASE_URL}/recipes/match/${CURRENT_USER_ID}`
          : `${API_BASE_URL}/recipes`;

        const params = new URLSearchParams();
        if (debouncedSearch) {
          params.append('search', debouncedSearch);
        }
        if (excludedAllergenIds.length > 0) {
          params.append('excludeAllergens', excludedAllergenIds.join(','));
        }

        const queryString = params.toString();
        const endpoint = queryString ? `${baseUrl}?${queryString}` : baseUrl;

        const response = await fetch(endpoint);
        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();
        setRecipes(data);
      } catch (err) {
        console.log('RECIPES ERROR:', err);
        setError('Could not load recipes. Check your connection and try again.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [matchMode, debouncedSearch, excludedAllergenIds]
  );

  useFocusEffect(
    useCallback(() => {
      fetchRecipes(false);
    }, [fetchRecipes])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchRecipes(true);
  };

  const toggleAllergen = (id) => {
    setExcludedAllergenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getMatchBadgeColor = (percentage) => {
    if (percentage >= 70) return COLORS.primary;
    if (percentage >= 30) return COLORS.accent;
    return COLORS.textSecondary;
  };

  const formatMissingText = (missing = []) => {
    if (missing.length === 0) return 'You have all ingredients!';
    if (missing.length <= 3) return `Missing: ${missing.join(', ')}`;
    return `Missing: ${missing.slice(0, 3).join(', ')} +${missing.length - 3} more`;
  };

  const renderRecipeCard = ({ item }) => {
    const calories = item.nutritionPerServing?.calories ?? 0;
    const hasMatchData = matchMode && typeof item.matchPercentage === 'number';
    const badgeColor = hasMatchData ? getMatchBadgeColor(item.matchPercentage) : COLORS.primary;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('RecipeDetail', { recipeId: item.id })}
      >
        <View style={styles.imageContainer}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]}>
              <Ionicons name="restaurant-outline" size={36} color={COLORS.textSecondary} />
            </View>
          )}

          {hasMatchData && (
            <View style={[styles.matchBadge, { backgroundColor: badgeColor }]}>
              <Text style={styles.matchBadgeText}>{item.matchPercentage}% match</Text>
            </View>
          )}
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{item.prepTime}</Text>
            </View>

            <View style={styles.metaItem}>
               <Text style={styles.metaText}>{" •"}</Text>
              <Text style={styles.metaText}>{item.difficulty}</Text>
            </View>

            <View style={styles.metaItem}>
              <Ionicons name="flame-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{calories} kcal / serving</Text>
            </View>

            {hasMatchData && (
              <View style={styles.metaItem}>
                <Ionicons name="basket-outline" size={14} color={COLORS.textSecondary} />
                <Text style={styles.metaText}>
                  {item.matchedIngredientsCount}/{item.totalIngredientsCount}
                </Text>
              </View>
            )}
          </View>

          
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Switch All Recipes / From My Pantry */}
      <View style={styles.modeSwitchContainer}>
        <View style={styles.modeSwitch}>
          <TouchableOpacity
            style={[styles.modeBtn, !matchMode && styles.modeBtnActive]}
            onPress={() => setMatchMode(false)}
          >
            <Text style={[styles.modeText, !matchMode && styles.modeTextActive]}>
              All Recipes
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modeBtn, matchMode && styles.modeBtnActive]}
            onPress={() => setMatchMode(true)}
          >
            <Text style={[styles.modeText, matchMode && styles.modeTextActive]}>
              From My Pantry
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search recipes..."
            placeholderTextColor={COLORS.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.filterButton,
            (showAllergenFilter || excludedAllergenIds.length > 0) && styles.filterButtonActive,
          ]}
          onPress={() => setShowAllergenFilter((prev) => !prev)}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={
              showAllergenFilter || excludedAllergenIds.length > 0
                ? COLORS.white
                : COLORS.textPrimary
            }
          />
          {excludedAllergenIds.length > 0 && (
            <View style={styles.filterCountBadge}>
              <Text style={styles.filterCountText}>{excludedAllergenIds.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {showAllergenFilter && allergens.length > 0 && (
        <View style={styles.allergenSection}>
          <Text style={styles.allergenLabel}>Exclude allergens:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.allergenList}
          >
            {allergens.map((allergen) => {
              const isExcluded = excludedAllergenIds.includes(allergen.id);
              return (
                <TouchableOpacity
                  key={allergen.id}
                  style={[styles.allergenChip, isExcluded && styles.allergenChipActive]}
                  onPress={() => toggleAllergen(allergen.id)}
                >
                  <Text
                    style={[styles.allergenChipText, isExcluded && styles.allergenChipTextActive]}
                  >
                    {isExcluded ? `No ${allergen.name}` : allergen.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => fetchRecipes(false)}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={recipes}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderRecipeCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyText}>No recipes match your filters.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modeSwitchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 6,
  },
  modeBtnActive: {
    backgroundColor: COLORS.primary,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modeTextActive: {
    color: COLORS.white,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  filterButton: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceSoft,  
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  filterCountText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  allergenSection: {
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  allergenLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  allergenList: {
    gap: 8,
  },
  allergenChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  allergenChipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  allergenChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  allergenChipTextActive: {
    color: COLORS.white,
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
    gap: 14,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    backgroundColor:COLORS.background,
    flexDirection: 'row',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.textPrimary,
    shadowOffset: { width: 0, height: 0.2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: 110,
    height: 110,
    gap: 14,
    backgroundColor: COLORS.border,
    margin: 8,
    borderRadius: 10,
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  matchBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  matchBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  cardBody: {
    flex: 1,
    justifyContent: 'center',
    padding: 12,
    gap: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  missingText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  readyText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  retryButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
});