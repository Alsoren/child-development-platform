const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const taskRoutes = require('./routes/taskRoutes');
const entryRoutes = require('./routes/entryRoutes');
const documentRoutes = require('./routes/documentRoutes');
const linkRoutes = require('./routes/linkRoutes');
const summaryRoutes = require('./routes/summaryRoutes');
const statsRoutes = require('./routes/statsRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const skeletonRoutes = require('./routes/skeletonRoutes');
const { authenticate } = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/children', authenticate, eventRoutes, taskRoutes, entryRoutes, documentRoutes, linkRoutes, summaryRoutes, statsRoutes);
app.use('/api/summaries', authenticate, feedbackRoutes);
app.use('/api', skeletonRoutes);

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
});

module.exports = app;