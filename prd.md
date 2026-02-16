# Product Requirements Document (PRD)

## 1. Product Overview

**Product Name:** Splitter – Trip Fuel Split Calculator
**Platform:** Responsive Web Application (Mobile-first)

Splitter is a lightweight web application that helps people fairly split fuel costs for a shared vehicle trip. Users enter trip distance, vehicle mileage, fuel price (auto-detected via GPS or manual), and number of people in the vehicle. The app calculates total fuel cost and shows how much each person needs to pay, with a clear breakdown that can be shared.

---

## 2. Problem Statement

When people travel together by car, calculating fuel expenses and splitting them fairly is often confusing, time-consuming, and prone to arguments. Existing solutions are either manual, inaccurate, or buried inside complex expense-splitting apps.

Users need a **simple, fast, and transparent way** to calculate fuel costs and split them fairly among passengers.

---

## 3. Goals & Success Metrics

### Goals

* Enable users to calculate fuel cost in under 30 seconds
* Provide transparent calculation breakdown
* Allow easy sharing of results

### Success Metrics

* Time to complete calculation < 30 seconds
* Calculation success rate > 95%
* Share action usage rate > 40%
* Mobile usability score > 90%

---

## 4. Target Users

### Primary Users

* Friends traveling together by car
* Office colleagues on shared commutes
* Road trip groups

### Secondary Users

* Taxi / cab drivers splitting fuel
* Carpooling groups

---

## 5. User Stories

* As a passenger, I want to know how much I owe for fuel so I can pay fairly
* As a vehicle owner, I want a quick way to split fuel costs without manual math
* As a group, we want a shareable summary to avoid confusion

---

## 6. Core Features (MVP)

### 6.1 Trip Input

* Distance (km)
* Mileage (km/l)
* Fuel type (Petrol / Diesel / Custom)
* Fuel price (auto-detect via GPS or manual entry)
* Number of people in the vehicle

### 6.2 GPS-Based Fuel Price (Optional)

* Use device location to detect city
* Fetch average local fuel price
* Fallback to manual input if GPS fails

### 6.3 Cost Split Configuration

* Include or exclude vehicle owner
* Equal split between passengers
* Rounding option (e.g., round to ₹1 / ₹5)

### 6.4 Calculation Engine

* Fuel required = Distance ÷ Mileage
* Total fuel cost = Fuel required × Fuel price
* Per-person cost = Total cost ÷ Number of people

### 6.5 Results & Breakdown

* Total fuel cost
* Amount each person pays
* Detailed breakdown (distance, mileage, fuel price, people)

### 6.6 Share & Copy

* Copy summary to clipboard
* Share via messaging apps

---

## 7. Non-Functional Requirements

* Mobile-first responsive design
* Works without login
* Fast load time (<2 seconds)
* Accessible (WCAG AA where possible)

---

## 8. UX / UI Requirements

* Mobile-first, responsive layout (desktop + mobile)
* Two-column layout on desktop (Info panel + Calculator card)
* Single-column stacked layout on mobile
* Clean, minimal, fintech-style UI
* Utility-first CSS approach (Tailwind CSS)

### Visual Design System (Based on Reference Site)

**Design Language:** Minimal, modern, soft shadows, rounded cards
**Background Color:** Cream (#f4efea)
**Primary Text Color:** Ink (#383838)
**Accent Color:** Light Blue (#6fc2ff)

### Typography

* Primary Font: Inter (system-ui fallback)
* Mono Font (Headings / Labels): Aeonik Mono / Space Mono
* Labels: Small, uppercase
* Primary numbers: Large, bold for emphasis

### UI Components

* Card-based calculator with rounded corners
* Soft shadow and subtle border
* Input fields with focus glow
* Toggle buttons for fuel type (Petrol / Diesel / Custom)
* Gradient primary CTA button (Calculate Split)
* Dashed divider between inputs and results

---

## 9. Edge Cases & Error Handling

* Mileage = 0 → show validation error
* GPS permission denied → manual fuel price input
* Decimal handling for currency
* Very large distances

---

## 10. Future Enhancements

* GPS-based automatic fuel price detection
* Include / exclude vehicle owner from split
* Unequal split logic (owner pays less)
* Rounding configuration (₹1 / ₹5 / ₹10)
* Shareable summary text and links
* Progressive Web App (PWA)
* Multi-currency support
* Trip history (local storage)

---

## 11. Technical Considerations (High-Level)

### Frontend

* HTML5
* Tailwind CSS (utility-first styling)
* Vanilla JavaScript for calculations

### Styling Approach

* Tailwind utility classes (e.g., flex, gap-4, items-center)
* Custom theme colors:

  * cream: #f4efea
  * ink: #383838
  * accent: #6fc2ff
* Custom font families defined in Tailwind config

### Core Logic

* Fuel used = Distance ÷ Mileage
* Total cost = Fuel used × Fuel price
* Cost per person = Total cost ÷ Number of people
* Optional rounding logic

### Browser APIs

* Geolocation API for detecting user location
* Clipboard API for copying summary

### Hosting

* Static hosting (Vercel / Netlify)
* No backend required for MVP

---

## 12. Out of Scope (MVP)

* User accounts
* Expense history
* Payments
* Ads or monetization

---

## 13. Open Questions

* Should owner always be included by default?
* Should fuel price auto-update daily?
* Should results be shareable via unique link?