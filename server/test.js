console.log('Testing server startup...');
const express = require('express');
const app = express();
const PORT = 5001;

app.get('/test', (req, res) => {
  res.json({ message: 'Server is working!' });
});

app.listen(PORT, () => {
  console.log(`Test server running on port ${PORT}`);
});