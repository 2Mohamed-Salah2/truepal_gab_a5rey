# RTL Testing and Verification Guide

## Quick Start: Testing RTL Implementation

### Step 1: Start the App
```bash
npm start
# or
expo start
```

### Step 2: Open in Emulator/Device
- iOS: Press `i` for iOS simulator
- Android: Press `a` for Android emulator
- Mobile: Scan QR code with Expo Go app

### Step 3: Access Dev Controls
Look for the **dark purple dev bar at the top** of the screen showing:
- 👀 Dev
- Role toggle: `P` (Parent) / `C` (Child)
- Language toggle: `EN` / `العربية`
- RTL indicator: Arrow pointing right (green, ➜) or left (red, ⬅)

---

## Testing English (LTR) Mode

### Initial State
1. App launches in **English** by default
2. Dev bar shows: `EN` button highlighted
3. RTL indicator shows: **Green arrow pointing right (➜)** - indicating LTR mode

### Verify LTR Layout:
- ✅ Text aligned to **left**
- ✅ Tab navigation bar at **bottom left** corner
- ✅ Icons positioned on **left side** of text
- ✅ All content flows left-to-right

### Test Navigation (English):
- Tap "P" to switch to Parent view
- Tap "C" to switch to Child view
- Verify all text is in English and left-aligned

---

## Testing Arabic (RTL) Mode

