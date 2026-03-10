// Duplicate Complaint Detection Service
// Prevents duplicate complaints and tracks complaint clusters

const db = require('../database');

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} - Distance in meters
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth's radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}

/**
 * Check for duplicate complaints in the area
 * @param {string} issueType - Type of civic issue
 * @param {number} latitude - Latitude of the complaint
 * @param {number} longitude - Longitude of the complaint
 * @param {number} radiusMeters - Search radius in meters (default: 50)
 * @returns {Promise<Object>} - Duplicate detection result
 */
async function checkForDuplicates(issueType, latitude, longitude, radiusMeters = 50) {
  return new Promise((resolve, reject) => {
    console.log(`Checking for duplicates: ${issueType} at ${latitude}, ${longitude} within ${radiusMeters}m`);
    
    // Get all complaints of the same issue type from the last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    
    db.all(
      `SELECT id, latitude, longitude, complaint_count, severity, timestamp 
       FROM complaints 
       WHERE issueType = ? AND timestamp > ? AND status != 'Resolved'`,
      [issueType, thirtyDaysAgo],
      (err, rows) => {
        if (err) {
          console.error('Error checking duplicates:', err);
          reject(err);
          return;
        }

        const nearbyComplaints = [];
        let closestComplaint = null;
        let minDistance = Infinity;

        // Check distance for each complaint
        rows.forEach(complaint => {
          const distance = calculateDistance(
            latitude, longitude,
            complaint.latitude, complaint.longitude
          );

          if (distance <= radiusMeters) {
            nearbyComplaints.push({
              ...complaint,
              distance: Math.round(distance)
            });

            if (distance < minDistance) {
              minDistance = distance;
              closestComplaint = complaint;
            }
          }
        });

        const result = {
          isDuplicate: nearbyComplaints.length > 0,
          duplicateCount: nearbyComplaints.length,
          nearbyComplaints: nearbyComplaints,
          closestComplaint: closestComplaint,
          closestDistance: closestComplaint ? Math.round(minDistance) : null,
          searchRadius: radiusMeters,
          recommendation: nearbyComplaints.length > 0 ? 
            'Similar complaint found nearby. Consider updating existing complaint.' :
            'No duplicates found. Safe to create new complaint.'
        };

        console.log('Duplicate detection result:', result);
        resolve(result);
      }
    );
  });
}

/**
 * Update existing complaint with additional report
 * @param {number} complaintId - ID of existing complaint
 * @param {string} newSeverity - New severity level
 * @returns {Promise<Object>} - Update result
 */
async function updateDuplicateComplaint(complaintId, newSeverity) {
  return new Promise((resolve, reject) => {
    console.log(`Updating duplicate complaint ${complaintId} with severity ${newSeverity}`);
    
    // First get current complaint data
    db.get(
      'SELECT complaint_count, severity FROM complaints WHERE id = ?',
      [complaintId],
      (err, row) => {
        if (err) {
          reject(err);
          return;
        }

        if (!row) {
          reject(new Error('Complaint not found'));
          return;
        }

        const newCount = (row.complaint_count || 1) + 1;
        
        // Determine escalated severity
        let escalatedSeverity = row.severity;
        const severityLevels = ['Low', 'Medium', 'High', 'Critical'];
        const currentIndex = severityLevels.indexOf(row.severity);
        const newIndex = severityLevels.indexOf(newSeverity);
        
        if (newIndex > currentIndex || newCount >= 3) {
          escalatedSeverity = newCount >= 5 ? 'Critical' : 
                             newCount >= 3 ? 'High' : 
                             severityLevels[Math.max(currentIndex, newIndex)];
        }

        // Update the complaint
        db.run(
          `UPDATE complaints 
           SET complaint_count = ?, severity = ?, last_updated = ? 
           WHERE id = ?`,
          [newCount, escalatedSeverity, new Date().toISOString(), complaintId],
          function(err) {
            if (err) {
              reject(err);
              return;
            }

            resolve({
              updated: true,
              complaintId: complaintId,
              newCount: newCount,
              escalatedSeverity: escalatedSeverity,
              message: `Complaint updated. Report count: ${newCount}, Severity escalated to: ${escalatedSeverity}`
            });
          }
        );
      }
    );
  });
}

/**
 * Get complaint clusters for heatmap analysis
 * @param {number} radiusMeters - Clustering radius in meters
 * @returns {Promise<Array>} - Array of complaint clusters
 */
async function getComplaintClusters(radiusMeters = 100) {
  return new Promise((resolve, reject) => {
    console.log(`Analyzing complaint clusters with ${radiusMeters}m radius`);
    
    db.all(
      `SELECT id, issueType, latitude, longitude, severity, complaint_count, timestamp
       FROM complaints 
       WHERE status != 'Resolved'
       ORDER BY timestamp DESC`,
      [],
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }

        const clusters = [];
        const processed = new Set();

        rows.forEach((complaint, index) => {
          if (processed.has(complaint.id)) return;

          const cluster = {
            centerLat: complaint.latitude,
            centerLng: complaint.longitude,
            issueType: complaint.issueType,
            complaints: [complaint],
            totalReports: complaint.complaint_count || 1,
            highestSeverity: complaint.severity,
            riskLevel: 'Low'
          };

          // Find nearby complaints
          rows.forEach((other, otherIndex) => {
            if (index === otherIndex || processed.has(other.id)) return;

            const distance = calculateDistance(
              complaint.latitude, complaint.longitude,
              other.latitude, other.longitude
            );

            if (distance <= radiusMeters && complaint.issueType === other.issueType) {
              cluster.complaints.push(other);
              cluster.totalReports += (other.complaint_count || 1);
              processed.add(other.id);

              // Update cluster center (weighted average)
              const totalComplaints = cluster.complaints.length;
              cluster.centerLat = (cluster.centerLat * (totalComplaints - 1) + other.latitude) / totalComplaints;
              cluster.centerLng = (cluster.centerLng * (totalComplaints - 1) + other.longitude) / totalComplaints;

              // Update highest severity
              const severityLevels = ['Low', 'Medium', 'High', 'Critical'];
              if (severityLevels.indexOf(other.severity) > severityLevels.indexOf(cluster.highestSeverity)) {
                cluster.highestSeverity = other.severity;
              }
            }
          });

          // Determine risk level
          if (cluster.totalReports >= 10 || cluster.complaints.length >= 5) {
            cluster.riskLevel = 'Critical';
          } else if (cluster.totalReports >= 5 || cluster.complaints.length >= 3) {
            cluster.riskLevel = 'High';
          } else if (cluster.totalReports >= 3 || cluster.complaints.length >= 2) {
            cluster.riskLevel = 'Medium';
          }

          clusters.push(cluster);
          processed.add(complaint.id);
        });

        console.log(`Found ${clusters.length} complaint clusters`);
        resolve(clusters);
      }
    );
  });
}

module.exports = {
  checkForDuplicates,
  updateDuplicateComplaint,
  getComplaintClusters,
  calculateDistance
};