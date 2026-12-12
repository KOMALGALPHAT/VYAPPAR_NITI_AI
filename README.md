# VyapaarNiti AI — Smart Retail Pricing, Udhaar Khata & Digital Dukaan

> **A complete business intelligence, smart pricing, digital khata (Udhaar Manager), and customer storefront platform built for Indian local kirana and retail shops.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20VyapaarNiti%20AI-EA580C?style=for-the-badge)](https://ais-pre-pa7tjpvdzvkwgjyd46wmi4-767651324260.asia-east1.run.app)

![VyapaarNiti AI Digital Dukaan](src/assets/images/hero_digital_dukaan_1797059999831.jpg)

---

## Quick Judge Evaluation Guide (Test in 2 Minutes — No Setup Needed)

Judges can evaluate **VyapaarNiti AI** live immediately using the hosted link above — **all 14 Indian grocery products, studio photos, pricing benchmarks, orders, monthly ration lists, and udhaar khata records come pre-loaded.**

### Option A: 1-Click Guided Live Demo (Recommended)
1. Open the **[Live App](https://ais-pre-pa7tjpvdzvkwgjyd46wmi4-767651324260.asia-east1.run.app)**.
2. Click **"Poora Live Product Demo Dekhein (7-Step Tour)"** on the home screen.
3. Click **"Agla Step"** (or turn on **"Auto-Play"**) to tour both the **Dukaandar Portal** and **Customer Digital Dukaan** automatically without typing or adding anything manually.

### Option B: Explore Each Role Directly
| Role | How to Enter | What to Try |
| :--- | :--- | :--- |
| **Dukaandar (Shopkeeper)** | Click **"Main Dukaandar Hoon"** → Quick Demo PIN **`1234`** (pre-filled) or Google Sign-In | Compare purchase cost vs. selling price & demo competitor rates in **Smart Pricing**, check overdue reminders in **Udhaar Manager**, update stock or upload CSV in **Products & Stock**, and inspect views vs. confirmed sales in **Demand Insights**. |
| **Customer (Grahak)** | Click **"Main Customer Hoon"** *(no login required to browse!)* | Browse all 14 real-photo products, test **Mahine ka Ration** 1-click monthly kirana repeat, compare **Nearby Shops & Distance (`km`) Savings**, and click **Cart Mein Add Karein** to see the frictionless 10-second login + auto-add checkout flow. |

---

## Problem Statement

Millions of neighborhood Indian kirana stores compete against quick-commerce apps and supermarkets without clear visibility into:
- **True Product Margins:** Shopkeepers often match competitor discounts blindly without realizing a price drops below their minimum safe profit margin.
- **Scattered Udhaar (Credit) Tracking:** Paper khata books lead to forgotten payment follow-ups and delayed cash flow.
- **High Friction for Repeat Monthly Orders:** Local households reorder the same monthly ration every month, yet online ordering feels slow and complex for non-technical shoppers.
- **No Local Value Visibility:** Customers rarely see that buying from their nearby shop saves both travel/delivery fees and time compared to distant malls or 10-minute delivery markups.

---

## Core Platform Pillars & Features

### 1. Shopkeeper Portal (`Dukaandar Dashboard`)
- **Smart Pricing Intelligence:**
  - Calculates **Purchase Cost (`₹`)**, **Selling Price (`₹`)**, **Gross Profit (`₹`)**, and **Profit Margin (`%`)** automatically (e.g., `₹80` cost → `₹100` selling = `₹20` profit, `20%` margin).
  - Enforces a **Minimum Acceptable Profit Margin Guardrail** — never recommends a price below the shopkeeper's floor without an explicit warning.
  - Compares shop prices against nearby/online competitor benchmarks *(clearly labelled as Demo Data)* and provides 1-click recommended price application and AI business coaching.
- **Udhaar Manager (Digital Khata & Reminders):**
  - Tracks pending credit (`₹`) per customer with due dates and full passbook transaction history (`+ Udhaar` / `− Jama`).
  - Surfaces **Urgent Overdue & Due-Today Reminders** inside both the Udhaar Manager and the **Aaj ka Munafa** dashboard overview.
  - Generates 1-click polite Hinglish WhatsApp/SMS reminder messages ready to copy and send.
- **Products, Stock & Bulk CSV Upload:**
  - 14 pre-loaded authentic Indian grocery items with studio product photography and automatic category photo fallback (zero empty image frames).
  - Supports adding products manually, 1-click Indian kirana quick templates, phone/PC photo upload, inline `+ / -` stock updates, and CSV bulk import.
- **Customer & Demand Insights:**
  - Interactive charts separating **Product Views & Customer Searches** from **Confirmed Sales** so interest is never misrepresented as revenue.
  - Highlights fast-moving, slow-moving, and low-stock items with plain-language Hinglish action tips.
- **Offers & Order Management:**
  - Create percentage, flat, or combo coupon offers.
  - Track and update Home Delivery and Store Pickup orders from `Received → Confirmed → Packing → Ready → Delivered`.

### 2. Customer Storefront (`Digital Dukaan`)
- **Zero-Login Browsing, Login Only at Cart:** Customers freely explore all products, prices, live stock, and offers; a simple 10-second login opens only when adding to Cart and immediately auto-adds the chosen item(s).
- **Mahine ka Ration (1-Click Monthly Kirana Repeat):**
  - Dedicated monthly ration section with pre-loaded sample household kirana list, past-order repeat tab, and ready-made Indian family packs (*Chhota Parivar*, *Poora Parivar*, *Healthy Pack*).
  - Customers can check/uncheck items, adjust quantities, save their current Cart or completed Order as next month's ration list, and add the entire list to Cart in 1 click.
- **Nearby Shops, Distance & Smart Savings Comparison:**
  - Customers pick their neighborhood locality to compare **Apna Bazaar** vs. nearby demo shops on distance (`km`), delivery/travel time (`min`), item or full-cart subtotal, travel/delivery fee, and exact **Total Asli Kharch & `₹` Bachat**.
- **Simple Indian Checkout:** Choose **Home Delivery** or **Store Pickup**, apply active coupon offers, choose Cash on Delivery / Store Payment / Simulated UPI (Demo), and track live order status.

---

## Data Transparency & Ethics

- Competitor prices, nearby shop distances/rates, starter khata records, and sample monthly ration presets are **explicitly labelled as `Demo Data` / `Demo Khata`** in the interface.
- Customer **product views and searches** are tracked separately from **confirmed sales** and never presented as purchases.
- Pricing intelligence protects shopkeeper profitability by warning whenever matching a competitor would breach the configured minimum margin.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion (`motion/react`), Lucide Icons, Chart.js (`react-chartjs-2`)
- **Backend:** Express + TypeScript (`server.ts`) with server-side Gemini AI advisory endpoint (`/api/pricing-advice`)
- **Database & Auth:** Firebase Firestore (with hardened `firestore.rules`) & Firebase Auth + instant offline-ready local persistence fallback so demos always work seamlessly

---

## Run Locally

### Prerequisites
- Node.js 20+
- npm

### Setup Steps
```bash
# 1. Clone the repository
git clone <your-repo-url>
cd <your-repo-folder>

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY inside .env (optional for core demo; required for live AI advice endpoint)

# 4. Start the full-stack development server (http://localhost:3000)
npm run dev
```

### Build & Type-Check
```bash
npm run lint   # TypeScript type-check (tsc --noEmit)
npm run build  # Production Vite build
```

---

## Project Structure

```text
├── server.ts                              # Express server + Vite middleware + /api/pricing-advice
├── firestore.rules                        # Role-based Firestore security rules
├── src/
│   ├── App.tsx                            # Role Gateway, Shopkeeper & Customer mode routing + Demo Tour
│   ├── components/
│   │   ├── RoleGatewayScreen.tsx          # Separate Shopkeeper & Customer landing gateway
│   │   ├── InteractiveDemoGuide.tsx       # 7-step 1-click Live Guided Product Demo
│   │   ├── dashboard/                     # Smart Pricing, Overview, Products, Udhaar Manager, Orders, Insights
│   │   └── storefront/                    # Digital Dukaan, Mahine ka Ration, Nearby Shops & Distance Compare
│   └── lib/
│       ├── pricingEngine.ts               # Margin, profit, min-floor guardrail & recommendation engine
│       ├── udhaarStore.ts                 # Udhaar Khata ledger, overdue detection & Hinglish reminders
│       ├── demoSeed.ts & starterData.ts   # Pre-loaded 14-product Indian kirana catalog & starter orders
│       └── useVyapaarStore.ts             # Unified Firestore + instant local persistence store
```
