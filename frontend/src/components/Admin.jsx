import React, { useState, useEffect } from 'react';

function Admin({ token }) {
  const [secrets, setSecrets] = useState([]);
  const [systems, setSystems] = useState([]);
  const [newSecretName, setNewSecretName] = useState('');
  const [newSecretValue, setNewSecretValue] = useState('');
  const [message, setMessage] = useState('');
  const [file, setFile] = useState(null);

  const [editSystemId, setEditSystemId] = useState(null);
  const [editCoverage, setEditCoverage] = useState('');
  const [editDelay, setEditDelay] = useState('');

  const [ocsfClasses, setOcsfClasses] = useState([]);
  const [tactics, setTactics] = useState([]);
  const [techniques, setTechniques] = useState([]);
  const [rules, setRules] = useState([]);
  const [platforms, setPlatforms] = useState([]);

  const [mapTtpCode, setMapTtpCode] = useState('');
  const [mapOcsfId, setMapOcsfId] = useState('');
  const [editTtpId, setEditTtpId] = useState(null);

  const [ruleName, setRuleName] = useState('');
  const [ruleDesc, setRuleDesc] = useState('');
  const [ruleTechId, setRuleTechId] = useState('');
  const [rulePlatId, setRulePlatId] = useState('');
  const [ruleSysId, setRuleSysId] = useState('');
  const [ruleOcsfId, setRuleOcsfId] = useState('');
  const [editRuleId, setEditRuleId] = useState(null);

  useEffect(() => {
    fetchSecrets();
    fetchSystems();
    fetchOcsfClasses();
    fetchTactics();
    fetchTechniques();
    fetchRules();
    fetchPlatforms();
  }, [token]);

  const fetchSecrets = () => {
    fetch(`/api/admin/secrets`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setSecrets(data);
      });
  };

  const fetchSystems = () => {
    fetch(`/api/admin/systems`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setSystems(data);
      });
  };

  const fetchOcsfClasses = () => {
    fetch(`/api/dashboard/ocsf`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setOcsfClasses(data);
      });
  };

  const fetchTactics = () => {
    fetch(`/api/admin/tactics`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setTactics(data);
      });
  };

  const fetchTechniques = () => {
    fetch(`/api/admin/techniques`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setTechniques(data);
      });
  };

  const fetchRules = () => {
    fetch(`/api/admin/rules`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setRules(data);
      });
  };

  const fetchPlatforms = () => {
    fetch(`/api/admin/platforms`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setPlatforms(data);
      });
  };

  const handleSaveSecret = async (e) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/secrets`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ name: newSecretName, value: newSecretValue })
    });
    if (res.ok) {
      setMessage('Secret saved successfully');
      setNewSecretName('');
      setNewSecretValue('');
      fetchSecrets();
    } else {
      setMessage('Failed to save secret');
    }
  };

  const handleSaveSystem = async (sysId) => {
    const res = await fetch(`/api/admin/systems/${sysId}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ 
        expected_coverage_percent: editCoverage, 
        accepted_delay_seconds: editDelay 
      })
    });
    if (res.ok) {
      setMessage('System tolerances updated');
      setEditSystemId(null);
      fetchSystems();
    } else {
      setMessage('Failed to update system');
    }
  };

  const handleSync = async () => {
    const res = await fetch(`/api/admin/sync`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    setMessage(data.message || 'Sync triggered');
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    
    const res = await fetch(`/api/admin/upload`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    const data = await res.json();
    setMessage(data.message || 'File uploaded');
  };

  const handleMapMitre = async (e) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/mitre-map`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        ttpCode: mapTtpCode,
        ocsfClassId: mapOcsfId
      })
    });
    const data = await res.json();
    if (res.ok) {
      setMessage(data.message);
      setMapTtpCode('');
      setMapOcsfId('');
      setEditTtpId(null);
      fetchTechniques();
    } else {
      setMessage(data.error || 'Failed to sync TTP');
    }
  };

  const cancelEditTtp = () => {
    setMapTtpCode('');
    setMapOcsfId('');
    setEditTtpId(null);
  };

  const handleEditTtpClick = (tech) => {
    setMapTtpCode(tech.technique_id);
    setMapOcsfId(tech.associated_ocsf_class_id || '');
    setEditTtpId(tech.id);
  };

  const handleAddRule = async (e) => {
    e.preventDefault();
    
    const url = editRuleId 
      ? `/api/admin/rules/${editRuleId}`
      : `/api/admin/rules`;
      
    const method = editRuleId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name: ruleName,
        description: ruleDesc,
        technique_id: ruleTechId,
        platform_id: rulePlatId,
        system_id: ruleSysId || null,
        ocsf_class_id: ruleOcsfId
      })
    });
    const data = await res.json();
    if (res.ok) {
      setMessage(`Detection rule ${editRuleId ? 'updated' : 'created'} successfully`);
      setRuleName('');
      setRuleDesc('');
      setRuleTechId('');
      setRulePlatId('');
      setRuleSysId('');
      setRuleOcsfId('');
      setEditRuleId(null);
      fetchRules();
    } else {
      setMessage(data.error || 'Failed to save rule');
    }
  };

  const cancelEditRule = () => {
    setRuleName('');
    setRuleDesc('');
    setRuleTechId('');
    setRulePlatId('');
    setRuleSysId('');
    setRuleOcsfId('');
    setEditRuleId(null);
  };

  const handleEditClick = (rule) => {
    setRuleName(rule.name);
    setRuleDesc(rule.description);
    setRuleTechId(rule.technique_id);
    setRulePlatId(rule.platform_id);
    setRuleSysId(rule.system_id || '');
    setRuleOcsfId(rule.ocsf_class_id);
    setEditRuleId(rule.id);
  };

  return (
    <div>
      <div className="flex-between">
        <h1 className="page-title">Admin Panel</h1>
      </div>
      
      {message && <div style={{background: 'rgba(16,185,129,0.1)', color: 'var(--success)', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem'}}>
        {message}
      </div>}

      <div className="card">
        <h2>System Tolerances Configuration</h2>
        <p style={{color: 'var(--text-secondary)', marginBottom: '1rem'}}>
          Define the expected coverage (e.g. 100 for Strict, 90 for Low Tolerance) and acceptable timeliness delay for each system overall.
        </p>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>System Name</th>
                <th>Expected Coverage %</th>
                <th>Acceptable Delay (Seconds)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {systems.map(sys => (
                <tr key={sys.id}>
                  <td>{sys.name}</td>
                  <td>
                    {editSystemId === sys.id ? (
                      <input className="form-control" type="number" value={editCoverage} onChange={e => setEditCoverage(e.target.value)} />
                    ) : (
                      `${sys.expected_coverage_percent}%`
                    )}
                  </td>
                  <td>
                    {editSystemId === sys.id ? (
                      <input className="form-control" type="number" value={editDelay} onChange={e => setEditDelay(e.target.value)} />
                    ) : (
                      `${sys.accepted_delay_seconds}s`
                    )}
                  </td>
                  <td>
                    {editSystemId === sys.id ? (
                      <button className="btn-primary" style={{padding: '0.25rem 0.5rem'}} onClick={() => handleSaveSystem(sys.id)}>Save</button>
                    ) : (
                      <button className="btn-primary" style={{padding: '0.25rem 0.5rem', backgroundColor: 'var(--bg-dark)'}} onClick={() => {
                        setEditSystemId(sys.id);
                        setEditCoverage(sys.expected_coverage_percent);
                        setEditDelay(sys.accepted_delay_seconds);
                      }}>Edit</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="card">
          <h2>Splunk Integration</h2>
          <p style={{color: 'var(--text-secondary)', marginBottom: '1rem'}}>
            Manually trigger a sync to pull the latest telemetry from Splunk.
          </p>
          <button className="btn-primary" onClick={handleSync}>Trigger Splunk Sync</button>
        </div>

        <div className="card">
          <h2>Ad-hoc CSV Upload</h2>
          <p style={{color: 'var(--text-secondary)', marginBottom: '1rem'}}>
            Upload missing asset or telemetry data via CSV.
          </p>
          <form onSubmit={handleFileUpload}>
            <input type="file" accept=".csv" onChange={e => setFile(e.target.files[0])} style={{marginBottom: '1rem', color: 'var(--text-primary)'}} />
            <button className="btn-primary" type="submit">Upload CSV</button>
          </form>
        </div>
      </div>

      <div className="card">
        <h2>MITRE TTP to OCSF Mapping</h2>
        <p style={{color: 'var(--text-secondary)', marginBottom: '1rem'}}>
          Define which TTPs are relevant for specific OCSF categories. Entering a T-Code (e.g., T1190) will automatically sync the technique name and tactic from the MITRE ATT&CK website.
        </p>
        
        <form onSubmit={handleMapMitre} style={{display: 'flex', gap: '1rem', alignItems: 'flex-end'}}>
          <div>
            <label style={{display:'block', marginBottom:'0.5rem'}}>T-Code (e.g. T1190)</label>
            <input className="form-control" placeholder="TXXXX" value={mapTtpCode} onChange={e => setMapTtpCode(e.target.value)} required />
          </div>
          <div>
            <label style={{display:'block', marginBottom:'0.5rem'}}>Expected OCSF Category</label>
            <select className="form-control" value={mapOcsfId} onChange={e => setMapOcsfId(e.target.value)} required>
              <option value="">Select OCSF Class...</option>
              {ocsfClasses.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div style={{display: 'flex', gap: '1rem', alignItems: 'flex-end'}}>
            {editTtpId && <button type="button" className="btn-primary" style={{backgroundColor: 'var(--bg-dark)'}} onClick={cancelEditTtp}>Cancel</button>}
            <button className="btn-primary" style={{width: 'auto', padding: '0.75rem 1.5rem'}} type="submit">{editTtpId ? 'Update & Sync' : 'Sync & Map'}</button>
          </div>
        </form>

        <div className="table-wrapper" style={{marginTop: '2rem'}}>
          <table className="data-table">
            <thead>
              <tr>
                <th>T-Code</th>
                <th>Technique Name</th>
                <th>Tactic</th>
                <th>Expected OCSF</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {techniques.map(t => (
                <tr key={t.id}>
                  <td>{t.technique_id}</td>
                  <td>{t.name}</td>
                  <td>{tactics.find(tac => tac.id === t.tactic_id)?.name || 'Unknown'}</td>
                  <td>{ocsfClasses.find(o => o.id === t.associated_ocsf_class_id)?.name || 'None'}</td>
                  <td>
                    <button className="btn-primary" style={{padding: '0.25rem 0.5rem', backgroundColor: 'var(--bg-dark)'}} onClick={() => handleEditTtpClick(t)}>Edit</button>
                  </td>
                </tr>
              ))}
              {techniques.length === 0 && (
                <tr><td colSpan="5" style={{color: 'var(--text-secondary)'}}>No mappings exist.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Detection Rule Management</h2>
        <p style={{color: 'var(--text-secondary)', marginBottom: '1rem'}}>
          Register new detection rules into the library and map them to their corresponding Technique, Platform, and OCSF requirement.
        </p>

        <form onSubmit={handleAddRule} style={{display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem'}}>
          <div style={{display: 'flex', gap: '1rem'}}>
            <div style={{flex: 1}}>
              <label style={{display:'block', marginBottom:'0.5rem'}}>Rule Name</label>
              <input className="form-control" value={ruleName} onChange={e => setRuleName(e.target.value)} required />
            </div>
            <div style={{flex: 1}}>
              <label style={{display:'block', marginBottom:'0.5rem'}}>Technique</label>
              <select className="form-control" value={ruleTechId} onChange={e => setRuleTechId(e.target.value)} required>
                <option value="">Select Technique...</option>
                {techniques.map(t => <option key={t.id} value={t.id}>{t.name} ({t.technique_id})</option>)}
              </select>
            </div>
          </div>
          
          <div style={{display: 'flex', gap: '1rem'}}>
            <div style={{flex: 1}}>
              <label style={{display:'block', marginBottom:'0.5rem'}}>Expected OCSF Category</label>
              <select className="form-control" value={ruleOcsfId} onChange={e => setRuleOcsfId(e.target.value)} required>
                <option value="">Select OCSF Class...</option>
                {ocsfClasses.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
            <div style={{flex: 1}}>
              <label style={{display:'block', marginBottom:'0.5rem'}}>Platform / Tool</label>
              <select className="form-control" value={rulePlatId} onChange={e => setRulePlatId(e.target.value)} required>
                <option value="">Select Platform...</option>
                {platforms.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div style={{flex: 1}}>
              <label style={{display:'block', marginBottom:'0.5rem'}}>System (Optional)</label>
              <select className="form-control" value={ruleSysId} onChange={e => setRuleSysId(e.target.value)}>
                <option value="">Global / Any</option>
                {systems.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          
          <div>
            <label style={{display:'block', marginBottom:'0.5rem'}}>Description / Logic</label>
            <textarea className="form-control" rows="2" value={ruleDesc} onChange={e => setRuleDesc(e.target.value)} required></textarea>
          </div>

          <div style={{textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '1rem'}}>
            {editRuleId && <button type="button" className="btn-primary" style={{backgroundColor: 'var(--bg-dark)'}} onClick={cancelEditRule}>Cancel</button>}
            <button className="btn-primary" type="submit">{editRuleId ? 'Update Detection Rule' : 'Create Detection Rule'}</button>
          </div>
        </form>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rule Name</th>
                <th>Technique</th>
                <th>Platform</th>
                <th>System</th>
                <th>OCSF</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rules.map(r => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.technique?.technique_id}</td>
                  <td>{r.platform?.name}</td>
                  <td>{r.system ? r.system.name : 'Global'}</td>
                  <td>{r.ocsf_class?.name}</td>
                  <td>
                    <button className="btn-primary" style={{padding: '0.25rem 0.5rem', backgroundColor: 'var(--bg-dark)'}} onClick={() => handleEditClick(r)}>Edit</button>
                  </td>
                </tr>
              ))}
              {rules.length === 0 && (
                <tr><td colSpan="6" style={{color: 'var(--text-secondary)'}}>No detection rules exist.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Secrets Management</h2>
        <p style={{color: 'var(--text-secondary)', marginBottom: '1rem'}}>
          Manage API keys and secrets securely. Values are AES-256 encrypted in the database.
        </p>
        
        <form onSubmit={handleSaveSecret} style={{marginBottom: '2rem', display: 'flex', gap: '1rem', alignItems: 'flex-end'}}>
          <div>
            <label style={{display:'block', marginBottom:'0.5rem'}}>Secret Name (e.g. SPLUNK_TOKEN)</label>
            <input className="form-control" value={newSecretName} onChange={e => setNewSecretName(e.target.value)} required />
          </div>
          <div>
            <label style={{display:'block', marginBottom:'0.5rem'}}>Secret Value</label>
            <input type="password" className="form-control" value={newSecretValue} onChange={e => setNewSecretValue(e.target.value)} required />
          </div>
          <button className="btn-primary" style={{width: 'auto', padding: '0.75rem 1.5rem'}} type="submit">Save</button>
        </form>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Secret Name</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {secrets.map(s => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td><span className="badge success">Encrypted & Stored</span></td>
                </tr>
              ))}
              {secrets.length === 0 && (
                <tr><td colSpan="2" style={{color: 'var(--text-secondary)'}}>No secrets configured.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Admin;
