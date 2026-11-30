# 🏥 Medicine Assistant - Multilingual PWA

**AI-Powered Medicine Assistant** is a free, open-source Progressive Web App that helps users identify, understand, and manage medicines with multilingual support (English, Hindi, Bengali).

## ✨ Features

- 📱 **Progressive Web App** - Works on desktop, tablet, and mobile
- 🌍 **Multilingual Support** - English, Hindi, Bengali
- 📸 **Camera-Based Scanning** - Scan medicine strips and packaging
- 🔍 **On-Device OCR** - PaddleOCR with a Tesseract fallback; photos are processed locally
- 💊 **Automatic Medicine Lookup** - Matches name candidates locally, checks Tata 1mg and PharmEasy product listings through an optional Cloudflare Worker, then falls back to RxNorm/openFDA
- 🔊 **Voice Assistance** - Text-to-speech in multiple languages (Phase 4)
- 💾 **Offline Storage** - IndexedDB-based local medicine records (Phase 4)
- 🎯 **Elderly-Friendly UI** - Large buttons, simple navigation, high contrast
- 💰 **Completely Free** - No paid APIs, no subscriptions, no hidden costs
- 🔒 **Privacy-First** - Photos/OCR stay on-device; only the detected name is sent for online lookup

OCR runs on the device and currently focuses on English/Latin text. The first
scan downloads OCR models, which are cached for later offline scans. Online
lookup sends only medicine-name candidates; photos and raw OCR text are not
uploaded or shown. When configured, the Cloudflare Worker indexes product URLs
from Tata 1mg's public drug/OTC sitemap shards and PharmEasy's prescription
sitemap. It does not use 1mg's or PharmEasy's search/API routes. For Tata 1mg,
the Worker stores sitemap URLs and slugs, fetches only a matching public page,
and returns structured factual fields with a source link; it does not copy
editorial descriptions or health claims. The 1mg index is refreshed in the
background and may take several hours to cover all sitemap shards after its
first start. Clinical details are shown only when available from a checked
public medicine source. RxNorm/openFDA may not list regional products. Missing
fields are marked unavailable, not guessed. A detected name or database result
is not a confirmed identification or medical advice. Always verify the
medicine name and strength against the package and ask a pharmacist if unsure.

## 📋 Project Structure

```
Medicine-Assistant/
├── src/
│   ├── components/
│   │   └── Home/
│   │       ├── Home.tsx           # Main home screen
│   │       └── LanguageSelector.tsx
│   ├── services/                  # (Coming in future phases)
│   │   ├── ocrService.ts
│   │   ├── medicineService.ts
│   │   ├── storageService.ts
│   │   └── voiceService.ts
│   ├── data/
│   │   └── medicineCatalogue.ts   # Medicine database
│   ├── i18n/
│   │   ├── en.ts                  # English translations
│   │   ├── hi.ts                  # Hindi translations
│   │   ├── bn.ts                  # Bengali translations
│   │   └── i18nService.ts
│   ├── styles/
│   │   └── globals.css
│   ├── App.tsx                    # Main app component
│   └── main.tsx                   # React entry point
├── public/
│   ├── manifest.json              # PWA manifest
│   └── icons/                     # App icons
├── index.html                     # HTML entry point
├── vite.config.ts                 # Vite configuration
├── worker/                        # Optional Cloudflare medicine lookup backend
├── tsconfig.json                  # TypeScript config
├── tailwind.config.js             # Tailwind CSS config
└── package.json
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** 16+ (Download from https://nodejs.org/)
- **npm** (Comes with Node.js)
- **Git** (For version control)
- A modern web browser (Chrome, Firefox, Safari, Edge)

### Installation

1. **Navigate to the project directory:**

```bash
cd "C:\Users\SM00968919\Documents\mongo-ai-tool\AL ML\Medicine-Assistant"
```

2. **Install dependencies:**

```bash
npm install
```

This will install:
- `react` and `react-dom` - UI framework
- `vite` - Build tool
- `tailwindcss` - Styling
- `vite-plugin-pwa` - PWA support
- `tesseract.js` - OCR (Phase 2)
- TypeScript tools and development dependencies

### Running Development Server

```bash
npm run dev
```

The application will:
- Start on `http://localhost:5173`
- Automatically open in your default browser
- Hot-reload when you save files

### Optional Pharmacy Lookup Worker

