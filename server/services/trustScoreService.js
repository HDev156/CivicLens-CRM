// Citizen Trust Score System
// Manages citizen trust scores based on complaint history and verification

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../civiclens.db');
const db = new sqlite3.Database(dbPath);

/**
 * Trust score calculation constants
 */
const TRUST_SCORE_ACTIONS = {
  AI_VERIFIED: 10,
  COMPLAINT_RESOLVED: 5,
  COMPLAINT_REJECTED: -10,
  DUPLICATE_COMPLAINT: -5,
  HIGH_AUTHENTICITY: 5,
  LOW_AUTHENTICITY: -3,
  QUICK_RESOLUTION: 3,
  COMMUNITY_VALIDATION: 2
};

const TRUST_BADGES = {
  NEW_REPORTER: { min: 0, max: 50, name: 'New Reporter', icon: '🆕', color: 'gray' },
  TRUSTED_CITIZEN: { min: 50, max: 100, name: 'Trusted Citizen', icon: '✅', color: 'blue' },
  CIVIC_GUARDIAN: { min: 100, max: 200, name: 'Civic Guardian', icon: '🛡️', color: 'green' },
  CIVIC_CHAMPION: { min: 200, max: Infinity, name: 'Civic Champion', icon: '🏆', color: 'gold' }
};

/**
 * Initialize citizen trust score system
 */
function initializeTrustScoreSystem() {
  console.log('Initializing Citizen Trust Score System...');
  
  // Add trust score columns to complaints table if they don't exist
  const trustColumns = [
    'userId TEXT DEFAULT "anonymous"',
    'isVerified BOOLEAN DEFAULT 0',
    'trustScore INTEGER DEFAULT 50',
    'authenticityScore REAL DEFAULT 0.8'
  ];

  trustColumns.forEach(column => {
    db.run(`ALTER TABLE complaints ADD COLUMN ${column}`, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        console.log(`Trust score column addition note: ${err.message}`);
      }
    });
  });

  // Create citizens table for trust score tracking
  db.run(`CREATE TABLE IF NOT EXISTS citizens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId TEXT UNIQUE NOT NULL,
    trustScore INTEGER DEFAULT 50,
    totalComplaints INTEGER DEFAULT 0,
    verifiedComplaints INTEGER DEFAULT 0,
    resolvedComplaints INTEGER DEFAULT 0,
    rejectedComplaints INTEGER DEFAULT 0,
    badge TEXT DEFAULT 'NEW_REPORTER',
    joinDate TEXT DEFAULT CURRENT_TIMESTAMP,
    lastActivity TEXT DEFAULT CURRENT_TIMESTAMP,
    achievements TEXT DEFAULT '[]'
  )`, (err) => {
    if (err) {
      console.error('Error creating citizens table:', err);
    } else {
      console.log('Citizens table initialized successfully');
    }
  });

  console.log('Trust Score System initialized');
}

/**
 * Update citizen trust score based on complaint status
 * @param {string} userId - Citizen user ID
 * @param {string} complaintStatus - Status of the complaint
 * @param {Object} additionalData - Additional data for score calculation
 * @returns {Promise<Object>} - Updated trust score information
 */
