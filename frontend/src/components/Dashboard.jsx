import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceArea } from 'recharts';

function Dashboard({ token, onDrillDown }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/dashboard/systems`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [token]);

  if (loading) return <div>Loading dashboard...</div>;
  if (!data) return <div>Failed to load data</div>;

  return (
    <div>
      <div className="flex-between">
        <h1 className="page-title">Compliance Dashboard (Systems)</h1>
      </div>
      
      <div className="metrics-grid">
        <div className="metric-card">
          <h3>Overall System Compliance</h3>
          <div className="metric-value" style={{color: (data.compliantSystems / data.totalSystems) === 1 ? 'var(--success)' : 'var(--danger)'}}>
            {Math.round((data.compliantSystems / data.totalSystems) * 100)}%
          </div>
          <div style={{color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem'}}>
            {data.compliantSystems} out of {data.totalSystems} systems 100% compliant
          </div>
        </div>
      </div>

      <h2 style={{marginTop: '2rem', marginBottom: '1rem'}}>System Overview</h2>
      <div className="metrics-grid">
        {data.systemData.map(sys => {
          const formattedHistory = sys.history.map((h, index) => {
             const d = new Date(h.date);
             return {
               ...h, 
               displayDate: d.toLocaleDateString(),
               isWeeklyMark: index % 7 === 0 // Mark every 7 days
             };
          });

          return (
            <div key={sys.id} className="card" style={{cursor: 'pointer', border: sys.is_compliant ? '1px solid var(--success)' : '1px solid var(--danger)'}} onClick={() => onDrillDown(sys.id)}>
              <div className="flex-between" style={{marginBottom: '0'}}>
                <div>
                  <h2 style={{marginBottom: '0.25rem'}}>{sys.name}</h2>
                  {sys.ocsf_labels && <span className="badge" style={{background: 'var(--bg-dark)', color: 'var(--text-secondary)', border: '1px solid var(--border)', fontSize: '0.75rem', marginBottom: '0.5rem'}}>{sys.ocsf_labels}</span>}
                </div>
                <div style={{display:'flex', alignItems: 'center', gap:'10px'}}>
                  <span style={{fontSize: '1.25rem', fontWeight: 'bold', color: sys.is_compliant ? 'var(--success)' : 'var(--text-primary)'}}>
                    {sys.net_score}% Net Score
                  </span>
                  <span className={`badge ${sys.is_compliant ? 'success' : 'danger'}`}>
                    {sys.is_compliant ? 'COMPLIANT' : 'ACTION REQUIRED'}
                  </span>
                </div>
              </div>
              <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem'}}>
                Click to view drill-down health report and platform breakdown.
              </p>
              
              <div style={{height: '150px', width: '100%'}}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={formattedHistory}>
                    <XAxis dataKey="displayDate" hide={true} />
                    <YAxis domain={[0, 100]} hide={true} />
                    <Tooltip contentStyle={{backgroundColor: 'var(--bg-dark)', borderColor: 'var(--border)'}} />
                    {formattedHistory.filter(h => h.isWeeklyMark).map((mark, i) => (
                      <ReferenceArea key={i} x1={mark.displayDate} x2={mark.displayDate} strokeOpacity={0.3} stroke="var(--text-secondary)" />
                    ))}
                    <Line type="monotone" dataKey="score" stroke={sys.is_compliant ? "var(--success)" : "var(--danger)"} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div style={{textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)'}}>
                30-Day Compliance Trend
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Dashboard;
