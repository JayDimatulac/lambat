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
<h3 align="center">🐟 Features and Functionalities</h3>

<p align="center"><sub>Every feature maps to a step in the LAMBAT flow</sub></p>

<table align="center">
  <tr>
    <td width="50%" valign="top" align="center">
      <b>⏱️ Smart Shelf-Life Estimator</b><br>
      <sub>MONITOR</sub><br><br>
      Estimates how long a catch stays marketable based on species, catch time, ice, temperature, and storage.
    </td>
    <td width="50%" valign="top" align="center">
      <b>🧪 AI Spoilage Risk Prediction</b><br>
      <sub>ASSESS</sub><br><br>
      Gives a risk level, the factors behind it, and what to do next.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" align="center">
      <b>🌀 Weather & Sea-Condition Alerts</b><br>
      <sub>WARN</sub><br><br>
      Typhoon, strong wind, heavy rain, and rough sea warnings for safer planning.
    </td>
    <td width="50%" valign="top" align="center">
      <b>📱 SMS & Low-Connectivity Support</b><br>
      <sub>WARN</sub><br><br>
      Sends catch-risk and weather alerts by SMS where feasible, even without internet.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" align="center">
      <b>🧭 Catch Action Center</b><br>
      <sub>RECOMMEND</sub><br><br>
      One clear next step per catch: Find Buyer, Quick Sale, Redistribute, Update Storage, or Add Value.
    </td>
    <td width="50%" valign="top" align="center">
      <b>🤝 Buyer Matching & Redistribution</b><br>
      <sub>SELL / REDISTRIBUTE</sub><br><br>
      Connects surplus catch with buyers, fish ports (bagsakan), cooperatives, and organizations.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" align="center">
      <b>🐠 Value-Added Recommendations</b><br>
      <sub>ADD VALUE</sub><br><br>
      Suggests dried fish, bagoong, smoked fish, and other pathways when fresh-market value drops.
    </td>
    <td width="50%" valign="top" align="center">
      <b>📊 Catch & Loss Analytics</b><br>
      <sub>ANALYZE · ADMIN</sub><br><br>
      Dashboards for catches, sales, redistribution, losses, risk levels, and storage patterns.
    </td>
  </tr>
</table>

<details>
<summary><b>Read the full feature descriptions</b></summary>

<br>

- **Smart Catch Shelf-Life Estimator** – Estimates the remaining marketable period of caught fish/seafood based on species, catch time, storage method, ice condition, temperature, heat exposure, and other recorded storage conditions.
- **AI Spoilage Risk Prediction** – Assesses the relative spoilage risk of a catch and provides a risk level, contributing factors, and recommended actions.
- **Surplus Redistribution & Buyer Matching** – Connects at-risk or surplus catch with potential nearby buyers, fish ports (bagsakan), cooperatives, and eligible redistribution organizations based on species, quantity, location, and urgency.
- **Value-Added Product Recommendation** – Suggests value-added pathways such as dried fish, bagoong, smoked fish, or other processed products based on species, quantity, condition, and available product options.
- **Catch Action Center** – Provides clear next-step recommendations based on the catch's current status: Find Buyer, Quick Sale, Redistribute, Update Storage, or Explore Value-Added Options.
- **Weather & Sea-Condition Alerts** – Provides typhoon warnings, strong winds, heavy rainfall, and rough sea conditions to support awareness and planning.
- **SMS & Low-Connectivity Support** – Sends important notifications such as catch-risk alerts, weather warnings, buyer responses, and redistribution updates through SMS where feasible.
- **Catch & Loss Analytics Dashboard (Admin)** – Provides summaries of registered catches, quantities sold, redistributed catch, recorded losses, risk levels, affected species, storage patterns, and other post-catch trends.

</details>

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

<h3 align="center">🧩 UML Diagrams</h3>

<!--
  TODO: Add the image below.
  What to add : UML diagram(s)
  Save it as  : src/assets/UML.png
  Then        : delete the comment wrapper (first line "open comment" and last line "close comment" of this block) so the image shows.
<p align="center">
  <img src="src/assets/UML.png" width="1000">
</p>
-->

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<a name="technologies-used"></a>
<h3 align="center">🛠️ Technologies Used</h3>

<h4 align="center">Frontend</h4>

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- React Router
- Lucide React

<h4 align="center">Backend</h4>
<!-- TODO: Fill in your backend stack (check the Backend folder) -->

- _To be added_

<h4 align="center">Development Tools</h4>

- Visual Studio Code
- GitHub
- oxlint
- Figma

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<a name="getting-started"></a>
<h3 align="center">🚀 Getting Started</h3>

<h4 align="center">Prerequisites</h4>

- [Node.js](https://nodejs.org/) (LTS recommended)
- npm
- Git

<h4 align="center">Installation</h4>

```bash
git clone https://github.com/JayDimatulac/lambat.git
cd lambat
npm install
```

<h4 align="center">Run the Frontend</h4>

```bash
npm run dev
```

Then open the local URL shown in the terminal (usually `http://localhost:5173`).

<h4 align="center">Run the Backend</h4>
<!-- TODO: Add backend setup and run commands -->

```bash
cd Backend
# add setup and run commands here
```

<h4 align="center">Available Scripts</h4>

<div align="center">

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run oxlint |

</div>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">📖 User Guide</h3>
<!-- TODO: Adjust the steps to match your actual pages and buttons -->

<h4 align="center">For Users</h4>

<h5 align="center">Register a Catch</h5>

1. **Enter Catch Details** – Fill in the species, catch time, quantity, storage method, ice condition, and temperature.
2. **Review the Assessment** – Check the estimated remaining marketable period and the spoilage risk level.
3. **Follow the Recommendation** – Use the Catch Action Center to Find Buyer, Quick Sale, Redistribute, Update Storage, or Explore Value-Added Options.

<h5 align="center">Stay Informed</h5>

1. **Check Alerts** – View weather and sea-condition alerts before going out to sea.
2. **Enable Notifications** – Receive catch-risk alerts and updates, including via SMS where available.

<h4 align="center">For Admin</h4>

Access the Admin Dashboard to review registered catches, risk levels, sales, redistribution, and recorded losses. Use the analytics to understand post-catch loss patterns and support better planning.

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">🔭 Recommendations</h3>
<!-- TODO: Edit to match your plans -->

- **SMS Gateway Integration:** Fully integrate SMS notifications so fisherfolk with limited internet access can still receive catch-risk alerts and weather warnings.
- **Expanded AI Coverage:** Add more species and storage conditions to improve the accuracy of shelf-life and spoilage estimates.
- **Real-Time Buyer Listings:** Connect with live data from fish ports, cooperatives, and buyers for faster matching.
- **Secure Authentication:** Add a formal login system with role-based access for fisherfolk, buyers, and administrators.

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<a name="developers"></a>
<h3 align="center">👥 Developers</h3>

<div align="center">

| Name | Role |
|------|------|
| John Joseph S. Dimatulac | _Role here_ |
| Niela Alena V. De Gracia | _Role here_ |
| Chloe Yzabelle M. Gonzaga | _Role here_ |

</div>

<h4 align="center">Course</h4>

<p align="center">
  IT 314: Web System and Technologies<br>
  Third Year | BS Computer Science | CS 3104
</p>

<p align="center"><img src="docs/divider.svg" width="100%" alt=""></p>

<h3 align="center">📄 License</h3>

<p align="center">This project is licensed under the <a href="LICENSE">MIT License</a>.</p>

<p align="center"><sub>Built for Filipino fisherfolk and coastal communities 🇵🇭</sub></p>
