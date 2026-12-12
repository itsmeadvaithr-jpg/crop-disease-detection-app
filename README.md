# CropGuard 🌿 — Offline-Capable Agritech PWA

CropGuard is a production-quality Progressive Web App (PWA) designed for smallholder farmers. It offers camera-based crop disease diagnosis powered by Google Gemini Vision API, client-side DBSCAN disease hotspot mapping, agricultural weather and spray window recommendations, an offline treatment advisor, and government agricultural scheme discovery.

---

## Key Features

1. **Camera Disease Scanner**:
   - Live camera capture or gallery upload.
   - Client-side image compression (~1024px, JPEG 0.8) and quality check (blur / darkness warnings).
   - Google Gemini Vision diagnosis with strict JSON schema validation.
   - On-device offline fallback classifier when disconnected.
   - Color-coded confidence gauge (Green >80%, Amber 60-80%, Red <60%).
   - One-tap Web Speech API audio readout for farmers.

2. **Interactive Disease Hotspot Mini-Map**:
   - Full Leaflet map with OpenStreetMap tiles.
   - **Click/tap anywhere on the map or drag the pin to set your exact farm location**.
   - GPS Locate button to center on current device location.
   - Real-time client-side DBSCAN clustering (default $\varepsilon = 500\text{ m}$, $\text{minPts} = 3$) for disease cases.
   - Cluster tap details showing case count, dominant severity, and outbreak trends.
   - One-click **Offline Map Download (20km radius)** cached directly in `CacheStorage`.

3. **Context-Aware Farming AI Assistant**:
   - Multi-turn conversational chat powered by Gemini.
   - **Automatically injects context from the farmer's latest plant scan** (crop, disease, confidence, symptoms).
   - Pre-populated quick prompts for low-literacy users.
   - Step-by-step onboarding for getting and testing a free Google AI Studio key.

4. **Curated Treatment & Safety Advisor**:
   - Top 20 crop diseases (Tomato, Potato, Rice, Wheat, Cotton, Maize, Banana, Chilli).
   - Organic & cultural controls listed first.
   - Chemical options with active ingredients, exact dosage per liter, application method, spray interval, Pre-Harvest Interval (PHI), and Re-entry Interval (REI).
   - PPE, pollinator/bee protection, and emergency poison hotline (`1800-116-117`).

5. **Live Agricultural Weather**:
   - Open-Meteo API (free, no key required) using farm coordinates.
   - 7-day forecast with humidity, wind speed, and rain probability.
   - Automatic disease risk calculation (High Fungal Spore Risk, Bacterial Blight Risk).
   - Spray window advisory: warns against spraying in high winds (>15 km/h) or before rain.
   - Cached offline with "Last updated X hours ago" badge.

6. **Government Schemes & Eligibility Checklist**:
   - Verified schemes: PM-KISAN, PMFBY Crop Insurance, Kisan Credit Card (KCC), Soil Health Card, PMKSY Micro-Irrigation, SMAM Farm Machinery.
   - Filter by category and state.
   - Interactive "Am I eligible?" checklist modal.
   - Official portal links with verification dates.

7. **Farmer Analytics Dashboard**:
   - Summary cards: Total scans, healthy ratio, top disease, nearby hotspots.
   - Recharts visual charts: Disease frequency bar chart & severity distribution.
   - **Export Scan History to CSV** with one click.

---

## Getting a Free Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Sign in with your standard Google Account.
3. Click **"Get API key"** and choose **"Create API key in new project"**.
4. Copy your key (starts with `AIzaSy...`).
5. In CropGuard, open the **"Ask AI"** tab or **"Settings"** tab, paste the key into the input box, and tap **"Test Key"** followed by **"Save Key"**.
6. The key is stored locally in your browser's IndexedDB and is never sent to any server other than Google's API.

---

## Local Development & Running

Because PowerShell restricts scripts on some Windows systems, use `npm.cmd` or standard Command Prompt:

```powershell
# 0. Install dependencies and set up your environment file
npm.cmd install
copy .env.example .env   # then paste your Gemini API key inside .env

# 1. Start development server
npm.cmd run dev
```

Open `http://localhost:5173` in your browser.

```powershell
# 2. Run Vitest Unit Tests
npm.cmd test

# 3. Build for Production (PWA)
npm.cmd run build

# 4. Preview Production Build
npm.cmd run preview
```

---

## Testing Offline Mode

1. Open `http://localhost:5173` in Google Chrome or Edge.
2. Open DevTools (`F12`), go to the **Network** tab, and toggle the dropdown from **No throttling** to **Offline**.
3. Observe the top bar change to a red **"Offline"** pill and the amber banner appear.
4. Go to the **"Scan"** tab, capture a photo or tap **"Sample Diseased Tomato Leaf"**, and click **"Run Disease Analysis"**.
5. The on-device fallback classifier provides an immediate provisional diagnosis and automatically places the scan into the offline `syncQueue`.
6. Switch Network back to **Online** (or click **"Sync Now"** in the banner) to verify that CropGuard automatically syncs with Gemini Vision and reconciles the scan result!

---

## Deployment Instructions

### Vercel
```bash
npm install -g vercel
vercel
```

### Netlify
```bash
npm install -g netlify-cli
netlify deploy --prod --dir=dist
```

### Firebase Hosting
```bash
firebase init hosting
# Set public directory to: dist
# Configure as single-page app: Yes
firebase deploy --only hosting
```

---

## Known Limitations & Roadmap

- **On-Device TFLite Model**: The current offline fallback uses an offline rule-based knowledge classifier. The roadmap includes compiling a lightweight quantized PlantVillage MobileNet model via ONNX/TFLite Web for full offline vector inference.
- **Community Hotspot Sync**: Currently, hotspots are clustered locally using Dexie. A production version would feature an opt-in privacy-preserving backend sync (using coarse $1\text{ km}$ grid hashing) to crowd-source regional outbreak alerts.
- **SMS / USSD Voice Fallback**: Integrate with Twilio / Exotel to send SMS disease alerts and treatment summaries to feature phones without internet access.