The static GitHub Pages app cannot read pharmacy pages directly because of
browser CORS restrictions. The Worker performs best-effort lookups against
Tata 1mg's public drug/OTC sitemap index and PharmEasy's published
prescription-medicine sitemap. The 1mg sitemap URL index is stored in Cloudflare
D1 and refreshed by a scheduled Worker run; matched pages are fetched only to
parse structured product facts. The Worker does not call either site's
restricted `/search` or `/api` routes, and it does not return 1mg editorial
descriptions, uses, dosage instructions, side effects, or health claims. Lookup
coverage depends on the public sitemap and structured fields and is not
guaranteed.

For local development, start the Worker in one terminal:

```bash
npm run worker:dev
```

In another terminal, create `.env.local` in the project root:

```dotenv
VITE_MEDICINE_LOOKUP_API=http://127.0.0.1:8787
```

Then start the app with `npm run dev`. The Worker allows localhost and the
project's GitHub Pages origin by default; update
`worker/wrangler.toml` if you use a different app origin.

Before deploying, apply the D1 schema to the configured Cloudflare account:

```bash
npm run worker:migrate
```

Then authenticate with `npx wrangler login` and deploy:

```bash
npm run worker:deploy
```

Set the returned Worker URL as the GitHub Actions repository variable
`VITE_MEDICINE_LOOKUP_API` (Settings → Secrets and variables → Actions →
Variables). The Pages workflow passes this variable into the frontend build.
The Worker is deployed separately from the GitHub Pages app; it is not deployed
automatically by the Pages workflow. The first complete 1mg sitemap indexing
cycle can take several hours; subsequent scheduled cycles keep the URL index
current.

### Building for Production

```bash
npm run build
```

This creates an optimized production build in the `dist/` folder.

### Preview Production Build

```bash
npm run preview
```

This serves the production build locally to verify it works correctly.

## 🧪 Testing Phase 1

After running `npm run dev`, you should see:

1. **Home Screen**
   - Title: "Medicine Assistant" (centered, large)
   - Description text below title
   
2. **Language Selector**
   - Three buttons: English, हिंदी, বাংলা
   - Click any button to change the entire interface

3. **Instructions**
   - Text about pointing camera at medicine
   - Changes based on selected language

4. **Main Action Buttons**
   - 📷 Scan Medicine (large, blue)
   - 💊 My Medicines (medium-blue)
   - Both buttons are touchable and accessible

5. **Safety Warning**
   - Yellow warning box at bottom
   - Safety notes and disclaimer

6. **Responsive Design**
   - Try resizing browser window
   - Try on mobile device (use DevTools Ctrl+Shift+M)
   - Interface should adapt smoothly

### Manual Testing Checklist

- [ ] Home page loads without errors
- [ ] All three languages work (English, Hindi, Bengali)
- [ ] Language choice persists after refresh (F5)
- [ ] All buttons are clickable
- [ ] Text is large and readable
- [ ] High contrast between text and background
- [ ] Works on desktop, tablet, and mobile viewports
- [ ] No console errors (F12 → Console tab)

## 📱 Browser DevTools Testing

Press `F12` to open DevTools, then:

1. **Console Tab** - Should show no errors
2. **Device Toolbar** - Click Ctrl+Shift+M to test mobile view
3. **Responsive** - Test various screen sizes (320px, 768px, 1024px)
4. **Network** - Check no network errors occur

## 🛠️ Technology Stack

### Frontend
- **React.js 18** - UI framework
- **TypeScript** - Type-safe JavaScript
- **Vite** - Next-gen build tool (10x faster than Create React App)
- **Tailwind CSS** - Utility-first CSS framework

### PWA
- **vite-plugin-pwa** - PWA support
- **Service Worker** - Offline support (Phase 5)
- **Web App Manifest** - Install support

### Styling
- **Tailwind CSS** - 7KB of utility classes
- **PostCSS** - CSS processing

### Browser APIs and OCR
- **PaddleOCR** - On-device OCR; model assets are copied from installed dependencies during dev/build
- **Tesseract.js** - On-device fallback OCR
- **IndexedDB** - Local storage for saved medicines
- **Web Speech API** - Text-to-speech

## 📊 Free Services Verification

| Service | FREE Tier | Used For | Alternative |
|---------|-----------|----------|-------------|
| Node.js | ✅ Yes | Development | - |
| npm | ✅ Yes | Package manager | - |
| Vite | ✅ Yes | Build tool | Webpack, Parcel |
| React | ✅ Yes | UI framework | Vue, Angular |
| Tailwind | ✅ Yes | CSS | Bootstrap |
| PaddleOCR / Tesseract.js | ✅ Yes | On-device OCR | - |
| Cloudflare Pages | ✅ Yes (Free tier) | Hosting | Vercel, Netlify |
| GitHub | ✅ Yes (Public) | Repository | GitLab, Gitea |
| Browser APIs | ✅ Yes | Camera, Storage, TTS | - |

