import React from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import HomeScreen from '../screens/HomeScreen';
import ExamScreen from '../screens/ExamScreen';
import ResultScreen from '../screens/ResultScreen';
import AnswerKeyScreen from '../screens/AnswerKeyScreen';
import StatsScreen from '../screens/StatsScreen';
import PremiumScreen from '../screens/PremiumScreen';
import PYQListScreen from '../screens/PYQListScreen';
import PaperSelectScreen from '../screens/PaperSelectScreen';
import RankPredictorScreen from '../screens/RankPredictorScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabIcon({ label, focused }) {
  return <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.45 }}>{label}</Text>;
}

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.indigo,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { height: 62, paddingBottom: 8, paddingTop: 6, borderTopColor: colors.line },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarIcon: ({ focused }) => (
          <TabIcon focused={focused} label={route.name === 'Home' ? '▣' : route.name === 'Stats' ? '▦' : '👑'} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Stats" component={StatsScreen} options={{ title: 'Statistics' }} />
      <Tab.Screen name="Premium" component={PremiumScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper }}>
        <ActivityIndicator size="large" color={colors.indigo} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="PaperSelect" component={PaperSelectScreen} />
            <Stack.Screen name="Exam" component={ExamScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="PYQList" component={PYQListScreen} />
            <Stack.Screen name="RankPredictor" component={RankPredictorScreen} />
            <Stack.Screen name="Result" component={ResultScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="AnswerKey" component={AnswerKeyScreen} />
            <Stack.Screen name="Premium" component={PremiumScreen} options={{ presentation: 'modal' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
