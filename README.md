<p align="center">
  <img src="docs/banner.svg" alt="LAMBAT: AI-assisted post-catch loss prevention for Filipino fisherfolk" width="100%">
</p>

<p align="center">
  <b>An AI-Assisted Post-Catch Loss Prevention and Value Recovery Platform for Filipino Fisherfolk and Coastal Communities</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-087987?style=for-the-badge&logo=react&logoColor=white&labelColor=0A2F3C" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-6-087987?style=for-the-badge&logo=typescript&logoColor=white&labelColor=0A2F3C" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-8-087987?style=for-the-badge&logo=vite&logoColor=white&labelColor=0A2F3C" alt="Vite">
  <img src="https://img.shields.io/badge/Tailwind-4-087987?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=0A2F3C" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Express-5-087987?style=for-the-badge&logo=express&logoColor=white&labelColor=0A2F3C" alt="Express 5">
  <img src="https://img.shields.io/badge/Prisma-7-087987?style=for-the-badge&logo=prisma&logoColor=white&labelColor=0A2F3C" alt="Prisma 7">
  <img src="https://img.shields.io/badge/PostgreSQL-Supabase-087987?style=for-the-badge&logo=postgresql&logoColor=white&labelColor=0A2F3C" alt="PostgreSQL on Supabase">
</p>

<p align="center">
  <a href="https://github.com/JayDimatulac/lambat/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/JayDimatulac/lambat/ci.yml?style=for-the-badge&label=CI&labelColor=0A2F3C&color=3DB86B" alt="CI status"></a>
  <img src="https://img.shields.io/github/license/JayDimatulac/lambat?style=for-the-badge&labelColor=0A2F3C&color=F47B61" alt="MIT license">
  <img src="https://img.shields.io/badge/Deployed_on-Render-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="Deployed on Render">
  <img src="https://img.shields.io/badge/Languages-EN_%7C_FIL-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="English and Filipino">
  <img src="https://img.shields.io/badge/SDG-1_%C2%B7_2_%C2%B7_12_%C2%B7_14-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="SDGs 1, 2, 12, 14">
</p>

<p align="center">
  <a href="#project-overview">Overview</a> ·
  <a href="#objectives">Objectives</a> ·
  <a href="#features">Features</a> ·
  <a href="#technologies-used">Tech</a> ·
  <a href="#getting-started">Get Started</a> ·
  <a href="#developers">Team</a>
</p>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<a name="project-overview"></a>
<h3 align="center">🌊 Project Overview</h3>

<p align="center"><sub>From catch to value, before it becomes a loss</sub></p>

**LAMBAT** is a web-based platform that helps fisherfolk monitor their catch, assess its current condition and spoilage risk, and identify possible actions before a valuable catch becomes a loss.

Fisherfolk can input basic catch and storage details such as species, catch time, quantity, storage method, ice condition, and temperature. The system then provides an AI-assisted estimated remaining marketable period and spoilage risk assessment, along with actionable recommendations.

When a catch becomes at risk or its value for the fresh market declines, LAMBAT can help fisherfolk find potential buyers, redistribute surplus catch, or explore applicable value-added product pathways such as dried fish, bagoong, smoked fish, or other suitable processed products. The platform also provides weather and sea-condition alerts, notifications, and catch/loss analytics to support better post-catch management.

Rather than simply predicting spoilage, LAMBAT connects risk assessment with practical value-recovery options:

<p align="center"><b>Monitor → Assess → Warn → Recommend → Sell / Redistribute / Add Value → Analyze</b></p>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<a name="objectives"></a>
<h3 align="center">🎯 Objectives</h3>

1. To estimate the remaining marketable period of caught fish/seafood using relevant factors such as species, catch time, and storage conditions.
2. To assess spoilage risk using AI-assisted analysis of factors such as species, elapsed time, temperature, ice condition, and storage method.
3. To provide timely recommendations and warnings to help fisherfolk take action before catch becomes a potential loss.
4. To help fisherfolk sell or redistribute at-risk catch by connecting them with potential buyers, fish ports (bagsakan), cooperatives, and eligible organizations.
5. To recommend potential value-added product pathways for suitable catch when its fresh-market opportunity declines, subject to applicable quality and food-safety requirements.
6. To provide simple weather and sea-condition alerts to support awareness and planning around typhoons, strong winds, and rough sea conditions.
7. To provide accessible notifications and low-connectivity support, including SMS where feasible, for fisherfolk with limited internet access.
8. To provide catch and loss analytics to help users and administrators understand patterns in catch handling, sales, redistribution, and recorded losses.

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">🌍 Global Goals and Alignment</h3>

