import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nextProvider } from 'react-i18next';
import { I18nManager } from 'react-native';
import { TruePalProvider } from './src/context/TruePalContext';
import { LanguageProvider } from './src/context/LanguageContext';
import RootNavigator from './src/navigation/RootNavigator';
import i18n from './src/i18n/i18n';

// Enable RTL support globally for the entire app
I18nManager.allowRTL(true);

export default function App() {
  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <LanguageProvider>
          <TruePalProvider>
            <RootNavigator />
          </TruePalProvider>
        </LanguageProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
