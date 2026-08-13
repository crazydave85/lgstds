import React, { useState, useEffect } from 'react';

function OcsfView({ token }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedCards, setExpandedCards] = useState({});

  useEffect(() => {
    fetch(`/api/dashboard/ocsf`, {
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

  const toggleExpand = (id) => {
    setExpandedCards(prev => ({...prev, [id]: !prev[id]}));
  };

  if (loading) return <div>Loading OCSF classifications...</div>;

  return (
    <div>
      <div className="flex-between">
        <h1 className="page-title">OCSF Alignment View</h1>
      </div>
      
      <p style={{color: 'var(--text-secondary)', marginBottom: '2rem'}}>
        This view displays your monitored systems grouped by the Open Cybersecurity Schema Framework (OCSF) event classes they align to.
      </p>

      <div className="metrics-grid">
        {data.map(ocsf => {
          const complianceRate = ocsf.total_systems > 0 ? Math.round((ocsf.compliant_systems / ocsf.total_systems) * 100) : 0;
          const isExpanded = expandedCards[ocsf.id];
          
          return (
            <div key={ocsf.id} className="card" style={{border: complianceRate === 100 && ocsf.total_systems > 0 ? '1px solid var(--success)' : (ocsf.total_systems > 0 ? '1px solid var(--danger)' : '1px solid var(--border)')}}>
              <div className="flex-between" style={{alignItems: 'flex-start'}}>
                <div>
                  <h2>{ocsf.name}</h2>
                  {ocsf.description && <p style={{color: 'var(--text-secondary)', fontSize: '0.85rem'}}>{ocsf.description}</p>}
                </div>
              </div>
              
              <div style={{marginTop: '1.5rem', marginBottom: '1.5rem'}}>
                <div style={{fontSize: '2.5rem', fontWeight: 'bold', color: complianceRate === 100 && ocsf.total_systems > 0 ? 'var(--success)' : 'var(--text-primary)'}}>
                  {ocsf.total_systems > 0 ? `${complianceRate}%` : 'N/A'}
                </div>
                <div style={{color: 'var(--text-secondary)', fontSize: '0.85rem'}}>Overall Compliance</div>
              </div>

              <ul style={{listStyle: 'none', lineHeight: '2'}}>
                <li><strong>Total Systems Aligned:</strong> {ocsf.total_systems}</li>
                <li><strong>Compliant Systems:</strong> <span style={{color: 'var(--success)'}}>{ocsf.compliant_systems}</span></li>
                <li><strong>Non-Compliant Systems:</strong> <span style={{color: ocsf.non_compliant_systems > 0 ? 'var(--danger)' : 'inherit'}}>{ocsf.non_compliant_systems}</span></li>
              </ul>
              
              {ocsf.total_systems > 0 && (
                <div style={{marginTop: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem'}}>
                  <button className="btn-primary" style={{width: '100%', backgroundColor: 'transparent', border: '1px solid var(--border)', color: 'var(--text-primary)'}} onClick={() => toggleExpand(ocsf.id)}>
                    {isExpanded ? 'Hide Aligned Systems' : 'Show Aligned Systems'}
                  </button>
                  
                  {isExpanded && (
                    <div style={{marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem'}}>
                      {ocsf.system_details && ocsf.system_details.map(sys => (
                        <div key={sys.id} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--bg-dark)', borderRadius: '0.25rem'}}>
                           <span>{sys.name}</span>
                           <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                              <span style={{fontSize: '0.85rem', color: 'var(--text-secondary)'}}>{sys.net_score}% Net</span>
                              <span className={`badge ${sys.is_compliant ? 'success' : 'danger'}`} style={{fontSize: '0.7rem', padding: '0.2rem 0.5rem'}}>
                                {sys.is_compliant ? 'PASS' : 'FAIL'}
                              </span>
                           </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {data.length === 0 && <div style={{color: 'var(--text-secondary)'}}>No OCSF Event Classes found.</div>}
      </div>
    </div>
  );
}

export default OcsfView;
