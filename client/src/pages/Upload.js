import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import MapPicker from '../components/MapPicker';
import { analyzeImage } from '../services/aiService';

function Upload() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [formData, setFormData] = useState({
    issueType: '',
    description: '',
    latitude: 28.6139,
    longitude: 77.2090,
    severity: 'Medium',
    department: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [locationAddress, setLocationAddress] = useState('Detecting location...');
  const [locationLoading, setLocationLoading] = useState(true);
  const [currentUserId] = useState('user_' + Math.random().toString(36).substr(2, 9));
  const [userTrustInfo, setUserTrustInfo] = useState(null);

  useEffect(() => {
    // Detect location
    detectLocation();
    // Fetch user trust info
    fetchUserTrustInfo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchUserTrustInfo = async () => {
    try {
      const response = await axios.get(`/api/citizen/${currentUserId}/trust`);
      setUserTrustInfo(response.data.citizen);
    } catch (error) {
      console.error('Error fetching user trust info:', error);
    }
  };

  const reverseGeocode = useCallback(async (lat, lon) => {
    try {
      console.log('Reverse geocoding:', lat, lon);
      const response = await axios.get(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
      );
      const address = response.data.display_name;
      console.log('Address found:', address);
      setLocationAddress(address);
      return address;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      setLocationAddress('Address not available');
      return 'Address not available';
    }
  }, []);

  const detectLocation = useCallback(() => {
    setLocationLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          console.log('Location obtained:', lat, lon);
          setFormData(prev => ({
            ...prev,
            latitude: lat,
            longitude: lon
          }));
          reverseGeocode(lat, lon);
          setLocationLoading(false);
        },
        (error) => {
          console.error('Geolocation error:', error.code, error.message);
          // Fallback to default location (New Delhi)
          const defaultLat = 28.6139;
          const defaultLon = 77.2090;
          setFormData(prev => ({
            ...prev,
            latitude: defaultLat,
            longitude: defaultLon
          }));
          reverseGeocode(defaultLat, defaultLon);
          setLocationLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      console.warn('Geolocation not supported');
      const defaultLat = 28.6139;
      const defaultLon = 77.2090;
      setFormData(prev => ({
        ...prev,
        latitude: defaultLat,
        longitude: defaultLon
      }));
      reverseGeocode(defaultLat, defaultLon);
      setLocationLoading(false);
    }
  }, [reverseGeocode]);

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const previewUrl = URL.createObjectURL(file);
      setPreview(previewUrl);
      
      // Analyze image with backend AI service
      setAnalyzing(true);
      setAiResult(null);
      setMessage(null);
      
      try {
        console.log('Sending image to backend for AI analysis...');
        const response = await analyzeImage(file);
        const aiResults = response.results;
        setAiResult(aiResults);
        
        console.log('AI Analysis Results:', aiResults);
        
        // Auto-fill form based on AI detection
        if (aiResults.detected && aiResults.issue) {
          setFormData(prev => ({
            ...prev,
            issueType: aiResults.issue,
            description: `AI detected ${aiResults.label} with ${aiResults.confidence}% confidence. Severity: ${aiResults.severity}. Assigned to ${aiResults.department}.`,
            severity: aiResults.severity,
            department: aiResults.department
          }));
          
          setMessage({ 
            type: 'success', 
            text: aiResults.message
          });
        } else {
          setMessage({ 
            type: 'warning', 
            text: aiResults.message
          });
        }
      } catch (error) {
        console.error('Error analyzing image:', error);
        setMessage({ 
          type: 'error', 
          text: 'AI could not detect the issue. Please select issue manually.' 
        });
      } finally {
        setAnalyzing(false);
      }
    }
  };

  const handleLocationChange = (lat, lng) => {
    setFormData(prev => ({
      ...prev,
      latitude: lat,
      longitude: lng
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!image) {
      setMessage({ type: 'error', text: 'Please upload an image' });
      return;
    }

    if (aiResult && aiResult.confidence < 30) {
      const confirm = window.confirm(
        'AI confidence is low for this image. Do you still want to submit?'
      );
      if (!confirm) return;
    }

    setSubmitting(true);
    setMessage(null);

    const submitData = new FormData();
    submitData.append('image', image);
    submitData.append('issueType', formData.issueType);
    submitData.append('description', formData.description);
    submitData.append('latitude', formData.latitude);
    submitData.append('longitude', formData.longitude);
    submitData.append('severity', formData.severity);
    submitData.append('department', formData.department);
    submitData.append('aiVerified', aiResult ? (aiResult.detected && aiResult.confidence > 30) : false);
    submitData.append('aiScore', aiResult ? aiResult.confidence / 100 : 0);
    submitData.append('authenticityScore', aiResult?.authenticity?.score || 0.8);
    submitData.append('userId', currentUserId);
    submitData.append('contactInfo', '');

    try {
      const response = await axios.post('/api/complaints', submitData);
      setMessage({ type: 'success', text: 'Complaint submitted successfully!' });
      
      // Update user trust info if available
      if (response.data.trustUpdate) {
        setMessage({ 
          type: 'success', 
          text: `Complaint submitted successfully! Trust score updated: ${response.data.trustUpdate.scoreChange > 0 ? '+' : ''}${response.data.trustUpdate.scoreChange} points` 
        });
        // Refresh trust info
        fetchUserTrustInfo();
      }
      
      // Reset form
      setImage(null);
      setPreview(null);
      setAiResult(null);
      setFormData({
        issueType: '',
        description: '',
        latitude: formData.latitude,
        longitude: formData.longitude,
        severity: 'Medium',
        department: ''
      });
    } catch (error) {
      console.error('Error submitting complaint:', error);
      setMessage({ type: 'error', text: 'Failed to submit complaint' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Report Civic Issue</h1>
      
      {/* User Trust Score Card */}
      {userTrustInfo && (
        <div className="mb-6 bg-gradient-to-r from-blue-50 to-green-50 p-4 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="text-2xl">{userTrustInfo.badge.icon}</div>
              <div>
                <h3 className="font-semibold text-gray-900">Your Civic Profile</h3>
                <p className="text-sm text-gray-600">{userTrustInfo.badge.name} • {userTrustInfo.totalComplaints} reports</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-blue-600">{userTrustInfo.trustScore}</div>
              <div className="text-xs text-gray-600">Trust Score</div>
            </div>
          </div>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Image Upload Card */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            📸 Upload Image
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-blue-700"
          />
          
          {preview && (
            <div className="mt-4">
              <img src={preview} alt="Preview" className="max-w-full h-64 object-contain rounded-lg" />
            </div>
          )}
          
          {analyzing && (
            <div className="mt-4 text-center text-primary">
              <div className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                <span>Analyzing image using AI...</span>
              </div>
              <div className="mt-2 text-sm text-gray-600">
                <div>🔍 Verifying image authenticity...</div>
                <div>🤖 Detecting civic issues...</div>
                <div>📊 Calculating smart severity...</div>
                <div>🔄 Checking for duplicates...</div>
              </div>
            </div>
          )}
        </div>

        {/* AI Detection Result Card */}
        {aiResult && (
          <div className={`p-6 rounded-lg border-2 ${
            aiResult.detected && aiResult.confidence > 70 
              ? 'bg-green-50 border-green-200' 
              : aiResult.detected 
              ? 'bg-yellow-50 border-yellow-200'
              : 'bg-red-50 border-red-200'
          }`}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="font-bold text-lg mb-3">
                  {aiResult.detected ? '✓ AI Detection Result' : '⚠ No Issue Detected'}
                </p>
                {aiResult.detected && (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold">Detected Issue:</span> {aiResult.label}
                    </p>
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold">Confidence:</span> {aiResult.confidence}%
                    </p>
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold">Severity:</span> {aiResult.severity}
                    </p>
                    
                    {/* Manual Override Section */}
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
                      <p className="text-sm font-semibold text-blue-800 mb-2">
                        🔧 Wrong detection? You can override:
                      </p>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              issueType: 'garbage dumping',
                              description: 'Manual correction: Garbage dumping issue detected by user',
                              severity: 'High',
                              department: 'Municipal Sanitation Department'
                            }));
                          }}
                          className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                        >
                          🗑️ Garbage
                        </button>
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              issueType: 'pothole',
                              description: 'Manual correction: Pothole/road damage detected by user',
                              severity: 'Medium',
                              department: 'Road Maintenance Department'
                            }));
                          }}
                          className="px-3 py-1 text-xs bg-orange-600 text-white rounded hover:bg-orange-700"
                        >
                          🕳️ Pothole
                        </button>
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              issueType: 'water leakage',
                              description: 'Manual correction: Water leakage detected by user',
                              severity: 'High',
                              department: 'Water & Drainage Department'
                            }));
                          }}
                          className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                          💧 Water
                        </button>
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              issueType: 'broken streetlight',
                              description: 'Manual correction: Broken streetlight detected by user',
                              severity: 'Medium',
                              department: 'Electricity & Street Lighting Department'
                            }));
                          }}
                          className="px-3 py-1 text-xs bg-yellow-600 text-white rounded hover:bg-yellow-700"
                        >
                          💡 Light
                        </button>
                      </div>
                    </div>
                    
                    {/* Enhanced AI Information */}
                    {aiResult.authenticity && (
                      <div className="mt-3 pt-3 border-t border-gray-300">
                        <p className="text-xs font-semibold text-gray-700 mb-2">🔒 Authenticity Verification:</p>
                        <div className="space-y-1">
                          <p className="text-xs text-gray-600">
                            Authenticity Score: {(aiResult.authenticity.score * 100).toFixed(1)}%
                          </p>
                          <p className="text-xs text-gray-600">
                            Status: {aiResult.authenticity.isAuthentic ? '✅ Authentic' : '❌ Suspicious'}
                          </p>
                          <p className="text-xs text-gray-600">
                            Confidence: {aiResult.authenticity.confidence}
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {aiResult.smartFactors && (
                      <div className="mt-3 pt-3 border-t border-gray-300">
                        <p className="text-xs font-semibold text-gray-700 mb-2">🧠 Smart Analysis Factors:</p>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="text-center p-2 bg-white rounded">
                            <div className="font-medium">Confidence</div>
                            <div className="text-gray-600">{aiResult.smartFactors.severityFactors?.confidence}</div>
                          </div>
                          <div className="text-center p-2 bg-white rounded">
                            <div className="font-medium">Object Size</div>
                            <div className="text-gray-600">{aiResult.smartFactors.severityFactors?.size}</div>
                          </div>
                          <div className="text-center p-2 bg-white rounded">
                            <div className="font-medium">Reports</div>
                            <div className="text-gray-600">{aiResult.smartFactors.severityFactors?.duplicates}</div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {aiResult.detectedObjects && aiResult.detectedObjects.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-300">
                        <p className="text-xs font-semibold text-gray-700 mb-2">🎯 Detected Objects:</p>
                        <div className="space-y-1">
                          {aiResult.detectedObjects.map((obj, idx) => (
                            <p key={idx} className="text-xs text-gray-600">
                              {idx + 1}. {obj.class}: {obj.confidence}%
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <p className="text-xs text-green-600 mt-2">
                      ✓ Enhanced multi-class detection with authenticity verification
                    </p>
                  </div>
                )}
                {!aiResult.detected && (
                  <div>
                    <p className="text-sm text-gray-600 mb-3">
                      {aiResult.message || 'No civic infrastructure issue detected in image.'}
                    </p>
                    {/* Manual Selection for No Detection */}
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
                      <p className="text-sm font-semibold text-yellow-800 mb-2">
                        🔧 Please select the issue type manually:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              issueType: 'garbage dumping',
                              description: 'Manual selection: Garbage dumping issue',
                              severity: 'High',
                              department: 'Municipal Sanitation Department'
                            }));
                          }}
                          className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                        >
                          🗑️ Garbage
                        </button>
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              issueType: 'pothole',
                              description: 'Manual selection: Pothole/road damage',
                              severity: 'Medium',
                              department: 'Road Maintenance Department'
                            }));
                          }}
                          className="px-3 py-1 text-xs bg-orange-600 text-white rounded hover:bg-orange-700"
                        >
                          🕳️ Pothole
                        </button>
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              issueType: 'water leakage',
                              description: 'Manual selection: Water leakage',
                              severity: 'High',
                              department: 'Water & Drainage Department'
                            }));
                          }}
                          className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                          💧 Water
                        </button>
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              issueType: 'broken streetlight',
                              description: 'Manual selection: Broken streetlight',
                              severity: 'Medium',
                              department: 'Electricity & Street Lighting Department'
                            }));
                          }}
                          className="px-3 py-1 text-xs bg-yellow-600 text-white rounded hover:bg-yellow-700"
                        >
                          💡 Light
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {aiResult.detected && aiResult.confidence > 50 && (
                <div className="text-green-600 text-3xl ml-4">
                  ✓
                </div>
              )}
            </div>
          </div>
        )}

        {/* AI Civic Analysis Card */}
        {aiResult && aiResult.detected && (
          <div className="bg-blue-50 p-6 rounded-lg shadow-md border-2 border-blue-200">
            <p className="font-bold text-lg mb-4">🏛️ AI Civic Analysis</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-lg">
                <p className="text-xs font-semibold text-gray-600 mb-1">Detected Issue</p>
                <p className="text-lg font-bold text-blue-600">{aiResult.issue}</p>
              </div>
              <div className="bg-white p-4 rounded-lg">
                <p className="text-xs font-semibold text-gray-600 mb-1">AI Confidence</p>
                <p className="text-lg font-bold text-blue-600">{aiResult.confidence}%</p>
              </div>
              <div className="bg-white p-4 rounded-lg">
                <p className="text-xs font-semibold text-gray-600 mb-1">Severity Level</p>
                <p className={`text-lg font-bold ${
                  aiResult.severity === 'Critical' ? 'text-red-600' :
                  aiResult.severity === 'High' ? 'text-orange-600' :
                  aiResult.severity === 'Medium' ? 'text-yellow-600' :
                  'text-green-600'
                }`}>
                  {aiResult.severity}
                </p>
              </div>
              <div className="bg-white p-4 rounded-lg">
                <p className="text-xs font-semibold text-gray-600 mb-1">Resolution Time</p>
                <p className="text-lg font-bold text-blue-600">{aiResult.resolutionTime}</p>
              </div>
              <div className="bg-white p-4 rounded-lg md:col-span-2">
                <p className="text-xs font-semibold text-gray-600 mb-1">Responsible Department</p>
                <p className="text-sm font-bold text-blue-600">{aiResult.department}</p>
              </div>
            </div>
          </div>
        )}

        {/* Location Card */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <p className="font-bold text-lg mb-4">📍 Location Detected</p>
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <span className="text-gray-600 font-semibold">Latitude:</span>
              <span className="text-gray-800">{formData.latitude.toFixed(6)}</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-gray-600 font-semibold">Longitude:</span>
              <span className="text-gray-800">{formData.longitude.toFixed(6)}</span>
            </div>
            <div className="pt-2 border-t border-gray-200">
              <span className="text-gray-600 font-semibold">Address:</span>
              <p className="text-gray-800 text-sm mt-1">
                {locationLoading ? 'Detecting address...' : locationAddress}
              </p>
            </div>
          </div>
        </div>

        {/* Issue Details Card */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 space-y-4">
          <p className="font-bold text-lg">📋 Issue Details</p>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Issue Type
            </label>
            <select
              value={formData.issueType}
              onChange={(e) => setFormData({...formData, issueType: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              required
            >
              <option value="">Select issue type</option>
              <option value="pothole">Pothole</option>
              <option value="road crack">Road Crack</option>
              <option value="garbage dumping">Garbage Dumping</option>
              <option value="broken streetlight">Broken Streetlight</option>
              <option value="water leakage">Water Leakage</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              rows="4"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Describe the issue..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Severity
            </label>
            <select
              value={formData.severity}
              onChange={(e) => setFormData({...formData, severity: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          {formData.department && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assigned Department
              </label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-700">
                {formData.department}
              </div>
            </div>
          )}
        </div>

        {/* Map Location Picker */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-4">
            🗺️ Adjust Location on Map
          </label>
          <div className="h-96 rounded-lg overflow-hidden">
            <MapPicker
              latitude={formData.latitude}
              longitude={formData.longitude}
              onLocationChange={handleLocationChange}
            />
          </div>
        </div>

        {/* Messages */}
        {message && (
          <div className={`p-4 rounded-lg border-l-4 ${
            message.type === 'success' 
              ? 'bg-green-50 border-green-400 text-green-800' 
              : message.type === 'warning'
              ? 'bg-yellow-50 border-yellow-400 text-yellow-800'
              : 'bg-red-50 border-red-400 text-red-800'
          }`}>
            {message.text}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={submitting || analyzing}
          className="w-full bg-primary text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
        >
          {submitting ? 'Submitting...' : 'Submit Complaint'}
        </button>
      </form>
    </div>
  );
}

export default Upload;
