import React from 'react';
import Svg, { Polygon, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../theme/Theme';

interface HexNodeProps {
  label: string;
  sublabel?: string;
  unlocked?: boolean;
  active?: boolean;
  size?: number;
  onPress?: () => void;
}

export default function HexNode({
  label,
  sublabel,
  unlocked = true,
  active = false,
  size = 90,
  onPress,
}: HexNodeProps) {
  const w = size;
  const h = size * 1.1547; // height of a regular hexagon

  // Pointy-top hexagon points
  // We'll use flat-top as before:
  const cx = w / 2;
  const cy = h / 2;
  const r  = w / 2;

  const points = [
    [cx + r * Math.cos(Math.PI / 6), cy - r * Math.sin(Math.PI / 6)],
    [cx + r, cy],
    [cx + r * Math.cos(Math.PI / 6), cy + r * Math.sin(Math.PI / 6)],
    [cx - r * Math.cos(Math.PI / 6), cy + r * Math.sin(Math.PI / 6)],
    [cx - r, cy],
    [cx - r * Math.cos(Math.PI / 6), cy - r * Math.sin(Math.PI / 6)],
  ]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');

  const fillId  = `hexGrad_${label.replace(/\s+/g, '')}`;
  const fill1   = active ? '#6D28D9' : unlocked ? Colors.primary : '#E9D5FF';
  const fill2   = active ? '#4B0082' : unlocked ? Colors.secondary : '#C4B5FD';
  
  // A subtle glow/stroke effect
  const strokeColor = active ? Colors.gold : unlocked ? '#DDD6FE' : '#F3E8FF';
  const strokeWidth = active ? 3 : 2;

  const txtColor = unlocked ? '#FFFFFF' : '#7C3AED';
  const subTxtColor = unlocked ? 'rgba(255,255,255,0.85)' : 'rgba(124,58,237,0.7)';

  return (
    <TouchableOpacity
      onPress={unlocked ? onPress : undefined}
      activeOpacity={unlocked ? 0.8 : 1}
      style={[styles.wrapper, Shadows.hexNode, active && styles.activeWrapper]}
    >
      <Svg width={w} height={h}>
        <Defs>
          <LinearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={fill1} />
            <Stop offset="1" stopColor={fill2} />
          </LinearGradient>
        </Defs>
        <Polygon 
          points={points} 
          fill={`url(#${fillId})`} 
          stroke={strokeColor} 
          strokeWidth={strokeWidth}
          strokeLinejoin="round" 
        />
        
        <SvgText
          x={cx}
          y={cy - (sublabel ? 6 : 0) + (unlocked ? 0 : -8)}
          textAnchor="middle"
          fill={txtColor}
          fontSize={14}
          fontWeight="800"
        >
          {label}
        </SvgText>

        {sublabel && (
          <SvgText
            x={cx}
            y={cy + 12 + (unlocked ? 0 : -8)}
            textAnchor="middle"
            fill={subTxtColor}
            fontSize={10}
            fontWeight="600"
          >
            {sublabel}
          </SvgText>
        )}
      </Svg>

      {/* Absolutely positioned icons for locks or active state */}
      {!unlocked && (
        <View style={styles.iconOverlay}>
          <Ionicons name="lock-closed" size={18} color="#7C3AED" />
        </View>
      )}

      {active && (
        <View style={styles.iconOverlayTop}>
          <Ionicons name="star" size={20} color={Colors.gold} />
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeWrapper: {
    transform: [{ scale: 1.05 }],
  },
  iconOverlay: {
    position: 'absolute',
    bottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3E8FF',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#C4B5FD',
  },
  iconOverlayTop: {
    position: 'absolute',
    top: -10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Colors.gold,
    elevation: 4,
    shadowColor: Colors.gold,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  }
});
