import React, { useState, useEffect } from 'react';

function MitreNavigator({ token, systemId = '', ocsfClassId = '' }) {
  const [matrix, setMatrix] = useState([]);
  const [loading, setLoading] = useState(true);
  const [systems, setSystems] = useState([]);
  const [ocsfClasses, setOcsfClasses] = useState([]);
  
  // Local state for global filters
  const [localSystemId, setLocalSystemId] = useState('');
  const [localOcsfId, setLocalOcsfId] = useState('');

  // Use props if passed, otherwise use local state (for global view)
  const activeSystemId = systemId || localSystemId;
  const activeOcsfId = ocsfClassId || localOcsfId;

  useEffect(() => {
    // Fetch filter data
    fetch(`/api/admin/systems`, {
       headers: { 'Authorization': `Bearer ${token}` }
    }).then(res => res.json()).then(setSystems);

    fetch(`/api/dashboard/ocsf`, {
       headers: { 'Authorization': `Bearer ${token}` }
    }).then(res => res.json()).then(data => setOcsfClasses(data.map(d => ({id: d.id, name: d.name}))));
  }, [token]);

  useEffect(() => {
    let url = `/api/mitre/matrix?`;
    if (activeSystemId) url += `systemId=${activeSystemId}&`;
    if (activeOcsfId) url += `ocsfClassId=${activeOcsfId}&`;
    
    fetch(url, { headers: { 'Authorization': `Bearer ${token}` }})
      .then(res => res.json())
      .then(data => {
        setMatrix(data);
        setLoading(false);
      });
  }, [token, activeSystemId, activeOcsfId]);

  if (loading) return <div>Loading MITRE coverage...</div>;

  let totalTechniques = 0;
  let coveredCount = 0;
  let eligibleCount = 0;
  let criticalMissingCount = 0;

  matrix.forEach(tactic => {
    tactic.techniques.forEach(tech => {
      totalTechniques++;
      if (tech.coverageCount > 0) coveredCount++;
      if (tech.eligibleCount > 0) eligibleCount++;
      if (tech.isCriticalMissing) criticalMissingCount++;
    });
  });

  const renderRule = (r, isEligible) => (
    <details key={r.id} style={{marginBottom: '4px', cursor: 'pointer'}}>
      <summary style={{outline: 'none', fontWeight: '500'}}>{r.name}</summary>
      <div style={{padding: '4px 8px', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '4px', marginTop: '4px'}}>
        <div style={{fontSize: '0.7rem', marginBottom: '4px'}}>{r.description || 'No description available.'}</div>
        <div style={{fontSize: '0.7rem', color: 'var(--text-secondary)'}}>
          Deployed: {r.system?.name || 'Global'} via {r.platform?.name || 'Any'}
        </div>
      </div>
    </details>
  );

  return (
    <div className="card" style={{marginTop: '1.5rem'}}>
      <div className="flex-between" style={{marginBottom: '1rem'}}>
        <div>
          <h2>MITRE ATT&CK Coverage</h2>
          <p style={{color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0}}>
            Detection rules mapped to TTPs. Green indicates active coverage based on current filters.
          </p>
        </div>
        {(!systemId && !ocsfClassId) && (
          <div style={{display: 'flex', gap: '1rem'}}>
            <select className="form-control" value={localSystemId} onChange={e => setLocalSystemId(e.target.value)}>
              <option value="">All Systems</option>
              {systems.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className="form-control" value={localOcsfId} onChange={e => setLocalOcsfId(e.target.value)}>
              <option value="">All OCSF Classes</option>
              {ocsfClasses.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {(!activeSystemId && !activeOcsfId) && matrix.some(t => t.techniques.some(tc => tc.isPartialCoverage)) && (
        <div style={{display: 'flex', gap: '1rem', marginBottom: '1rem'}}>
          <div style={{flex: 1, padding: '0.75rem', backgroundColor: 'rgba(255, 193, 7, 0.1)', borderLeft: '4px solid var(--warning)', borderRadius: '4px'}}>
            <strong>Partial Coverage Detected:</strong> Some active detections (highlighted in amber) are not deployed across all eligible systems in the environment.
          </div>
        </div>
      )}

      {(activeSystemId || activeOcsfId) && (eligibleCount > 0 || criticalMissingCount > 0) && (
        <div style={{display: 'flex', gap: '1rem', marginBottom: '1rem'}}>
          {eligibleCount > 0 && (
            <div style={{flex: 1, padding: '0.75rem', backgroundColor: 'rgba(255, 193, 7, 0.1)', borderLeft: '4px solid var(--warning)', borderRadius: '4px'}}>
              <strong>{eligibleCount} Eligible Enhancements:</strong> There are detection rules available that this environment has the telemetry to support, but are not deployed.
            </div>
          )}
          {criticalMissingCount > 0 && (
            <div style={{flex: 1, padding: '0.75rem', backgroundColor: 'rgba(244, 67, 54, 0.1)', borderLeft: '4px solid var(--danger)', borderRadius: '4px'}}>
              <strong>{criticalMissingCount} Critical Blindspots:</strong> Required telemetry exists, but absolutely zero detection rules exist globally to cover these techniques.
            </div>
          )}
        </div>
      )}
      
      <div style={{display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem'}}>
        {matrix.map(tactic => (
          <div key={tactic.id} style={{minWidth: '220px', border: '1px solid var(--border)', borderRadius: '4px', overflow: 'hidden'}}>
            <div style={{backgroundColor: 'var(--bg-dark)', padding: '0.5rem', borderBottom: '1px solid var(--border)', fontWeight: 'bold', textAlign: 'center'}}>
              {tactic.name}
            </div>
            <div style={{padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem'}}>
              {tactic.techniques.map(tech => {
                const isCovered = tech.coverageCount > 0;
                const hasEligible = tech.eligibleCount > 0;
                const isPartial = tech.isPartialCoverage;
                const isMissing = tech.isCriticalMissing;

                let bg = 'var(--bg-dark)';
                let border = '1px solid transparent';
                
                if (isMissing) {
                  bg = 'rgba(244, 67, 54, 0.15)';
                  border = '1px solid var(--danger)';
                } else if (hasEligible || isPartial) {
                  bg = 'rgba(255, 193, 7, 0.15)';
                  border = '1px dashed var(--warning)';
                } else if (isCovered) {
                  bg = 'rgba(0, 200, 83, 0.2)';
                  border = '1px solid var(--success)';
                }

                return (
                  <div key={tech.id} style={{
                    padding: '0.5rem', 
                    backgroundColor: bg,
                    border: border,
                    borderRadius: '4px',
                    fontSize: '0.85rem'
                  }}>
                    <div style={{fontWeight: 'bold'}}>{tech.id}</div>
                    <div>{tech.name}</div>
                    
                    {isMissing && (
                      <div style={{marginTop: '8px', fontSize: '0.75rem', color: 'var(--danger)'}}>
                        <em>No detections exist in library for <strong>{tech.associatedOcsfClassName}</strong> telemetry.</em>
                      </div>
                    )}
                    
                    {isCovered && (
                      <div style={{marginTop: '8px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '4px'}}>
                        <div style={{fontSize: '0.75rem', color: 'var(--success)', fontWeight: 'bold', marginBottom: '4px'}}>Active Detections:</div>
                        <div style={{color: 'var(--text-secondary)', fontSize: '0.75rem'}}>
                          {tech.rules.map(r => renderRule(r, false))}
                        </div>
                      </div>
                    )}

                    {hasEligible && (
                      <div style={{marginTop: '8px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '4px'}}>
                        <div style={{fontSize: '0.75rem', color: 'var(--warning)', fontWeight: 'bold', marginBottom: '4px'}}>Eligible Detections:</div>
                        <div style={{color: 'var(--text-secondary)', fontSize: '0.75rem'}}>
                          {tech.eligibleRules.map(r => renderRule(r, true))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MitreNavigator;
