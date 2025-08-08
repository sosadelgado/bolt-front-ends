import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'https://bolt-back.onrender.com';

const VALUE_THRESHOLD = 12.5;
const SALARY_MAX = 15;

export default function Home() {
  const [propsData, setPropsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);

  const fetchBoard = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/board`);
      const raw = res.data.data || res.data.matches || res.data;
      const rows = [];
      if (Array.isArray(raw)) {
        raw.forEach(match => {
          if (match.teams && match.teams.length) {
            rows.push({
              player: match.teams.join(' vs '),
              match: match.time || '',
              kill_line: 0,
              hs_line: 0,
              salary: 0,
              kpr: 0,
            });
          } else if (match.player) {
            rows.push({
              player: match.player,
              match: match.league || '',
              kill_line: match.line_score || match.line || 0,
              hs_line: match.hs_line || 0,
              salary: match.salary || 0,
              kpr: match.kpr || 0,
            });
          }
        });
      } else if (raw && raw.board) {
        Object.entries(raw.board).forEach(([game, items]) => {
          items.forEach(it => rows.push({
            player: it.player || it.name || '',
            match: game,
            kill_line: it.line || it.value || 0,
            hs_line: it.hs_line || 0,
            salary: it.salary || 0,
            kpr: it.kpr || 0,
          }));
        });
      }

      const enriched = rows.map(r => {
        const hs = parseFloat(r.hs_line) || 0;
        const kpr = parseFloat(r.kpr) || 0;
        const salary = parseFloat(r.salary) || 0;
        const valueScore = (hs * 0.65 + kpr * 0.35) - salary;
        return {...r, valueScore, salary};
      }).filter(r => r.salary <= SALARY_MAX && r.valueScore >= VALUE_THRESHOLD);

      setPropsData(enriched);
      setLastUpdate(new Date().toLocaleString());
    } catch (err) {
      console.error('Error fetching board:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoard();
    const interval = setInterval(fetchBoard, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="container">
      <header className="header">
        <div className="brand"><span className="bolt">⚡</span><h1>Bolt</h1></div>
        <div className="meta">Last update: {lastUpdate || '—'}</div>
      </header>

      <main>
        {loading && <p className="muted">Loading board...</p>}
        {!loading && propsData.length === 0 && <p className="muted">No good props found right now.</p>}

        <table className="board">
          <thead>
            <tr>
              <th>Player / Match</th>
              <th>Kill</th>
              <th>HS</th>
              <th>KPR</th>
              <th>Salary</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {propsData.map((p, i) => (
              <tr key={i} className="row lightning">
                <td className="player">{p.player} <div className="match">{p.match}</div></td>
                <td>{p.kill_line}</td>
                <td>{p.hs_line}</td>
                <td>{p.kpr?.toFixed ? p.kpr.toFixed(2) : p.kpr}</td>
                <td>{p.salary}</td>
                <td className="value">{p.valueScore.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>

      <footer className="footer">Bolt — lightning-fast prop checks</footer>
    </div>
  );
}
