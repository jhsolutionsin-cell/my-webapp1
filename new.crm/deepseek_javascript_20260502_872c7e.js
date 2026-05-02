const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

let db;

async function initializeDatabase() {
  db = await open({
    filename: path.join(__dirname, 'dashboard.db'),
    driver: sqlite3.Database
  });

  // Users table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      full_name TEXT,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME
    )
  `);

  // Weekly growth metrics table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS weekly_growth (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform TEXT NOT NULL,
      followers_start INTEGER NOT NULL,
      followers_end INTEGER NOT NULL,
      growth INTEGER NOT NULL,
      engagement_rate REAL NOT NULL,
      target_status TEXT NOT NULL,
      week_start_date TEXT NOT NULL,
      week_end_date TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      notes TEXT,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Tasks table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'pending',
      priority TEXT DEFAULT 'medium',
      due_date DATE,
      platform TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      user_id INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Performance metrics table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS performance_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      metric_name TEXT NOT NULL,
      metric_category TEXT NOT NULL,
      current_value TEXT NOT NULL,
      target_value TEXT,
      status TEXT,
      percentage REAL,
      week_start_date TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      notes TEXT,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Content posts table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS content_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      platform TEXT NOT NULL,
      post_type TEXT NOT NULL,
      url TEXT,
      views INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      comments INTEGER DEFAULT 0,
      shares INTEGER DEFAULT 0,
      engagement_rate REAL,
      posted_date DATETIME,
      status TEXT DEFAULT 'draft',
      user_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Weekly analytics table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS weekly_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_start_date TEXT NOT NULL,
      total_reach INTEGER DEFAULT 0,
      total_impressions INTEGER DEFAULT 0,
      total_engagement INTEGER DEFAULT 0,
      leads_generated INTEGER DEFAULT 0,
      conversion_rate REAL,
      top_performing_content TEXT,
      user_id INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Goals table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal_type TEXT NOT NULL,
      target_value INTEGER NOT NULL,
      current_value INTEGER DEFAULT 0,
      deadline DATE,
      status TEXT DEFAULT 'active',
      user_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Insert demo data
  await insertDemoData();
  return db;
}

async function insertDemoData() {
  const bcrypt = require('bcryptjs');
  const existingUser = await db.get('SELECT id FROM users LIMIT 1');
  
  if (!existingUser) {
    const hashedPassword = await bcrypt.hash('demo123', 10);
    const result = await db.run(
      `INSERT INTO users (username, email, password, full_name, role) 
       VALUES (?, ?, ?, ?, ?)`,
      ['demo@example.com', 'demo@example.com', hashedPassword, 'Demo User', 'admin']
    );
    const userId = result.lastID;

    // Insert weekly growth data
    const growthData = [
      ['Instagram', 15240, 15892, 652, 4.2, '✓ Target Met', '2024-10-07', '2024-10-13'],
      ['YouTube', 8560, 8745, 185, 3.8, '✓ On Track', '2024-10-07', '2024-10-13'],
      ['Twitter', 12450, 12520, 70, 2.1, '⚠️ Needs Attention', '2024-10-07', '2024-10-13'],
      ['TikTok', 5230, 5310, 80, 5.6, '✓ Exceeded', '2024-10-07', '2024-10-13']
    ];
    for (const data of growthData) {
      await db.run(
        `INSERT INTO weekly_growth (platform, followers_start, followers_end, growth, engagement_rate, target_status, week_start_date, week_end_date, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...data, userId]
      );
    }

    // Insert tasks
    const tasks = [
      ['Brand Post - New Collection Launch', 'Create and schedule Instagram post', 'completed', 'high', '2024-10-15', 'Instagram'],
      ['Facebook Live Q&A', 'Host live session at 3 PM', 'in-progress', 'high', '2024-10-14', 'Facebook'],
      ['TikTok Trend Challenge', 'Participate in trending challenge', 'pending', 'medium', '2024-10-16', 'TikTok'],
      ['YouTube Video Edit', 'Edit weekly vlog', 'pending', 'high', '2024-10-12', 'YouTube'],
      ['Twitter Engagement', 'Reply to 50 tweets', 'completed', 'low', '2024-10-13', 'Twitter']
    ];
    for (const task of tasks) {
      await db.run(
        `INSERT INTO tasks (title, description, status, priority, due_date, platform, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [...task, userId]
      );
    }

    // Insert performance metrics
    const metrics = [
      ['reels_posted', 'content_targets', '4', '6', '67%', 67, '2024-10-07'],
      ['viral_attempts', 'content_targets', '1', '2', '50%', 50, '2024-10-07'],
      ['brand_posts', 'content_targets', '2', '3', '67%', 67, '2024-10-07'],
      ['long_videos', 'content_targets', '1', '3', '33%', 33, '2024-10-07'],
      ['collaborations', 'content_targets', '1', '1', '100%', 100, '2024-10-07'],
      ['popular_reel_views', 'popular_content', '3/6', 'Product Launch Tutorial', '45% above average', null, '2024-10-07'],
      ['youtube_shorts_views', 'popular_content', '89432', 'Behind the Scenes', '32% above average', null, '2024-10-07'],
      ['total_weekly_reach', 'weekly_stats', '542890', '3,000,000', '18% towards monthly goal', 18, '2024-10-07'],
      ['weekly_leads', 'weekly_stats', '187', '150', 'Exceeded', 125, '2024-10-07']
    ];
    for (const metric of metrics) {
      await db.run(
        `INSERT INTO performance_metrics (metric_name, metric_category, current_value, target_value, status, percentage, week_start_date, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [...metric, userId]
      );
    }

    // Insert weekly analytics
    await db.run(
      `INSERT INTO weekly_analytics (week_start_date, total_reach, total_impressions, total_engagement, leads_generated, conversion_rate, top_performing_content, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['2024-10-07', 542890, 1250000, 456789, 187, 3.2, 'Product Launch Tutorial', userId]
    );

    // Insert goals
    const goals = [
      ['followers', 1000, 652, '2024-12-31', 'active'],
      ['engagement', 500, 187, '2024-11-30', 'active'],
      ['reach', 1000000, 542890, '2024-11-15', 'active']
    ];
    for (const goal of goals) {
      await db.run(
        `INSERT INTO goals (goal_type, target_value, current_value, deadline, status, user_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [...goal, userId]
      );
    }
  }
}

function getDb() {
  return db;
}

module.exports = { initializeDatabase, getDb };