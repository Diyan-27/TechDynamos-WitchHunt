from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

app = FastAPI(title="Outbreak AI — India", version="2.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# ── Load data ────────────────────────────────────────────────────────────────
df = pd.read_csv("india_covid_data.csv", parse_dates=["Date"])
df = df.sort_values(["State", "Disease", "Date"]).reset_index(drop=True)

DISEASES = sorted(df["Disease"].unique().tolist())
STATES   = sorted(df["State"].unique().tolist())

# ── Feature engineering ──────────────────────────────────────────────────────
def build_features(df):
    df = df.copy()
    df["day_of_year"] = df["Date"].dt.dayofyear
    df["month"]       = df["Date"].dt.month
    for lag in [3, 7, 14]:
        df[f"lag_{lag}"] = df.groupby(["State","Disease"])["Confirmed"].shift(lag)
    df["growth_7d"]  = df.groupby(["State","Disease"])["Confirmed"].pct_change(7).replace([np.inf,-np.inf], 0)
    df["growth_14d"] = df.groupby(["State","Disease"])["Confirmed"].pct_change(14).replace([np.inf,-np.inf], 0)
    df["roll7"]      = df.groupby(["State","Disease"])["Confirmed"].transform(lambda x: x.rolling(7, min_periods=1).mean())
    return df

df = build_features(df)

le_state   = LabelEncoder(); df["state_enc"]   = le_state.fit_transform(df["State"])
le_disease = LabelEncoder(); df["disease_enc"] = le_disease.fit_transform(df["Disease"])

FEATURES = ["state_enc","disease_enc","day_of_year","month","lag_3","lag_7","lag_14","growth_7d","growth_14d","roll7"]
train    = df.dropna(subset=FEATURES)
model    = RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)
model.fit(train[FEATURES], train["Confirmed"])
print("✅ Model trained")

# ── Risk scoring ─────────────────────────────────────────────────────────────
def risk(row):
    c = row.get("Confirmed", 0)
    g7  = float(row.get("growth_7d",  0) or 0)
    g14 = float(row.get("growth_14d", 0) or 0)
    score = 0; reasons = []

    if   c > 100000: score += 40; reasons.append("extremely high confirmed cases")
    elif c > 10000:  score += 30; reasons.append("very high confirmed cases")
    elif c > 1000:   score += 20; reasons.append("high confirmed cases")
    elif c > 100:    score += 10; reasons.append("moderate confirmed cases")
    elif c > 0:      score +=  5; reasons.append("early case detection")

    if   g7 > 0.5:  score += 35; reasons.append("rapid 7-day growth >50%")
    elif g7 > 0.25: score += 25; reasons.append("significant 7-day growth")
    elif g7 > 0.10: score += 15; reasons.append("moderate 7-day growth")
    elif g7 > 0:    score +=  8; reasons.append("slow increasing trend")
    elif g7 < -0.1: score -= 10; reasons.append("declining cases")

    if   g14 > 0.5: score += 25; reasons.append("accelerating over 14 days")
    elif g14 > 0.2: score += 15; reasons.append("sustained 14-day growth")

    score = max(0, min(100, score))
    level = "HIGH" if score >= 70 else "MEDIUM" if score >= 35 else "LOW"
    return score, level, reasons or ["no significant signals"]

def predict_30d(state, disease, query_date):
    future_date = query_date + timedelta(days=30)
    sub = df[(df["State"]==state) & (df["Disease"]==disease) & (df["Date"]<=future_date)]
    if sub.empty: return None
    frow = sub.iloc[-1]
    try:
        fx = pd.DataFrame([{
            "state_enc":   le_state.transform([state])[0],
            "disease_enc": le_disease.transform([disease])[0],
            "day_of_year": future_date.dayofyear,
            "month":       future_date.month,
            "lag_3":       frow.get("lag_3",  frow["Confirmed"]) or frow["Confirmed"],
            "lag_7":       frow.get("lag_7",  frow["Confirmed"]) or frow["Confirmed"],
            "lag_14":      frow.get("lag_14", frow["Confirmed"]) or frow["Confirmed"],
            "growth_7d":   frow.get("growth_7d",  0) or 0,
            "growth_14d":  frow.get("growth_14d", 0) or 0,
            "roll7":       frow.get("roll7", frow["Confirmed"]) or frow["Confirmed"],
        }])
        return int(model.predict(fx)[0])
    except: return None

# ── Endpoints ─────────────────────────────────────────────────────────────────
@app.get("/")
def root(): return {"status": "Outbreak AI India API"}

@app.get("/meta")
def meta():
    return {
        "states":   STATES,
        "diseases": DISEASES,
        "date_min": df["Date"].min().strftime("%Y-%m-%d"),
        "date_max": df["Date"].max().strftime("%Y-%m-%d"),
    }

