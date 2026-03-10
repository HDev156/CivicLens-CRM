# 🏙️ CivicLens - Smart Public Service CRM Platform

A comprehensive AI-powered civic complaint management system with intelligent governance features, risk prediction, and citizen trust scoring.

## 🚀 Features

### 🤖 AI-Powered Civic Issue Detection
- **Multi-class Detection**: Identifies garbage dumping, potholes, water leakage, broken streetlights, and infrastructure damage
- **Smart Confidence Scoring**: AI confidence levels with manual override options
- **Authenticity Verification**: Detects AI-generated images to prevent fraud
- **Automatic Department Assignment**: Routes complaints to appropriate municipal departments

### 🔍 Civic Risk Prediction Engine
- **Geographic Clustering**: Identifies high-risk infrastructure zones based on complaint patterns
- **Risk Level Assessment**: CRITICAL, HIGH, MEDIUM risk zones with predictive analytics
- **Proactive Maintenance**: Early warning system for infrastructure failures
- **Interactive Risk Heatmap**: Visual representation of civic risk zones

### 🏆 Citizen Trust Score System
- **Dynamic Trust Scoring**: Citizens earn/lose points based on complaint verification and resolution
- **Badge System**: 4-tier progression system (New Reporter → Trusted Citizen → Civic Guardian → Civic Champion)
- **Leaderboard**: Gamified civic engagement with top citizen rankings
- **Achievement System**: Milestone rewards for civic participation

### 📊 Smart Public Service CRM Dashboard
- **Real-time Analytics**: Live complaint statistics and trends
- **Department Management**: Track performance across municipal departments
- **Intelligent Governance Dashboard**: Combined risk prediction and trust score analytics
- **Enhanced Reporting**: Comprehensive civic intelligence reporting

## 🛠️ Technology Stack

### Frontend
- **React 18** - Modern UI framework
- **React Router** - Client-side routing
- **Axios** - HTTP client for API calls
- **Leaflet & React-Leaflet** - Interactive maps
- **Recharts** - Data visualization
- **Tailwind CSS** - Utility-first styling

### Backend
- **Node.js & Express** - Server framework
- **SQLite3** - Lightweight database
- **Multer** - File upload handling
- **Sharp** - Image processing
- **CORS** - Cross-origin resource sharing

### AI & Analytics
- **Custom Risk Prediction Algorithm** - Geographic clustering and pattern analysis
- **Trust Score Calculation Engine** - Behavioral analytics for citizen engagement
- **Image Analysis Pipeline** - Multi-stage verification and classification

## 📁 Project Structure

```
CivicLens/
├── client/                          # React Frontend
│   ├── src/
│   │   ├── components/
│   │   │   └── MapPicker.js         # Interactive map component
│   │   ├── pages/
│   │   │   ├── Home.js              # Landing page
│   │   │   ├── Upload.js            # Issue reporting with AI analysis
│   │   │   ├── Complaints.js        # View all reported issues
│   │   │   ├── Dashboard.js         # Basic analytics dashboard
│   │   │   ├── EnhancedDashboard.js # Advanced CRM dashboard
│   │   │   └── IntelligentGovernance.js # AI governance features
│   │   ├── services/
│   │   │   └── aiService.js         # API service layer
│   │   └── App.js                   # Main application component
│   └── package.json                 # Frontend dependencies
├── server/                          # Node.js Backend
│   ├── services/
│   │   ├── riskPredictionService.js # Civic risk analysis engine
│   │   ├── trustScoreService.js     # Citizen trust management
│   │   ├── authenticityService.js   # Image verification
│   │   ├── duplicateDetectionService.js # Duplicate complaint detection
│   │   └── enhancedAiService.js     # Advanced AI processing
│   ├── uploads/                     # Image storage directory
│   ├── simpleIndex-with-governance.js # Main server with all features
│   ├── database.js                  # Database schema and setup
│   └── package.json                 # Backend dependencies
└── README.md                        # This file
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repository-url>
   cd CivicLens
   ```

2. **Install backend dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../client
   npm install
   ```

4. **Set up environment variables**
   
   Create `server/.env`:
   ```env
   PORT=5001
   ROBOFLOW_API_KEY=your_roboflow_api_key_here
   ```

5. **Start the backend server**
   ```bash
   cd server
   node simpleIndex-with-governance.js
   ```

6. **Start the frontend development server**
   ```bash
   cd client
   npm start
   ```

7. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5001

## 📋 API Endpoints

### Core Functionality
- `POST /api/analyze-image` - AI image analysis
- `POST /api/complaints` - Submit new complaint
- `GET /api/complaints` - Retrieve all complaints
- `GET /api/stats` - Basic statistics

### Intelligent Governance
- `GET /api/risk-zones` - Get high-risk civic zones
- `GET /api/risk-zones/area` - Get risk zones in specific area
- `GET /api/citizen/:userId/trust` - Get citizen trust information
- `GET /api/citizens/leaderboard` - Top trusted citizens
- `GET /api/dashboard/intelligent-governance` - Complete governance dashboard

### Enhanced Dashboard
- `GET /api/dashboard/complaints` - Dashboard complaint data
- `GET /api/dashboard/departments` - Department information
- `GET /api/heatmap/clusters` - Map clustering data

## 🎯 Key Features Explained

### 1. AI-Powered Issue Detection
The system uses advanced image analysis to automatically detect and classify civic issues:
- **Garbage Dumping**: Identifies illegal waste disposal
- **Potholes**: Detects road damage and surface issues
- **Water Leakage**: Spots water infrastructure problems
- **Broken Streetlights**: Identifies lighting infrastructure failures
- **Infrastructure Damage**: General structural issues

### 2. Risk Prediction Engine
Analyzes historical complaint data to predict infrastructure failures:
- **Geographic Clustering**: Groups complaints within 100-meter radius
- **Temporal Analysis**: Considers complaint frequency and recency
- **Risk Scoring**: 0-100 scale with actionable recommendations
- **Predictive Maintenance**: Early warning for infrastructure issues

### 3. Trust Score System
Gamifies civic engagement through a comprehensive scoring system:
- **Point System**: +10 for verified complaints, +5 for resolutions, -10 for fake reports
- **Badge Progression**: Visual recognition for civic participation
- **Achievement Tracking**: Milestone rewards and recognition
- **Leaderboard**: Community engagement and healthy competition

### 4. Smart CRM Dashboard
Provides comprehensive analytics for municipal authorities:
- **Real-time Monitoring**: Live complaint tracking and status updates
- **Department Analytics**: Performance metrics by municipal department
- **Predictive Insights**: Risk zones and maintenance recommendations
- **Citizen Engagement**: Trust score analytics and community health metrics

## 🔧 Configuration

### Database Schema
The system uses SQLite with the following main tables:
- `complaints` - Core complaint data with AI analysis results
- `citizens` - Citizen trust scores and engagement metrics

### AI Configuration
- **Confidence Thresholds**: Adjustable AI confidence levels
- **Risk Parameters**: Customizable risk calculation factors
- **Trust Scoring**: Configurable point values for different actions

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Built with modern web technologies for scalable civic engagement
- Designed for municipal authorities and citizen empowerment
- Focused on data-driven governance and community participation

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the documentation in the `/docs` folder
- Review the API documentation for integration details

---

**CivicLens** - Empowering cities through intelligent civic engagement and predictive governance.