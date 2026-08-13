import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import MitreNavigator from './MitreNavigator';

function SystemDetail({ token, systemId, onBack }) {
  const [health, setHealth] = useState(null);
  const [assets, setAssets] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetch(`/api/systems/${systemId}/health`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setHealth(data));
  }, [systemId, token]);

  useEffect(() => {
    fetch(`/api/systems/${systemId}/assets?page=${page}&limit=50&filter=${filter}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setAssets(data.assets);
        setTotalPages(data.totalPages);
      });
  }, [systemId, token, page, filter]);

  if (!health) return <div>Loading system details...</div>;

  const current = health.current_health;

  return (
    <div>
      <button className="btn-primary" style={{width: 'auto', marginBottom: '1.5rem', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)'}} onClick={onBack}>
        ← Back to Dashboard
      </button>

      <div className="flex-between">
        <h1 className="page-title">{health.name} Health State</h1>
        <span className={`badge ${current.is_compliant ? 'success' : 'danger'}`} style={{fontSize: '1rem'}}>
          {current.is_compliant ? 'COMPLIANT' : 'NON-COMPLIANT'}
        </span>
      </div>

      <div className="metrics-grid">
        <div className="card">
          <h2>Current Status</h2>
          <ul style={{listStyle: 'none', lineHeight: '2'}}>
            <li><strong>Total Assets in CMDB:</strong> {current.total_assets}</li>
            <li>
              <strong>Acceptable Timeliness:</strong> Must arrive within {health.accepted_delay_seconds} seconds
            </li>
            <li>
              <strong>Expected Coverage Threshold:</strong> {health.expected_coverage_percent}%
            </li>
            <li style={{marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem'}}>
               <strong>Net Compliance Score:</strong> <span style={{fontSize: '1.25rem', fontWeight: 'bold', color: current.compliance_score_percent === 100 ? 'var(--success)' : 'var(--danger)'}}>{current.compliance_score_percent}%</span>
            </li>
          </ul>
        </div>
        <div className="card">
          <h2>30-Day Trend (Net Score)</h2>
          <div style={{height: '200px', width: '100%'}}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={health.history}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" stroke="var(--text-secondary)" tick={{fontSize: 12}} minTickGap={30} />
                <YAxis domain={[0, 100]} stroke="var(--text-secondary)" />
                <Tooltip contentStyle={{backgroundColor: 'var(--bg-dark)', borderColor: 'var(--border)'}} />
                <Line type="monotone" dataKey="score" stroke="var(--accent-primary)" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card" style={{marginBottom: '1.5rem'}}>
        <h2>Platform Specific Health Breakdown</h2>
        <p style={{color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.9rem'}}>
          System compliance is an average of its expected platforms. Each platform is worth 100 points (50 coverage, 50 timeliness).
        </p>
        <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
          {health.telemetry_streams && health.telemetry_streams.map((stream, idx) => (
            <div key={idx} style={{background: 'var(--bg-dark)', padding: '1rem', borderRadius: '0.5rem', border: '1px solid var(--border)'}}>
              <div className="flex-between" style={{marginBottom: '0.5rem'}}>
                <strong>{stream.platform}</strong>
                <span style={{color: stream.total_score === 100 ? 'var(--success)' : 'var(--danger)', fontWeight: 'bold'}}>
                  {stream.total_score}% Platform Score
                </span>
              </div>
              <div style={{fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '10px'}}>
                 <div>
                    <span style={{color: stream.coverage_score === 50 ? 'var(--success)' : 'var(--danger)'}}>
                       Coverage ({stream.coverage_score}/50):
                    </span> {stream.reporting_hosts} of {stream.total_hosts} hosts reporting ({stream.coverage_percent}%)
                 </div>
                  <div>
                    <span style={{color: stream.timeliness_score === 50 ? 'var(--success)' : 'var(--danger)'}}>
                       Timeliness ({stream.timeliness_score}/50):
                    </span> {stream.reporting_hosts > 0 ? `${stream.reporting_hosts - stream.delayed_hosts} / ${stream.reporting_hosts} reporting hosts are timely` : '0 reporting hosts'} ({stream.timeliness_percent}%)
                 </div>
              </div>
            </div>
          ))}
          {(!health.telemetry_streams || health.telemetry_streams.length === 0) && (
            <div style={{color: 'var(--text-secondary)'}}>No expected platforms mapped for this system.</div>
          )}
        </div>
      </div>

      <MitreNavigator token={token} systemId={systemId} />

      <div className="card">
        <div className="flex-between">
          <h2>Host Level Interrogation</h2>
          <div style={{display: 'flex', gap: '1rem'}}>
            <select className="form-control" style={{width: 'auto'}} value={filter} onChange={e => {setFilter(e.target.value); setPage(1);}}>
              <option value="ALL">All Hosts</option>
              <option value="COMPLIANT">Compliant</option>
              <option value="MISSING_COVERAGE">Missing Coverage (Zero Logs)</option>
              <option value="TIMELINESS_FAIL">Timeliness Delayed</option>
            </select>
            <button className="btn-primary" onClick={() => window.open(`/api/export?system=${health.name}&filter=${filter}`, '_blank')}>Export to CSV</button>
          </div>
        </div>
        
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hostname</th>
                <th>Status</th>
                <th>Telemetry Details</th>
              </tr>
            </thead>
            <tbody>
              {assets.map(asset => (
                <tr key={asset.id}>
                  <td>{asset.hostname}</td>
                  <td>
                    <span className={`badge ${asset.status === 'COMPLIANT' ? 'success' : 'danger'}`}>
                      {asset.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td>
                    {asset.telemetry.length === 0 ? <span style={{color: 'var(--danger)'}}>No logs found in any platform</span> : 
                      asset.telemetry.map(t => (
                        <div key={t.id} style={{fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '4px'}}>
                          <span className={`badge ${t.is_compliant ? 'success' : 'danger'}`} style={{fontSize: '0.7rem', padding: '0.1rem 0.4rem'}}>
                            {t.is_compliant ? 'PASS' : 'FAIL'}
                          </span>
                          <span style={{color: 'var(--text-secondary)'}}>
                            {t.platform.name} ({t.ccds.name}): {t.actual_log_count} logs, {t.timeliness_delay_seconds}s delay
                          </span>
                        </div>
                      ))
                    }
                  </td>
                </tr>
              ))}
              {assets.length === 0 && <tr><td colSpan="3">No hosts found matching the criteria.</td></tr>}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div style={{display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1.5rem'}}>
            <button className="btn-primary" style={{width: 'auto'}} disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous Page</button>
            <span style={{alignSelf: 'center'}}>Page {page} of {totalPages}</span>
            <button className="btn-primary" style={{width: 'auto'}} disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next Page</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default SystemDetail;
