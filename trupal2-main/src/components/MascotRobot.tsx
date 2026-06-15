import React from 'react';
import Svg, {
  Circle,
  Ellipse,
  Rect,
  Path,
  G,
  Text as SvgText,
} from 'react-native-svg';
import { View, StyleSheet } from 'react-native';

interface MascotRobotProps {
  size?: number;
  showSpeechBubble?: boolean;
  speechText?: string;
}

export default function MascotRobot({
  size = 160,
  showSpeechBubble = false,
  speechText = 'Hello!',
}: MascotRobotProps) {
  const s = size / 160; // scale factor

  return (
    <View style={styles.wrapper}>
      <Svg width={size} height={size * 1.4} viewBox="0 0 160 220">
        {/* Speech bubble */}
        {showSpeechBubble && (
          <G>
            <Rect x="90" y="5" width="65" height="35" rx="12" fill="#FFFFFF" stroke="#DDD6FE" strokeWidth="2" />
            <Path d="M100 40 L95 52 L108 42" fill="#FFFFFF" stroke="#DDD6FE" strokeWidth="1.5" />
            <SvgText x="122" y="27" textAnchor="middle" fill="#4B0082" fontSize="12" fontWeight="700">
              {speechText}
            </SvgText>
          </G>
        )}

        {/* Antenna */}
        <Rect x="76" y="48" width="8" height="18" rx="4" fill="#6D28D9" />
        <Circle cx="80" cy="44" r="7" fill="#A78BFA" stroke="#7C3AED" strokeWidth="2" />

        {/* Head */}
        <Rect x="42" y="64" width="76" height="58" rx="18" fill="#4B0082" />
        {/* Head shine */}
        <Ellipse cx="65" cy="75" rx="12" ry="6" fill="rgba(255,255,255,0.15)" />

        {/* Eyes */}
        <Circle cx="66" cy="85" r="12" fill="#FFFFFF" />
        <Circle cx="94" cy="85" r="12" fill="#FFFFFF" />
        <Circle cx="68" cy="86" r="6" fill="#7C3AED" />
        <Circle cx="96" cy="86" r="6" fill="#7C3AED" />
        <Circle cx="70" cy="83" r="2" fill="#FFFFFF" />
        <Circle cx="98" cy="83" r="2" fill="#FFFFFF" />

        {/* Mouth */}
        <Rect x="63" y="103" width="34" height="8" rx="4" fill="#7C3AED" />
        <Rect x="67" y="105" width="6" height="4" rx="2" fill="#FFFFFF" />
        <Rect x="75" y="105" width="6" height="4" rx="2" fill="#FFFFFF" />
        <Rect x="83" y="105" width="6" height="4" rx="2" fill="#FFFFFF" />

        {/* Neck */}
        <Rect x="72" y="122" width="16" height="12" rx="4" fill="#5B21B6" />

        {/* Body */}
        <Rect x="32" y="134" width="96" height="62" rx="20" fill="#6D28D9" />
        {/* Body panel */}
        <Rect x="52" y="148" width="56" height="34" rx="10" fill="#5B21B6" />
        {/* Heart icon */}
        <Path
          d="M80 172 C78 168 72 165 72 160 C72 157 74 155 77 155 C78.5 155 80 156.5 80 156.5 C80 156.5 81.5 155 83 155 C86 155 88 157 88 160 C88 165 82 168 80 172Z"
          fill="#F472B6"
        />
        {/* Chest buttons */}
        <Circle cx="58" cy="158" r="5" fill="#A78BFA" />
        <Circle cx="102" cy="158" r="5" fill="#A78BFA" />

        {/* Arms */}
        <Rect x="8" y="140" width="28" height="46" rx="14" fill="#7C3AED" />
        <Rect x="124" y="140" width="28" height="46" rx="14" fill="#7C3AED" />
        {/* Hands */}
        <Circle cx="22" cy="190" r="10" fill="#6D28D9" />
        <Circle cx="138" cy="190" r="10" fill="#6D28D9" />

        {/* Legs */}
        <Rect x="52" y="194" width="24" height="22" rx="10" fill="#5B21B6" />
        <Rect x="84" y="194" width="24" height="22" rx="10" fill="#5B21B6" />
        {/* Feet */}
        <Rect x="46" y="212" width="32" height="10" rx="5" fill="#4B0082" />
        <Rect x="82" y="212" width="32" height="10" rx="5" fill="#4B0082" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
