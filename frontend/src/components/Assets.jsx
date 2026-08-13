import React, { useState, useEffect } from 'react';

function Assets({ token }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetch(`/api/assets`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setAssets(data);
        setLoading(false);
      });
  }, [token]);

  const handleExport = () => {
    window.open(`/api/export?token=${token}&system=${filter}`, '_blank');
  };

  const filteredAssets = filter ? assets.filter(a => a.system.toLowerCase().includes(filter.toLowerCase())) : assets;

  if (loading) return <div>Loading assets...</div>;

  return (
    <div>
      <div className="flex-between">
        <h1 className="page-title">Asset Interrogation</h1>
        <button className="btn-primary" style={{width: 'auto'}} onClick={handleExport}>
          Export CSV
        </button>
      </div>

      <div className="card">
        <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <label style={{ color: 'var(--text-secondary)' }}>Filter by System:</label>
          <input 
            type="text" 
            className="form-control" 
            style={{ width: '300px' }} 
            placeholder="e.g. On-Prem AD"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hostname</th>
                <th>System</th>
                <th>Tolerance Class</th>
                <th>Compliance Status</th>
                <th>Telemetry Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredAssets.map(asset => (
                <tr key={asset.id}>
                  <td>{asset.hostname}</td>
                  <td>{asset.system}</td>
                  <td>{asset.tolerance_class}</td>
                  <td>
                    <span className={`badge ${asset.status === 'COMPLIANT' ? 'success' : 'danger'}`}>
                      {asset.status}
                    </span>
                  </td>
                  <td>
                    {asset.telemetry.length === 0 ? <span style={{color: 'var(--text-secondary)'}}>No telemetry</span> : 
                      asset.telemetry.map(t => (
                        <div key={t.id} style={{fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px'}}>
                          {t.platform.name} ({t.ccds.name}): {t.actual_log_count} logs, {t.timeliness_delay_seconds}s delay
                        </div>
                      ))
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Assets;
