import {Stack} from "expo-router";
import {StatusBar} from "expo-status-bar";
import {GestureHandlerRootView} from "react-native-gesture-handler";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {AuthProvider} from "../src/auth";
import {theme} from "../src/theme";
export default function Layout(){
 return <GestureHandlerRootView style={{flex:1,backgroundColor:theme.bg}}>
  <SafeAreaProvider>
   <AuthProvider>
    <StatusBar style="light"/>
    <Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:theme.bg}}}>
     <Stack.Screen name="(tabs)"/>
     <Stack.Screen name="game/[sport]/[id]" options={{headerShown:true}}/>
    </Stack>
   </AuthProvider>
  </SafeAreaProvider>
 </GestureHandlerRootView>;
}
