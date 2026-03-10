// Civic Risk Prediction Engine
// Analyzes historical complaint data to identify high-risk infrastructure zones

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../civiclens.db');
const db = new sqlite3.Database(dbPath);

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {Object} location1 - {latitude, longitude}
 * @param {Object} location2 - {latitude, longitude}
 * @returns {number} - Distance in meters
 */
function calculateDistance(location1, location2) {
  const R = 6371000; // Earth's radius in meters
  const φ1 = location1.latitude * Math.PI / 180;
  const φ2 = location2.latitude * Math.PI / 180;
  const Δφ = (location2.latitude - location1.latitude) * Math.PI / 180;
  const Δλ = (location2.longitude - location1.longitude) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}

/**
 * Analyze civic risk based on complaint clustering
 * @param {Array} complaints - Array of complaint objects
 * @returns {Array} - Array of risk zones
 */
function analyzeCivicRisk(complaints) {
  console.log(`Analyzing civic risk for ${complaints.length} complaints`);
  
  const riskZones = [];
  const processedLocations = new Set();
  
  complaints.forEach((complaint, index) => {
    const locationKey = `${complaint.latitude.toFixed(4)}_${complaint.longitude.toFixed(4)}`;
    
    // Skip if we've already processed this location
    if (processedLocations.has(locationKey)) {
      return;
    }
    
    // Find nearby complaints within 100 meters
    const nearby = complaints.filter(c => {
      const distance = calculateDistance(
        { latitude: complaint.latitude, longitude: complaint.longitude },
        { latitude: c.latitude, longitude: c.longitude }
      );
      return distance <= 100;
    });
    
    // Group by issue type
    const issueGroups = {};
    nearby.forEach(c => {
      if (!issueGroups[c.issueType]) {
        issueGroups[c.issueType] = [];
      }
      issueGroups[c.issueType].push(c);
    });
    
    // Check each issue type for risk threshold
    Object.keys(issueGroups).forEach(issueType => {
      const issueComplaints = issueGroups[issueType];
      
      if (issueComplaints.length >= 5) {
        // Calculate risk level based on complaint count and recency
        let riskLevel = 'MEDIUM';
        if (issueComplaints.length >= 10) {
          riskLevel = 'CRITICAL';
        } else if (issueComplaints.length >= 7) {
          riskLevel = 'HIGH';
        }
        
        // Check for recent complaints (within 30 days)
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const recentComplaints = issueComplaints.filter(c => 
          new Date(c.timestamp) > thirtyDaysAgo
        );
        
        if (recentComplaints.length >= 3) {
          // Escalate risk level for recent activity
          if (riskLevel === 'MEDIUM') riskLevel = 'HIGH';
          else if (riskLevel === 'HIGH') riskLevel = 'CRITICAL';
        }
        
        riskZones.push({
          id: `risk_${Date.now()}_${index}_${issueType}`,
          issueType: issueType,
          location: {
            latitude: complaint.latitude,
            longitude: complaint.longitude
          },
          complaintCount: issueComplaints.length,
          recentComplaintCount: recentComplaints.length,
          riskLevel: riskLevel,
          radius: 100, // meters
          firstReported: new Date(Math.min(...issueComplaints.map(c => new Date(c.timestamp)))),
          lastReported: new Date(Math.max(...issueComplaints.map(c => new Date(c.timestamp)))),
          affectedComplaints: issueComplaints.map(c => c.id),
          riskScore: calculateRiskScore(issueComplaints.length, recentComplaints.length, issueType),
          predictedImpact: predictImpact(issueType, issueComplaints.length),
          recommendedAction: getRecommendedAction(issueType, riskLevel)
        });
      }
    });
    
    processedLocations.add(locationKey);
  });
  
  // Sort by risk score (highest first)
  riskZones.sort((a, b) => b.riskScore - a.riskScore);
  
  console.log(`Identified ${riskZones.length} high-risk civic zones`);
  return riskZones;
}

/**
 * Calculate risk score based on various factors
 * @param {number} totalComplaints - Total complaints in area
 * @param {number} recentComplaints - Recent complaints (30 days)
 * @param {string} issueType - Type of civic issue
 * @returns {number} - Risk score (0-100)
 */
