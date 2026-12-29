const express = require('express');
const reports = require('./reports');

const app = express();

app.use(express.json());
app.use('/reports', reports);

app.use((req, res) => {
  res.status(404).json({ errors: ['no such endpoint'] });
});

// Express knows this is the error handler because it takes four arguments.
app.use((err, req, res, next) => {
  if (err.status >= 400 && err.status < 500) {
    // For example, a body that is not valid JSON.
    return res.status(err.status).json({ errors: [err.message] });
  }
  console.error(err);
  res.status(500).json({ errors: ['something went wrong'] });
});

module.exports = app;
