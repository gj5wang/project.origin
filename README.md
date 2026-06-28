# ᯓ★ ProjectOrigin

This is an AR app that helps you learn Mandarin Chinese. You point your camera at stuff around you and it tells you the Chinese word for it, how to say it, and some cool history or cultural facts about it. If you scan something like a mooncake or a lantern it will also show a 3D model with the legend behind it.

---

## What it does

You tap the camera and it scans whatever is in front of you. It works for basically anything, not just Chinese cultural items. You can scan a cup, an apple, your phone, a plant, anything. It will give you the Chinese characters, the pinyin pronunciation, and say the word out loud. Then you can tap to see the cultural context. If the item has a legend (like mooncake, lantern, or dragon boat) you will see a 3D model you can rotate around.

---

## How the familiarity system works

After each scan you see three buttons: Unfamiliar, Neutral, and Familiar. Pressing them changes your familiarity level which goes from 0 to 20. The app saves your level so it carries over every time you open the app. The higher your level gets the more Chinese shows up in the descriptions instead of English.

This is what each level looks like:

| Level | Stage | What you see |
|-------|-------|--------------|
| 0 to 2 | Beginner | Everything is in English |
| 3 to 6 | Beginner Plus | English with 1 or 2 Chinese words thrown in like "The 红包 (hóng bāo) is a red envelope" |
| 7 to 10 | Intermediate | Mostly English but with 3 to 5 Chinese words mixed in with pinyin |
| 11 to 15 | Intermediate High | Half Chinese half English sentences mixed together |
| 16 to 20 | Advanced | Almost all Chinese with a little English in parentheses to help |

So the more you press Familiar the more Chinese you will see in descriptions. If something is too hard you press Unfamiliar and it steps back a little. Your progress saves so you do not have to start over every time.

---

## Tech stack

- Expo SDK 54 with Expo Router v6 and React Native 0.81.5. 
- NativeWind v4 for styling. expo-camera for scanning. 
- expo-speech for saying the Chinese words out loud using the iOS voice. 
- expo-gl and expo-three for the 3D models. 
- Groq API with the llama-4-scout vision model for identifying objects and generating cultural context. 
- AsyncStorage to save your familiarity level.

---

## How to run it

You need Node.js 18 and a real iPhone since the camera does not work in the simulator.

```bash
npm install
npx expo start
```

Scan the QR code in Expo Go and it should work. If something looks broken after you change code run this instead:

```bash
npx expo start --clear
```

---

## API key

The app calls Groq directly from your phone, no backend needed. The API key is in services/groq.ts which is gitignored so it will not get pushed to GitHub. If you want to use your own key just replace GROQ_API_KEY in that file.

---

## Project structure

```
app/
  _layout.tsx              # fonts and splash screen setup
  (onboarding)/            # welcome and setup screens
  (tabs)/
    index.tsx              # main camera screen
components/
  GlOverlay.tsx            # 3D model viewer
  TranslationOverlay.tsx   # the card that shows translation and buttons
  WelcomeOverlay.tsx       # first time you open the app
  SunnyChat.tsx            # chat with the Sunny mascot
constants/
  theme.ts                 # app colors
services/
  groq.ts                  # all the scanning and AI stuff (gitignored)
  userPreferences.ts       # saves user settings
  srs.ts                   # spaced repetition for vocab
objects/                   # 3D model files
assets/images/             # app icons and images
```

---

## Adding new 3D models

Put your .glb file and texture .jpg in the objects folder. Then add it to FOLKLORE_CONTENT in app/(tabs)/index.tsx and add the keyword to getFolkloreKey() and the models useMemo in the same file.
