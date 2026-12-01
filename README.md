<h1 align="center">LAMBAT</h1>

<p align="center">
  <b>An AI-Assisted Post-Catch Loss Prevention and Value Recovery Platform for Filipino Fisherfolk and Coastal Communities</b>
</p>

<!-- banner goes here later: <img src="docs/banner.svg" width="100%"> -->

<p align="center">
  <img src="https://img.shields.io/badge/React-19-087987?style=for-the-badge&logo=react&logoColor=white&labelColor=0A2F3C" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-6-087987?style=for-the-badge&logo=typescript&logoColor=white&labelColor=0A2F3C" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-8-087987?style=for-the-badge&logo=vite&logoColor=white&labelColor=0A2F3C" alt="Vite">
  <img src="https://img.shields.io/badge/Tailwind-4-087987?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=0A2F3C" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Express-5-087987?style=for-the-badge&logo=express&logoColor=white&labelColor=0A2F3C" alt="Express 5">
  <img src="https://img.shields.io/badge/Prisma-7-087987?style=for-the-badge&logo=prisma&logoColor=white&labelColor=0A2F3C" alt="Prisma 7">
  <img src="https://img.shields.io/badge/PostgreSQL-Supabase-087987?style=for-the-badge&logo=postgresql&logoColor=white&labelColor=0A2F3C" alt="PostgreSQL on Supabase">
  <br>
  <a href="https://github.com/JayDimatulac/lambat/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/JayDimatulac/lambat/ci.yml?style=for-the-badge&label=CI&labelColor=0A2F3C&color=3DB86B" alt="CI status"></a>
  <img src="https://img.shields.io/github/license/JayDimatulac/lambat?style=for-the-badge&labelColor=0A2F3C&color=F47B61" alt="MIT license">
  <img src="https://img.shields.io/badge/Languages-EN_%7C_FIL-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="English and Filipino">
  <img src="https://img.shields.io/badge/SDG-1_%C2%B7_2_%C2%B7_12_%C2%B7_14-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="SDGs 1, 2, 12, 14">
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="#team">Team</a>
</p>

---

## Overview

**LAMBAT** helps fisherfolk see how long a catch will stay sellable, warns them before it becomes a loss, and connects them to buyers, redistribution and value-added options.

> **Monitor → Assess → Warn → Recommend → Sell / Redistribute / Add Value → Analyze**

| 🎣 Log | 🌡️ Assess | 🚨 Warn | 🤝 Act |
|:--|:--|:--|:--|
| Species, time, kilos and ice, online or by SMS | Estimated time left and a risk level | Catch-risk notices and weather and sea alerts | Buyers, redistribution, value-added products and analytics |

# Project Overview

**LAMBAT** is a web-based platform that helps fisherfolk monitor their catch, assess its current condition and spoilage risk, and identify possible actions before a valuable catch becomes a loss.

Fisherfolk can input basic catch and storage details such as species, catch time, quantity, storage method, ice condition, and temperature. The system then provides an AI-assisted estimated remaining marketable period and spoilage risk assessment, along with actionable recommendations.

When a catch becomes at risk or its value for the fresh market declines, LAMBAT can help fisherfolk find potential buyers, redistribute surplus catch, or explore applicable value-added product pathways such as dried fish, bagoong, smoked fish, or other suitable processed products. The platform also provides weather and sea-condition alerts, notifications, and catch/loss analytics to support better post-catch management.

Rather than simply predicting spoilage, LAMBAT connects risk assessment with practical value-recovery options:

**Monitor → Assess → Warn → Recommend → Sell / Redistribute / Add Value → Analyze**

# Objectives

