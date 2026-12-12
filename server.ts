import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

// Ensure database directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'analytics.db'));

// Configure SQLite tables
db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    event_name TEXT NOT NULL,
    label TEXT,
    details TEXT,
    session_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS active_sessions (
    session_id TEXT PRIMARY KEY,
    last_seen INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at);
  CREATE INDEX IF NOT EXISTS idx_events_name ON events(event_name);
`);

async function startServer() {
  const app = express();
  app.use(express.json());

  // API: Heartbeat to track online users
  app.post('/api/analytics/heartbeat', (req, res) => {
    try {
      const { sessionId } = req.body;
      const now = Date.now();

      if (sessionId) {
        const stmt = db.prepare(`
          INSERT INTO active_sessions (session_id, last_seen, created_at)
          VALUES (?, ?, ?)
          ON CONFLICT(session_id) DO UPDATE SET last_seen = ?
        `);
        stmt.run(sessionId, now, now, now);
      }

      // Remove inactive sessions older than 45 seconds
      const threshold = now - 45000;
      db.prepare('DELETE FROM active_sessions WHERE last_seen < ?').run(threshold);

      // Count active online users
      const result = db.prepare('SELECT COUNT(*) as count FROM active_sessions').get() as { count: number };
      const onlineCount = Math.max(1, result ? result.count : 1);

      res.json({ success: true, onlineUsers: onlineCount });
    } catch (err: any) {
      console.error('Error in heartbeat:', err);
      res.status(500).json({ success: false, error: err.message, onlineUsers: 1 });
    }
  });

  // API: Disconnect session
  app.post('/api/analytics/disconnect', (req, res) => {
    try {
      const { sessionId } = req.body;
      if (sessionId) {
        db.prepare('DELETE FROM active_sessions WHERE session_id = ?').run(sessionId);
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false });
    }
  });

  // API: Record event / click
  app.post('/api/analytics/event', (req, res) => {
    try {
      const { eventType = 'click', eventName, label = '', details = {}, sessionId = '' } = req.body;

      if (!eventName) {
        return res.status(400).json({ error: 'eventName is required' });
      }

      const stmt = db.prepare(`
        INSERT INTO events (event_type, event_name, label, details, session_id)
        VALUES (?, ?, ?, ?, ?)
      `);

      stmt.run(
        eventType,
        eventName,
        label,
        typeof details === 'object' ? JSON.stringify(details) : String(details),
        sessionId
      );

      res.json({ success: true });
    } catch (err: any) {
      console.error('Error recording event:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  const ADMIN_PASSWORD = 'Ww01843021$';

  // API: Verify Admin Password
  app.post('/api/analytics/verify-auth', (req, res) => {
    try {
      const { password } = req.body;
      if (password === ADMIN_PASSWORD) {
        res.json({ success: true, authorized: true, message: 'Autenticado com sucesso' });
      } else {
        res.status(401).json({ success: false, authorized: false, error: 'Senha incorreta. Tente novamente.' });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: Get analytics statistics (Password protected)
  app.get('/api/analytics/stats', (req, res) => {
    try {
      const auth = req.headers['x-admin-password'] || req.query.password;
      if (auth !== ADMIN_PASSWORD) {
        return res.status(401).json({
          success: false,
          error: 'Acesso restrito. Forneça a senha de administrador válida.',
        });
      }

      const now = Date.now();
      const threshold = now - 45000;
      db.prepare('DELETE FROM active_sessions WHERE last_seen < ?').run(threshold);
      const onlineResult = db.prepare('SELECT COUNT(*) as count FROM active_sessions').get() as { count: number };
      const onlineUsers = Math.max(1, onlineResult ? onlineResult.count : 1);

      // Total events today
      const todayTotal = (db.prepare(`
        SELECT COUNT(*) as count FROM events 
        WHERE created_at >= datetime('now', 'start of day')
      `).get() as { count: number })?.count || 0;

      // WhatsApp clicks today
      const todayWhatsapp = (db.prepare(`
        SELECT COUNT(*) as count FROM events 
        WHERE created_at >= datetime('now', 'start of day') 
        AND event_name LIKE 'whatsapp_%'
      `).get() as { count: number })?.count || 0;

      // Phone calls today
      const todayCalls = (db.prepare(`
        SELECT COUNT(*) as count FROM events 
        WHERE created_at >= datetime('now', 'start of day') 
        AND event_name LIKE 'call_%'
      `).get() as { count: number })?.count || 0;

      // Battery queries today
      const todayQueries = (db.prepare(`
        SELECT COUNT(*) as count FROM events 
        WHERE created_at >= datetime('now', 'start of day') 
        AND event_name LIKE 'search_%'
      `).get() as { count: number })?.count || 0;

      // Month stats
      const monthTotal = (db.prepare(`
        SELECT COUNT(*) as count FROM events 
        WHERE created_at >= datetime('now', 'start of month')
      `).get() as { count: number })?.count || 0;

      const monthWhatsapp = (db.prepare(`
        SELECT COUNT(*) as count FROM events 
        WHERE created_at >= datetime('now', 'start of month') 
        AND event_name LIKE 'whatsapp_%'
      `).get() as { count: number })?.count || 0;

      const monthCalls = (db.prepare(`
        SELECT COUNT(*) as count FROM events 
        WHERE created_at >= datetime('now', 'start of month') 
        AND event_name LIKE 'call_%'
      `).get() as { count: number })?.count || 0;

      // All time stats
      const allTimeTotal = (db.prepare(`SELECT COUNT(*) as count FROM events`).get() as { count: number })?.count || 0;
      const allTimeWhatsapp = (db.prepare(`SELECT COUNT(*) as count FROM events WHERE event_name LIKE 'whatsapp_%'`).get() as { count: number })?.count || 0;
      const allTimeCalls = (db.prepare(`SELECT COUNT(*) as count FROM events WHERE event_name LIKE 'call_%'`).get() as { count: number })?.count || 0;
      const allTimeQueries = (db.prepare(`SELECT COUNT(*) as count FROM events WHERE event_name LIKE 'search_%'`).get() as { count: number })?.count || 0;

      // Daily breakdown (last 14 days)
      const dailyBreakdown = db.prepare(`
        SELECT 
          strftime('%Y-%m-%d', created_at) as date,
          COUNT(*) as total,
          SUM(CASE WHEN event_name LIKE 'whatsapp_%' THEN 1 ELSE 0 END) as whatsapp,
          SUM(CASE WHEN event_name LIKE 'call_%' THEN 1 ELSE 0 END) as calls,
          SUM(CASE WHEN event_name LIKE 'page_view' THEN 1 ELSE 0 END) as views
        FROM events
        WHERE created_at >= datetime('now', '-14 days')
        GROUP BY strftime('%Y-%m-%d', created_at)
        ORDER BY date ASC
      `).all();

      // Monthly breakdown (last 6 months)
      const monthlyBreakdown = db.prepare(`
        SELECT 
          strftime('%Y-%m', created_at) as month,
          COUNT(*) as total,
          SUM(CASE WHEN event_name LIKE 'whatsapp_%' THEN 1 ELSE 0 END) as whatsapp,
          SUM(CASE WHEN event_name LIKE 'call_%' THEN 1 ELSE 0 END) as calls,
          SUM(CASE WHEN event_name LIKE 'page_view' THEN 1 ELSE 0 END) as views
        FROM events
        WHERE created_at >= datetime('now', '-6 months')
        GROUP BY strftime('%Y-%m', created_at)
        ORDER BY month ASC
      `).all();

      // Top action breakdown
      const topActions = db.prepare(`
        SELECT 
          event_name,
          label,
          COUNT(*) as count
        FROM events
        GROUP BY event_name
        ORDER BY count DESC
        LIMIT 10
      `).all();

      // Recent 20 events
      const recentEvents = db.prepare(`
        SELECT id, event_type, event_name, label, details, created_at
        FROM events
        ORDER BY id DESC
        LIMIT 20
      `).all();

      res.json({
        success: true,
        onlineUsers,
        today: {
          total: todayTotal,
          whatsapp: todayWhatsapp,
          calls: todayCalls,
          queries: todayQueries,
        },
        thisMonth: {
          total: monthTotal,
          whatsapp: monthWhatsapp,
          calls: monthCalls,
        },
        allTime: {
          total: allTimeTotal,
          whatsapp: allTimeWhatsapp,
          calls: allTimeCalls,
          queries: allTimeQueries,
        },
        dailyBreakdown,
        monthlyBreakdown,
        topActions,
        recentEvents,
      });
    } catch (err: any) {
      console.error('Error fetching analytics stats:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: Seed historical estimated data for the past 90 days (Admin only)
  app.post('/api/analytics/seed-history', (req, res) => {
    try {
      const auth = req.headers['x-admin-password'] || req.body.password;
      if (auth !== ADMIN_PASSWORD) {
        return res.status(401).json({ success: false, error: 'Não autorizado' });
      }

      const insertStmt = db.prepare(`
        INSERT INTO events (event_type, event_name, label, details, session_id, created_at)
        VALUES (?, ?, ?, ?, ?, datetime('now', ?))
      `);

      const sampleEvents = [
        { type: 'click', name: 'whatsapp_hero', label: 'WhatsApp Botão Principal Hero' },
        { type: 'click', name: 'whatsapp_search_widget', label: 'WhatsApp Cotação Filtro' },
        { type: 'click', name: 'whatsapp_floating_bubble', label: 'WhatsApp Botão Flutuante' },
        { type: 'call', name: 'call_header', label: 'Ligação Topo / Cabeçalho' },
        { type: 'click', name: 'whatsapp_how_it_works', label: 'WhatsApp Seção Como Funciona' },
        { type: 'search', name: 'search_city_select', label: 'Filtro por Cidade' },
        { type: 'page_view', name: 'page_view', label: 'Acesso à Página Principal' },
      ];

      const insertMany = db.transaction(() => {
        // Generate distributed entries over past 90 days
        // Total ~180 realistic interactions
        for (let day = 89; day >= 1; day--) {
          // 1 to 4 events per day
          const eventsCount = Math.floor(Math.random() * 3) + 1;
          for (let k = 0; k < eventsCount; k++) {
            const ev = sampleEvents[Math.floor(Math.random() * sampleEvents.length)];
            const hourOffset = Math.floor(Math.random() * 12) + 8; // between 8am and 8pm
            const modifier = `-${day} days, +${hourOffset} hours`;
            insertStmt.run(
              ev.type,
              ev.name,
              ev.label,
              JSON.stringify({ simulated: true }),
              `seed_sess_${day}_${k}`,
              modifier
            );
          }
        }
      });

      insertMany();

      res.json({ success: true, message: 'Histórico dos últimos 3 meses alimentado com sucesso!' });
    } catch (err: any) {
      console.error('Error seeding history:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Serve dynamic robots.txt
  app.get('/robots.txt', (req, res) => {
    const host = req.get('host') || 'localhost:3000';
    const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const content = `User-agent: *
Allow: /

Sitemap: ${protocol}://${host}/sitemap.xml
`;
    res.type('text/plain').send(content);
  });

  // Serve dynamic sitemap.xml for Google Search Console
  app.get('/sitemap.xml', (req, res) => {
    const host = req.get('host') || 'localhost:3000';
    const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const baseUrl = `${protocol}://${host}`;
    const today = new Date().toISOString().split('T')[0];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/#produtos</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${baseUrl}/#como-funciona</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${baseUrl}/#depoimentos</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${baseUrl}/#faq</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
</urlset>`;

    res.type('application/xml').send(xml);
  });

  // Mount Vite or static build
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`> Full-stack server ready on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
