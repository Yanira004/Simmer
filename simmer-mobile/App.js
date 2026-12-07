import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Pressable } from 'react-native';

import PantryScreen from './screens/PantryScreen';
import CatalogScreen from './screens/CatalogScreen';
import { COLORS } from './constants/colors';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <>
      <StatusBar style="light" />
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused, color, size }) => {
              const iconName =
                route.name === 'My Pantry'
                  ? focused ? 'basket' : 'basket-outline'
                  //? focused ? 'nutrition' : 'nutrition-outline'
                  : focused ? 'book' : 'book-outline';
              return <Ionicons name={iconName} size={size} color={color} />;
            },
            tabBarActiveTintColor: COLORS.primary,
            tabBarInactiveTintColor: COLORS.textSecondary,
            tabBarStyle: { backgroundColor: COLORS.background },
            tabBarButton: (props) => (
              <Pressable {...props} android_ripple={null} />
            ),
            headerStyle: { backgroundColor: COLORS.background },
            headerTintColor: COLORS.textPrimary,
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
          })}
        >
          <Tab.Screen name="My Pantry" component={PantryScreen} />
          <Tab.Screen name="Catalog" component={CatalogScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </>
  );
}