### Enable Arabic:
1. In dev bar, tap **`العربية`** button
2. App will flash/reload (this is expected - it's applying RTL)
3. Wait 2-3 seconds for app to stabilize

### Verify RTL Layout Activated:
✅ **Dev bar changes:**
- `العربية` button is now highlighted
- RTL indicator: **Red arrow pointing left (⬅)** - indicating RTL mode

✅ **All text now right-aligned:**
- Headings are on the right
- Labels are on the right
- Input placeholders appear from right

✅ **Layout completely mirrored:**
- Tab navigation bar appears at **bottom right**
- Icons position themselves on the **right side** of text
- All rows are reversed
- Cards and modals are properly mirrored

✅ **All content in Arabic:**
- Navigation labels: "الرئيسية" (Home), "الدردشة" (Chat), etc.
- Screen headers
- Buttons and labels
- Empty state messages
- Form field labels

---

## Screen-by-Screen RTL Verification

### Parent Home Screen
1. **Role:** Select `P` (Parent)
2. **Language:** Select `العربية` (Arabic)
3. **Verify:**
   - Welcome greeting on RIGHT
   - Stats row centered and balanced
   - Child cards have icons on RIGHT
   - "Add Child" button on RIGHT
   - Modal (if opened) is properly mirrored

### Child Home Screen
1. **Role:** Select `C` (Child)  
2. **Language:** Select `العربية` (Arabic)
3. **Verify:**
   - Welcome message on RIGHT
   - Stat boxes (skills, coins, challenges) centered
   - Active quests on RIGHT
   - "Show Reward" button mirrored
   - All icons appear on RIGHT side

### Skills Screen
1. **Parent:** Navigate to Skills tab
2. **Switch to Arabic:** Tap `العربية`
3. **Verify:**
   - Level cards display properly
   - Progress bars don't break
   - Skill cards have proper layout
   - Difficulty badges positioned correctly

### Challenges Screen
1. **Parent:** Navigate to Challenges tab
2. **Switch to Arabic:** Tap `العربية`
3. **Verify:**
   - Challenge cards are mirrored
   - Coin badges positioned correctly
   - Status badges on RIGHT
   - Modal forms work properly

### Chat Screen
1. **Switch to Arabic:** Tap `العربية`
2. **Verify:**
   - Input field appears at BOTTOM
   - Text input is RTL-enabled
   - Messages display properly
   - Send button positioned correctly

---

## Language Persistence Testing

### Test 1: Language Persistence After Role Change
1. **Parent role, Arabic selected**
2. Switch to **Child role** (tap `C`)
3. Verify: **Still Arabic** (language persists)
4. Switch back to **Parent role** (tap `P`)
5. Verify: **Still Arabic**

### Test 2: Language Persistence After App Close
1. **Arabic mode activated** (`العربية` highlighted)
2. **Close app completely** (kill process)
3. **Reopen app**
4. Verify: **App opens in Arabic** (language restored from AsyncStorage)
5. Dev bar shows: `العربية` highlighted, RTL indicator red

### Test 3: Role-Specific Language
1. **Parent role, select English** (tap `EN`)
2. Switch to **Child role** (tap `C`)
3. Verify: **Still English**
4. **Child role, select Arabic** (tap `العربية`)
5. Switch to **Parent role** (tap `P`)
6. Verify: **Back to English** (each role has independent language preference)

---

## Common Issues and Troubleshooting

### Issue: Language didn't change to Arabic
**Solution:**
1. Ensure you tapped `العربية` button (not `EN`)
2. Wait 3 seconds for app to reload
3. Check RTL indicator changed to red arrow
4. If still not working, restart the app

### Issue: Some text still appears in English after switching to Arabic
**Solution:**
- This may be mock data or hardcoded strings
- All translatable text should be in Arabic
- If a specific screen has this issue, report it with screen name

### Issue: Layout appears broken in Arabic
**Likely causes:**
1. Long Arabic text overflowing - this is expected, check if text wraps
2. Tabs or modals misaligned - these may need additional custom RTL tweaks
3. Custom components not using RTL utilities

**Solution:**
- Report specific screen/component with screenshot
- Developer can apply RTL utilities as needed

### Issue: RTL indicator not showing
**Solution:**
- Scroll up to see dev bar (it's at the very top of screen)
- Make sure you're not in a full-screen modal
- Refresh app

---

## Detailed RTL Visual Checklist

### Text Alignment
```
English (LTR):              Arabic (RTL):
┌─────────────────┐        ┌─────────────────┐
│ Hello World     │        │     مرحبا العالم │
│ Left aligned    │        │      يمين محاذاة │
└─────────────────┘        └─────────────────┘
```

### Icon Position
```
English (LTR):                Arabic (RTL):
┌──────────────────┐          ┌──────────────────┐
│ 🏠 Home          │          │          Home 🏠 │
│ 💬 Messages      │          │      Messages 💬 │
└──────────────────┘          └──────────────────┘
```

### Tab Navigation
```
English (LTR):                Arabic (RTL):
┌──────────────────┐          ┌──────────────────┐
│                  │          │                  │
│                  │          │                  │
└──────────────────┘          └──────────────────┘
     [🏠][💬][⭐]                    [⭐][💬][🏠]
     LEFT  side                     RIGHT side
```

### Input Field
```
English (LTR):              Arabic (RTL):
┌──────────────────┐        ┌──────────────────┐
│ Text here...   |│        │|...   النص هنا    │
└──────────────────┘        └──────────────────┘
Cursor on RIGHT               Cursor on LEFT
```

---

## Performance Verification

### Loading Time
- English startup: Note the time
- Switch to Arabic: Should take 2-3 seconds max (reload time)
- Switch back to English: Should take 2-3 seconds max
- App should not freeze or crash

### Memory Usage
- Switch languages 5-10 times
- App should not show memory leak
- Navigation should remain responsive

### Battery Impact
- No additional battery drain from RTL
- Language switch uses minimal resources
- Should be suitable for production

---

## Browser/Web Testing (if using Expo Web)

If testing on web via Expo Web:

1. **Run web version:**
   ```bash
   npm run web
   # or
   expo web
   ```

2. **Open browser DevTools** (F12)
   - Application/Storage
   - Local Storage or AsyncStorage
   - Verify `app_language_parent` key stores language

3. **Test RTL in browser:**
   - Check document direction changes: `<html dir="rtl">`
   - Inspect element styles for RTL transformation
   - Verify all components render in RTL

---

## Verification Checklist ✅

### Core Functionality
- [ ] App starts in English
- [ ] Language toggle buttons appear in dev bar
- [ ] Arabic button switches to Arabic
- [ ] English button switches back to English

### RTL Layout
- [ ] All text right-aligned in Arabic
- [ ] Tab navigation appears at bottom right in Arabic
- [ ] Icons position themselves correctly for RTL
- [ ] Cards and modals properly mirrored
- [ ] Buttons and inputs are RTL-aware

### Language Persistence
- [ ] Language saved after app restart
- [ ] Each role has independent language preference
- [ ] Language preference survives role switches

### Translations
- [ ] All parent screen text in Arabic
- [ ] All child screen text in Arabic
- [ ] All navigation labels in Arabic
- [ ] All button labels in Arabic
- [ ] All form fields in Arabic

### Navigation
- [ ] Parent tabs accessible in Arabic
- [ ] Child tabs accessible in Arabic
- [ ] Stack navigation works in Arabic
- [ ] No navigation breaks or freezes

### Responsive
- [ ] Works on all screen sizes
- [ ] No overflow or clipping in Arabic
- [ ] Keyboard appears correctly positioned
- [ ] Modals properly centered

### Performance
- [ ] App responsive after language switch
- [ ] No lag when switching languages
- [ ] No crashes or errors
- [ ] Memory usage stable

---

## Bug Reporting Template

If you find an RTL issue, report with:

```
**Screen/Component:** [Name]
**Language:** Arabic (RTL)
**Issue:** [Description]
**Expected:** [What should happen]
**Actual:** [What actually happens]
**Screenshot:** [Attach image if possible]
**Steps to Reproduce:**
1. [Step 1]
2. [Step 2]
3. [Step 3]
```

---

## Developer Notes

### For Developers Updating Screens

When adding RTL support to screens:

1. **Use the utilities:**
   ```typescript
   import { createRTLAwareStyles, getFlexDirection } from '../../styles/rtlStyles';
   ```

2. **Convert StyleSheet.create:**
   ```typescript
   // Before
   const styles = StyleSheet.create({ row: { flexDirection: 'row' } });
   
   // After
   const styles = createRTLAwareStyles(() => ({ row: { flexDirection: 'row' } }));
   ```

3. **Test both directions:**
   - English: Default LTR
   - Arabic: Full RTL with reversed rows and right-aligned text

---

## Success Criteria ✅

The RTL implementation is **successful** when:

- ✅ App launches in English with LTR layout
- ✅ Clicking `العربية` switches to full Arabic with RTL
- ✅ All screens render correctly in both directions
- ✅ Language choice persists after app close/reopen
- ✅ No crashes or errors in RTL mode
- ✅ Performance remains smooth
- ✅ All text properly translated and aligned
- ✅ Navigation and tabs work correctly

---

## Need Help?

**Issues or questions?** Refer to:
- `RTL_IMPLEMENTATION_GUIDE.md` - Comprehensive implementation docs
- `RTL_COMPLETE_SUMMARY.md` - Complete change summary
- `src/utils/rtlUtils.ts` - Available RTL utilities
- `src/styles/rtlStyles.ts` - RTL stylesheet helpers

---

**Last Updated:** 2026-06-13
**Status:** ✅ Ready for Testing