<p align="center">
  <img src="docs/lambat-sdg-1.svg" width="200" alt="SDG 1 — No Poverty">
  <img src="docs/lambat-sdg-2.svg" width="200" alt="SDG 2 — Zero Hunger">
  <img src="docs/lambat-sdg-12.svg" width="200" alt="SDG 12 — Responsible Consumption and Production">
  <img src="docs/lambat-sdg-14.svg" width="200" alt="SDG 14 — Life Below Water">
</p>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

## 🤝 Project Beneficiaries

![Small-scale fisherfolk reduce post-catch losses. Coastal communities benefit from improved income and food availability. Buyers, fish ports (bagsakan), and cooperatives gain access to available catch.](./docs/lambat-beneficiaries.svg)

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<a name="features"></a>
<h3 align="center">Features and Functionalities</h3>

<p align="center"><sub>Every feature maps to a step in the LAMBAT flow</sub></p>

<table align="center">
  <tr>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/01-MONITOR-087987?style=flat-square&labelColor=0A2F3C" alt="Step 01: Monitor"><br><br>
      <b>Smart Shelf-Life Estimator</b><br><br>
      <sub>Estimates how long a catch stays marketable based on species, catch time, ice, temperature, and storage.</sub>
      <br><br>
    </td>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/02-ASSESS-087987?style=flat-square&labelColor=0A2F3C" alt="Step 02: Assess"><br><br>
      <b>AI Spoilage Risk Prediction</b><br><br>
      <sub>Gives a risk level, the factors behind it, and what to do next.</sub>
      <br><br>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/03-WARN-087987?style=flat-square&labelColor=0A2F3C" alt="Step 03: Warn"><br><br>
      <b>Weather & Sea-Condition Alerts</b><br><br>
      <sub>Typhoon, strong wind, heavy rain, and rough sea warnings for safer planning.</sub>
      <br><br>
    </td>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/03-WARN-087987?style=flat-square&labelColor=0A2F3C" alt="Step 03: Warn"><br><br>
      <b>SMS & Low-Connectivity Support</b><br><br>
      <sub>Sends catch-risk and weather alerts by SMS where feasible, even without internet.</sub>
      <br><br>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/04-RECOMMEND-087987?style=flat-square&labelColor=0A2F3C" alt="Step 04: Recommend"><br><br>
      <b>Catch Action Center</b><br><br>
      <sub>One clear next step per catch: Find Buyer, Quick Sale, Redistribute, Update Storage, or Add Value.</sub>
      <br><br>
    </td>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/05-SELL_%2F_REDISTRIBUTE-F47B61?style=flat-square&labelColor=0A2F3C" alt="Step 05: Sell or Redistribute"><br><br>
      <b>Buyer Matching & Redistribution</b><br><br>
      <sub>Connects surplus catch with buyers, fish ports (bagsakan), cooperatives, and organizations.</sub>
      <br><br>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/05-ADD_VALUE-F47B61?style=flat-square&labelColor=0A2F3C" alt="Step 05: Add Value"><br><br>
      <b>Value-Added Recommendations</b><br><br>
      <sub>Suggests dried fish, bagoong, smoked fish, and other pathways when fresh-market value drops.</sub>
      <br><br>
    </td>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/06-ANALYZE_%C2%B7_ADMIN-3DB86B?style=flat-square&labelColor=0A2F3C" alt="Step 06: Analyze (Admin)"><br><br>
      <b>Catch & Loss Analytics</b><br><br>
      <sub>Dashboards for catches, sales, redistribution, losses, risk levels, and storage patterns.</sub>
      <br><br>
    </td>
  </tr>
</table>

<details>
<summary><b>Read the full feature descriptions</b></summary>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">🧭 Overview of the Sections</h3>
<!-- TODO: Rename/add/remove sections to match the actual pages of your app, and replace the image files -->

<h4 align="center">Home</h4>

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

<h4 align="center">Catch Registration</h4>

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

<h4 align="center">Catch Action Center</h4>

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

<h4 align="center">Buyers & Redistribution</h4>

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

<h4 align="center">Alerts</h4>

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

<h4 align="center">Analytics</h4>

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

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">⚙️ System Architecture</h3>

<!--
  TODO: Add the image below.
  What to add : System architecture diagram
  Save it as  : src/assets/architecture.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/architecture.png" width="600">
</p>
-->

<h3 align="center">🔀 Flowchart</h3>

<p align="center">
  <img src="frontend/src/assets/flowchart.png" width="600" alt="LAMBAT flowchart">
</p>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">🧩 Database Design</h3>

![LAMBAT Entity Relationship Diagram](./docs/uml/lambat-erd.svg)

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<a name="technologies-used"></a>
<h3 align="center">Technology Stack</h3>

<p align="center"><sub>Follow one catch report from the boat to the seabed</sub></p>

