import React, { useEffect, useRef, ReactNode } from 'react';
import {
  Modal as RNModal,
  View,
  StyleSheet,
  Animated,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Colors, Radius, Shadows } from '../theme/Theme';

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  variant?: 'slideUp' | 'center';
  scrollable?: boolean;
}

export default function Modal({
  visible,
  onClose,
  children,
  variant = 'slideUp',
  scrollable = false,
}: ModalProps) {
  const translateY = useRef(new Animated.Value(600)).current;
  const opacity    = useRef(new Animated.Value(0)).current;
  const scale      = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    if (visible) {
      if (variant === 'slideUp') {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 4,
          speed: 14,
        }).start();
      } else {
        Animated.parallel([
          Animated.spring(scale, { toValue: 1, useNativeDriver: true, bounciness: 6, speed: 14 }),
          Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        ]).start();
      }
    } else {
      if (variant === 'slideUp') {
        Animated.spring(translateY, {
          toValue: 600,
          useNativeDriver: true,
          bounciness: 0,
          speed: 20,
        }).start();
      } else {
        Animated.parallel([
          Animated.spring(scale, { toValue: 0.85, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true }),
        ]).start();
      }
    }
  }, [visible]);

  const animatedStyle =
    variant === 'slideUp'
      ? { transform: [{ translateY }] }
      : { transform: [{ scale }], opacity };

  const Content = scrollable ? ScrollView : View;

  return (
    <RNModal transparent visible={visible} onRequestClose={onClose} animationType="none">
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <View style={styles.backdropInner} />
      </TouchableOpacity>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={variant === 'slideUp' ? styles.slideUpWrapper : styles.centerWrapper}
        pointerEvents="box-none"
      >
        <Animated.View
          style={[
            styles.sheet,
            variant === 'slideUp' ? styles.slideUpSheet : styles.centerSheet,
            animatedStyle,
          ]}
        >
          <Content
            style={{ flexGrow: 1 }}
            contentContainerStyle={scrollable ? { flexGrow: 1 } : undefined}
          >
            {children}
          </Content>
        </Animated.View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill as any,
    backgroundColor: 'rgba(46,8,84,0.45)',
  },
  backdropInner: { flex: 1 },
  slideUpWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  centerWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  sheet: {
    backgroundColor: Colors.cardBg,
    ...Shadows.modal,
  },
  slideUpSheet: {
    borderTopLeftRadius: Radius['2xl'],
    borderTopRightRadius: Radius['2xl'],
    padding: 24,
    paddingBottom: 40,
    maxHeight: '92%',
  },
  centerSheet: {
    borderRadius: Radius['2xl'],
    padding: 28,
    width: '100%',
  },
});
