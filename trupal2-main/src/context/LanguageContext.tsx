import React, { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { I18nManager } from 'react-native';

export type LanguageCode = 'en' | 'ar';

interface LanguageContextType {
  currentLanguage: LanguageCode;
  isRTL: boolean;
  changeLanguage: (lang: LanguageCode, role?: string) => Promise<void>;
  isInitialized: boolean;
  setCurrentRole: (role: string) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const [currentLanguage, setCurrentLanguage] = useState<LanguageCode>('en');
  const [isRTL, setIsRTL] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentRole, setCurrentRole] = useState<string>('parent');
  const changeLanguageInProgress = useRef(false);

  const getStorageKey = (role: string = currentRole) => `app_language_${role}`;

  // Initialize language from AsyncStorage on startup
  useEffect(() => {
    const initializeLanguage = async () => {
      try {
        const savedRole = await AsyncStorage.getItem('user_role');
        const roleToUse = savedRole || currentRole;
        if (savedRole && savedRole !== currentRole) {
          setCurrentRole(savedRole);
        }

        const storageKey = getStorageKey(roleToUse);
        const savedLanguage = await AsyncStorage.getItem(storageKey);
        const languageToUse = (savedLanguage as LanguageCode) || 'en';
        const isRTLMode = languageToUse === 'ar';

        // Apply native RTL for TextInput cursors, keyboard, etc.
        // NOTE: Visual layout RTL is handled by the root 'direction' style,
        //       which is driven by the isRTL state below — NO reload needed.
        I18nManager.forceRTL(isRTLMode);
        I18nManager.allowRTL(true);

        await i18n.changeLanguage(languageToUse);
        setCurrentLanguage(languageToUse);
        setIsRTL(isRTLMode);
      } catch (error) {
        console.warn('Failed to initialize language:', error);
        setCurrentLanguage('en');
        setIsRTL(false);
      } finally {
        setIsInitialized(true);
      }
    };

    initializeLanguage();
  }, []);  // Run once on mount only

  const changeLanguage = async (lang: LanguageCode, role?: string) => {
    if (changeLanguageInProgress.current) return;
    changeLanguageInProgress.current = true;
    try {
      const targetRole = role || currentRole;
      const storageKey = getStorageKey(targetRole);

      // Persist the choice
      await AsyncStorage.setItem(storageKey, lang);

      const isRTLMode = lang === 'ar';

      // Apply native RTL for TextInput cursors, keyboard, etc.
      I18nManager.forceRTL(isRTLMode);
      I18nManager.allowRTL(true);

      // Apply i18n translation
      await i18n.changeLanguage(lang);

      // Update React state — this triggers re-render immediately.
      // The root View's 'direction' style picks this up and flips the entire layout.
      // NO reload required.
      setIsRTL(isRTLMode);
      setCurrentLanguage(lang);
    } catch (error) {
      console.error('Failed to change language:', error);
    } finally {
      changeLanguageInProgress.current = false;
    }
  };

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        isRTL,
        changeLanguage,
        isInitialized,
        setCurrentRole,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
}
