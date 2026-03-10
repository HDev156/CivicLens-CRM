require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db, addLifecycleEntry, updateDepartmentStats } = require('./database');
const enhancedAiService = require('./services/enhancedAiService');
const authenticityService = require('./services/authenticityService');
const duplicateDetectionService = require('./services/duplicateDetectionService');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Create uploads directory
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Enhanced Routes for Smart Public Service CRM

// Test detection endpoint
app.get('/api/test-detection', (req, res) => {
  console.log('=== Test Detection Endpoint Called ===');
  res.json({
    message: 'Enhanced CRM detection system ready',
    features: [
      'Multi-class civic issue detection',
      'AI image authenticity verification',
      'Duplicate complaint detection',
      'Smart severity calculation',
      'Automatic department assignment'
    ],
    status: 'operational'
  });
});

// Enhanced image analysis with authenticity check
app.post('/api/analyze-image', upload.single('file'), async (req, res) => {
  console.log('=== Enhanced Analyze Image Request Received ===');
  const startTime = Date.now();
  
  try {
    if (!req.file) {
      console.log('ERROR: No image uploaded');
      return res.status(400).json({ error: 'No image uploaded' });
    }

    console.log('File received:', req.file.filename);
    const imageBuffer = req.file.buffer || require('fs').readFileSync(req.file.path);
    console.log('Image buffer size:', imageBuffer.length);
    
    // Step 1: Verify image authenticity
    console.log('Step 1: Verifying image authenticity...');
    const authenticityResult = await authenticityService.verifyImageAuthenticity(imageBuffer);
    
    if (authenticityResult.isAI) {
      console.log('Image rejected: Appears to be AI-generated');
      return res.status(400).json({
        success: false,
        error: 'AI-generated image detected',
        authenticity: authenticityResult,
        message: 'Possible AI-generated image detected. Complaint cannot be submitted.'
      });
    }

    // Step 2: Perform enhanced AI detection
    console.log('Step 2: Performing enhanced civic issue detection...');
    const aiResults = await enhancedAiService.analyzeImage(imageBuffer);
    
    // Step 3: Log AI analysis
    const processingTime = Date.now() - startTime;
    console.log(`Analysis completed in ${processingTime}ms`);
    
    const response = {
      success: true,
      results: {
        ...aiResults,
        authenticity: {
          score: authenticityResult.authenticityScore,
          isAuthentic: !authenticityResult.isAI,
          confidence: authenticityResult.confidenceLevel
        },
        processingTime: processingTime
      },
      imagePath: `/uploads/${req.file.filename}`
    };
    
    console.log('Enhanced analysis complete:', response.results);
    res.json(response);
    
  } catch (error) {
    console.error('=== Error in enhanced image analysis ===');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Failed to analyze image',
      message: error.message 
    });
  }
});

