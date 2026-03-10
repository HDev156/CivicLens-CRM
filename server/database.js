const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'civiclens.db');
const db = new sqlite3.Database(dbPath);

// Enhanced database schema for Smart Public Service CRM
db.serialize(() => {
  // Main complaints table with enhanced fields
  db.run(`CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    issueType TEXT NOT NULL,
    description TEXT,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    severity TEXT DEFAULT 'Medium',
    department TEXT,
    status TEXT DEFAULT 'Submitted',
    priority INTEGER DEFAULT 3,
    complaint_count INTEGER DEFAULT 1,
    aiVerified BOOLEAN DEFAULT 0,
    aiScore REAL DEFAULT 0,
    authenticityScore REAL DEFAULT 0.8,
    imagePath TEXT,
    assignedTo TEXT,
    estimatedResolution TEXT,
    actualResolution TEXT,
    citizenId TEXT,
    contactInfo TEXT,
    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
    last_updated TEXT DEFAULT CURRENT_TIMESTAMP,
    resolved_at TEXT,
    created_by TEXT DEFAULT 'citizen',
    notes TEXT
  )`);

  // Add new columns to existing table if they don't exist
  const newColumns = [
    'department TEXT',
    'status TEXT DEFAULT "Submitted"',
    'priority INTEGER DEFAULT 3',
    'complaint_count INTEGER DEFAULT 1',
    'authenticityScore REAL DEFAULT 0.8',
    'assignedTo TEXT',
    'estimatedResolution TEXT',
    'actualResolution TEXT',
    'citizenId TEXT',
    'contactInfo TEXT',
    'last_updated TEXT DEFAULT CURRENT_TIMESTAMP',
    'resolved_at TEXT',
    'created_by TEXT DEFAULT "citizen"',
    'notes TEXT'
  ];

  newColumns.forEach(column => {
    db.run(`ALTER TABLE complaints ADD COLUMN ${column}`, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        console.log(`Column addition note: ${err.message}`);
      }
    });
  });

  // Complaint lifecycle tracking
  db.run(`CREATE TABLE IF NOT EXISTS complaint_lifecycle (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id INTEGER NOT NULL,
    status TEXT NOT NULL,
    changed_by TEXT,
    notes TEXT,
    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (complaint_id) REFERENCES complaints (id)
  )`);

  // Department assignments and workload tracking
  db.run(`CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    active_complaints INTEGER DEFAULT 0,
    resolved_complaints INTEGER DEFAULT 0,
    avg_resolution_time REAL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  // Risk zones and predictive analytics
  db.run(`CREATE TABLE IF NOT EXISTS risk_zones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    center_lat REAL NOT NULL,
    center_lng REAL NOT NULL,
    radius_meters INTEGER DEFAULT 100,
    issue_type TEXT NOT NULL,
    risk_level TEXT DEFAULT 'Low',
    complaint_count INTEGER DEFAULT 0,
    last_incident TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  // AI analysis logs for monitoring and improvement
  db.run(`CREATE TABLE IF NOT EXISTS ai_analysis_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id INTEGER,
    image_path TEXT,
    detected_issue TEXT,
    confidence_score REAL,
    authenticity_score REAL,
    processing_time_ms INTEGER,
    model_version TEXT DEFAULT 'v1.0',
    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (complaint_id) REFERENCES complaints (id)
  )`);

  // Insert default departments
  const departments = [
    ['Road Maintenance Department', 'Handles potholes, road cracks, and street repairs', 'roads@city.gov', '+1-555-ROADS'],
    ['Municipal Sanitation Department', 'Manages garbage collection and waste disposal', 'sanitation@city.gov', '+1-555-CLEAN'],
    ['Water & Drainage Department', 'Addresses water leaks, flooding, and drainage issues', 'water@city.gov', '+1-555-WATER'],
    ['Electricity & Street Lighting Department', 'Maintains streetlights and electrical infrastructure', 'electric@city.gov', '+1-555-LIGHT'],
    ['Urban Development Department', 'Oversees construction and infrastructure development', 'development@city.gov', '+1-555-BUILD'],
    ['Municipal Authority', 'General civic issues and coordination', 'info@city.gov', '+1-555-CIVIC']
  ];

  const insertDept = db.prepare(`INSERT OR IGNORE INTO departments (name, description, contact_email, contact_phone) VALUES (?, ?, ?, ?)`);
  departments.forEach(dept => {
    insertDept.run(dept);
  });
  insertDept.finalize();

  console.log('Enhanced CRM database initialized successfully');
});

// Helper function to add lifecycle entry
function addLifecycleEntry(complaintId, status, changedBy = 'system', notes = '') {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO complaint_lifecycle (complaint_id, status, changed_by, notes) VALUES (?, ?, ?, ?)`,
      [complaintId, status, changedBy, notes],
      function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      }
    );
  });
}

// Helper function to update department statistics
function updateDepartmentStats(departmentName) {
  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE departments SET 
       active_complaints = (SELECT COUNT(*) FROM complaints WHERE department = ? AND status != 'Resolved'),
       resolved_complaints = (SELECT COUNT(*) FROM complaints WHERE department = ? AND status = 'Resolved')
       WHERE name = ?`,
      [departmentName, departmentName, departmentName],
      function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      }
    );
  });
}

module.exports = { 
  db, 
  addLifecycleEntry, 
  updateDepartmentStats 
};