1. To estimate the remaining marketable period of caught fish/seafood using relevant factors such as species, catch time, and storage conditions.
2. To assess spoilage risk using AI-assisted analysis of factors such as species, elapsed time, temperature, ice condition, and storage method.
3. To provide timely recommendations and warnings to help fisherfolk take action before catch becomes a potential loss.
4. To help fisherfolk sell or redistribute at-risk catch by connecting them with potential buyers, fish ports (bagsakan), cooperatives, and eligible organizations.
5. To recommend potential value-added product pathways for suitable catch when its fresh-market opportunity declines, subject to applicable quality and food-safety requirements.
6. To provide simple weather and sea-condition alerts to support awareness and planning around typhoons, strong winds, and rough sea conditions.
7. To provide accessible notifications and low-connectivity support, including SMS where feasible, for fisherfolk with limited internet access.
8. To provide catch and loss analytics to help users and administrators understand patterns in catch handling, sales, redistribution, and recorded losses.

# Global Goals and Alignment
1. **SDG 1:** No Poverty
2. **SDG 2:** Zero Hunger
3. **SDG 12:** Responsible Consumption and Production
4. **SDG 14:** Life Below Water

# Project Beneficiaries
1. Small-scale fisherfolk who need to reduce post-catch losses
2. Coastal communities that benefit from improved income and food availability
3. Buyers, fish ports (bagsakan), and cooperatives who gain access to available catch
4. Redistribution organizations that receive surplus catch
5. Local government units and administrators who monitor post-catch trends

# Strength
LAMBAT does not stop at predicting spoilage; it connects risk assessment to practical next steps such as selling, redistributing, or adding value. The platform combines shelf-life estimation, spoilage risk prediction, buyer matching, weather alerts, and analytics in one place, and is designed with low-connectivity users in mind through SMS support where feasible.

# Limitations
Shelf-life and spoilage estimates are AI-assisted guidance only and do not replace proper food-safety inspection. Value-added product recommendations do not determine food safety and remain subject to applicable quality and food-safety requirements. SMS and low-connectivity support depend on project scope and service availability, and accuracy depends on the quality of the catch and storage details entered by users.

# Features and Functionalities

## User Features
- **Smart Catch Shelf-Life Estimator** – Estimates the remaining marketable period of caught fish/seafood based on species, catch time, storage method, ice condition, temperature, heat exposure, and other recorded storage conditions.
- **AI Spoilage Risk Prediction** – Assesses the relative spoilage risk of a catch and provides a risk level, contributing factors, and recommended actions.
- **Surplus Redistribution & Buyer Matching** – Connects at-risk or surplus catch with potential nearby buyers, fish ports (bagsakan), cooperatives, and eligible redistribution organizations based on species, quantity, location, and urgency.
- **Value-Added Product Recommendation** – Suggests value-added pathways such as dried fish, bagoong, smoked fish, or other processed products based on species, quantity, condition, and available product options.
- **Catch Action Center** – Provides clear next-step recommendations based on the catch's current status: Find Buyer, Quick Sale, Redistribute, Update Storage, or Explore Value-Added Options.
- **Weather & Sea-Condition Alerts** – Provides typhoon warnings, strong winds, heavy rainfall, and rough sea conditions to support awareness and planning.
- **SMS & Low-Connectivity Support** – Sends important notifications such as catch-risk alerts, weather warnings, buyer responses, and redistribution updates through SMS where feasible.

## Admin Features
- **Catch & Loss Analytics Dashboard** – Provides summaries of registered catches, quantities sold, redistributed catch, recorded losses, risk levels, affected species, storage patterns, and other post-catch trends.

# Overview of the Sections
<!-- TODO: Rename/add/remove sections to match the actual pages of your app, and replace the image files -->

## Home
Serves as the main landing page that provides an overview of the system and quick access to its key features.

<!--
  TODO: Add the image below.
  What to add : Screenshot of the Home page (portrait/mobile view works best)
  Save it as  : src/assets/Home.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/Home.png" width="180">
</p>
-->

## Catch Registration
Allows fisherfolk to input catch and storage details such as species, catch time, quantity, storage method, ice condition, and temperature.

<!--
  TODO: Add the image below.
  What to add : Screenshot of the Catch Registration page
  Save it as  : src/assets/Catch.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/Catch.png" width="180">
</p>
-->

## Catch Action Center
Shows the estimated shelf life, spoilage risk level, and recommended next steps for each registered catch.

