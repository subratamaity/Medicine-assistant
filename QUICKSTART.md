# QUICK START GUIDE - Phase 1

## 🎯 Objective
Get the Medicine Assistant running locally and verify the home screen works with language switching.

## ⏱️ Time Required
5-10 minutes

## 📋 Prerequisites Checklist

Before starting, ensure you have:

```
✅ Windows 10/11 or Mac/Linux
✅ Node.js 16+ installed (https://nodejs.org/)
✅ npm installed (comes with Node.js)
✅ VS Code or any text editor
✅ Modern web browser (Chrome recommended)
```

Verify Node.js is installed:
```bash
node --version
npm --version
```

Both should show version numbers, not "command not found".

## 🚀 Step 1: Navigate to Project

Open PowerShell or Terminal and run:

```bash
cd "C:\Users\SM00968919\Documents\mongo-ai-tool\AL ML\Medicine-Assistant"
```

Verify you're in the right directory:
```bash
dir  # or ls on Mac/Linux
```

You should see these folders/files:
- src/
- public/
- index.html
- package.json
- README.md
- vite.config.ts

## 📦 Step 2: Install Dependencies

Run:
```bash
npm install
```

This will:
- Create a `node_modules/` folder (~500MB)
- Take 2-5 minutes depending on internet
- Download React, Vite, Tailwind, and other libraries

**Output should end with:** `added X packages in Y seconds` ✅

If you see errors:
1. Check internet connection
2. Try `npm cache clean --force`
3. Try `npm install` again

## 🏃 Step 3: Start Development Server

Run:
```bash
npm run dev
```

Expected output:
```
  VITE v5.0.8  ready in XXX ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

Your browser should automatically open to `http://localhost:5173/`.

If browser doesn't open automatically, manually visit: **http://localhost:5173/**

## 🧪 Step 4: Test the Application

### Home Screen Should Display:
1. **Header** - "Medicine Assistant" title in blue box
2. **Language Selector** - Three buttons: English, हिंदी, বাংলা
3. **Instructions** - Text about scanning medicines
4. **Action Buttons** - 📷 Scan Medicine, 💊 My Medicines
5. **Safety Warning** - Yellow box with disclaimer

### Interactive Testing:

**Test Language Switching:**
- Click "हिंदी" button
  - Interface should change to Hindi
  - App name should show as "दवा सहायक"
  - All text should be in Hindi
  
- Click "বাংলা" button
  - Interface should change to Bengali
  - All text should be in Bengali
  
- Click "English" button
  - Interface should switch back to English

**Test Responsiveness:**
- Press `Ctrl + Shift + M` to open mobile view
- Drag the viewport width slider left and right
- Interface should reflow smoothly
- Buttons should remain clickable

**Test Buttons:**
- Click "Scan Medicine" button
  - Should show "Scanner Coming Soon" message
  - "Back to Home" button should appear
  
- Click "My Medicines" button
  - Should show "My Medicines Coming Soon" message
  - "Back to Home" button should appear

**Test Language Persistence:**
- Select Hindi (हिंदी)
- Press F5 to refresh page
- Interface should still be in Hindi ✓

## 🐛 Troubleshooting

### "Cannot find module" error
```bash
# Delete node_modules and reinstall
rmdir node_modules -Force -Recurse  # Windows
npm install
npm run dev
```

### Port 5173 already in use
```bash
# Kill the process and start again
# Or use a different port
npm run dev -- --port 5174
```

### Nothing appears in browser
1. Check console: Press `F12` → Console tab
2. Look for red errors
3. Try hard refresh: `Ctrl + Shift + Delete`
4. Check URL is correct: `http://localhost:5173/`

### Buttons not clickable
- Ensure JavaScript is enabled in browser
- Check DevTools Console for errors (F12)
- Try a different browser

## 📸 Browser DevTools

Press `F12` to open DevTools:

**Console Tab** (Cmd+Option+J on Mac)
- Should be clean, no red errors
- May show some info messages (OK)

**Sources Tab**
- Can see your source files
- Good for debugging

**Elements Tab**
- Inspect HTML structure
- Check CSS is applied

## ✅ Success Checklist

After completing setup, verify:

- [ ] `npm install` completed successfully
- [ ] `npm run dev` runs without errors
- [ ] Home page loads in browser
- [ ] All text is visible and readable
- [ ] Language buttons work (English, हिंदी, বাংলा)
- [ ] Language choice persists after refresh
- [ ] Buttons are clickable
- [ ] Mobile view works (Ctrl+Shift+M)
- [ ] No console errors (F12)
- [ ] Safety warning is visible

## 🎓 What You Just Did

You've successfully:
1. ✅ Set up a React + Vite + TypeScript project
2. ✅ Configured Tailwind CSS for styling
3. ✅ Created a multilingual UI system
4. ✅ Built a responsive home screen
5. ✅ Implemented language persistence with localStorage

## 🔄 Stopping the Server

Press `Ctrl + C` in Terminal to stop development server.

## 📝 Next Steps

**When you're ready for Phase 2 (Medicine Scanner):**

Confirm Phase 1 works → Proceed to Phase 2: Scanner & OCR

---

## 💡 Tips

- **Keep server running** while developing
- **Save files** in src/ and changes appear instantly
- **Console errors** often point to the exact issue
- **Mobile testing** helps ensure elderly users can use it

## 🎯 Remember

- This project has **₹0 budget** ✅
- Using only **FREE tools and libraries** ✅
- All data is **stored locally** ✅
- **No paid APIs** required ✅

---

**Questions?** Check README.md for detailed documentation.

Good luck! 🚀
