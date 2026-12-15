# 🪐 Orbit AI

**Orbit AI** is an intelligent, universal browser extension (Manifest V3) featuring a contextual circular ("Donut") menu, a floating AI dialog box, and an interactive screen-freeze OCR tool to extract, rewrite, translate, and listen to text and images from any webpage or video using local or online AI.

---
- Current version: `v6.2`<img width="1840" height="857" alt="Capture d&#39;écran 2026-12-10 130711" src="https://github.com/user-attachments/assets/5c15144e-3b5a-496d-9341-e0bb6bd112f8" />


## ✨ Key Features

### 📷 Screen-Freeze OCR Capture & Interactive Zoom (`Shift + X`)
- **Freeze Any Page or Video**: Press **`Shift + X`** (customizable in Options) while watching YouTube or browsing any site (including fullscreen) to instantly freeze the current frame.
- **Smooth Mouse-Wheel Zoom (`1.0x` – `8.0x`)**: Scroll with the mouse wheel to zoom right toward your cursor and enlarge small text or URLs; middle-click drag to pan.
- **Region Selection & Strict OCR Extraction**: Click and drag a rectangle over the text or link you want to extract.
- **Smart AI Routing**:
  - **Local AI (LM Studio / Ollama)**: Runs OCR directly in the floating card with **automatic clipboard copy** and zero new tabs.
  - **Online AI (Gemini, ChatGPT, Claude)**: Opens your selected AI tab, attaches the cropped capture, and injects a strict OCR-only prompt to extract only the raw text or URL.

### 🎯 Contextual Circular Menu (Donut)
- **Text Mode**: Hold the configured key (default `Shift`) while selecting text to bring up the circular menu.
- **Vision Mode (Image)**: Long-press right-click on any web image to access visual actions:
  - 📄 **Extract Text (OCR)**
  - 👁️ **Describe Image**
  - 🎨 **Generate Prompt** (optimized for Midjourney v6, Flux.1, DALL-E 3)
  - 🔍 **Deep Analysis**
- **Quick Text Actions**: Rewrite, Summarize, Expand, Translate (FR, EN, AR), Fix Grammar, Explain.
<img width="866" height="390" alt="Capture d&#39;écran 2026-12-10 131305" src="https://github.com/user-attachments/assets/1623f5e6-dacc-4eb5-a83e-3ff073bace62" />
<img width="896" height="791" alt="Capture d&#39;écran 2026-12-10 131333" src="https://github.com/user-attachments/assets/16d115bf-0cf5-4b5f-ae13-69ada8f057f8" />



### 💬 Floating Dialog & Streaming
- **Real-Time Streaming**: Responses stream live directly into a sleek, draggable floating card on the page.
- **Built-in Actions**:
  - 🔄 **Replace** the selected text directly on the page.
  - 📋 **Copy** the result in one click.
  - 🌐 **Translate** OCR-extracted text into French, English, or Arabic (with automatic RTL layout detection for Arabic).
  - 🔀 **Visual Diff**: Compare the original text and the generated output word by word.
  - 🤏 **Quick Refinements**: *Shorter*, *Longer*, *More Professional*, *Regenerate*.
  - 🕒 **Built-in History**: Access your last 25 generations.

### 🔊 High-Definition Text-to-Speech (HD Studio)
- Smooth, natural-sounding multilingual audio playback (French, Arabic, English, etc.) via HD audio streaming.
- Adjustable playback speed (`0.5x` to `2.0x`) in the extension settings.

### 🤖 Dual AI Engine (Local & Online)
- **Local AI (LM Studio / OpenAI-compatible server)**: 100% private execution on your machine (`http://127.0.0.1:1234/v1`) with separate model selection for Text and Vision.
- **Online AI**: Direct integration with **Gemini**, **ChatGPT**, and **Claude** with automatic text and image injection.

<img width="952" height="807" alt="Capture d&#39;écran 2026-12-10 130758" src="https://github.com/user-attachments/assets/6ef820c1-fc04-427f-bd31-f83faeb3b264" />


---

## 🛠️ Installation (Developer Mode)

1. Download or clone this repository:
   ```bash
   git clone https://github.com/your-username/orbit-ai.git
   ```
2. Open your browser (Chrome, Brave, Edge) and go to `chrome://extensions/` (or `brave://extensions/`).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the project folder.

---

## ⚙️ Configuration

Click the **Orbit AI** icon in the toolbar to open the options page:
- Choose your default AI provider (Local or Online).
- Configure your local server URL and Text / Vision models.
- Enable/disable **Screen-Freeze OCR Capture** and customize its keyboard shortcut (default: `Shift + X`).
- Customize your menus, prompts, Donut trigger key, and text-to-speech playback speed.

---

## 📁 Project Structure

- `manifest.json` — Extension Manifest V3 configuration (`<all_urls>`, `activeTab`, `tabs`, `storage`, `contextMenus`)
- `background.js` — Service worker (local AI requests, streaming, HD TTS, screen capture, context menus)
- `donut.js` — Circular menu, screen-freeze zoom/crop overlay, and floating card UI
- `constants.js` — Default menus and prompts
- `injector.js` — Automatic prompt and image injection on Gemini, ChatGPT, and Claude
- `options.html` / `options.js` — Settings interface and shortcut recorder

---

## 👤 Author

**Chemce eddine**  
- Current version: `v6.3`