async function updateTrustScore(userId, complaintStatus, additionalData = {}) {
  return new Promise((resolve, reject) => {
    console.log(`Updating trust score for user ${userId}, status: ${complaintStatus}`);
    
    // Calculate score change based on status
    let scoreChange = 0;
    let reason = '';
    
    switch (complaintStatus) {
      case 'verified':
      case 'ai_verified':
        scoreChange = TRUST_SCORE_ACTIONS.AI_VERIFIED;
        reason = 'AI verified complaint';
        break;
      case 'resolved':
        scoreChange = TRUST_SCORE_ACTIONS.COMPLAINT_RESOLVED;
        reason = 'Complaint resolved by authorities';
        break;
      case 'rejected':
      case 'fake':
        scoreChange = TRUST_SCORE_ACTIONS.COMPLAINT_REJECTED;
        reason = 'Complaint rejected or marked as fake';
        break;
      case 'duplicate':
        scoreChange = TRUST_SCORE_ACTIONS.DUPLICATE_COMPLAINT;
        reason = 'Duplicate complaint submitted';
        break;
      case 'high_authenticity':
        scoreChange = TRUST_SCORE_ACTIONS.HIGH_AUTHENTICITY;
        reason = 'High authenticity score';
        break;
      case 'low_authenticity':
        scoreChange = TRUST_SCORE_ACTIONS.LOW_AUTHENTICITY;
        reason = 'Low authenticity score';
        break;
      default:
        scoreChange = 0;
        reason = 'No score change';
    }
    
    // Apply additional modifiers
    if (additionalData.quickResolution) {
      scoreChange += TRUST_SCORE_ACTIONS.QUICK_RESOLUTION;
      reason += ' + quick resolution bonus';
    }
    
    if (additionalData.communityValidation) {
      scoreChange += TRUST_SCORE_ACTIONS.COMMUNITY_VALIDATION;
      reason += ' + community validation';
    }
    
    // Get or create citizen record
    db.get('SELECT * FROM citizens WHERE userId = ?', [userId], (err, citizen) => {
      if (err) {
        reject(err);
        return;
      }
      
      if (!citizen) {
        // Create new citizen record
        db.run(
          `INSERT INTO citizens (userId, trustScore, totalComplaints, lastActivity) 
           VALUES (?, ?, 1, ?)`,
          [userId, Math.max(0, 50 + scoreChange), new Date().toISOString()],
          function(insertErr) {
            if (insertErr) {
              reject(insertErr);
              return;
            }
            
            // Get the newly created citizen
            db.get('SELECT * FROM citizens WHERE id = ?', [this.lastID], (getErr, newCitizen) => {
              if (getErr) {
                reject(getErr);
                return;
              }
              
              const badge = calculateBadge(newCitizen.trustScore);
              
              // Update badge
              db.run('UPDATE citizens SET badge = ? WHERE id = ?', [badge.name, newCitizen.id]);
              
              resolve({
                userId: userId,
                trustScore: newCitizen.trustScore,
                scoreChange: scoreChange,
                reason: reason,
                badge: badge,
                isNewCitizen: true
              });
            });
          }
        );
      } else {
        // Update existing citizen
        const newTrustScore = Math.max(0, citizen.trustScore + scoreChange);
        const newBadge = calculateBadge(newTrustScore);
        
        // Update complaint counts based on status
        let updateFields = ['trustScore = ?', 'lastActivity = ?'];
        let updateValues = [newTrustScore, new Date().toISOString()];
        
        if (complaintStatus === 'verified' || complaintStatus === 'ai_verified') {
          updateFields.push('verifiedComplaints = verifiedComplaints + 1');
        }
        if (complaintStatus === 'resolved') {
          updateFields.push('resolvedComplaints = resolvedComplaints + 1');
        }
        if (complaintStatus === 'rejected' || complaintStatus === 'fake') {
          updateFields.push('rejectedComplaints = rejectedComplaints + 1');
        }
        
        updateFields.push('badge = ?');
        updateValues.push(newBadge.name);
        updateValues.push(citizen.id);
        
        db.run(
          `UPDATE citizens SET ${updateFields.join(', ')} WHERE id = ?`,
          updateValues,
          (updateErr) => {
            if (updateErr) {
              reject(updateErr);
              return;
            }
            
            // Check for achievements
            const achievements = checkAchievements(citizen, newTrustScore, complaintStatus);
            
            resolve({
              userId: userId,
              trustScore: newTrustScore,
              previousScore: citizen.trustScore,
              scoreChange: scoreChange,
              reason: reason,
              badge: newBadge,
              previousBadge: calculateBadge(citizen.trustScore),
              achievements: achievements,
              isNewCitizen: false
            });
          }
        );
      }
    });
  });
}

/**
 * Calculate badge based on trust score
 * @param {number} trustScore - Current trust score
 * @returns {Object} - Badge information
 */
function calculateBadge(trustScore) {
  for (const [key, badge] of Object.entries(TRUST_BADGES)) {
    if (trustScore >= badge.min && trustScore < badge.max) {
      return { ...badge, key };
    }
  }
  return TRUST_BADGES.NEW_REPORTER;
}

/**
 * Check for new achievements
 * @param {Object} citizen - Citizen data
 * @param {number} newTrustScore - New trust score
 * @param {string} complaintStatus - Latest complaint status
 * @returns {Array} - Array of new achievements
 */
function checkAchievements(citizen, newTrustScore, complaintStatus) {
  const achievements = [];
  const existingAchievements = JSON.parse(citizen.achievements || '[]');
  
  // First complaint achievement
  if (citizen.totalComplaints === 0 && !existingAchievements.includes('FIRST_COMPLAINT')) {
    achievements.push({
      id: 'FIRST_COMPLAINT',
      name: 'First Reporter',
      description: 'Submitted your first civic complaint',
      icon: '🎯',
      earnedAt: new Date().toISOString()
    });
  }
  
  // Trust score milestones
  const milestones = [
    { score: 100, id: 'TRUSTED_100', name: 'Century Club', description: 'Reached 100 trust points' },
    { score: 200, id: 'TRUSTED_200', name: 'Double Century', description: 'Reached 200 trust points' },
    { score: 500, id: 'TRUSTED_500', name: 'Elite Citizen', description: 'Reached 500 trust points' }
  ];
  
  milestones.forEach(milestone => {
    if (newTrustScore >= milestone.score && 
        citizen.trustScore < milestone.score && 
        !existingAchievements.includes(milestone.id)) {
      achievements.push({
        id: milestone.id,
        name: milestone.name,
        description: milestone.description,
        icon: '🏅',
        earnedAt: new Date().toISOString()
      });
    }
  });
  
  // Verification achievements
  if (citizen.verifiedComplaints >= 10 && !existingAchievements.includes('VERIFIED_10')) {
    achievements.push({
      id: 'VERIFIED_10',
      name: 'Verification Expert',
      description: 'Had 10 complaints verified by AI',
      icon: '🔍',
      earnedAt: new Date().toISOString()
    });
  }
  
  // Update achievements in database if any new ones
  if (achievements.length > 0) {
    const updatedAchievements = [...existingAchievements, ...achievements.map(a => a.id)];
    db.run(
      'UPDATE citizens SET achievements = ? WHERE id = ?',
      [JSON.stringify(updatedAchievements), citizen.id]
    );
  }
  
  return achievements;
}

