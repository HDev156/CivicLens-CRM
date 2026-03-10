import axios from 'axios';

const API_BASE_URL = '';

export const analyzeImage = async (imageFile) => {
  try {
    console.log('Sending image to backend for AI analysis...');
    
    const formData = new FormData();
    formData.append('file', imageFile);

    const response = await axios.post(
      `${API_BASE_URL}/api/analyze-image`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }
    );

    console.log('Backend AI analysis response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error calling backend AI service:', error);
    throw new Error(`AI analysis failed: ${error.message}`);
  }
};