@app.get("/heatmap")
def heatmap(disease: str = Query(...), date: str = Query(...)):
    try: qdate = pd.Timestamp(date)
    except: raise HTTPException(400, "Invalid date")

    result = []
    for state in STATES:
        sub = df[(df["State"]==state) & (df["Disease"]==disease) & (df["Date"]<=qdate)]
        if sub.empty: continue
        row = sub.iloc[-1]
        g7  = float(row.get("growth_7d",  0) or 0)
        g14 = float(row.get("growth_14d", 0) or 0)
        sc, lv, rs = risk(row)
        result.append({
            "state":        state,
            "lat":          float(row["Lat"]),
            "lon":          float(row["Long"]),
            "confirmed":    int(row["Confirmed"]),
            "deaths":       int(row["Deaths"]),
            "recovered":    int(row["Recovered"]),
            "active":       int(row["Active"]),
            "risk_score":   round(sc, 1),
            "risk_level":   lv,
            "reasons":      rs,
            "growth_7d":    round(g7 * 100, 1),
            "growth_14d":   round(g14 * 100, 1),
            "predicted_30d": predict_30d(state, disease, qdate),
            "date":         row["Date"].strftime("%Y-%m-%d"),
        })
    return {"date": date, "disease": disease, "states": result}

@app.get("/trend")
def trend(state: str = Query(...), disease: str = Query(...), date: str = Query(...)):
    try: qdate = pd.Timestamp(date)
    except: raise HTTPException(400, "Invalid date")

    sub = df[(df["State"]==state) & (df["Disease"]==disease)].copy()
    if sub.empty: raise HTTPException(404, "No data")

    hist = sub[sub["Date"] <= qdate].tail(60)

    forecast = []
    try:
        last = hist.iloc[-1]
        for d in range(1, 31):
            fd = qdate + timedelta(days=d)
            fsub = sub[sub["Date"] <= fd]
            fr   = fsub.iloc[-1] if not fsub.empty else last
            fx = pd.DataFrame([{
                "state_enc":   le_state.transform([state])[0],
                "disease_enc": le_disease.transform([disease])[0],
                "day_of_year": fd.dayofyear,
                "month":       fd.month,
                "lag_3":       fr.get("lag_3",  last["Confirmed"]) or last["Confirmed"],
                "lag_7":       fr.get("lag_7",  last["Confirmed"]) or last["Confirmed"],
                "lag_14":      fr.get("lag_14", last["Confirmed"]) or last["Confirmed"],
                "growth_7d":   fr.get("growth_7d",  0) or 0,
                "growth_14d":  fr.get("growth_14d", 0) or 0,
                "roll7":       fr.get("roll7", last["Confirmed"]) or last["Confirmed"],
            }])
            pred = int(model.predict(fx)[0])
            forecast.append({
                "date":      fd.strftime("%Y-%m-%d"),
                "predicted": pred,
                "actual":    int(fr["Confirmed"]) if fd <= df["Date"].max() else None,
            })
    except Exception as e:
        print(f"Forecast error: {e}")

    sc, lv, rs = risk(hist.iloc[-1]) if not hist.empty else (0, "LOW", [])
    return {
        "state": state, "disease": disease,
        "risk_level": lv, "risk_score": sc, "reasons": rs,
        "historical": [{
            "date":      r["Date"].strftime("%Y-%m-%d"),
            "confirmed": int(r["Confirmed"]),
            "deaths":    int(r["Deaths"]),
            "active":    int(r["Active"]),
            "growth_7d": round(float(r["growth_7d"] or 0) * 100, 1),
        } for _, r in hist.iterrows()],
        "forecast": forecast,
    }

@app.get("/national-stats")
def national_stats(disease: str = Query(...), date: str = Query(...)):
    try: qdate = pd.Timestamp(date)
    except: raise HTTPException(400, "Invalid date")

    sub = df[(df["Disease"]==disease) & (df["Date"]<=qdate)]
    if sub.empty: return {}
    latest = sub.sort_values("Date").groupby("State").last().reset_index()

    high = sum(1 for _, r in latest.iterrows() if risk(r)[1]=="HIGH")
    med  = sum(1 for _, r in latest.iterrows() if risk(r)[1]=="MEDIUM")
    return {
        "total_confirmed": int(latest["Confirmed"].sum()),
        "total_deaths":    int(latest["Deaths"].sum()),
        "total_recovered": int(latest["Recovered"].sum()),
        "active":          int(latest["Active"].sum()),
        "high_risk_states": high,
        "medium_risk_states": med,
    }

class SymptomReport(BaseModel):
    state: str; disease: str; symptoms: list[str]; severity: str; reporter_type: str

reports_store = []

@app.post("/report")
def submit_report(r: SymptomReport):
    entry = {**r.dict(), "id": len(reports_store)+1, "timestamp": datetime.now().isoformat()}
    reports_store.append(entry)
    return {"status": "received", "report_id": entry["id"]}

@app.get("/reports")
def get_reports(): return {"reports": reports_store[-20:]}
