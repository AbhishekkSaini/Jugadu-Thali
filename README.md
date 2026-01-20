
# 🥘 Jugaadu Thali

A high-end, budget-first, low-effort Indian meal planning engine that negotiates constraints with Zomato-style wit and high-level AI reasoning.

## 🚀 Key Features

- **Budget-First Strategy**: Negotiates a full 3-day thali strategy within your specified budget (₹300 - ₹3000).
- **Deep Thinking Architecture**: Leverages Gemini 3 Pro's reasoning to optimize ingredient reuse across 9 meals.
- **Real-time Market Intel**: Uses Google Search Grounding to check current vegetable and pulse prices.
- **Pantry Audit & Locks**: Lock specific items (🔒) to serve as anchors for your 3-day reuse logic.
- **Interactive AI Chatbot**: A dedicated "Jugaadu Assistant" for cooking tips and recipe modifications.
- **Smart Scheduling**: Automatically calculates prep and cook times to hit your target dinner window.
- **Calendar Export**: Sync your strategy directly to Google Calendar or export as an `.ICS` file.

## 🛠️ Local Setup

1. **Clone the repository**
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure API Key**:
   - Create a `.env` file in the root directory.
   - Add your Gemini API key: `API_KEY=your_key_here`.
4. **Launch the app**:
   ```bash
   npm start
   ```

## 🔒 Security

This project uses environment variables (`process.env.API_KEY`) to handle sensitive data. The API key is injected at runtime and is **never** hardcoded in the repository. The `.gitignore` file is pre-configured to exclude your local `.env` files.

## 🏛️ Tech Stack

- **Core**: React 19, TypeScript
- **AI Engine**: Google Gemini 3 (Pro & Flash)
- **Styling**: Tailwind CSS
- **Design**: Playfair Display (Serif) & Outfit (Sans)
- **Accessibility**: 90%+ A11y Standards Compliant
