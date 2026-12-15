# 🪐 Orbit AI

**Orbit AI** is an intelligent, universal browser extension (Manifest V3) featuring a contextual circular ("Donut") menu and a floating dialog box to interact instantly with your text and images using AI (local or online).

---
- Current version: `v6.2`<img width="1840" height="857" alt="Capture d&#39;écran 2026-12-10 130711" src="https://github.com/user-attachments/assets/5c15144e-3b5a-496d-9341-e0bb6bd112f8" />


## ✨ Key Features

### 🎯 Contextual Circular Menu (Donut)
- **Text Mode**: Hold the configured key (default `Shift`) or Long-press right-click while selecting text to bring up the circular menu.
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
- **Online AI**: Direct integration with **Gemini**, **ChatGPT**, and **Claude** with automatic prompt injection.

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
- Customize your menus, prompts, and shortcuts.
- Adjust text-to-speech playback speed.

---

## 📁 Project Structure

- `manifest.json` — Extension Manifest V3 configuration
- `background.js` — Service worker (local AI requests, streaming, HD TTS, context menus)
- `donut.js` — Circular menu and floating card UI
- `constants.js` — Default menus and prompts
- `injector.js` — Automatic prompt injection on Gemini, ChatGPT, and Claude
- `options.html` / `options.js` — Settings interface and logic

---

## 👤 Author

**Chemce eddine**  
- Current version: `v6.2`
