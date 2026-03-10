import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [connectionTest, setConnectionTest] = useState('Testing...');

  useEffect(() => {
    testConnection();
    fetchComplaints();
  }, []);

  const testConnection = async () => {
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
        setConnectionTest(`✅ Connected - ${data.total} total complaints in DB`);
      } else {
        setConnectionTest(`❌ Server responded with ${response.status}`);
      }
    } catch (error) {
      setConnectionTest(`❌ Connection failed: ${error.message}`);
    }
  };

  const fetchComplaints = async () => {
    try {
      setError(null);
      setLoading(true);
      console.log('🔍 Fetching complaints from /api/complaints (via proxy)');
      
      // Test basic connectivity first
      const testResponse = await fetch('/api/stats');
      console.log('📊 Stats API test:', testResponse.status, testResponse.ok);
      
      const response = await axios.get('/api/complaints');
      console.log('✅ Complaints fetched successfully:', response.data.length, 'items');
      console.log('📋 First complaint:', response.data[0]);
      setComplaints(response.data);
    } catch (error) {
      console.error('❌ Error fetching complaints:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        response: error.response?.data,
        status: error.response?.status
      });
      setError(`Failed to load complaints: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'Critical': return 'bg-red-100 text-red-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'Low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <div>Loading complaints...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <div className="text-red-600 mb-4">❌ Error loading complaints</div>
          <div className="text-gray-600 mb-4">{error}</div>
          <button 
            onClick={fetchComplaints}
            className="bg-primary text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reported Issues</h1>
          <div className="text-sm text-gray-600 mt-1">{connectionTest}</div>
        </div>
        <button
          onClick={() => {
            testConnection();
            fetchComplaints();
          }}
          disabled={loading}
          className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
        >
          {loading ? 'Refreshing...' : '🔄 Refresh'}
        </button>
      </div>
      
      {complaints.length === 0 ? (
        <div className="text-center text-gray-500 py-12">
          <div className="text-6xl mb-4">📋</div>
          <div className="text-xl mb-2">No complaints reported yet</div>
          <div className="text-sm">Issues will appear here once citizens start reporting them.</div>
        </div>
      ) : (
        <>
          <div className="mb-6 text-sm text-gray-600">
            Showing {complaints.length} reported issues
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {complaints.map((complaint) => (
              <div key={complaint.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                <div className="relative">
                  <img 
                    src={complaint.imagePath}
                    alt={complaint.issueType}
                    className="w-full h-48 object-cover"
                    onError={(e) => {
                      console.error('Image failed to load:', complaint.imagePath);
                      e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkltYWdlIG5vdCBmb3VuZDwvdGV4dD48L3N2Zz4=';
                    }}
                  />
                  {complaint.aiVerified === 1 && (
                    <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs">
                      ✓ AI Verified
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold capitalize">{complaint.issueType}</h3>
                    <span className="text-xs text-gray-500">
                      ID: {complaint.id}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">{complaint.description}</p>
                  
                  <div className="flex items-center justify-between mb-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getSeverityColor(complaint.severity)}`}>
                      {complaint.severity}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(complaint.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="text-xs text-gray-500 space-y-1">
                    <div>📍 {complaint.latitude.toFixed(4)}, {complaint.longitude.toFixed(4)}</div>
                    {complaint.department && (
                      <div>🏢 {complaint.department}</div>
                    )}
                    {complaint.userId && complaint.userId !== 'anonymous' && (
                      <div>👤 {complaint.userId}</div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default Complaints;