**Total Initial Cost: ₹0** ✅

## 📝 Development Phases

### ✅ Phase 1: Setup & Home Screen (done)
- React + Vite + TypeScript setup
- Home screen UI
- Language selector
- Responsive design

### ✅ Phase 2: Medicine Scanner (in progress)
- Live camera capture (`getUserMedia`) and image upload
- On-device PaddleOCR with Tesseract fallback, grayscale/contrast processing, denoising, sharpening, and multiple OCR passes
- OCR remains internal; fuzzy candidate extraction and local matching run automatically, followed by public RxNorm/openFDA lookup when needed
- Successful online records are cached locally for 30 days; photos and OCR text are never cached by the lookup service
- Online lookup requires internet; only the detected name is sent, never the photo
- Product coverage is not comprehensive and OCR-derived names must be verified

### ✅ Phase 3: Catalogue & Medicine Matching (done)
- Demo catalogue of 7 common medicines in `src/data/medicineCatalogue.ts` (English, Hindi, Bengali; no dosage instructions)
- Matching in `src/services/medicineService.ts`: whole-word generic-name match, exact multi-word brand aliases, small OCR-typo tolerance, and strength check
- Montelukast 4 mg includes the “Montair” brand alias; the “Montair LC” label is explicitly excluded to avoid mapping a different product. A different detected strength triggers a warning and blocks saving.
- Montelukast uses and safety text are a brief educational summary based on [MedlinePlus](https://medlineplus.gov/druginfo/meds/a600014.html) and the [FDA boxed warning](https://www.fda.gov/drugs/drug-safety-communications/fda-requires-boxed-warning-about-serious-mental-health-side-effects-asthma-and-allergy-drug). Have a pharmacist and native speakers verify the entry and translations before real-world use.
- Results are always "possible matches", never "confirmed". A different strength on the pack triggers a warning, and no match shows an uncertainty message
- **The catalogue text is demonstration data and the Hindi/Bengali wording is unreviewed. Have a pharmacist/doctor and native speakers verify it before any real use.**
- To add a medicine, add one entry to `medicineCatalogue` (one strength per entry); leave `manufacturer` empty unless verified

### ✅ Phase 4: Voice & Storage (CURRENT)
- Read aloud with the browser's built-in Speech Synthesis (`src/services/voiceService.ts`). It uses a voice matching the selected language (en-IN/hi-IN/bn-IN, falling back to any voice of that language). If none is installed it shows a message instead of reading in the wrong accent.
- **Free-tier limitation:** voices come from the user's device. Hindi and especially Bengali voices may be missing on some phones/PCs (they usually need installing in the OS language/voice settings).
- Saved medicines live in IndexedDB (`src/services/storageService.ts`), on the user's device only. Only the catalogue id (and an optional photo, resized to 800px) is stored, so text always shows in the current language.
- Saving is blocked when the strength on the pack differs from the catalogue entry. Photos are saved only if the user ticks the box.

### ✅ Phase 5: PWA Conversion (done)
- Vite PWA generates a service worker and web app manifest for production builds
- The app shell is precached; OCR models and WASM assets are cached after first use, enabling later offline scans
- Offline-ready, install, and update notices are integrated into the interface
- The `Scan Medicine` manifest shortcut opens the scanner
- Install behavior still needs verification on target browsers and devices

### Phase 6: Deployment
- GitHub repository setup is prepared
- GitHub Pages deployment workflow is prepared in `.github/workflows/deploy-pages.yml`
- Testing & verification
- Pushing `main` to GitHub triggers build and deployment

## 🔐 Safety & Disclaimers

**This application is NOT for medical diagnosis or treatment.**

- Never identify medicines by color or shape alone
- Always consult a pharmacist or doctor
- This is an educational tool only
- Never use this for self-diagnosis
- Always verify with professional medical advice

## 📄 License

This project is provided as-is for educational purposes. No specific license is applied yet.

## 🤝 Contributing

This is a personal learning project. Improvements and suggestions are welcome through GitHub Issues.

## 📞 Support

For issues, questions, or feedback:
1. Check this README
2. Review browser console (F12)
3. Check network tab for errors
4. Verify dependencies are installed (`npm install`)

## 🎯 Next Steps

1. Verify medicine name extraction against clear and difficult package photos
2. Expand online medicine sources, especially for regional and combination products
3. Have all medicine information and translations reviewed by qualified professionals

---

**Made with ❤️ for accessible healthcare information**

v0.1.0 • Phase 1 Complete
