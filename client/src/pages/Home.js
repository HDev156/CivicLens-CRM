import React from 'react';
import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Welcome to CivicLens
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          AI-powered civic issue reporting platform
        </p>
        <p className="text-lg text-gray-500 mb-12 max-w-2xl mx-auto">
          Report infrastructure problems in your community with AI verification. 
          Upload images of potholes, broken streetlights, garbage dumping, and more.
        </p>
        
        <Link 
          to="/upload" 
          className="inline-block bg-primary text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-blue-700 transition"
        >
          Report an Issue
        </Link>
      </div>

      <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white p-6 rounded-lg shadow-md text-center">
          <div className="text-4xl mb-4">📸</div>
          <h3 className="text-xl font-semibold mb-2">Upload Image</h3>
          <p className="text-gray-600">
            Take a photo of the civic issue you want to report
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md text-center">
          <div className="text-4xl mb-4">🤖</div>
          <h3 className="text-xl font-semibold mb-2">AI Verification</h3>
          <p className="text-gray-600">
            Our AI verifies the issue and classifies it automatically
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md text-center">
          <div className="text-4xl mb-4">📍</div>
          <h3 className="text-xl font-semibold mb-2">Location Tracking</h3>
          <p className="text-gray-600">
            Pin the exact location on the map for quick resolution
          </p>
        </div>
      </div>
    </div>
  );
}

export default Home;