<!--
  TODO: Add the image below.
  What to add : Screenshot of the Catch Action Center page
  Save it as  : src/assets/ActionCenter.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/ActionCenter.png" width="180">
</p>
-->

## Buyers & Redistribution
Connects at-risk or surplus catch with potential buyers, fish ports, cooperatives, and redistribution organizations.

<!--
  TODO: Add the image below.
  What to add : Screenshot of the Buyers & Redistribution page
  Save it as  : src/assets/Buyers.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/Buyers.png" width="180">
</p>
-->

## Alerts
Displays weather and sea-condition alerts and notifications.

<!--
  TODO: Add the image below.
  What to add : Screenshot of the Weather & Sea-Condition Alerts page
  Save it as  : src/assets/Alerts.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/Alerts.png" width="180">
</p>
-->

## Analytics
Provides summaries and trends on catches, sales, redistribution, and recorded losses.

<!--
  TODO: Add the image below.
  What to add : Screenshot of the Analytics dashboard
  Save it as  : src/assets/Analytics.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/Analytics.png" width="180">
</p>
-->

# System Architecture

<!--
  TODO: Add the image below.
  What to add : System architecture diagram
  Save it as  : src/assets/architecture.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/architecture.png" width="600">
</p>
-->

# Flowchart
<p align="center">
  <img src="frontend/src/assets/flowchart" width="600">
</p>

# UML Diagrams

<!--
  TODO: Add the image below.
  What to add : UML diagram(s)
  Save it as  : src/assets/UML.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/UML.png" width="1000">
</p>
-->

# Technologies Used

## Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- React Router
- Lucide React

## Backend
<!-- TODO: Fill in your backend stack (check the Backend folder) -->
- _To be added_

## Development Tools
- Visual Studio Code
- GitHub
- oxlint
- Figma

# Getting Started

## Prerequisites
- [Node.js](https://nodejs.org/) (LTS recommended)
- npm
- Git

## Installation
```bash
git clone https://github.com/JayDimatulac/lambat.git
cd lambat
npm install
```

## Run the Frontend
```bash
npm run dev
```
Then open the local URL shown in the terminal (usually `http://localhost:5173`).

## Run the Backend
<!-- TODO: Add backend setup and run commands -->
```bash
cd Backend
# add setup and run commands here
```

## Available Scripts
| Command | Description |
|---------|-------------|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run oxlint |

# User Guide
<!-- TODO: Adjust the steps to match your actual pages and buttons -->

## For Users

### Register a Catch:
1. **Enter Catch Details** – Fill in the species, catch time, quantity, storage method, ice condition, and temperature.
2. **Review the Assessment** – Check the estimated remaining marketable period and the spoilage risk level.
3. **Follow the Recommendation** – Use the Catch Action Center to Find Buyer, Quick Sale, Redistribute, Update Storage, or Explore Value-Added Options.

### Stay Informed:
1. **Check Alerts** – View weather and sea-condition alerts before going out to sea.
2. **Enable Notifications** – Receive catch-risk alerts and updates, including via SMS where available.

## For Admin
Access the Admin Dashboard to review registered catches, risk levels, sales, redistribution, and recorded losses. Use the analytics to understand post-catch loss patterns and support better planning.

# Recommendations
<!-- TODO: Edit to match your plans -->
- **SMS Gateway Integration:** Fully integrate SMS notifications so fisherfolk with limited internet access can still receive catch-risk alerts and weather warnings.
- **Expanded AI Coverage:** Add more species and storage conditions to improve the accuracy of shelf-life and spoilage estimates.
- **Real-Time Buyer Listings:** Connect with live data from fish ports, cooperatives, and buyers for faster matching.
- **Secure Authentication:** Add a formal login system with role-based access for fisherfolk, buyers, and administrators.

# Developers

| Name | Role |
|------|------|
| John Joseph S. Dimatulac | _Role here_ |
| Niela Alena V. De Gracia | _Role here_ |
| Chloe Yzabelle M. Gonzaga | _Role here_ |

## Course
- IT 314: Web System and Technologies
- Third Year | BS Computer Science | CS 3104

# License
This project is licensed under the [MIT License](LICENSE).