/**
 * Get citizen trust information
 * @param {string} userId - Citizen user ID
 * @returns {Promise<Object>} - Citizen trust information
 */
async function getCitizenTrustInfo(userId) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM citizens WHERE userId = ?', [userId], (err, citizen) => {
      if (err) {
        reject(err);
        return;
      }
      
      if (!citizen) {
        // Return default info for new citizen
        resolve({
          userId: userId,
          trustScore: 50,
          badge: calculateBadge(50),
          totalComplaints: 0,
          verifiedComplaints: 0,
          resolvedComplaints: 0,
          rejectedComplaints: 0,
          achievements: [],
          isNewCitizen: true
        });
      } else {
        const badge = calculateBadge(citizen.trustScore);
        const achievements = JSON.parse(citizen.achievements || '[]');
        
        resolve({
          userId: citizen.userId,
          trustScore: citizen.trustScore,
          badge: badge,
          totalComplaints: citizen.totalComplaints,
          verifiedComplaints: citizen.verifiedComplaints,
          resolvedComplaints: citizen.resolvedComplaints,
          rejectedComplaints: citizen.rejectedComplaints,
          achievements: achievements,
          joinDate: citizen.joinDate,
          lastActivity: citizen.lastActivity,
          isNewCitizen: false
        });
      }
    });
  });
}

/**
 * Get top trusted citizens leaderboard
 * @param {number} limit - Number of citizens to return
 * @returns {Promise<Array>} - Array of top citizens
 */
async function getTopTrustedCitizens(limit = 10) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT userId, trustScore, badge, totalComplaints, verifiedComplaints, 
              resolvedComplaints, achievements, joinDate
       FROM citizens 
       ORDER BY trustScore DESC, verifiedComplaints DESC 
       LIMIT ?`,
      [limit],
      (err, citizens) => {
        if (err) {
          reject(err);
          return;
        }
        
        const leaderboard = citizens.map((citizen, index) => ({
          rank: index + 1,
          userId: citizen.userId,
          trustScore: citizen.trustScore,
          badge: calculateBadge(citizen.trustScore),
          totalComplaints: citizen.totalComplaints,
          verifiedComplaints: citizen.verifiedComplaints,
          resolvedComplaints: citizen.resolvedComplaints,
          achievements: JSON.parse(citizen.achievements || '[]'),
          joinDate: citizen.joinDate
        }));
        
        resolve(leaderboard);
      }
    );
  });
}

/**
 * Get trust score statistics for dashboard
 * @returns {Promise<Object>} - Trust score statistics
 */
async function getTrustScoreStatistics() {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM citizens', [], (err, citizens) => {
      if (err) {
        reject(err);
        return;
      }
      
      const stats = {
        totalCitizens: citizens.length,
        averageTrustScore: 0,
        badgeDistribution: {},
        trustScoreRanges: {
          low: 0,    // 0-49
          medium: 0, // 50-99
          high: 0,   // 100-199
          elite: 0   // 200+
        },
        topPerformers: citizens
          .sort((a, b) => b.trustScore - a.trustScore)
          .slice(0, 5)
          .map(c => ({
            userId: c.userId,
            trustScore: c.trustScore,
            badge: calculateBadge(c.trustScore)
          })),
        recentActivity: citizens.filter(c => {
          const lastActivity = new Date(c.lastActivity);
          const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          return lastActivity > sevenDaysAgo;
        }).length
      };
      
      if (citizens.length > 0) {
        stats.averageTrustScore = Math.round(
          citizens.reduce((sum, c) => sum + c.trustScore, 0) / citizens.length
        );
        
        // Calculate badge distribution
        Object.keys(TRUST_BADGES).forEach(badgeKey => {
          stats.badgeDistribution[badgeKey] = 0;
        });
        
        citizens.forEach(citizen => {
          const badge = calculateBadge(citizen.trustScore);
          stats.badgeDistribution[badge.key]++;
          
          // Trust score ranges
          if (citizen.trustScore < 50) stats.trustScoreRanges.low++;
          else if (citizen.trustScore < 100) stats.trustScoreRanges.medium++;
          else if (citizen.trustScore < 200) stats.trustScoreRanges.high++;
          else stats.trustScoreRanges.elite++;
        });
      }
      
      resolve(stats);
    });
  });
}

// Initialize the trust score system
initializeTrustScoreSystem();

module.exports = {
  updateTrustScore,
  getCitizenTrustInfo,
  getTopTrustedCitizens,
  getTrustScoreStatistics,
  calculateBadge,
  TRUST_BADGES,
  TRUST_SCORE_ACTIONS
};