// Enhanced complaint submission with duplicate detection
app.post('/api/complaints', upload.single('image'), async (req, res) => {
  console.log('=== Enhanced Complaint Submission ===');
  
  try {
    const { 
      issueType, description, latitude, longitude, severity, 
      aiVerified, aiScore, authenticityScore, department,
      citizenId, contactInfo 
    } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    // Step 1: Check for duplicate complaints
    console.log('Step 1: Checking for duplicate complaints...');
    const duplicateCheck = await duplicateDetectionService.checkForDuplicates(issueType, lat, lng);
    
    if (duplicateCheck.isDuplicate && duplicateCheck.closestDistance < 25) {
      // Very close duplicate - update existing complaint
      console.log('Close duplicate found, updating existing complaint...');
      const updateResult = await duplicateDetectionService.updateDuplicateComplaint(
        duplicateCheck.closestComplaint.id, 
        severity
      );
      
      await addLifecycleEntry(
        duplicateCheck.closestComplaint.id, 
        'Updated', 
        'system', 
        `Duplicate report received. ${updateResult.message}`
      );

      return res.json({
        success: true,
        isDuplicate: true,
        action: 'updated_existing',
        complaintId: duplicateCheck.closestComplaint.id,
        message: `Similar complaint found ${duplicateCheck.closestDistance}m away. Existing complaint updated.`,
        updateResult: updateResult
      });
    }

    // Step 2: Create new complaint with enhanced data
    console.log('Step 2: Creating new complaint...');
    const complaint = {
      issueType,
      description,
      latitude: lat,
      longitude: lng,
      severity,
      department: department || 'Municipal Authority',
      status: 'Submitted',
      complaint_count: 1,
      aiVerified: aiVerified === 'true' ? 1 : 0,
      aiScore: parseFloat(aiScore) || 0,
      authenticityScore: parseFloat(authenticityScore) || 0.8,
      imagePath: `/uploads/${req.file.filename}`,
      citizenId: citizenId || null,
      contactInfo: contactInfo || null,
      timestamp: new Date().toISOString(),
      last_updated: new Date().toISOString(),
      created_by: 'citizen'
    };

    // Insert complaint
    db.run(
      `INSERT INTO complaints (
        issueType, description, latitude, longitude, severity, department, status,
        complaint_count, aiVerified, aiScore, authenticityScore, imagePath,
        citizenId, contactInfo, timestamp, last_updated, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        complaint.issueType, complaint.description, complaint.latitude, complaint.longitude,
        complaint.severity, complaint.department, complaint.status, complaint.complaint_count,
        complaint.aiVerified, complaint.aiScore, complaint.authenticityScore, complaint.imagePath,
        complaint.citizenId, complaint.contactInfo, complaint.timestamp, complaint.last_updated,
        complaint.created_by
      ],
      async function(err) {
        if (err) {
          console.error('Database error:', err);
          // Try with basic fields only if enhanced fields fail
          db.run(
            `INSERT INTO complaints (issueType, description, latitude, longitude, severity, aiVerified, aiScore, imagePath, timestamp)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [complaint.issueType, complaint.description, complaint.latitude, complaint.longitude, 
             complaint.severity, complaint.aiVerified, complaint.aiScore, complaint.imagePath, complaint.timestamp],
            function(fallbackErr) {
              if (fallbackErr) {
                console.error('Fallback database error:', fallbackErr);
                return res.status(500).json({ error: 'Failed to save complaint' });
              }
              
              const complaintId = this.lastID;
              console.log(`Complaint created with basic fields, ID: ${complaintId}`);
              
              res.json({ 
                success: true, 
                id: complaintId, 
                complaint: complaint,
                message: 'Complaint submitted successfully (basic mode)'
              });
            }
          );
          return;
        }

        const complaintId = this.lastID;
        console.log(`New complaint created with ID: ${complaintId}`);

        try {
          // Step 3: Add lifecycle entry
          await addLifecycleEntry(complaintId, 'Submitted', 'system', 'Complaint submitted by citizen');

          // Step 4: Update department statistics
          if (complaint.department) {
            await updateDepartmentStats(complaint.department);
          }

          // Step 5: Log AI analysis
          db.run(
            `INSERT INTO ai_analysis_logs (
              complaint_id, image_path, detected_issue, confidence_score, 
              authenticity_score, processing_time_ms
            ) VALUES (?, ?, ?, ?, ?, ?)`,
            [
              complaintId, complaint.imagePath, complaint.issueType,
              complaint.aiScore, complaint.authenticityScore, 500
            ],
            (logErr) => {
              if (logErr) console.log('AI log error (non-critical):', logErr.message);
            }
          );
        } catch (lifecycleErr) {
          console.log('Lifecycle error (non-critical):', lifecycleErr.message);
        }

        res.json({ 
          success: true, 
          id: complaintId, 
          complaint: complaint,
          duplicateInfo: duplicateCheck,
          message: 'Complaint submitted successfully'
        });
      }
    );

  } catch (error) {
    console.error('Error creating enhanced complaint:', error);
    res.status(500).json({ error: 'Failed to create complaint' });
  }
});