<p align="center">
  <img src="docs/lambat-stack.svg" width="100%" alt="LAMBAT technology stack, from the Boat (frontend) down to the Depths (database)">
</p>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h4 align="center">The Boat · Frontend</h4>

<p align="center"><sub>Where fisherfolk register catches, read assessments, and act on them</sub></p>

<p align="center">
  <img src="https://img.shields.io/badge/React-087987?style=for-the-badge&logo=react&logoColor=white&labelColor=0A2F3C" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-087987?style=for-the-badge&logo=typescript&logoColor=white&labelColor=0A2F3C" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-087987?style=for-the-badge&logo=vite&logoColor=white&labelColor=0A2F3C" alt="Vite">
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-087987?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=0A2F3C" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/React_Router-087987?style=for-the-badge&logo=reactrouter&logoColor=white&labelColor=0A2F3C" alt="React Router">
  <img src="https://img.shields.io/badge/IndexedDB-087987?style=for-the-badge&labelColor=0A2F3C" alt="IndexedDB">
  <img src="https://img.shields.io/badge/i18n-EN_%7C_FIL-087987?style=for-the-badge&labelColor=0A2F3C" alt="Custom i18n, English and Filipino">
</p>

<p align="center"><sub>
  React and TypeScript build the type-safe UI, Vite serves and bundles it, and Tailwind CSS 4 styles it with light and night (nautical) themes.<br>
  React Router handles navigation inside the shared AppShell, IndexedDB queues catch reports offline and retries them, and the custom <code>useT</code> hook serves English and Filipino.
</sub></p>

<h4 align="center">The Signal · SMS</h4>

<p align="center"><sub>Where fisherfolk without internet are still reached</sub></p>

<p align="center">
  <img src="https://img.shields.io/badge/TextBee-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="TextBee">
  <img src="https://img.shields.io/badge/OTP-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="OTP">
  <img src="https://img.shields.io/badge/Login_2FA-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="Login 2FA">
  <img src="https://img.shields.io/badge/SMS_Catch_Reports-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="SMS catch reports">
</p>

<p align="center"><sub>
  TextBee is the SMS gateway for OTP, login 2FA, password recovery, and SMS catch reporting.
</sub></p>

> [!NOTE]
> TextBee sends SMS through a registered Android phone running the TextBee app, so the gateway needs a connected device. During development, SMS runs in dry-run mode (`SMS_DRY_RUN=true`).

<h4 align="center">The Shore · Backend</h4>

<p align="center"><sub>Where every request is checked, processed, and stored</sub></p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-0E9AA7?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=0A2F3C" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-0E9AA7?style=for-the-badge&logo=express&logoColor=white&labelColor=0A2F3C" alt="Express">
  <img src="https://img.shields.io/badge/Prisma_7-0E9AA7?style=for-the-badge&logo=prisma&logoColor=white&labelColor=0A2F3C" alt="Prisma 7">
  <img src="https://img.shields.io/badge/JWT-0E9AA7?style=for-the-badge&logo=jsonwebtokens&logoColor=white&labelColor=0A2F3C" alt="JWT">
  <img src="https://img.shields.io/badge/bcrypt-0E9AA7?style=for-the-badge&labelColor=0A2F3C" alt="bcrypt">
  <img src="https://img.shields.io/badge/Role--Based_Access-0E9AA7?style=for-the-badge&labelColor=0A2F3C" alt="Role-based access control">
</p>

<p align="center"><sub>
  A Node.js and Express (TypeScript) REST API runs on port 4000, and Prisma 7 with the pg adapter handles database access.<br>
  Custom authentication uses bcrypt and JWT. Role-based access covers Fisherfolk, Buyer, Admin, and Super Admin, with a backend-enforced verification gate.
</sub></p>

<h4 align="center">The Lookout · AI and Intelligence</h4>

<p align="center"><sub>Where risk is calculated first, then explained in plain language</sub></p>

<p align="center">
  <img src="https://img.shields.io/badge/Spoilage--Budget_Engine-3DB86B?style=for-the-badge&logoColor=0A2F3C&labelColor=0A2F3C" alt="Rule-based spoilage-budget engine">
  <img src="https://img.shields.io/badge/Gemini_API-3DB86B?style=for-the-badge&logo=googlegemini&logoColor=0A2F3C&labelColor=0A2F3C" alt="Gemini API">
  <img src="https://img.shields.io/badge/scikit--learn-planned-2B2F36?style=for-the-badge&logo=scikitlearn&logoColor=3DB86B&labelColor=0A2F3C" alt="scikit-learn, planned">
</p>

