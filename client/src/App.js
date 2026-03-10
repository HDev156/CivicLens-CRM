import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import Upload from './pages/Upload';
import Complaints from './pages/Complaints';
import Dashboard from './pages/Dashboard';
import EnhancedDashboard from './pages/EnhancedDashboard';
import IntelligentGovernance from './pages/IntelligentGovernance';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <Link to="/" className="text-2xl font-bold text-primary">
                  🏙️ CivicLens CRM
                </Link>
                <span className="ml-2 px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                  AI-Powered
                </span>
              </div>
              <div className="flex items-center space-x-4">
                <Link to="/" className="text-gray-700 hover:text-primary px-3 py-2 rounded-md">
                  Home
                </Link>
                <Link to="/upload" className="text-gray-700 hover:text-primary px-3 py-2 rounded-md">
                  Report Issue
                </Link>
                <Link to="/complaints" className="text-gray-700 hover:text-primary px-3 py-2 rounded-md">
                  View Issues
                </Link>
                <Link to="/dashboard" className="text-gray-700 hover:text-primary px-3 py-2 rounded-md">
                  Dashboard
                </Link>
                <Link to="/crm" className="bg-primary text-white hover:bg-blue-700 px-3 py-2 rounded-md">
                  🚀 Smart CRM
                </Link>
                <Link to="/governance" className="bg-green-600 text-white hover:bg-green-700 px-3 py-2 rounded-md">
                  🧠 Governance
                </Link>
              </div>
            </div>
          </div>
        </nav>

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/complaints" element={<Complaints />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/crm" element={<EnhancedDashboard />} />
          <Route path="/governance" element={<IntelligentGovernance />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
