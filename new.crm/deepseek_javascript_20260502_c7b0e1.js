const express = require('express');
const { getDb } = require('../database');
const { verifyToken } = require('../auth');
const router = express.Router();

router.use(verifyToken);

// Get all dashboard data in one call
router.get('/all', async (req, res) => {
  const db = getDb();
  
  const [weeklyGrowth, tasks, performance, content, analytics, goals] = await Promise.all([
    db.all('SELECT * FROM weekly_growth WHERE user_id = ? ORDER BY id', [req.userId]),
    db.all('SELECT * FROM tasks WHERE user_id = ? ORDER BY due_date ASC, created_at DESC', [req.userId]),
    db.all('SELECT * FROM performance_metrics WHERE user_id = ?', [req.userId]),
    db.all('SELECT * FROM content_posts WHERE user_id = ? ORDER BY posted_date DESC LIMIT 10', [req.userId]),
    db.get('SELECT * FROM weekly_analytics WHERE user_id = ? ORDER BY week_start_date DESC LIMIT 1', [req.userId]),
    db.all('SELECT * FROM goals WHERE user_id = ? AND status = "active"', [req.userId])
  ]);
  
  res.json({ weeklyGrowth, tasks, performance, content, analytics, goals });
});

// Weekly Growth endpoints
router.get('/weekly-growth', async (req, res) => {
  const db = getDb();
  const data = await db.all(
    'SELECT * FROM weekly_growth WHERE user_id = ? ORDER BY id',
    [req.userId]
  );
  res.json(data);
});

router.post('/weekly-growth', async (req, res) => {
  const { platform, followers_start, followers_end, engagement_rate, week_start_date } = req.body;
  const growth = followers_end - followers_start;
  let target_status = '✓ On Track';
  if (growth >= 500) target_status = '✓ Exceeded';
  else if (growth < 100) target_status = '⚠️ Needs Attention';
  else if (growth >= 300) target_status = '✓ Target Met';
  
  const db = getDb();
  const result = await db.run(
    `INSERT INTO weekly_growth (platform, followers_start, followers_end, growth, engagement_rate, target_status, week_start_date, week_end_date, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, date(?, "+6 days"), ?)`,
    [platform, followers_start, followers_end, growth, engagement_rate, target_status, week_start_date, req.userId]
  );
  res.status(201).json({ id: result.lastID });
});

// Tasks endpoints
router.get('/tasks', async (req, res) => {
  const db = getDb();
  const tasks = await db.all(
    'SELECT * FROM tasks WHERE user_id = ? ORDER BY priority = "high" DESC, due_date ASC, created_at DESC',
    [req.userId]
  );
  res.json(tasks);
});

router.post('/tasks', async (req, res) => {
  const { title, description, priority, due_date, platform } = req.body;
  const db = getDb();
  const result = await db.run(
    `INSERT INTO tasks (title, description, status, priority, due_date, platform, user_id)
     VALUES (?, ?, 'pending', ?, ?, ?, ?)`,
    [title, description, priority, due_date, platform, req.userId]
  );
  res.status(201).json({ id: result.lastID, ...req.body });
});

router.put('/tasks/:id', async (req, res) => {
  const { status, title, description, priority, due_date } = req.body;
  const db = getDb();
  const updates = [];
  const values = [];
  
  if (status) {
    updates.push('status = ?');
    values.push(status);
    if (status === 'completed') updates.push('completed_at = CURRENT_TIMESTAMP');
  }
  if (title) { updates.push('title = ?'); values.push(title); }
  if (description) { updates.push('description = ?'); values.push(description); }
  if (priority) { updates.push('priority = ?'); values.push(priority); }
  if (due_date) { updates.push('due_date = ?'); values.push(due_date); }
  
  values.push(req.params.id, req.userId);
  await db.run(
    `UPDATE tasks SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
    values
  );
  res.json({ message: 'Task updated' });
});

router.delete('/tasks/:id', async (req, res) => {
  const db = getDb();
  await db.run('DELETE FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
  res.json({ message: 'Task deleted' });
});

// Performance metrics endpoints
router.get('/performance', async (req, res) => {
  const db = getDb();
  const metrics = await db.all(
    'SELECT * FROM performance_metrics WHERE user_id = ?',
    [req.userId]
  );
  
  const formatted = {
    contentTargets: {},
    popularContent: {},
    weeklyStats: {}
  };
  
  metrics.forEach(m => {
    if (m.metric_category === 'content_targets') {
      formatted.contentTargets[m.metric_name] = m;
    } else if (m.metric_category === 'popular_content') {
      formatted.popularContent[m.metric_name] = m;
    } else if (m.metric_category === 'weekly_stats') {
      formatted.weeklyStats[m.metric_name] = m;
    }
  });
  
  res.json(formatted);
});

router.put('/performance/:metricName', async (req, res) => {
  const { metricName } = req.params;
  const { current_value, target_value, status, percentage } = req.body;
  const db = getDb();
  
  await db.run(
    `UPDATE performance_metrics 
     SET current_value = ?, target_value = ?, status = ?, percentage = ?
     WHERE metric_name = ? AND user_id = ?`,
    [current_value, target_value, status, percentage, metricName, req.userId]
  );
  res.json({ message: 'Metric updated' });
});

// Content posts endpoints
router.get('/content', async (req, res) => {
  const db = getDb();
  const posts = await db.all(
    'SELECT * FROM content_posts WHERE user_id = ? ORDER BY posted_date DESC',
    [req.userId]
  );
  res.json(posts);
});

router.post('/content', async (req, res) => {
  const { title, platform, post_type, url, status } = req.body;
  const db = getDb();
  const result = await db.run(
    `INSERT INTO content_posts (title, platform, post_type, url, status, user_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [title, platform, post_type, url, status, req.userId]
  );
  res.status(201).json({ id: result.lastID });
});

// Analytics endpoints
router.get('/analytics/weekly', async (req, res) => {
  const db = getDb();
  const analytics = await db.all(
    'SELECT * FROM weekly_analytics WHERE user_id = ? ORDER BY week_start_date DESC LIMIT 4',
    [req.userId]
  );
  res.json(analytics);
});

// Goals endpoints
router.get('/goals', async (req, res) => {
  const db = getDb();
  const goals = await db.all(
    'SELECT * FROM goals WHERE user_id = ?',
    [req.userId]
  );
  res.json(goals);
});

router.post('/goals', async (req, res) => {
  const { goal_type, target_value, deadline } = req.body;
  const db = getDb();
  const result = await db.run(
    `INSERT INTO goals (goal_type, target_value, deadline, status, user_id)
     VALUES (?, ?, ?, 'active', ?)`,
    [goal_type, target_value, deadline, req.userId]
  );
  res.status(201).json({ id: result.lastID });
});

router.put('/goals/:id/progress', async (req, res) => {
  const { current_value } = req.body;
  const db = getDb();
  await db.run(
    'UPDATE goals SET current_value = ? WHERE id = ? AND user_id = ?',
    [current_value, req.params.id, req.userId]
  );
  res.json({ message: 'Progress updated' });
});

module.exports = router;