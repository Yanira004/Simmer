import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Pressable } from 'react-native';

import PantryScreen from './screens/PantryScreen';
import RecipesScreen from './screens/RecipesScreen';
import RecipeDetailScreen from './screens/RecipeDetailScreen';
import { COLORS } from './constants/colors';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const sharedHeaderOptions = {
  headerTintColor: COLORS.surface,
  headerStyle: {
    backgroundColor: COLORS.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerShadowVisible: false,
  headerTitleAlign: 'left',
  headerTitleStyle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.surface,
    letterSpacing: -0.5,
  },
};

function RecipesStack() {
  return (
    <Stack.Navigator screenOptions={sharedHeaderOptions}>
      <Stack.Screen
        name="RecipesList"
        component={RecipesScreen}
        options={{ title: 'Recipes' }}
      />
      <Stack.Screen
        name="RecipeDetail"
        component={RecipeDetailScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <>
      <StatusBar style="light" />
      <NavigationContainer>
        <Tab.Navigator 
          initialRouteName='Recipes'
          backBehavior="none"
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused, color, size }) => {
              const iconName =
                route.name === 'My Pantry'
                  ? focused ? 'basket' : 'basket-outline'
                  : focused ? 'book' : 'book-outline';
              return <Ionicons name={iconName} size={size} color={color} />;
            },
            tabBarActiveTintColor: COLORS.primary,
            tabBarInactiveTintColor: COLORS.textSecondary,
            tabBarStyle: { backgroundColor: COLORS.background },
            tabBarButton: (props) => (
              <Pressable {...props} android_ripple={null} />
            ),
            ...sharedHeaderOptions,
          })}
        >
          <Tab.Screen name="My Pantry" component={PantryScreen} />
          <Tab.Screen
            name="Recipes"
            component={RecipesStack}
            options={{ headerShown: false }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </>
  );
}