function calculateRiskScore(totalComplaints, recentComplaints, issueType) {
  let baseScore = Math.min(totalComplaints * 5, 50); // Max 50 points for total complaints
  let recentScore = Math.min(recentComplaints * 10, 30); // Max 30 points for recent activity
  
  // Issue type severity multiplier
  const severityMultipliers = {
    'water leakage': 1.5,
    'broken streetlight': 1.2,
    'pothole': 1.3,
    'garbage dumping': 1.1,
    'infrastructure damage': 1.4
  };
  
  const multiplier = severityMultipliers[issueType] || 1.0;
  const totalScore = Math.min((baseScore + recentScore) * multiplier, 100);
  
  return Math.round(totalScore);
}

/**
 * Predict impact based on issue type and frequency
 * @param {string} issueType - Type of civic issue
 * @param {number} complaintCount - Number of complaints
 * @returns {string} - Predicted impact level
 */
function predictImpact(issueType, complaintCount) {
  const impactMatrix = {
    'water leakage': {
      low: 'Minor inconvenience to residents',
      medium: 'Potential property damage and health risks',
      high: 'Major infrastructure failure and public health emergency'
    },
    'pothole': {
      low: 'Vehicle damage and traffic delays',
      medium: 'Increased accident risk and infrastructure degradation',
      high: 'Major road safety hazard and economic impact'
    },
    'garbage dumping': {
      low: 'Aesthetic and odor issues',
      medium: 'Health risks and pest problems',
      high: 'Environmental contamination and public health crisis'
    },
    'broken streetlight': {
      low: 'Reduced visibility and safety concerns',
      medium: 'Increased crime risk and accidents',
      high: 'Public safety emergency and liability issues'
    },
    'infrastructure damage': {
      low: 'Maintenance backlog and minor disruptions',
      medium: 'Service interruptions and safety risks',
      high: 'Critical infrastructure failure and emergency response needed'
    }
  };
  
  const impacts = impactMatrix[issueType] || impactMatrix['infrastructure damage'];
  
  if (complaintCount >= 10) return impacts.high;
  if (complaintCount >= 7) return impacts.medium;
  return impacts.low;
}

/**
 * Get recommended action based on issue type and risk level
 * @param {string} issueType - Type of civic issue
 * @param {string} riskLevel - Risk level (MEDIUM, HIGH, CRITICAL)
 * @returns {string} - Recommended action
 */
function getRecommendedAction(issueType, riskLevel) {
  const actionMatrix = {
    'CRITICAL': {
      'water leakage': 'IMMEDIATE: Deploy emergency repair team within 2 hours',
      'pothole': 'URGENT: Schedule road repair within 24 hours',
      'garbage dumping': 'IMMEDIATE: Deploy sanitation team and investigate illegal dumping',
      'broken streetlight': 'URGENT: Replace/repair within 12 hours for public safety',
      'infrastructure damage': 'EMERGENCY: Assess structural integrity and deploy repair team'
    },
    'HIGH': {
      'water leakage': 'Schedule repair team within 24 hours',
      'pothole': 'Priority road maintenance within 48 hours',
      'garbage dumping': 'Increase collection frequency and monitoring',
      'broken streetlight': 'Schedule repair within 24 hours',
      'infrastructure damage': 'Conduct detailed inspection and plan repairs'
    },
    'MEDIUM': {
      'water leakage': 'Add to maintenance schedule within 1 week',
      'pothole': 'Include in next road maintenance cycle',
      'garbage dumping': 'Monitor area and adjust collection schedule',
      'broken streetlight': 'Schedule routine maintenance',
      'infrastructure damage': 'Include in infrastructure assessment program'
    }
  };
  
  return actionMatrix[riskLevel]?.[issueType] || 'Monitor situation and assess for action';
}

/**
 * Get all high-risk civic zones from database analysis
 * @returns {Promise<Array>} - Array of risk zones
 */