<p align="center"><sub>
  The rule-based spoilage-budget engine produces the shelf-life estimate and spoilage risk.<br>
  The Gemini API (Google AI Studio) powers "Why this?" explanations, the Catch Action Center advisor, the Value-Added Processing Guide, and the AI Weather Explanation.<br>
  scikit-learn (Python) is planned for ML spoilage prediction, trained on synthetic data from literature parameters.
</sub></p>

> [!IMPORTANT]
> The AI only explains verified data. It does not decide food safety, invent processing procedures, or replace official advisories.

<h4 align="center">The Depths · Database</h4>

<p align="center"><sub>Where every catch, offer, order, and loss is kept</sub></p>

<p align="center">
  <img src="https://img.shields.io/badge/PostgreSQL-0A5A66?style=for-the-badge&logo=postgresql&logoColor=white&labelColor=0A2F3C" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Supabase-0A5A66?style=for-the-badge&logo=supabase&logoColor=white&labelColor=0A2F3C" alt="Supabase">
</p>

<p align="center"><sub>Hosted relational database on Supabase</sub></p>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h4 align="center">The Toolbox · Development Tools</h4>

<p align="center">
  <img src="https://img.shields.io/badge/VS_Code-087987?style=for-the-badge&logo=visualstudiocode&logoColor=white&labelColor=0A2F3C" alt="VS Code">
  <img src="https://img.shields.io/badge/Git-F47B61?style=for-the-badge&logo=git&logoColor=0A2F3C&labelColor=0A2F3C" alt="Git">
  <img src="https://img.shields.io/badge/GitHub-F47B61?style=for-the-badge&logo=github&logoColor=0A2F3C&labelColor=0A2F3C" alt="GitHub">
  <img src="https://img.shields.io/badge/npm-3DB86B?style=for-the-badge&logo=npm&logoColor=0A2F3C&labelColor=0A2F3C" alt="npm">
  <img src="https://img.shields.io/badge/PowerShell-087987?style=for-the-badge&logo=powershell&logoColor=white&labelColor=0A2F3C" alt="PowerShell">
</p>

<p align="center"><sub>
  VS Code for editing, Git and GitHub for version control and collaboration, npm for packages, and PowerShell for commands and scripts.<br>
  Prisma scripts seed and inspect accounts (<code>create-admin.ts</code>, <code>list-users.ts</code>).
</sub></p>

<h4 align="center">Project Structure</h4>

```text
lambat/
├── Frontend/   # React + TypeScript + Vite app
├── Backend/    # Express + Prisma API
└── docs/       # Banner, dividers, and diagrams
```
<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<a name="getting-started"></a>
<h3 align="center">Getting Started</h3>

<p align="center"><sub>From a fresh clone to your first registered catch</sub></p>

<p align="center">
  <img src="docs/lambat-voyage.svg" width="100%" alt="LAMBAT setup route: Clone, Install, Database, Configure, Migrate, Admin, Launch, Verify">
</p>

<h4 align="center">Quick Start</h4>

<p align="center"><sub>Already have your Supabase project and keys? These are the commands in order.</sub></p>

```powershell
git clone https://github.com/JayDimatulac/lambat.git
cd lambat

# Backend
cd Backend
npm install
Copy-Item .env.example .env        # then fill in your values
npx prisma migrate dev
npx prisma db seed
npm run dev                        # API on http://localhost:4000

# Frontend (new terminal)
cd Frontend
npm install
Copy-Item .env.example .env
npm run dev                        # app on http://localhost:5173
```

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h4 align="center">Prerequisites</h4>

<div align="center">

| Requirement | Version | Needed for |
|---|---|---|
| **Node.js** | 20.19+ or 22.12+ (LTS) | Frontend and Backend |
| **npm** | Bundled with Node.js | Package management |
| **Git** | Any recent version | Cloning and collaboration |
| **Supabase account** | Free tier works | Hosted PostgreSQL database |
| **Google AI Studio key** | Optional | Gemini explanations and advisor |
| **TextBee account + Android phone** | Optional | Real SMS (not needed in dry-run mode) |

</div>

Check your versions:

```powershell
node -v
npm -v
git --version
```

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h4 align="center">
  <img src="https://img.shields.io/badge/WAYPOINT_01-087987?style=flat-square&labelColor=0A2F3C" alt="Waypoint 01"><br>
  Clone the Repository
</h4>

<p align="center"><sub>Bring the project aboard</sub></p>

```powershell
git clone https://github.com/JayDimatulac/lambat.git
cd lambat
```

The repository has two apps that run side by side:

```text
lambat/
├── Frontend/   # React + TypeScript + Vite app
├── Backend/    # Express + Prisma API
└── docs/       # Banner, dividers, and diagrams
```

