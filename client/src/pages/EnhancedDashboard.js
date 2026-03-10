import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

// Status color mapping
const getStatusColor = (status) => {
  const colors = {
    'Submitted': 'bg-blue-100 text-blue-800',
    'Assigned': 'bg-yellow-100 text-yellow-800',
    'In Progress': 'bg-orange-100 text-orange-800',
    'Resolved': 'bg-green-100 text-green-800',
    'Rejected': 'bg-red-100 text-red-800'
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};

// Severity color mapping
const getSeverityColor = (severity) => {
  const colors = {
    'Low': 'bg-green-100 text-green-800',
    'Medium': 'bg-yellow-100 text-yellow-800',
    'High': 'bg-orange-100 text-orange-800',
    'Critical': 'bg-red-100 text-red-800'
  };
  return colors[severity] || 'bg-gray-100 text-gray-800';
};

function EnhancedDashboard() {
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [lifecycle, setLifecycle] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, complaintsRes, departmentsRes, clustersRes] = await Promise.all([
        axios.get('/api/stats'),
        axios.get('/api/dashboard/complaints').catch(() => ({ data: [] })),
        axios.get('/api/dashboard/departments').catch(() => ({ data: [] })),
        axios.get('/api/heatmap/clusters').catch(() => ({ data: [] }))
      ]);
      
      setStats(statsRes.data);
      setComplaints(complaintsRes.data);
      setDepartments(departmentsRes.data);
      setClusters(clustersRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLifecycle = async (complaintId) => {
    try {
      const response = await axios.get(`/api/complaints/${complaintId}/lifecycle`);
      setLifecycle(response.data);
    } catch (error) {
      console.error('Error fetching lifecycle:', error);
    }
  };

  const updateComplaintStatus = async (complaintId, status, assignedTo = '', notes = '') => {
    try {
      await axios.put(`/api/complaints/${complaintId}/status`, {
        status,
        assignedTo,
        notes,
        changedBy: 'admin'
      });
      
      // Refresh data
      fetchData();
      if (selectedComplaint && selectedComplaint.id === complaintId) {
        fetchLifecycle(complaintId);
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <span className="ml-3 text-lg">Loading Smart CRM Dashboard...</span>
        </div>
      </div>
    );
  }

  const severityData = stats?.severityDistribution?.map(item => ({
    name: item.severity,
    value: item.count
  })) || [];

  const statusData = stats?.statusDistribution?.map(item => ({
    name: item.status,
    value: item.count
  })) || [];

  const issueTypeData = stats?.issueTypeDistribution?.map(item => ({
    name: item.issueType,
    count: item.count
  })) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Smart Public Service CRM</h1>
        <div className="flex space-x-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
            🤖 AI-Powered
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            📊 Real-time
          </span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Overview', icon: '📊' },
            { id: 'complaints', name: 'Complaints', icon: '📋' },
            { id: 'departments', name: 'Departments', icon: '🏢' },
            { id: 'heatmap', name: 'Heatmap', icon: '🗺️' }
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
      {activeTab === 'overview' && (
        <>
          {/* Enhanced Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
              <div className="flex items-center">
                <div className="flex-1">
                  <div className="text-3xl font-bold text-blue-600">{stats?.total || 0}</div>
                  <div className="text-gray-600">Total Complaints</div>
                </div>
                <div className="text-4xl">📋</div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
              <div className="flex items-center">
                <div className="flex-1">
                  <div className="text-3xl font-bold text-green-600">{stats?.aiVerified || 0}</div>
                  <div className="text-gray-600">AI Verified</div>
                  <div className="text-sm text-gray-500">
                    {stats?.avgAuthenticityScore ? `${(stats.avgAuthenticityScore * 100).toFixed(1)}% avg` : ''}
                  </div>
                </div>
                <div className="text-4xl">🤖</div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-yellow-500">
              <div className="flex items-center">
                <div className="flex-1">
                  <div className="text-3xl font-bold text-yellow-600">
                    {stats?.statusDistribution?.find(s => s.status === 'In Progress')?.count || 0}
                  </div>
                  <div className="text-gray-600">In Progress</div>
                </div>
                <div className="text-4xl">⚡</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-red-500">
              <div className="flex items-center">
                <div className="flex-1">
                  <div className="text-3xl font-bold text-red-600">
                    {stats?.severityDistribution?.find(s => s.severity === 'Critical')?.count || 0}
                  </div>
                  <div className="text-gray-600">Critical Issues</div>
                </div>
                <div className="text-4xl">🚨</div>
              </div>
            </div>
          </div>

          {/* Enhanced Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">📊 Status Distribution</h2>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">⚠️ Severity Levels</h2>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={severityData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">🏗️ Issue Types</h2>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={issueTypeData.slice(0, 5)}>
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} fontSize={12} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      {/* Complaints Tab */}
      {activeTab === 'complaints' && (
        <div className="bg-white rounded-lg shadow-md">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold">📋 Complaint Management</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Issue</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Severity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reports</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {complaints.slice(0, 20).map((complaint) => (
                  <tr key={complaint.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{complaint.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 capitalize">{complaint.issueType}</div>
                      <div className="text-sm text-gray-500 truncate max-w-xs">{complaint.description}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {complaint.department || 'Unassigned'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(complaint.status)}`}>
                        {complaint.status || 'Submitted'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSeverityColor(complaint.severity)}`}>
                        {complaint.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {complaint.complaint_count || 1}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => {
                          setSelectedComplaint(complaint);
                          fetchLifecycle(complaint.id);
                        }}
                        className="text-primary hover:text-blue-900 mr-3"
                      >
                        View
                      </button>
                      <select
                        value={complaint.status || 'Submitted'}
                        onChange={(e) => updateComplaintStatus(complaint.id, e.target.value)}
                        className="text-sm border border-gray-300 rounded px-2 py-1"
                      >
                        <option value="Submitted">Submitted</option>
                        <option value="Assigned">Assigned</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Departments Tab */}
      {activeTab === 'departments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {departments.map((dept) => (
            <div key={dept.id} className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{dept.name}</h3>
                <div className="flex space-x-2">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {dept.active_complaints || 0} Active
                  </span>
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {dept.resolved_complaints || 0} Resolved
                  </span>
                </div>
              </div>
              <p className="text-gray-600 text-sm mb-3">{dept.description}</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Complaints:</span>
                  <span className="font-medium">{dept.total_complaints || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Avg Resolution:</span>
                  <span className="font-medium">
                    {dept.avg_resolution_hours ? `${dept.avg_resolution_hours.toFixed(1)}h` : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Contact:</span>
                  <span className="font-medium text-blue-600">{dept.contact_email}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Heatmap Tab */}
      {activeTab === 'heatmap' && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">🗺️ Civic Issues Heatmap</h2>
          <div className="h-96 rounded-lg overflow-hidden">
            {complaints.length > 0 && (
              <MapContainer
                center={[complaints[0].latitude, complaints[0].longitude]}
                zoom={12}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                {complaints.map((complaint) => (
                  <Marker
                    key={complaint.id}
                    position={[complaint.latitude, complaint.longitude]}
                  >
                    <Popup>
                      <div className="p-2">
                        <div className="font-semibold capitalize mb-1">{complaint.issueType}</div>
                        <div className="text-sm text-gray-600 mb-2">{complaint.description}</div>
                        <div className="flex space-x-2 text-xs">
                          <span className={`px-2 py-1 rounded ${getSeverityColor(complaint.severity)}`}>
                            {complaint.severity}
                          </span>
                          <span className={`px-2 py-1 rounded ${getStatusColor(complaint.status || 'Submitted')}`}>
                            {complaint.status || 'Submitted'}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          Reports: {complaint.complaint_count || 1}
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}
          </div>
        </div>
      )}

      {/* Complaint Detail Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Complaint #{selectedComplaint.id}</h3>
              <button
                onClick={() => setSelectedComplaint(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Issue Type</label>
                  <p className="mt-1 text-sm text-gray-900 capitalize">{selectedComplaint.issueType}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Department</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedComplaint.department}</p>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <p className="mt-1 text-sm text-gray-900">{selectedComplaint.description}</p>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <span className={`mt-1 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(selectedComplaint.status)}`}>
                    {selectedComplaint.status || 'Submitted'}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Severity</label>
                  <span className={`mt-1 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSeverityColor(selectedComplaint.severity)}`}>
                    {selectedComplaint.severity}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Reports</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedComplaint.complaint_count || 1}</p>
                </div>
              </div>

              {/* Lifecycle Timeline */}
              {lifecycle.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Lifecycle Timeline</label>
                  <div className="space-y-2">
                    {lifecycle.map((entry, index) => (
                      <div key={entry.id} className="flex items-center space-x-3 text-sm">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <div className="flex-1">
                          <span className="font-medium">{entry.status}</span>
                          {entry.notes && <span className="text-gray-500"> - {entry.notes}</span>}
                        </div>
                        <div className="text-gray-400 text-xs">
                          {new Date(entry.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EnhancedDashboard;