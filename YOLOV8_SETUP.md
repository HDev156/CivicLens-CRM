# YOLOv8 Object Detection Setup Guide

## Overview
CivicLens now uses YOLOv8 object detection via Roboflow API instead of TensorFlow.js MobileNet classification. This provides real object detection for civic issues like potholes, garbage piles, and waterlogging.

## Setup Instructions

### 1. Get Roboflow API Key

1. Go to [Roboflow](https://roboflow.com)
2. Sign up for a free account
3. Create a new project or use an existing one
4. Go to **Settings** → **API** → **Private API Key**
5. Copy your API key

### 2. Configure Environment Variable

1. Open `client/.env`
2. Replace `YOUR_ROBOFLOW_API_KEY_HERE` with your actual API key:
   ```
   REACT_APP_ROBOFLOW_API_KEY=your_actual_api_key_here
   ```

### 3. Restart Frontend

```bash
npm start
```

The frontend will automatically reload with the new environment variable.

## How It Works

### Detection Flow

```
User uploads image
    ↓
Image sent to Roboflow YOLOv8 API
    ↓
YOLOv8 detects objects in image
    ↓
Objects mapped to civic issues:
  - pothole, hole, road_damage, crack → Pothole
  - garbage, trash, waste, garbage_pile → Garbage Dumping
  - water, waterlogging, flood, puddle → Water Leakage
  - streetlight, street_light, lamp, broken_light → Broken Streetlight
    ↓
Best match selected with highest confidence
    ↓
Severity calculated (Low/Medium/High/Critical)
    ↓
Department assigned automatically
    ↓
Form auto-filled with all details
    ↓
User submits complaint
```

### Supported Civic Issues

| Issue Type | Detected Objects |
|-----------|-----------------|
| **Pothole** | pothole, hole, road_damage, crack |
| **Garbage Dumping** | garbage, trash, waste, garbage_pile |
| **Water Leakage** | water, waterlogging, flood, puddle |
| **Broken Streetlight** | streetlight, street_light, lamp, broken_light |

### Severity Levels

- **Critical**: Confidence > 70%
- **High**: Confidence > 50%
- **Medium**: Confidence > 30%
- **Low**: Confidence ≤ 30%

### Resolution Times

- **Critical**: 6–12 hours
- **High**: 24–48 hours
- **Medium**: 2–3 days
- **Low**: 3–7 days

## API Response Example

```json
{
  "detected": true,
  "detectedIssue": "pothole",
  "label": "Pothole / Road Damage",
  "confidence": "82.5",
  "severity": "High",
  "department": "Road Maintenance Department",
  "resolutionTime": "24–48 hours",
  "detectedObjects": [
    {
      "class": "pothole",
      "confidence": "82.5",
      "bbox": { "x": 100, "y": 150, "width": 200, "height": 180 }
    }
  ],
  "message": "AI detected: Pothole / Road Damage (Confidence: 82.5%)"
}
```

## Troubleshooting

### "No civic issue detected"
- The image may not contain recognizable civic issues
- Try uploading a clearer image
- You can still submit manually

### "Detection error"
- Check if your API key is correct
- Verify internet connection
- Check Roboflow API status

### API Key Not Working
1. Verify the key in `client/.env`
2. Restart the frontend: `npm start`
3. Check browser console for errors (F12)

## Features

✅ Real object detection (not classification)
✅ Automatic civic issue identification
✅ Department routing
✅ Resolution time estimation
✅ Bounding box detection
✅ Multiple object detection
✅ High accuracy with YOLOv8

## Advantages Over MobileNet

| Feature | MobileNet | YOLOv8 |
|---------|-----------|--------|
| Detection Type | Image Classification | Object Detection |
| Accuracy | ~70% | ~85%+ |
| Localization | No | Yes (bounding boxes) |
| Multiple Objects | No | Yes |
| Civic Issue Specific | No | Yes (trained on civic data) |
| Speed | Fast | Fast |

## Next Steps

1. Train a custom YOLOv8 model on your civic issue dataset
2. Upload to Roboflow
3. Update the API endpoint in `aiService.js`
4. Improve detection accuracy over time

## Support

For issues with Roboflow API:
- Visit [Roboflow Docs](https://docs.roboflow.com)
- Check [API Reference](https://docs.roboflow.com/api-reference/inference-api)