<h4 align="center">
  <img src="https://img.shields.io/badge/WAYPOINT_02-087987?style=flat-square&labelColor=0A2F3C" alt="Waypoint 02"><br>
  Install Dependencies
</h4>

<p align="center"><sub>Load the supplies</sub></p>

Each app has its own `package.json`, so install both.

```powershell
cd Backend
npm install

cd ..\Frontend
npm install
```

<h4 align="center">
  <img src="https://img.shields.io/badge/WAYPOINT_03-087987?style=flat-square&labelColor=0A2F3C" alt="Waypoint 03"><br>
  Set Up the Database
</h4>

<p align="center"><sub>Chart the seabed</sub></p>

1. Create a project at [supabase.com](https://supabase.com). Choose the region closest to you (for the Philippines, **Southeast Asia (Singapore)**).
2. Save the database password somewhere safe. Supabase only shows it once.
3. Open the project and click **Connect**. Copy two connection strings:
   - **Transaction pooler** (port `6543`) is used by the running API.
   - **Session pooler or direct connection** (port `5432`) is used by Prisma migrations.

> [!TIP]
> Use one Supabase project for development and a separate one for production, so schema experiments never touch live data.

<h4 align="center">
  <img src="https://img.shields.io/badge/WAYPOINT_04-F47B61?style=flat-square&labelColor=0A2F3C" alt="Waypoint 04"><br>
  Configure Environment Variables
</h4>

<p align="center"><sub>Set your bearings</sub></p>

Copy the template files and fill them in.

```powershell
cd Backend
Copy-Item .env.example .env

cd ..\Frontend
Copy-Item .env.example .env
```

On macOS or Linux, use `cp .env.example .env` instead.

> [!WARNING]
> Never commit `.env` files. Make sure both are listed in `.gitignore`, and only commit the `.env.example` templates.

<details>
<summary><b>Environment variable reference</b></summary>

<br>

**Backend variables** (`Backend/.env`)

<div align="center">

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Pooled Supabase connection string (port `6543`) used by the API |
| `DIRECT_URL` | Yes | Direct or session connection string (port `5432`) used by migrations |
| `JWT_SECRET` | Yes | Long random string that signs login tokens |
| `PORT` | No | API port, defaults to `4000` |
| `CLIENT_URL` | Yes | Frontend origin allowed by CORS, e.g. `http://localhost:5173` |
| `GEMINI_API_KEY` | Optional | Enables "Why this?", the Catch Action Center advisor, the Value-Added Processing Guide, and AI Weather Explanation |
| `TEXTBEE_API_KEY` | Optional | TextBee API key for SMS |
| `TEXTBEE_DEVICE_ID` | Optional | ID of the Android device registered in TextBee |
| `SMS_DRY_RUN` | No | `true` logs SMS to the console instead of sending (keep `true` in development) |

</div>

**Frontend variables** (`Frontend/.env`)

<div align="center">

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes | Backend base URL, e.g. `http://localhost:4000` |

</div>

Generate a strong `JWT_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

</details>

<h4 align="center">
  <img src="https://img.shields.io/badge/WAYPOINT_05-F47B61?style=flat-square&labelColor=0A2F3C" alt="Waypoint 05"><br>
  Create the Tables and Seed Data
</h4>

<p align="center"><sub>Build and stock the harbor</sub></p>

From the `Backend` folder, generate the Prisma client, apply the schema, and load the reference data:

```powershell
cd Backend
npx prisma generate
npx prisma migrate dev
npx prisma db seed
```

The shelf-life engine and the Value-Added Processing Guide read from the `Species` and `ProcessingGuide` tables, so the seed step is what makes estimates and recommendations work on a fresh database.

To inspect your data in the browser:

```powershell
npx prisma studio
```

> [!NOTE]
> `npx prisma db seed` needs a seed entry configured for Prisma. If yours runs as a plain script, use `npx tsx prisma/seed.ts` instead.

<h4 align="center">
  <img src="https://img.shields.io/badge/WAYPOINT_06-3DB86B?style=flat-square&labelColor=0A2F3C" alt="Waypoint 06"><br>
  Create the First Admin
</h4>

<p align="center"><sub>Appoint the harbor master</sub></p>

LAMBAT has a backend-enforced verification gate, so you need an administrator before anyone else can be approved. Use the included helper scripts:

```powershell
npx tsx prisma/create-admin.ts     # create an Admin / Super Admin account
npx tsx prisma/list-users.ts       # list existing accounts and roles
```

<div align="center">

| Role | Can do |
|---|---|
| **Fisherfolk** | Register catches, read assessments, act on recommendations |
| **Buyer** | Post buyer needs and respond to offers |
| **Admin** | Verify accounts and view catch and loss analytics |
| **Super Admin** | Everything an Admin can do, plus manage administrators |

</div>

<h4 align="center">
  <img src="https://img.shields.io/badge/WAYPOINT_07-3DB86B?style=flat-square&labelColor=0A2F3C" alt="Waypoint 07"><br>
  Launch Both Apps
</h4>

<p align="center"><sub>Cast off</sub></p>

Open **two terminals**.

**Terminal 1: the API (The Shore)**

```powershell
cd Backend
npm run dev
```

The API listens on `http://localhost:4000`.

**Terminal 2: the app (The Boat)**

```powershell
cd Frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

<h4 align="center">
  <img src="https://img.shields.io/badge/WAYPOINT_08-3DB86B?style=flat-square&labelColor=0A2F3C" alt="Waypoint 08"><br>
  Verify Everything Works
</h4>

<p align="center"><sub>Check the catch</sub></p>

<div align="center">

| Check | Expected result |
|---|---|
| Open `http://localhost:5173` | The Home page loads |
| Sign in with the admin you created | You land on the dashboard |
| Open the species list on Catch Registration | The seeded species appear |
| Register a catch | A shelf-life estimate and spoilage risk appear |
| Turn off your network, register a catch | It is queued and sent when you reconnect |
| Switch the language | Labels change between English and Filipino |
| Trigger an SMS flow with `SMS_DRY_RUN=true` | The message is printed in the backend terminal |

</div>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h4 align="center">Optional: Turn On the AI Lookout</h4>

1. Create a key at [Google AI Studio](https://aistudio.google.com).
2. Add it to `Backend/.env`:

```env
GEMINI_API_KEY="your-key-here"
```

3. Restart the backend.

Without a key, the rule-based spoilage-budget engine still produces shelf-life and risk estimates. Only the plain-language explanations are unavailable.

<h4 align="center">Optional: Turn On Real SMS</h4>

1. Create a [TextBee](https://textbee.dev) account and install the TextBee app on an Android phone.
2. Register the device and copy your API key and device ID.
3. Update `Backend/.env`:

```env
TEXTBEE_API_KEY="your-key-here"
TEXTBEE_DEVICE_ID="your-device-id"
SMS_DRY_RUN=false
```

4. Keep the phone powered on and connected, since TextBee sends messages through it.

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<details>
<summary><b>Available scripts</b></summary>

<br>

**Frontend** (`Frontend/`)

<div align="center">

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run oxlint |

</div>

**Backend** (`Backend/`)

<div align="center">

| Command | Description |
|---|---|
| `npm run dev` | Start the API in watch mode |
| `npm run build` | Compile TypeScript |
| `npm start` | Run the compiled API |
| `npx prisma migrate dev` | Create and apply a migration (development) |
| `npx prisma migrate deploy` | Apply existing migrations (production) |
| `npx prisma db seed` | Load species and processing guide data |
| `npx prisma studio` | Browse the database in your browser |

</div>

</details>

<details>
<summary><b>After pulling new changes</b></summary>

<br>

Run these whenever a teammate's work lands on `main`:

```powershell
git pull

cd Backend
npm install
npx prisma generate
npx prisma migrate dev

cd ..\Frontend
npm install
```

Then restart both dev servers.

</details>

<details>
<summary><b>Reset the development database</b></summary>

<br>

If your local schema drifts or a migration fails midway:

```powershell
cd Backend
npx prisma migrate reset
```

This drops all tables, re-applies every migration, and runs the seed. Use it only on the development project, never on `lambat-prod`.

</details>

<details>
<summary><b>Quality checks</b></summary>

<br>

Run these before opening a pull request. CI runs the same checks.

```powershell
cd Frontend
npm run lint
npm run build

cd ..\Backend
npm run build
```

</details>

<details>
<summary><b>Team workflow</b></summary>

<br>

1. Branch from `main`: `git checkout -b feature/short-description`
2. Keep commits small, with clear messages.
3. Open a pull request and let CI pass before merging.
4. Never push database credentials or `.env` files.
5. Coordinate schema changes: pull first, then create your migration, so two people don't generate conflicting ones.

</details>

<details>
<summary><b>Troubleshooting</b></summary>

<br>

<div align="center">

| Problem | Likely cause and fix |
|---|---|
| `P1001: Can't reach database server` | Wrong connection string or password. Re-copy it from Supabase **Connect**, and URL-encode special characters in the password. |
| Migrations hang or fail | Use the direct or session connection (port `5432`) for `DIRECT_URL`, not the transaction pooler. |
| `EADDRINUSE: port 4000` | Another process uses the port. Stop it, or change `PORT` in `Backend/.env`. |
| CORS errors in the browser console | `CLIENT_URL` in `Backend/.env` must match the frontend origin exactly. |
| Frontend cannot reach the API | Check `VITE_API_URL`, and confirm the backend terminal is running. |
| Species list is empty | The seed has not run. Run `npx prisma db seed` in `Backend/`. |
| Login works but features are blocked | The account is not verified yet. Verify it as an Admin. |
| SMS never arrives | `SMS_DRY_RUN` is still `true`, or the TextBee phone is offline. |
| `Cannot find module '@prisma/client'` | Run `npx prisma generate` in `Backend/`. |

</div>

</details>

<details>
<summary><b>Deploying</b></summary>

<br>

LAMBAT is deployed on Render with a separate production database.

1. Create a second Supabase project for production, in Singapore.
2. Add the production `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CLIENT_URL`, and any optional keys in the Render **Environment** tab.
3. Set `SMS_DRY_RUN=false` only if the TextBee phone is ready.
4. Apply migrations to production with `npx prisma migrate deploy`.
5. Seed the reference data once with `npx prisma db seed`, and deploy the Backend and Frontend services in the same region as your database for the lowest latency.

</details>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">User Guide</h3>

<p align="center"><sub>Three steps to a registered catch, and where to look when the weather turns</sub></p>
<!-- TODO: Adjust the steps to match your actual pages and buttons -->

<h4 align="center">For Fisherfolk</h4>

<h5 align="center">Register a Catch</h5>

<table align="center">
  <tr>
    <td width="33%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/STEP_01-087987?style=flat-square&labelColor=0A2F3C" alt="Step 01"><br><br>
      <b>Enter Catch Details</b><br><br>
      <sub>Fill in the species, catch time, quantity, storage method, ice condition, and temperature.</sub>
      <br><br>
    </td>
    <td width="33%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/STEP_02-087987?style=flat-square&labelColor=0A2F3C" alt="Step 02"><br><br>
      <b>Review the Assessment</b><br><br>
      <sub>Check the estimated remaining marketable period and the spoilage risk level.</sub>
      <br><br>
    </td>
    <td width="33%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/STEP_03-F47B61?style=flat-square&labelColor=0A2F3C" alt="Step 03"><br><br>
      <b>Follow the Recommendation</b><br><br>
      <sub>Use the Catch Action Center to Find Buyer, Quick Sale, Redistribute, Update Storage, or Explore Value-Added Options.</sub>
      <br><br>
    </td>
  </tr>
</table>

<h5 align="center">Stay Informed</h5>

<table align="center">
  <tr>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/CHECK-ALERTS-087987?style=flat-square&labelColor=0A2F3C" alt="Check alerts"><br><br>
      <b>Check Alerts</b><br><br>
      <sub>View weather and sea-condition alerts before going out to sea.</sub>
      <br><br>
    </td>
    <td width="50%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/ENABLE-NOTIFICATIONS-F47B61?style=flat-square&labelColor=0A2F3C" alt="Enable notifications"><br><br>
      <b>Enable Notifications</b><br><br>
      <sub>Receive catch-risk alerts and updates, including via SMS where available.</sub>
      <br><br>
    </td>
  </tr>
</table>

<h4 align="center">For Admin</h4>

<p align="center">
  <img src="https://img.shields.io/badge/ADMIN-DASHBOARD-3DB86B?style=flat-square&labelColor=0A2F3C" alt="Admin dashboard">
</p>

<p align="center"><sub>
  Review registered catches, risk levels, sales, redistribution, and recorded losses.<br>
  Use the analytics to understand post-catch loss patterns and support better planning.
</sub></p>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">Recommendations</h3>

<p align="center"><sub>The next waters to chart</sub></p>
<!-- TODO: Edit to match your plans -->

<table align="center">
  <tr>
    <td width="33%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/PLANNED-AI_COVERAGE-F47B61?style=flat-square&labelColor=0A2F3C" alt="Planned: AI coverage"><br><br>
      <b>Expanded AI Coverage</b><br><br>
      <sub>Add more species and storage conditions to improve the accuracy of shelf-life and spoilage estimates.</sub>
      <br><br>
    </td>
    <td width="33%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/PLANNED-LIVE_LISTINGS-F47B61?style=flat-square&labelColor=0A2F3C" alt="Planned: live listings"><br><br>
      <b>Real-Time Buyer Listings</b><br><br>
      <sub>Connect with live data from fish ports, cooperatives, and buyers for faster matching.</sub>
      <br><br>
    </td>
    <td width="33%" valign="top" align="center">
      <br>
      <img src="https://img.shields.io/badge/PLANNED-ML_PREDICTION-F47B61?style=flat-square&labelColor=0A2F3C" alt="Planned: ML prediction"><br><br>
      <b>ML Spoilage Prediction</b><br><br>
      <sub>Add a scikit-learn model trained on synthetic data from literature parameters, alongside the rule-based spoilage-budget engine.</sub>
      <br><br>
    </td>
  </tr>
</table>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<a name="developers"></a>
<h3 align="center">Developers</h3>

<p align="center"><sub>The crew behind LAMBAT</sub></p>

<table align="center">
  <tr>
    <td width="33%" valign="top" align="center">
      <br>
      <a href="https://github.com/JayDimatulac"><img src="https://github.com/JayDimatulac.png?size=120" width="100" height="100" alt="John Joseph S. Dimatulac"></a><br><br>
      <b>John Joseph S. Dimatulac</b><br>
      <a href="https://github.com/JayDimatulac"><sub>@JayDimatulac</sub></a><br><br>
      <img src="https://img.shields.io/badge/Project_Manager-087987?style=flat-square" alt="Project Manager"><br>
      <img src="https://img.shields.io/badge/Backend_Lead-3DB86B?style=flat-square" alt="Backend Lead"><br>
      <img src="https://img.shields.io/badge/AI_Integration-F47B61?style=flat-square" alt="AI Integration"><br><br>
      <sub>Plans the work, builds the API and database, and wires in the AI features.</sub>
      <br><br>
    </td>
    <td width="33%" valign="top" align="center">
      <br>
      <a href="https://github.com/nielaalena"><img src="https://github.com/nielaalena.png?size=120" width="100" height="100" alt="Niela Alena V. De Gracia"></a><br><br>
      <b>Niela Alena V. De Gracia</b><br>
      <a href="https://github.com/nielaalena"><sub>@nielaalena</sub></a><br><br>
      <img src="https://img.shields.io/badge/Frontend_%C2%B7_Admin_Screens-F47B61?style=flat-square" alt="Frontend, Admin Screens"><br>
      <img src="https://img.shields.io/badge/UI_Polish-087987?style=flat-square" alt="UI Polish"><br>
      <img src="https://img.shields.io/badge/Testing-3DB86B?style=flat-square" alt="Testing"><br><br>
      <sub>Builds and refines the screens made especially for admins, from the applications queue to account reviews.</sub>
      <br><br>
    </td>
    <td width="33%" valign="top" align="center">
      <br>
      <a href="https://github.com/chlyzbll"><img src="https://github.com/chlyzbll.png?size=120" width="100" height="100" alt="Chloe Yzabelle M. Gonzaga"></a><br><br>
      <b>Chloe Yzabelle M. Gonzaga</b><br>
      <a href="https://github.com/chlyzbll"><sub>@chlyzbll</sub></a><br><br>
      <img src="https://img.shields.io/badge/Frontend_%C2%B7_Buyer_Screens-F47B61?style=flat-square" alt="Frontend, Buyer Screens"><br>
      <img src="https://img.shields.io/badge/QA_Tester-3DB86B?style=flat-square" alt="QA Tester"><br>
      <img src="https://img.shields.io/badge/Documentation_Editor-087987?style=flat-square" alt="Documentation Editor"><br><br>
      <sub>Builds the buyer screens, tests every flow, and keeps the documentation clear.</sub>
      <br><br>
    </td>
  </tr>
</table>

<h4 align="center">Course</h4>

<p align="center">
  <img src="https://img.shields.io/badge/IT_314-Web_System_and_Technologies-087987?style=flat-square&labelColor=0A2F3C" alt="IT 314: Web System and Technologies">
  <img src="https://img.shields.io/badge/BS_Computer_Science-Third_Year_%C2%B7_CS_3104-F47B61?style=flat-square&labelColor=0A2F3C" alt="BS Computer Science, Third Year, CS 3104">
</p>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">License</h3>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-F47B61?style=for-the-badge&labelColor=0A2F3C" alt="MIT License"></a>
</p>

<p align="center"><sub>
  LAMBAT is open source under the <a href="LICENSE">MIT License</a>.<br>
  You may use, copy, modify, and distribute it, as long as the copyright notice and license text stay with it.
</sub></p>

<p align="center"><sub>
  The software is provided as is, without warranty. Shelf-life and spoilage estimates are guidance only<br>
  and do not replace proper food-safety inspection.
</sub></p>

<p align="center"><sub>
  Third-party services and libraries, such as Supabase, Gemini, and TextBee, keep their own licenses and terms.
</sub></p>

<p align="center"><sub>Copyright &copy; 2026 John Joseph S. Dimatulac, Niela Alena V. De Gracia, and Chloe Yzabelle M. Gonzaga</sub></p>

<p align="center"><sub>Built for Filipino fisherfolk and coastal communities</sub></p>

<p align="center"><sub>Built for Filipino fisherfolk and coastal communities</sub></p>
