import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import PantryScreen from './screens/PantryScreen';
import CatalogScreen from './screens/CatalogScreen';
import { COLORS } from './constants/colors';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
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
          headerStyle: { backgroundColor: COLORS.background },
          headerTintColor: COLORS.textPrimary,
        })}
      >
        <Tab.Screen name="My Pantry" component={PantryScreen} />
        <Tab.Screen name="Catalog" component={CatalogScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}