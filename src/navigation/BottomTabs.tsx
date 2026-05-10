import React from 'react';
import {Text, StyleSheet} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {Colors} from '../theme/colors';
import {Typography} from '../theme/typography';

import HomeScreen from '../screens/HomeScreen';
import BuildScreen from '../screens/BuildScreen';
import ParlayScreen from '../screens/ParlayScreen';
import AxiomScreen from '../screens/AxiomScreen';
import HistoryScreen from '../screens/HistoryScreen';
import SettingsScreen from '../screens/SettingsScreen';
import {useParlay} from '../context/ParlayContext';

const Tab = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();

function TabIcon({label, focused}: {label: string; focused: boolean}) {
  const icons: Record<string, string> = {
    Home: '◇',
    Build: '☰',
    Parlay: '▣',
    Axiom: '◈',
    History: '◷',
    Settings: '⚙',
  };
  return (
    <Text style={[styles.icon, focused && styles.iconFocused]}>
      {icons[label] ?? '◇'}
    </Text>
  );
}

function HomeStackScreen() {
  return (
    <HomeStack.Navigator>
      <HomeStack.Screen
        name="HomeMain"
        component={HomeScreen}
        options={{headerShown: false}}
      />
      <HomeStack.Screen
        name="BuildFromHome"
        component={BuildScreen}
        options={{
          headerStyle: {backgroundColor: Colors.background},
          headerTintColor: Colors.gold,
          headerTitle: 'BUILD PARLAY',
          headerTitleStyle: {
            fontFamily: Typography.caption.fontFamily,
            fontSize: 13,
            fontWeight: Typography.caption.fontWeight,
            color: Colors.textPrimary,
          },
          headerShadowVisible: false,
          headerBackTitle: 'Home',
        }}
      />
    </HomeStack.Navigator>
  );
}

export default function BottomTabs() {
  const {legs} = useParlay();

  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.gold,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarShowLabel: true,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({focused}) => (
          <TabIcon label={route.name} focused={focused} />
        ),
      })}>
      <Tab.Screen name="Home" component={HomeStackScreen} />
      <Tab.Screen name="Build" component={BuildScreen} />
      <Tab.Screen
        name="Parlay"
        component={ParlayScreen}
        options={{
          tabBarBadge: legs.length > 0 ? legs.length : undefined,
        }}
      />
      <Tab.Screen name="Axiom" component={AxiomScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.tabBar,
    borderTopWidth: 1,
    borderTopColor: Colors.tabBarBorder,
    height: 72,
    paddingTop: 6,
    paddingBottom: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -6},
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 16,
  },
  tabLabel: {
    ...Typography.caption,
    fontSize: 9,
    letterSpacing: 1,
    marginTop: 2,
  },
  icon: {
    fontSize: 20,
    color: Colors.textMuted,
  },
  iconFocused: {
    color: Colors.gold,
  },
});
