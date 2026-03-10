import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];

// Risk level colors
const getRiskColor = (riskLevel) => {
  const colors = {
    'CRITICAL': '#dc2626',
    'HIGH': '#ea580c',
    'MEDIUM': '#ca8a04',
    'LOW': '#16a34a'
  };
  return colors[riskLevel] || '#6b7280';
};

// Trust badge colors
const getBadgeColor = (badge) => {
  const colors = {
    'NEW_REPORTER': '#6b7280',
    'TRUSTED_CITIZEN': '#3b82f6',
    'CIVIC_GUARDIAN': '#16a34a',
    'CIVIC_CHAMPION': '#eab308'
  };
  return colors[badge] || '#6b7280';
};

function IntelligentGovernance() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState(null);
  const [riskZones, setRiskZones] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [userTrustInfo, setUserTrustInfo] = useState(null);
  const [currentUserId] = useState('user_' + Math.random().toString(36).substr(2, 9));

  useEffect(() => {
    fetchIntelligentGovernanceData();
  }, []);

  const fetchIntelligentGovernanceData = async () => {
    try {
      setLoading(true);
      
      const [dashboardRes, riskZonesRes, leaderboardRes, userTrustRes] = await Promise.all([
        axios.get('/api/dashboard/intelligent-governance'),
        axios.get('/api/risk-zones'),
        axios.get('/api/citizens/leaderboard?limit=10'),
        axios.get(`/api/citizen/${currentUserId}/trust`)
      ]);
      
      setDashboardData(dashboardRes.data.dashboard);
      setRiskZones(riskZonesRes.data.riskZones || []);
      setLeaderboard(leaderboardRes.data.leaderboard || []);
      setUserTrustInfo(userTrustRes.data.citizen);
      
    } catch (error) {
      console.error('Error fetching intelligent governance data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <span className="ml-3 text-lg">Loading Intelligent Governance Platform...</span>
        </div>
      </div>
    );
  }

  const riskLevelData = dashboardData?.riskPrediction?.statistics ? [
    { name: 'Critical', value: dashboardData.riskPrediction.statistics.criticalZones, color: '#dc2626' },
    { name: 'High', value: dashboardData.riskPrediction.statistics.highRiskZones, color: '#ea580c' },
    { name: 'Medium', value: dashboardData.riskPrediction.statistics.mediumRiskZones, color: '#ca8a04' }
  ] : [];

  const trustBadgeData = dashboardData?.trustScore?.statistics?.badgeDistribution ? 
    Object.entries(dashboardData.trustScore.statistics.badgeDistribution).map(([badge, count]) => ({
      name: badge.replace('_', ' '),
      value: count
    })) : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Intelligent Governance Platform</h1>
          <p className="text-gray-600 mt-2">AI-Powered Civic Risk Prediction & Citizen Trust Management</p>
        </div>
        <div className="flex space-x-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
            🔍 Risk Prediction
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            🏆 Trust Scores
          </span>
        </div>
      </div>

      {/* User Trust Info Card */}
      {userTrustInfo && (
        <div className="mb-8 bg-gradient-to-r from-blue-50 to-green-50 p-6 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Your Civic Profile</h3>
              <p className="text-gray-600">User ID: {userTrustInfo.userId}</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-blue-600">{userTrustInfo.trustScore}</div>
              <div className="text-sm text-gray-600">Trust Score</div>
            </div>
          </div>
          <div className="mt-4 flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <span className="text-2xl">{userTrustInfo.badge.icon}</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium`} 
                    style={{ backgroundColor: getBadgeColor(userTrustInfo.badge.key) + '20', 
                             color: getBadgeColor(userTrustInfo.badge.key) }}>
                {userTrustInfo.badge.name}
              </span>
            </div>
            <div className="text-sm text-gray-600">
              📊 {userTrustInfo.totalComplaints} complaints • 
              ✅ {userTrustInfo.verifiedComplaints} verified • 
              🎯 {userTrustInfo.resolvedComplaints} resolved
            </div>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Overview', icon: '📊' },
            { id: 'risk-zones', name: 'Risk Zones', icon: '🔍' },
            { id: 'trust-scores', name: 'Trust Scores', icon: '🏆' },
            { id: 'heatmap', name: 'Risk Heatmap', icon: '🗺️' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.icon} {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && dashboardData && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-red-500">
              <div className="flex items-center">
                <div className="flex-1">
                  <div className="text-3xl font-bold text-red-600">
                    {dashboardData.summary.totalRiskZones}
                  </div>
                  <div className="text-gray-600">Risk Zones</div>
                </div>
                <div className="text-4xl">🔍</div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-orange-500">
              <div className="flex items-center">
                <div className="flex-1">
                  <div className="text-3xl font-bold text-orange-600">
                    {dashboardData.summary.criticalRiskZones}
                  </div>
                  <div className="text-gray-600">Critical Zones</div>
                </div>
                <div className="text-4xl">🚨</div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
              <div className="flex items-center">
                <div className="flex-1">
                  <div className="text-3xl font-bold text-blue-600">
                    {dashboardData.summary.totalTrustedCitizens}
                  </div>
                  <div className="text-gray-600">Citizens</div>
                </div>
                <div className="text-4xl">👥</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
              <div className="flex items-center">
                <div className="flex-1">
                  <div className="text-3xl font-bold text-green-600">
                    {dashboardData.summary.averageTrustScore}
                  </div>
                  <div className="text-gray-600">Avg Trust Score</div>
                </div>
                <div className="text-4xl">🏆</div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">🔍 Risk Level Distribution</h2>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={riskLevelData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {riskLevelData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">🏆 Trust Badge Distribution</h2>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={trustBadgeData}>
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} fontSize={12} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Risk Zones and Citizens */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">🚨 Top Risk Zones</h2>
              <div className="space-y-3">
                {dashboardData.riskPrediction.topRiskZones.slice(0, 5).map((zone, index) => (
                  <div key={zone.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <div className="flex-1">
                      <div className="font-medium capitalize">{zone.issueType}</div>
                      <div className="text-sm text-gray-600">
                        {zone.complaintCount} complaints • Score: {zone.riskScore}
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full text-white`}
                          style={{ backgroundColor: getRiskColor(zone.riskLevel) }}>
                      {zone.riskLevel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">🏆 Top Trusted Citizens</h2>
              <div className="space-y-3">
                {dashboardData.trustScore.topCitizens.map((citizen, index) => (
                  <div key={citizen.userId} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <div className="flex items-center space-x-3">
                      <div className="text-lg font-bold text-gray-500">#{citizen.rank || index + 1}</div>
                      <div className="flex-1">
                        <div className="font-medium">{citizen.userId}</div>
                        <div className="text-sm text-gray-600">
                          {citizen.totalComplaints} complaints • {citizen.verifiedComplaints} verified
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-blue-600">{citizen.trustScore}</div>
                      <div className="text-xs text-gray-500">{citizen.badge.name}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Risk Zones Tab */}
      {activeTab === 'risk-zones' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">🔍 High-Risk Civic Infrastructure Zones</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {riskZones.map((zone) => (
                <div key={zone.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold capitalize">{zone.issueType}</h3>
                    <span className={`px-2 py-1 text-xs rounded-full text-white`}
                          style={{ backgroundColor: getRiskColor(zone.riskLevel) }}>
                      {zone.riskLevel}
                    </span>
                  </div>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div>📍 {zone.location.latitude.toFixed(4)}, {zone.location.longitude.toFixed(4)}</div>
                    <div>📊 {zone.complaintCount} total complaints</div>
                    <div>🔥 {zone.recentComplaintCount} recent (30 days)</div>
                    <div>⚡ Risk Score: {zone.riskScore}/100</div>
                  </div>
                  <div className="mt-3 p-2 bg-yellow-50 rounded text-xs">
                    <strong>Recommended Action:</strong> {zone.recommendedAction}
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    <strong>Predicted Impact:</strong> {zone.predictedImpact}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Trust Scores Tab */}
      {activeTab === 'trust-scores' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">🏆 Citizen Trust Score Leaderboard</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Citizen</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trust Score</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Badge</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Complaints</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Verified</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {leaderboard.map((citizen) => (
                    <tr key={citizen.userId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-lg font-bold text-gray-900">#{citizen.rank}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{citizen.userId}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-lg font-bold text-blue-600">{citizen.trustScore}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium`}
                              style={{ backgroundColor: getBadgeColor(citizen.badge.key) + '20', 
                                       color: getBadgeColor(citizen.badge.key) }}>
                          {citizen.badge.icon} {citizen.badge.name}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {citizen.totalComplaints}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {citizen.verifiedComplaints}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Risk Heatmap Tab */}
      {activeTab === 'heatmap' && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">🗺️ Civic Risk Heatmap</h2>
          <div className="h-96 rounded-lg overflow-hidden">
            {riskZones.length > 0 && (
              <MapContainer
                center={[riskZones[0].location.latitude, riskZones[0].location.longitude]}
                zoom={12}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                {riskZones.map((zone) => (
                  <React.Fragment key={zone.id}>
                    <Circle
                      center={[zone.location.latitude, zone.location.longitude]}
                      radius={zone.radius}
                      fillColor={getRiskColor(zone.riskLevel)}
                      fillOpacity={0.3}
                      color={getRiskColor(zone.riskLevel)}
                      weight={2}
                    />
                    <Marker
                      position={[zone.location.latitude, zone.location.longitude]}
                    >
                      <Popup>
                        <div className="p-2">
                          <div className="font-semibold capitalize mb-1">{zone.issueType}</div>
                          <div className="text-sm space-y-1">
                            <div>Risk Level: <span className="font-medium" style={{ color: getRiskColor(zone.riskLevel) }}>{zone.riskLevel}</span></div>
                            <div>Complaints: {zone.complaintCount}</div>
                            <div>Risk Score: {zone.riskScore}/100</div>
                            <div className="text-xs text-gray-600 mt-2">{zone.recommendedAction}</div>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  </React.Fragment>
                ))}
              </MapContainer>
            )}
          </div>
          
          {/* Risk Zone Legend */}
          <div className="mt-4 flex items-center justify-center space-x-6">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded-full bg-red-600"></div>
              <span className="text-sm">Critical Risk</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded-full bg-orange-600"></div>
              <span className="text-sm">High Risk</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded-full bg-yellow-600"></div>
              <span className="text-sm">Medium Risk</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default IntelligentGovernance;