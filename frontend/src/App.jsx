import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Admin from './components/Admin';
import Assets from './components/Assets';
import SystemDetail from './components/SystemDetail';
import OcsfView from './components/OcsfView';
import MitreNavigator from './components/MitreNavigator';
import './index.css';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role'));
  const [view, setView] = useState({ page: 'dashboard' });

  const handleLogin = (newToken, newRole) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('role', newRole);
    setToken(newToken);
    setRole(newRole);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setToken(null);
    setRole(null);
  };

  if (!token) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-container">
      <nav className="sidebar">
        <div className="logo">🛡️ CyberLog</div>
        <ul className="nav-links">
          <li className={view.page === 'dashboard' || view.page === 'system' ? 'active' : ''} onClick={() => setView({ page: 'dashboard' })}>Dashboard</li>
          <li className={view.page === 'mitre' ? 'active' : ''} onClick={() => setView({ page: 'mitre' })}>Detection Coverage</li>
          <li className={view.page === 'ocsf' ? 'active' : ''} onClick={() => setView({ page: 'ocsf' })}>OCSF Alignment</li>
          <li className={view.page === 'assets' ? 'active' : ''} onClick={() => setView({ page: 'assets' })}>Assets</li>
          {role === 'ADMIN' && (
            <li className={view.page === 'admin' ? 'active' : ''} onClick={() => setView({ page: 'admin' })}>Admin Panel</li>
          )}
        </ul>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </nav>
      <main className="main-content">
        {view.page === 'dashboard' && <Dashboard token={token} onDrillDown={(id) => setView({ page: 'system', id })} />}
        {view.page === 'mitre' && (
          <div>
            <h1 className="page-title">Global Detection Coverage</h1>
            <MitreNavigator token={token} />
          </div>
        )}
        {view.page === 'system' && <SystemDetail token={token} systemId={view.id} onBack={() => setView({ page: 'dashboard' })} />}
        {view.page === 'ocsf' && <OcsfView token={token} />}
        {view.page === 'assets' && <Assets token={token} />}
        {view.page === 'admin' && <Admin token={token} />}
      </main>
    </div>
  );
}

export default App;