async function getAllRiskZones() {
  return new Promise((resolve, reject) => {
    // Get all complaints from the last 90 days for analysis
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
    
    db.all(
      `SELECT id, issueType, latitude, longitude, severity, timestamp, complaint_count
       FROM complaints 
       WHERE timestamp > ? 
       ORDER BY timestamp DESC`,
      [ninetyDaysAgo],
      (err, complaints) => {
        if (err) {
          console.error('Error fetching complaints for risk analysis:', err);
          reject(err);
          return;
        }
        
        console.log(`Analyzing ${complaints.length} complaints for risk prediction`);
        
        try {
          const riskZones = analyzeCivicRisk(complaints);
          resolve(riskZones);
        } catch (analysisError) {
          console.error('Error in risk analysis:', analysisError);
          reject(analysisError);
        }
      }
    );
  });
}

/**
 * Get risk zones for a specific area
 * @param {number} latitude - Center latitude
 * @param {number} longitude - Center longitude
 * @param {number} radius - Search radius in meters
 * @returns {Promise<Array>} - Array of risk zones in the area
 */
async function getRiskZonesInArea(latitude, longitude, radius = 1000) {
  const allRiskZones = await getAllRiskZones();
  
  return allRiskZones.filter(zone => {
    const distance = calculateDistance(
      { latitude, longitude },
      zone.location
    );
    return distance <= radius;
  });
}

/**
 * Get risk statistics for dashboard
 * @returns {Promise<Object>} - Risk statistics
 */
async function getRiskStatistics() {
  try {
    const riskZones = await getAllRiskZones();
    
    const stats = {
      totalRiskZones: riskZones.length,
      criticalZones: riskZones.filter(z => z.riskLevel === 'CRITICAL').length,
      highRiskZones: riskZones.filter(z => z.riskLevel === 'HIGH').length,
      mediumRiskZones: riskZones.filter(z => z.riskLevel === 'MEDIUM').length,
      riskByIssueType: {},
      averageRiskScore: 0,
      topRiskZones: riskZones.slice(0, 5),
      riskTrends: calculateRiskTrends(riskZones)
    };
    
    // Calculate risk by issue type
    riskZones.forEach(zone => {
      if (!stats.riskByIssueType[zone.issueType]) {
        stats.riskByIssueType[zone.issueType] = {
          count: 0,
          totalScore: 0,
          averageScore: 0
        };
      }
      stats.riskByIssueType[zone.issueType].count++;
      stats.riskByIssueType[zone.issueType].totalScore += zone.riskScore;
    });
    
    // Calculate averages
    Object.keys(stats.riskByIssueType).forEach(issueType => {
      const data = stats.riskByIssueType[issueType];
      data.averageScore = Math.round(data.totalScore / data.count);
    });
    
    stats.averageRiskScore = riskZones.length > 0 
      ? Math.round(riskZones.reduce((sum, zone) => sum + zone.riskScore, 0) / riskZones.length)
      : 0;
    
    return stats;
  } catch (error) {
    console.error('Error calculating risk statistics:', error);
    throw error;
  }
}

/**
 * Calculate risk trends over time
 * @param {Array} riskZones - Array of risk zones
 * @returns {Object} - Risk trend analysis
 */
function calculateRiskTrends(riskZones) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  
  const recentZones = riskZones.filter(zone => zone.lastReported > thirtyDaysAgo);
  const olderZones = riskZones.filter(zone => 
    zone.lastReported > sixtyDaysAgo && zone.lastReported <= thirtyDaysAgo
  );
  
  return {
    recentRiskZones: recentZones.length,
    previousPeriodRiskZones: olderZones.length,
    trendDirection: recentZones.length > olderZones.length ? 'increasing' : 
                   recentZones.length < olderZones.length ? 'decreasing' : 'stable',
    changePercentage: olderZones.length > 0 
      ? Math.round(((recentZones.length - olderZones.length) / olderZones.length) * 100)
      : 0
  };
}

module.exports = {
  analyzeCivicRisk,
  getAllRiskZones,
  getRiskZonesInArea,
  getRiskStatistics,
  calculateDistance,
  calculateRiskScore
};