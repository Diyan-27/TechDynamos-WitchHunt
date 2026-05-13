# 🦠 Outbreak AI — COVID-19 Early Warning System

> Disease outbreak prediction powered by Johns Hopkins COVID-19 data and Random Forest ML.

---

## Project Structure

```
outbreak-ai/
├── backend/
│   ├── main.py           # FastAPI server + ML model
│   ├── covid_data.csv    # Johns Hopkins-style COVID 2020 dataset
│   └── requirements.txt
└── frontend/
    ├── public/
    │   └── index.html
    └── src/
        ├── App.js
        ├── api.js
        ├── index.css
        ├── pages/
        │   ├── Landing.jsx
        │   └── Dashboard.jsx
        └── components/
            ├── MapView.jsx       # Leaflet heatmap
            ├── DateSlider.jsx    # Timeline control (the key demo feature)
            ├── TrendChart.jsx    # Recharts trend + forecast
            ├── RegionPanel.jsx   # Region details + AI reasoning + precautions
            ├── ReportForm.jsx    # Citizen symptom reporting
            └── UI.jsx            # Shared components
```

---

## Setup & Run

### Backend (Python + FastAPI)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API runs at: http://localhost:8000
Swagger docs: http://localhost:8000/docs

### Frontend (React)

```bash
cd frontend
npm install
npm start
```

App runs at: http://localhost:3000

---

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /dates` | Date range + available regions |
| `GET /regions?date=YYYY-MM-DD` | All regions with risk scores for a date |
| `GET /predict?region=X&date=Y` | Detailed prediction for one region |
| `GET /trend?region=X&date=Y` | 60-day historical + 30-day forecast |
| `GET /global-stats?date=YYYY-MM-DD` | Global totals |
| `POST /report` | Submit citizen symptom report |
| `GET /reports` | Recent symptom reports |

---

## The 3 Demo Phases (Timeline Slider)

Use the date slider on the dashboard to demonstrate:

| Phase | Date Range | What it shows |
|---|---|---|
| 🟢 Pre-Outbreak | Jan 22 – Feb 15 | Low/zero cases, system in baseline monitoring |
| 🟡 Prediction Zone | Feb 15 – Mar 31 | Cases rising, model forecasting outbreak trajectory |
| 🔴 Post-Outbreak | Apr 1 – Aug 31 | Full outbreak confirmed, severity reports, precautions |

---

## ML Model

- **Algorithm:** Random Forest Regressor (scikit-learn)
- **Features:** Lag features (3d, 7d, 14d), growth rates, rolling averages, seasonality
- **Target:** Confirmed case count
- **Forecast:** 30-day forward prediction from any selected date
- **Risk Score:** Rule-based composite (0–100) from case volume + growth rate
- **Explainability:** Reasons returned with every prediction ("rapid 7-day growth >50%")

---

## Tech Stack

- **Frontend:** React 18, Recharts, Leaflet, DM Sans + DM Serif Display fonts
- **Backend:** FastAPI, pandas, scikit-learn, numpy
- **Data:** Johns Hopkins COVID-19 structured dataset (Jan–Aug 2020)
- **No external API keys required**

---

## Hackathon Demo Flow

1. Open landing page — explain the concept
2. Click "Open Dashboard"
3. Move slider to **Jan 2020** → show low risk globally
4. Move to **Mar 2020** → watch regions turn yellow/red, forecast activates
5. Click a region (e.g. Italy, US) → show AI reasoning + 30d forecast
6. Move to **May 2020** → show post-outbreak analysis, precautions
7. Submit a symptom report to demo citizen reporting