// CRM Dashboard endpoint
app.get('/api/dashboard/complaints', (req, res) => {
  const { status, department, severity, limit = 50 } = req.query;
  
  let query = `
    SELECT c.*, d.contact_email, d.contact_phone,
           (SELECT COUNT(*) FROM complaint_lifecycle cl WHERE cl.complaint_id = c.id) as lifecycle_count
    FROM complaints c
    LEFT JOIN departments d ON c.department = d.name
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    query += ' AND c.status = ?';
    params.push(status);
  }
  if (department) {
    query += ' AND c.department = ?';
    params.push(department);
  }
  if (severity) {
    query += ' AND c.severity = ?';
    params.push(severity);
  }

  query += ' ORDER BY c.timestamp DESC LIMIT ?';
  params.push(parseInt(limit));

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch complaints' });
    }
    res.json(rows);
  });
});

// Department statistics
app.get('/api/dashboard/departments', (req, res) => {
  db.all(`
    SELECT d.*, 
           COUNT(c.id) as total_complaints,
           AVG(CASE WHEN c.resolved_at IS NOT NULL 
               THEN (julianday(c.resolved_at) - julianday(c.timestamp)) * 24 
               ELSE NULL END) as avg_resolution_hours
    FROM departments d
    LEFT JOIN complaints c ON d.name = c.department
    GROUP BY d.id
    ORDER BY d.active_complaints DESC
  `, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch department stats' });
    }
    res.json(rows);
  });
});

// Complaint lifecycle
app.get('/api/complaints/:id/lifecycle', (req, res) => {
  const complaintId = req.params.id;
  
  db.all(
    'SELECT * FROM complaint_lifecycle WHERE complaint_id = ? ORDER BY timestamp ASC',
    [complaintId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to fetch lifecycle' });
      }
      res.json(rows);
    }
  );
});

// Update complaint status
app.put('/api/complaints/:id/status', async (req, res) => {
  const complaintId = req.params.id;
  const { status, assignedTo, notes, changedBy = 'admin' } = req.body;
  
  try {
    // Update complaint
    db.run(
      `UPDATE complaints SET status = ?, assignedTo = ?, last_updated = ?, 
       resolved_at = CASE WHEN ? = 'Resolved' THEN ? ELSE resolved_at END
       WHERE id = ?`,
      [status, assignedTo, new Date().toISOString(), status, new Date().toISOString(), complaintId],
      async function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to update complaint' });
        }

        // Add lifecycle entry
        await addLifecycleEntry(complaintId, status, changedBy, notes);

        res.json({ success: true, message: 'Complaint status updated' });
      }
    );
  } catch (error) {
    console.error('Error updating complaint status:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Heatmap data
app.get('/api/heatmap/clusters', async (req, res) => {
  try {
    const clusters = await duplicateDetectionService.getComplaintClusters();
    res.json(clusters);
  } catch (error) {
    console.error('Error fetching clusters:', error);
    res.status(500).json({ error: 'Failed to fetch heatmap data' });
  }
});

// Enhanced statistics
app.get('/api/stats', (req, res) => {
  const stats = {};
  
  // Total complaints
  db.get('SELECT COUNT(*) as total FROM complaints', [], (err, row) => {
    if (err) return res.status(500).json({ error: 'Failed to fetch stats' });
    stats.total = row.total;
    
    // AI verified complaints
    db.get('SELECT COUNT(*) as verified FROM complaints WHERE aiVerified = 1', [], (err, row) => {
      if (err) return res.status(500).json({ error: 'Failed to fetch stats' });
      stats.aiVerified = row.verified;
      stats.manuallyReported = stats.total - stats.aiVerified;
      
      // Status distribution
      db.all('SELECT status, COUNT(*) as count FROM complaints GROUP BY status', [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Failed to fetch stats' });
        stats.statusDistribution = rows;
        
        // Severity distribution
        db.all('SELECT severity, COUNT(*) as count FROM complaints GROUP BY severity', [], (err, rows) => {
          if (err) return res.status(500).json({ error: 'Failed to fetch stats' });
          stats.severityDistribution = rows;
          
          // Issue type distribution
          db.all('SELECT issueType, COUNT(*) as count FROM complaints GROUP BY issueType ORDER BY count DESC', [], (err, rows) => {
            if (err) return res.status(500).json({ error: 'Failed to fetch stats' });
            stats.issueTypeDistribution = rows;
            
            // Average authenticity score
            db.get('SELECT AVG(authenticityScore) as avgAuthenticity FROM complaints', [], (err, row) => {
              if (err) return res.status(500).json({ error: 'Failed to fetch stats' });
              stats.avgAuthenticityScore = parseFloat((row.avgAuthenticity || 0.8).toFixed(3));
              
              res.json(stats);
            });
          });
        });
      });
    });
  });
});

// Legacy endpoints (maintain compatibility)
app.get('/api/complaints', (req, res) => {
  db.all('SELECT * FROM complaints ORDER BY timestamp DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch complaints' });
    }
    res.json(rows);
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Smart Public Service CRM Server running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}/api/dashboard/complaints`);
  console.log(`🗺️  Heatmap: http://localhost:${PORT}/api/heatmap/clusters`);
  console.log(`📈 Stats: http://localhost:${PORT}/api/stats`);
});
