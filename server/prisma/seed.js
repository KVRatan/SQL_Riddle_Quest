const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  await prisma.rating.deleteMany();
  await prisma.attempt.deleteMany();
  await prisma.riddleLevel.deleteMany();
  await prisma.riddle.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Create Demo Users
  const admin = await prisma.user.create({
    data: {
      username: 'admin_user',
      password: passwordHash,
      role: 'ADMIN',
      fullName: 'System Administrator',
      bio: 'Architect of the SQL Matrix',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      xp: 1000,
    },
  });

  const creator = await prisma.user.create({
    data: {
      username: 'creator_user',
      password: passwordHash,
      role: 'CREATOR',
      fullName: 'Grand Inquisitor',
      bio: 'Crafting riddles and relational puzzles',
      avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
      xp: 500,
    },
  });

  const player = await prisma.user.create({
    data: {
      username: 'player_user',
      password: passwordHash,
      role: 'PLAYER',
      fullName: 'Eager Quester',
      bio: 'On a mission to master subqueries and joins',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      xp: 0,
    },
  });

  // 2. Riddle 1: The Ghost Employee
  await prisma.riddle.create({
    data: {
      title: 'The Ghost Employee',
      difficulty: 'Beginner',
      story: 'A corporate spy has infiltrated the payroll system. Find the employee ID and name of the person whose salary exceeds the CEO\'s salary, but has logged exactly 0 working hours this month.',
      setupScript: `
CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL
);
CREATE TABLE payroll (
  emp_id INTEGER,
  salary INTEGER,
  hours_logged INTEGER,
  FOREIGN KEY(emp_id) REFERENCES employees(id)
);

INSERT INTO employees (id, name, role) VALUES (1, 'Alice', 'CEO');
INSERT INTO payroll (emp_id, salary, hours_logged) VALUES (1, 150000, 160);

INSERT INTO employees (id, name, role) VALUES (2, 'Bob', 'Engineer');
INSERT INTO payroll (emp_id, salary, hours_logged) VALUES (2, 90000, 150);

INSERT INTO employees (id, name, role) VALUES (3, 'Charlie', 'Manager');
INSERT INTO payroll (emp_id, salary, hours_logged) VALUES (3, 110000, 160);

INSERT INTO employees (id, name, role) VALUES (4, 'Dave', 'Support');
INSERT INTO payroll (emp_id, salary, hours_logged) VALUES (4, 60000, 160);

INSERT INTO employees (id, name, role) VALUES (5, 'Eve', 'Engineer');
INSERT INTO payroll (emp_id, salary, hours_logged) VALUES (5, 95000, 140);

INSERT INTO employees (id, name, role) VALUES (6, 'Frank', 'Designer');
INSERT INTO payroll (emp_id, salary, hours_logged) VALUES (6, 80000, 160);

INSERT INTO employees (id, name, role) VALUES (7, 'GhostSpy', 'Consultant');
INSERT INTO payroll (emp_id, salary, hours_logged) VALUES (7, 200000, 0);
      `,
      groundTruthQuery: `SELECT e.id, e.name FROM employees e JOIN payroll p ON e.id = p.emp_id WHERE p.salary > (SELECT salary FROM payroll WHERE emp_id = (SELECT id FROM employees WHERE role = 'CEO')) AND p.hours_logged = 0;`,
      creatorId: creator.id,
      levels: {
        create: [
          {
            levelNumber: 1,
            title: 'Level 1: Uncover the Phantom',
            instructions: 'Find the employee ID and name of the person whose salary exceeds the CEO\'s salary, but has logged exactly 0 working hours this month.',
            points: 100,
            groundTruthQuery: `SELECT e.id, e.name FROM employees e JOIN payroll p ON e.id = p.emp_id WHERE p.salary > (SELECT salary FROM payroll WHERE emp_id = (SELECT id FROM employees WHERE role = 'CEO')) AND p.hours_logged = 0;`
          },
          {
            levelNumber: 2,
            title: 'Level 2: High Earners on Payroll',
            instructions: 'Identify the name and salary of all employees earning more than $100,000 who worked at least 150 hours this month.',
            points: 150,
            groundTruthQuery: `SELECT e.name, p.salary FROM employees e JOIN payroll p ON e.id = p.emp_id WHERE p.salary > 100000 AND p.hours_logged >= 150;`
          }
        ]
      }
    },
  });

  // 3. Riddle 2: The E-Commerce Heist
  await prisma.riddle.create({
    data: {
      title: 'The E-Commerce Heist',
      difficulty: 'Intermediate',
      story: 'A fraudulent buyer has been splitting transactions to avoid detection. Find the user_id and total amount spent by users who made more than 3 transactions in a single day, where the total daily sum exceeds $500.',
      setupScript: `
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL
);
CREATE TABLE transactions (
  txn_id INTEGER PRIMARY KEY,
  user_id INTEGER,
  amount INTEGER,
  txn_date TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id)
);

INSERT INTO users (id, username) VALUES (1, 'HonestAbe');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (101, 1, 100, '2023-10-01');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (102, 1, 200, '2023-10-01');

INSERT INTO users (id, username) VALUES (2, 'ShadySam');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (201, 2, 150, '2023-10-01');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (202, 2, 150, '2023-10-01');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (203, 2, 150, '2023-10-01');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (204, 2, 150, '2023-10-01');

INSERT INTO users (id, username) VALUES (3, 'NormalNancy');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (301, 3, 50, '2023-10-01');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (302, 3, 50, '2023-10-02');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (303, 3, 50, '2023-10-03');
INSERT INTO transactions (txn_id, user_id, amount, txn_date) VALUES (304, 3, 50, '2023-10-04');
      `,
      groundTruthQuery: `SELECT user_id, SUM(amount) as total_spent FROM transactions GROUP BY user_id, txn_date HAVING COUNT(txn_id) > 3 AND SUM(amount) > 500;`,
      creatorId: creator.id,
      levels: {
        create: [
          {
            levelNumber: 1,
            title: 'Level 1: Suspicious High-Volume Spenders',
            instructions: 'Find the user_id and total amount spent by users who made more than 3 transactions in a single day, where the total daily sum exceeds $500.',
            points: 150,
            groundTruthQuery: `SELECT user_id, SUM(amount) as total_spent FROM transactions GROUP BY user_id, txn_date HAVING COUNT(txn_id) > 3 AND SUM(amount) > 500;`
          },
          {
            levelNumber: 2,
            title: 'Level 2: Frequent Multi-Day Shoppers',
            instructions: 'Find the username of all legitimate users who have placed orders on 3 or more distinct dates.',
            points: 200,
            groundTruthQuery: `SELECT u.username FROM users u JOIN transactions t ON u.id = t.user_id GROUP BY u.id, u.username HAVING COUNT(DISTINCT t.txn_date) >= 3;`
          }
        ]
      }
    },
  });

  // 4. Riddle 3: The Cyber Security Breach
  const puzzle1Setup = `CREATE TABLE user_sessions (
  session_id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  login_time TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  device TEXT NOT NULL
);

CREATE TABLE access_logs (
  log_id INTEGER PRIMARY KEY,
  session_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  log_time TEXT NOT NULL,
  status TEXT NOT NULL
);

INSERT INTO user_sessions VALUES
  (1, 101, '2026-10-15 08:00:00', '192.168.1.10', 'Desktop'),
  (2, 102, '2026-10-15 14:00:00', '10.0.0.5', 'Mobile'),
  (3, 103, '2026-10-15 09:25:00', '172.16.0.4', 'Tablet'),
  (4, 104, '2026-10-12 11:00:00', '203.0.113.88', 'Server');

INSERT INTO access_logs VALUES
  (1, 1, 'VIEW_BALANCE', '192.168.1.10', '2026-10-15 08:05:00', 'SUCCESS'),
  (2, 1, 'TRANSFER', '192.168.1.10', '2026-10-15 08:12:00', 'SUCCESS'),
  (3, 2, 'VIEW_ACCOUNT', '10.0.0.5', '2026-10-15 14:02:00', 'SUCCESS'),
  (4, 2, 'WIRE_TRANSFER', '198.51.100.22', '2026-10-15 14:05:00', 'SUCCESS'),
  (5, 3, 'QUERY_RECORDS', '172.16.0.4', '2026-10-15 09:30:05', 'SUCCESS'),
  (6, 3, 'EXPORT_DATA', '172.16.0.4', '2026-10-15 09:30:15', 'SUCCESS'),
  (7, 3, 'DELETE_AUDIT', '172.16.0.4', '2026-10-15 09:30:25', 'SUCCESS'),
  (8, 3, 'EXPORT_DATA', '172.16.0.4', '2026-10-15 09:30:35', 'SUCCESS'),
  (9, 3, 'ALTER_CONFIG', '172.16.0.4', '2026-10-15 09:30:45', 'SUCCESS'),
  (10, 4, 'VIEW_SECURE_KEYS', '203.0.113.88', '2026-10-15 16:00:00', 'SUCCESS');`;

  await prisma.riddle.create({
    data: {
      title: 'The Cyber Security Breach',
      difficulty: 'Intermediate',
      story: 'A financial institution\'s Security Operations Center (SOC) detected unauthorized access tokens and abnormal travel anomalies. Attackers have compromised network perimeter firewalls and are hijacking active user sessions. As the lead cybersecurity analyst, your SQL queries must dissect the access logs to identify the compromised sessions, trace rapid-fire exfiltration bursts, and isolate zombie sessions that persist with invalid credentials.',
      setupScript: puzzle1Setup,
      groundTruthQuery: `SELECT DISTINCT s.session_id, s.user_id FROM user_sessions s JOIN access_logs a ON s.session_id = a.session_id WHERE s.ip_address != a.ip_address;`,
      creatorId: creator.id,
      levels: {
        create: [
          {
            levelNumber: 1,
            title: 'Level 1: Impossible Travel & IP Mismatch',
            instructions: 'Identify sessions where the user\'s logged IP address in access_logs does not match the IP address recorded when the session was initialized in user_sessions. Return distinct session_id and user_id.',
            points: 150,
            groundTruthQuery: `SELECT DISTINCT s.session_id, s.user_id FROM user_sessions s JOIN access_logs a ON s.session_id = a.session_id WHERE s.ip_address != a.ip_address;`
          },
          {
            levelNumber: 2,
            title: 'Level 2: The Rapid Exfiltration Burst',
            instructions: 'Hackers frequently automate high-speed actions during an intrusion. Find any session_id and the specific minute (log_minute formatted as \'%Y-%m-%d %H:%M\') where 5 or more actions were executed within that same minute. Include action_count.',
            points: 200,
            groundTruthQuery: `SELECT session_id, strftime('%Y-%m-%d %H:%M', log_time) as log_minute, COUNT(*) as action_count FROM access_logs GROUP BY session_id, strftime('%Y-%m-%d %H:%M', log_time) HAVING COUNT(*) >= 5;`
          },
          {
            levelNumber: 3,
            title: 'Level 3: The Persistent Ghost Session',
            instructions: 'Detect zombie sessions that performed successful actions (status = \'SUCCESS\') on or after \'2026-10-15 00:00:00\', but whose initial session login timestamp was older than \'2026-10-15 00:00:00\'. Return distinct user_id and session_id.',
            points: 250,
            groundTruthQuery: `SELECT DISTINCT s.user_id, s.session_id FROM user_sessions s JOIN access_logs a ON s.session_id = a.session_id WHERE s.login_time < '2026-10-15 00:00:00' AND a.log_time >= '2026-10-15 00:00:00' AND a.status = 'SUCCESS';`
          }
        ]
      }
    }
  });

  // 5. Riddle 4: Space Station Life Support Telemetry
  const puzzle2Setup = `CREATE TABLE sectors (
  sector_id INTEGER PRIMARY KEY,
  sector_name TEXT NOT NULL,
  module_type TEXT NOT NULL
);

CREATE TABLE sensor_readings (
  reading_id INTEGER PRIMARY KEY,
  sector_id INTEGER NOT NULL,
  recorded_at TEXT NOT NULL,
  oxygen_level REAL NOT NULL,
  pressure_kpa REAL NOT NULL,
  FOREIGN KEY(sector_id) REFERENCES sectors(sector_id)
);

INSERT INTO sectors VALUES
  (1, 'Hydroponics Lab', 'Research'),
  (2, 'Crew Quarters Beta', 'Habitation'),
  (3, 'Cryo Vault Alpha', 'Storage'),
  (4, 'Reactor Core Shield', 'Engineering');

INSERT INTO sensor_readings VALUES
  (1, 1, '2026-10-20 01:00:00', 98.5, 101.3),
  (2, 1, '2026-10-20 02:00:00', 97.8, 101.2),
  (3, 1, '2026-10-20 03:00:00', 96.9, 100.8),
  (4, 2, '2026-10-20 01:00:00', 99.0, 101.0),
  (5, 2, '2026-10-20 02:00:00', 91.5, 78.4),
  (6, 2, '2026-10-20 03:00:00', 82.0, 72.1),
  (7, 3, '2026-10-20 01:00:00', 95.0, 99.5),
  (8, 3, '2026-10-20 02:00:00', 94.2, 99.1),
  (9, 4, '2026-10-20 01:00:00', 99.2, 101.5),
  (10, 4, '2026-10-20 02:00:00', 90.0, 94.0);`;

  await prisma.riddle.create({
    data: {
      title: 'Space Station Oxygen Anomaly',
      difficulty: 'Advanced',
      story: 'The life-support AI aboard the orbital research station Astraea has detected abnormal pressure and oxygen drops in several hermetic sectors. Engineering needs telemetry queries to detect compromised sectors, measure the speed of oxygen degradation between consecutive sensor scans using window functions, and determine the hardest-hit module types.',
      setupScript: puzzle2Setup,
      groundTruthQuery: `SELECT DISTINCT s.sector_id, s.sector_name FROM sectors s JOIN sensor_readings r ON s.sector_id = r.sector_id WHERE r.pressure_kpa < 80.0;`,
      creatorId: creator.id,
      levels: {
        create: [
          {
            levelNumber: 1,
            title: 'Level 1: Depressurization Warning',
            instructions: 'A sector is deemed compromised if its atmospheric pressure dipped below 80.0 kPa at any point. Find the distinct sector_id and sector_name of all compromised sectors.',
            points: 150,
            groundTruthQuery: `SELECT DISTINCT s.sector_id, s.sector_name FROM sectors s JOIN sensor_readings r ON s.sector_id = r.sector_id WHERE r.pressure_kpa < 80.0;`
          },
          {
            levelNumber: 2,
            title: 'Level 2: Oxygen Degradation Velocity (LAG Analysis)',
            instructions: 'Using the LAG() window function partitioned by sector, calculate the drop in oxygen level between consecutive readings (prev_oxygen - oxygen_level). Find the reading_id, sector_id, and oxygen_drop (rounded to 2 decimals) for any reading where oxygen dropped by more than 7.0 units from its previous reading.',
            points: 250,
            groundTruthQuery: `WITH telemetry AS (
  SELECT 
    reading_id,
    sector_id,
    recorded_at,
    oxygen_level,
    LAG(oxygen_level) OVER (PARTITION BY sector_id ORDER BY recorded_at) as prev_oxygen
  FROM sensor_readings
)
SELECT reading_id, sector_id, ROUND(prev_oxygen - oxygen_level, 2) as oxygen_drop
FROM telemetry
WHERE prev_oxygen IS NOT NULL AND (prev_oxygen - oxygen_level) > 7.0;`
          },
          {
            levelNumber: 3,
            title: 'Level 3: Systemic Module Containment Failure',
            instructions: 'Calculate the average pressure (avg_pressure rounded to 2 decimals) and the minimum pressure (min_pressure) grouped by module_type. Only display module types where at least one reading dipped below 80.0 kPa.',
            points: 300,
            groundTruthQuery: `SELECT s.module_type, ROUND(AVG(r.pressure_kpa), 2) as avg_pressure, MIN(r.pressure_kpa) as min_pressure
FROM sectors s
JOIN sensor_readings r ON s.sector_id = r.sector_id
GROUP BY s.module_type
HAVING MIN(r.pressure_kpa) < 80.0;`
          }
        ]
      }
    }
  });

  // 6. Riddle 5: The Secret Auction House Syndicate
  const puzzle3Setup = `CREATE TABLE bidders (
  bidder_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL
);

CREATE TABLE auction_items (
  item_id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  reserve_price INTEGER NOT NULL
);

CREATE TABLE bids (
  bid_id INTEGER PRIMARY KEY,
  item_id INTEGER NOT NULL,
  bidder_id INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  bid_time TEXT NOT NULL,
  FOREIGN KEY(item_id) REFERENCES auction_items(item_id),
  FOREIGN KEY(bidder_id) REFERENCES bidders(bidder_id)
);

INSERT INTO bidders VALUES
  (1, 'Count Vane', 'France'),
  (2, 'Baroness Raven', 'UK'),
  (3, 'Collector Kim', 'South Korea'),
  (4, 'Shadow Trader X', 'Panama'),
  (5, 'Dr. Sterling', 'Switzerland');

INSERT INTO auction_items VALUES
  (101, 'Obsidian Falcon', 'Antiquities', 5000),
  (102, 'Renaissance Codex', 'Manuscripts', 12000),
  (103, 'Dynasty Jade Vase', 'Antiquities', 8000),
  (104, 'Gilded Astrolabe', 'Instruments', 4500);

INSERT INTO bids VALUES
  (1, 101, 1, 5200, '2026-10-01 10:00:00'),
  (2, 101, 4, 5500, '2026-10-01 10:15:00'),
  (3, 101, 2, 7000, '2026-10-01 10:30:00'),
  (4, 102, 1, 13000, '2026-10-02 11:00:00'),
  (5, 102, 4, 13500, '2026-10-02 11:20:00'),
  (6, 102, 5, 16000, '2026-10-02 11:45:00'),
  (7, 103, 4, 9000, '2026-10-03 14:00:00'),
  (8, 103, 1, 9500, '2026-10-03 14:10:00'),
  (9, 103, 3, 12000, '2026-10-03 14:30:00'),
  (10, 104, 1, 5000, '2026-10-04 16:00:00'),
  (11, 104, 4, 6000, '2026-10-04 16:15:00');`;

  await prisma.riddle.create({
    data: {
      title: 'The Auction House Syndicate',
      difficulty: 'Advanced',
      story: 'An underground consortium of art dealers has been covertly manipulating rare antique auctions. By submitting artificial counter-bids across multiple lots, they inflate reserve prices without ever winning, leaving legitimate collectors paying exorbitant sums. Uncover their tracks using ranking functions, subqueries, and self-joins.',
      setupScript: puzzle3Setup,
      groundTruthQuery: `SELECT item_id, bidder_id, amount FROM ( SELECT item_id, bidder_id, amount, ROW_NUMBER() OVER (PARTITION BY item_id ORDER BY amount DESC) as rank_pos FROM bids ) WHERE rank_pos = 1 ORDER BY item_id;`,
      creatorId: creator.id,
      levels: {
        create: [
          {
            levelNumber: 1,
            title: 'Level 1: Highest Bid per Lot (Window Ranking)',
            instructions: 'Using a ranking window function (ROW_NUMBER() or DENSE_RANK()), determine the winning bid for each auction item. Return item_id, the winning bidder_id, and the winning amount, ordered by item_id.',
            points: 200,
            groundTruthQuery: `SELECT item_id, bidder_id, amount
FROM (
  SELECT item_id, bidder_id, amount,
         ROW_NUMBER() OVER (PARTITION BY item_id ORDER BY amount DESC) as rank_pos
  FROM bids
)
WHERE rank_pos = 1
ORDER BY item_id;`
          },
          {
            levelNumber: 2,
            title: 'Level 2: The Shill Bidding Inflators',
            instructions: 'Identify corrupt bidders who placed bids meeting or exceeding the item\'s reserve_price across 3 or more distinct items, yet never won any auction item. Return their bidder_id and name.',
            points: 300,
            groundTruthQuery: `WITH winners AS (
  SELECT item_id, bidder_id
  FROM (
    SELECT item_id, bidder_id, ROW_NUMBER() OVER (PARTITION BY item_id ORDER BY amount DESC) as rn
    FROM bids
  ) WHERE rn = 1
)
SELECT b.bidder_id, b.name
FROM bidders b
JOIN bids bd ON b.bidder_id = bd.bidder_id
JOIN auction_items a ON bd.item_id = a.item_id
WHERE bd.amount >= a.reserve_price
  AND b.bidder_id NOT IN (SELECT bidder_id FROM winners)
GROUP BY b.bidder_id, b.name
HAVING COUNT(DISTINCT bd.item_id) >= 3;`
          },
          {
            levelNumber: 3,
            title: 'Level 3: Collusion Pairs (Self-Join)',
            instructions: 'Unmask pairs of bidders who competed against each other across at least 3 distinct auction items. Return bidder1_id, bidder2_id (where bidder1_id < bidder2_id), and the count of shared_items.',
            points: 350,
            groundTruthQuery: `SELECT b1.bidder_id as bidder1_id, b2.bidder_id as bidder2_id, COUNT(DISTINCT b1.item_id) as shared_items
FROM bids b1
JOIN bids b2 ON b1.item_id = b2.item_id AND b1.bidder_id < b2.bidder_id
GROUP BY b1.bidder_id, b2.bidder_id
HAVING COUNT(DISTINCT b1.item_id) >= 3;`
          }
        ]
      }
    }
  });

  // 7. Riddle 6: Warehouse Logistics Phantom Inventory
  const puzzle4Setup = `CREATE TABLE warehouse_items (
  sku TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL
);

CREATE TABLE inventory_events (
  event_id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL,
  event_type TEXT NOT NULL,
  qty_change INTEGER NOT NULL,
  location_bay TEXT NOT NULL,
  event_time TEXT NOT NULL,
  FOREIGN KEY(sku) REFERENCES warehouse_items(sku)
);

INSERT INTO warehouse_items VALUES
  ('SKU-NV-90', 'Quantum NVMe SSD 2TB', 'Electronics'),
  ('SKU-GPU-40', 'HyperCore Graphics Card', 'Electronics'),
  ('SKU-MECH-8', 'Ergonomic Titanium Chair', 'Furniture'),
  ('SKU-OPT-12', 'Neural Sensor Lens', 'Optics');

INSERT INTO inventory_events VALUES
  (1, 'SKU-NV-90', 'RECEIVED', 100, 'Bay-A1', '2026-10-01 08:00:00'),
  (2, 'SKU-NV-90', 'DISPATCHED', -40, 'Bay-A1', '2026-10-01 10:00:00'),
  (3, 'SKU-NV-90', 'DAMAGED', -5, 'Bay-A1', '2026-10-01 12:00:00'),
  (4, 'SKU-NV-90', 'DISPATCHED', -30, 'Bay-A1', '2026-10-01 15:00:00'),
  (5, 'SKU-GPU-40', 'RECEIVED', 50, 'Bay-B2', '2026-10-01 09:00:00'),
  (6, 'SKU-GPU-40', 'DISPATCHED', -55, 'Bay-B2', '2026-10-01 14:00:00'),
  (7, 'SKU-MECH-8', 'RECEIVED', 20, 'Bay-C3', '2026-10-01 09:30:00'),
  (8, 'SKU-MECH-8', 'TRANSFERRED', -10, 'Bay-C3', '2026-10-01 11:00:00'),
  (9, 'SKU-MECH-8', 'TRANSFERRED', 10, 'Bay-C4', '2026-10-01 11:05:00'),
  (10, 'SKU-OPT-12', 'RECEIVED', 15, 'Bay-D1', '2026-10-01 08:30:00');`;

  await prisma.riddle.create({
    data: {
      title: 'The Phantom Inventory',
      difficulty: 'Intermediate',
      story: 'A robotic fulfillment center is experiencing inventory drift where recorded items mysteriously show negative stock balances. As the supply chain systems auditor, track the net stock deficits, build a timeline running balance of stock movements, and generate category inbound vs. outbound reconciliation summaries.',
      setupScript: puzzle4Setup,
      groundTruthQuery: `SELECT i.sku, w.name, SUM(i.qty_change) as net_stock FROM inventory_events i JOIN warehouse_items w ON i.sku = w.sku GROUP BY i.sku, w.name HAVING SUM(i.qty_change) < 0;`,
      creatorId: creator.id,
      levels: {
        create: [
          {
            levelNumber: 1,
            title: 'Level 1: Detecting Negative Stock Deficits',
            instructions: 'Calculate the net stock quantity (SUM(qty_change)) for each SKU in the warehouse. Return sku, name, and net_stock for any SKU where net stock is strictly less than 0.',
            points: 150,
            groundTruthQuery: `SELECT i.sku, w.name, SUM(i.qty_change) as net_stock
FROM inventory_events i
JOIN warehouse_items w ON i.sku = w.sku
GROUP BY i.sku, w.name
HAVING SUM(i.qty_change) < 0;`
          },
          {
            levelNumber: 2,
            title: 'Level 2: Timeline Running Balance (Cumulative Window)',
            instructions: 'For \'SKU-NV-90\', compute the cumulative inventory running balance across every event using a window function. Return event_id, event_time, event_type, qty_change, and running_balance, ordered by event_time, event_id.',
            points: 200,
            groundTruthQuery: `SELECT 
  event_id, 
  event_time, 
  event_type, 
  qty_change,
  SUM(qty_change) OVER (ORDER BY event_time, event_id) as running_balance
FROM inventory_events
WHERE sku = 'SKU-NV-90'
ORDER BY event_time, event_id;`
          },
          {
            levelNumber: 3,
            title: 'Level 3: Category Flow Reconciliation (Conditional Aggregation)',
            instructions: 'For each product category, compute the total items received (event_type = \'RECEIVED\') as total_received, and the absolute sum of items dispatched (event_type = \'DISPATCHED\') as total_dispatched. Order results by category.',
            points: 250,
            groundTruthQuery: `SELECT 
  w.category,
  SUM(CASE WHEN i.event_type = 'RECEIVED' THEN i.qty_change ELSE 0 END) as total_received,
  SUM(CASE WHEN i.event_type = 'DISPATCHED' THEN ABS(i.qty_change) ELSE 0 END) as total_dispatched
FROM warehouse_items w
JOIN inventory_events i ON w.sku = i.sku
GROUP BY w.category
ORDER BY w.category;`
          }
        ]
      }
    }
  });

  console.log('Seed completed successfully with 6 diverse multi-level riddles!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
