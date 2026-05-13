import axios from 'axios';
const BASE = 'http://localhost:8000';
export const api = {
  getMeta:         ()                         => axios.get(`${BASE}/meta`).then(r => r.data),
  getHeatmap:      (disease, date)            => axios.get(`${BASE}/heatmap?disease=${encodeURIComponent(disease)}&date=${date}`).then(r => r.data),
  getTrend:        (state, disease, date)     => axios.get(`${BASE}/trend?state=${encodeURIComponent(state)}&disease=${encodeURIComponent(disease)}&date=${date}`).then(r => r.data),
  getNationalStats:(disease, date)            => axios.get(`${BASE}/national-stats?disease=${encodeURIComponent(disease)}&date=${date}`).then(r => r.data),
  submitReport:    (data)                     => axios.post(`${BASE}/report`, data).then(r => r.data),
};
