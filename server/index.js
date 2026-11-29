require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { evaluateQuery } = require('./services/executeService');
const { ensurePostgresRunning } = require('./ensure-db');

const app = express();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey';

app.use(cors());
app.use(express.json());

// --- Helper Functions ---
function getRankInfo(xp) {
  if (xp >= 5000) return { title: 'Grandmaster', badge: '👑', tier: 'Grandmaster', minXp: 5000 };
  if (xp >= 3000) return { title: 'SQL Master', badge: '⚔️', tier: 'Master', minXp: 3000 };
  if (xp >= 1500) return { title: 'Query Expert', badge: '🛡️', tier: 'Expert', minXp: 1500 };
  if (xp >= 500) return { title: 'Adept Quester', badge: '⚡', tier: 'Adept', minXp: 500 };
  return { title: 'Novice', badge: '🌱', tier: 'Novice', minXp: 0 };
}

// --- Authentication Middleware ---
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Optional token extraction for public endpoints (to get user's rating or progress)
const optionalAuthToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return next();

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (!err && user) {
      req.user = user;
    }
    next();
  });
};

// --- Routes ---

// Auth: Login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await prisma.user.findUnique({ where: { username: username.trim() } });
  
  if (!user) return res.status(400).json({ error: 'Invalid username or password' });
  
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(400).json({ error: 'Invalid username or password' });
  
  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
  res.json({
    token,
    role: user.role,
    username: user.username,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    xp: user.xp,
    rank: getRankInfo(user.xp)
  });
});

// Auth: Register (Supports extended user details and photo)
app.post('/api/auth/register', async (req, res) => {
  const { username, password, fullName, email, bio, avatarUrl } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const cleanUsername = username.trim();
  const existing = await prisma.user.findUnique({ where: { username: cleanUsername } });
  if (existing) return res.status(400).json({ error: 'Username already exists' });
  
  const passwordHash = await bcrypt.hash(password, 10);
  
  const user = await prisma.user.create({
    data: {
      username: cleanUsername,
      password: passwordHash,
      fullName: fullName ? fullName.trim() : null,
      email: email ? email.trim() : null,
      bio: bio ? bio.trim() : null,
      avatarUrl: avatarUrl || null
    }
  });
  
  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
  res.json({
    token,
    role: user.role,
    username: user.username,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    xp: user.xp,
    rank: getRankInfo(user.xp)
  });
});

// Profile / Current User Info
app.get('/api/users/me', authenticateToken, async (req, res) => {
  const user = await prisma.user.findUnique({ 
    where: { id: req.user.id },
    select: { 
      id: true, 
      username: true, 
      fullName: true,
      email: true,
      bio: true,
      avatarUrl: true,
      role: true, 
      xp: true, 
      createdAt: true,
      attempts: {
        include: {
          riddle: {
            select: { id: true, title: true, difficulty: true }
          },
          level: {
            select: { id: true, levelNumber: true, title: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      },
      ratings: {
        select: { riddleId: true, value: true }
      }
    } 
  });

  if (!user) return res.status(404).json({ error: 'User not found' });

  // Calculate actual total points earned across all successful attempts
  const attemptsPoints = user.attempts
    .filter(a => a.isSuccess)
    .reduce((sum, a) => sum + (a.pointsAwarded || 0), 0);
  const effectiveXp = Math.max(user.xp, attemptsPoints);

  // Auto-sync in database if needed
  if (user.xp < effectiveXp) {
    prisma.user.update({
      where: { id: user.id },
      data: { xp: effectiveXp }
    }).catch(console.error);
  }

  res.json({
    ...user,
    xp: effectiveXp,
    rank: getRankInfo(effectiveXp)
  });
});

// Update Profile Details (including photo/avatar)
app.put('/api/users/me', authenticateToken, async (req, res) => {
  const { fullName, email, bio, avatarUrl } = req.body;
  try {
    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        fullName: fullName !== undefined ? fullName : undefined,
        email: email !== undefined ? email : undefined,
        bio: bio !== undefined ? bio : undefined,
        avatarUrl: avatarUrl !== undefined ? avatarUrl : undefined
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        bio: true,
        avatarUrl: true,
        role: true,
        xp: true
      }
    });
    res.json({
      ...updatedUser,
      rank: getRankInfo(updatedUser.xp)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Leaderboard: Top 25 users with ranking details
app.get('/api/users/leaderboard', async (req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      fullName: true,
      avatarUrl: true,
      xp: true,
      attempts: {
        where: { isSuccess: true },
        select: { id: true, levelId: true, riddleId: true, pointsAwarded: true }
      }
    }
  });

  const rankedUsers = users.map((u) => {
    const solvedRiddles = new Set(u.attempts.map(a => a.riddleId)).size;
    const solvedLevels = new Set(u.attempts.map(a => `${a.riddleId}-${a.levelId || 1}`)).size;
    const attemptsPoints = u.attempts.reduce((sum, a) => sum + (a.pointsAwarded || 0), 0);
    const effectiveXp = Math.max(u.xp, attemptsPoints);

    // Sync in DB if out of sync
    if (u.xp < effectiveXp) {
      prisma.user.update({
        where: { id: u.id },
        data: { xp: effectiveXp }
      }).catch(console.error);
    }

    return {
      id: u.id,
      username: u.username,
      fullName: u.fullName,
      avatarUrl: u.avatarUrl,
      xp: effectiveXp,
      rank: getRankInfo(effectiveXp),
      solvedRiddles,
      solvedLevels
    };
  });

  // Sort by effective XP descending and take top 25
  rankedUsers.sort((a, b) => b.xp - a.xp);
  const top25 = rankedUsers.slice(0, 25);
  top25.forEach((u, index) => {
    u.rankPosition = index + 1;
  });

  res.json(top25);
});

// Get all riddles with levels and rating info
app.get('/api/riddles', optionalAuthToken, async (req, res) => {
  const riddles = await prisma.riddle.findMany({
    select: { 
      id: true, 
      title: true, 
      difficulty: true, 
      story: true,
      createdAt: true,
      creator: {
        select: { id: true, username: true, fullName: true, avatarUrl: true }
      },
      levels: {
        select: { id: true, levelNumber: true, title: true, points: true },
        orderBy: { levelNumber: 'asc' }
      },
      ratings: {
        select: { value: true, userId: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const currentUserId = req.user?.id;

  const enrichedRiddles = riddles.map(r => {
    const count = r.ratings.length;
    const sum = r.ratings.reduce((acc, curr) => acc + curr.value, 0);
    const averageRating = count > 0 ? parseFloat((sum / count).toFixed(1)) : 0;
    const userRating = currentUserId ? r.ratings.find(rating => rating.userId === currentUserId)?.value || null : null;

    // Ensure at least 1 level in metadata representation
    const levels = r.levels.length > 0 ? r.levels : [{
      id: 0,
      levelNumber: 1,
      title: 'Level 1: The Challenge',
      points: 100
    }];

    return {
      id: r.id,
      title: r.title,
      difficulty: r.difficulty,
      story: r.story,
      creator: r.creator,
      levelCount: levels.length,
      levels,
      averageRating,
      ratingCount: count,
      myRating: userRating
    };
  });

  res.json(enrichedRiddles);
});

// Get a specific riddle with all levels and ratings
app.get('/api/riddles/:id', optionalAuthToken, async (req, res) => {
  const riddleId = parseInt(req.params.id);
  const riddle = await prisma.riddle.findUnique({
    where: { id: riddleId },
    include: {
      creator: {
        select: { id: true, username: true, fullName: true, avatarUrl: true }
      },
      levels: {
        orderBy: { levelNumber: 'asc' }
      },
      ratings: {
        select: { value: true, userId: true }
      }
    }
  });

  if (!riddle) return res.status(404).json({ error: 'Not found' });

  const currentUserId = req.user?.id;
  const count = riddle.ratings.length;
  const sum = riddle.ratings.reduce((acc, curr) => acc + curr.value, 0);
  const averageRating = count > 0 ? parseFloat((sum / count).toFixed(1)) : 0;
  const userRating = currentUserId ? riddle.ratings.find(rating => rating.userId === currentUserId)?.value || null : null;

  // Fallback level 1 if no levels are in database
  let levels = riddle.levels;
  if (!levels || levels.length === 0) {
    levels = [{
      id: 0,
      levelNumber: 1,
      title: 'Level 1: Primary Objective',
      instructions: riddle.story,
      setupScript: riddle.setupScript,
      groundTruthQuery: riddle.groundTruthQuery,
      points: 100
    }];
  }

  res.json({
    id: riddle.id,
    title: riddle.title,
    difficulty: riddle.difficulty,
    story: riddle.story,
    setupScript: riddle.setupScript,
    groundTruthQuery: riddle.groundTruthQuery,
    creator: riddle.creator,
    levels,
    averageRating,
    ratingCount: count,
    myRating: userRating
  });
});

// Rate a riddle
app.post('/api/riddles/:id/rate', authenticateToken, async (req, res) => {
  const riddleId = parseInt(req.params.id);
  const { rating } = req.body;

  const value = parseInt(rating);
  if (isNaN(value) || value < 1 || value > 5) {
    return res.status(400).json({ error: 'Rating must be an integer between 1 and 5' });
  }

  const riddle = await prisma.riddle.findUnique({ where: { id: riddleId } });
  if (!riddle) return res.status(404).json({ error: 'Riddle not found' });

  try {
    await prisma.rating.upsert({
      where: {
        userId_riddleId: {
          userId: req.user.id,
          riddleId: riddleId
        }
      },
      update: { value },
      create: {
        userId: req.user.id,
        riddleId: riddleId,
        value
      }
    });

    const allRatings = await prisma.rating.findMany({
      where: { riddleId: riddleId }
    });
    const count = allRatings.length;
    const sum = allRatings.reduce((acc, curr) => acc + curr.value, 0);
    const averageRating = count > 0 ? parseFloat((sum / count).toFixed(1)) : 0;

    res.json({ success: true, myRating: value, averageRating, ratingCount: count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Creator: Create a riddle with one or multiple levels
app.post('/api/riddles', authenticateToken, async (req, res) => {
  const { title, difficulty, story, setupScript, groundTruthQuery, levels } = req.body;
  try {
    // Process levels array
    let levelsData = [];
    if (Array.isArray(levels) && levels.length > 0) {
      levelsData = levels.map((lvl, idx) => ({
        levelNumber: lvl.levelNumber || idx + 1,
        title: lvl.title ? lvl.title.trim() : `Level ${idx + 1}`,
        instructions: lvl.instructions ? lvl.instructions.trim() : story,
        setupScript: lvl.setupScript && lvl.setupScript.trim() !== '' ? lvl.setupScript : null,
        groundTruthQuery: lvl.groundTruthQuery ? lvl.groundTruthQuery.trim() : (groundTruthQuery || ''),
        points: parseInt(lvl.points) || ((idx + 1) * 100)
      }));
    } else {
      // Default single level
      levelsData = [{
        levelNumber: 1,
        title: 'Level 1: The Quest',
        instructions: story,
        setupScript: null,
        groundTruthQuery: groundTruthQuery ? groundTruthQuery.trim() : '',
        points: 100
      }];
    }

    const defaultGroundTruth = groundTruthQuery || levelsData[0]?.groundTruthQuery || '';

    const riddle = await prisma.riddle.create({
      data: {
        title,
        difficulty: difficulty || 'Beginner',
        story,
        setupScript: setupScript || '',
        groundTruthQuery: defaultGroundTruth,
        creatorId: req.user.id,
        levels: {
          create: levelsData
        }
      },
      include: {
        levels: { orderBy: { levelNumber: 'asc' } }
      }
    });

    res.json(riddle);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Evaluate Query with Level Support & Ranking Points
app.post('/api/evaluate', authenticateToken, async (req, res) => {
  const { riddle_id, level_id, level_number, user_sql } = req.body;
  
  const riddle = await prisma.riddle.findUnique({ 
    where: { id: parseInt(riddle_id) },
    include: { levels: { orderBy: { levelNumber: 'asc' } } }
  });
  if (!riddle) return res.status(404).json({ error: 'Riddle not found' });
  
  // Find target level
  let targetLevel = null;
  if (level_id) {
    targetLevel = riddle.levels.find(l => l.id === parseInt(level_id));
  } else if (level_number) {
    targetLevel = riddle.levels.find(l => l.levelNumber === parseInt(level_number));
  }
  if (!targetLevel && riddle.levels.length > 0) {
    targetLevel = riddle.levels[0];
  }

  // Determine scripts to execute
  const effectiveSetupScript = (targetLevel && targetLevel.setupScript && targetLevel.setupScript.trim().length > 0)
    ? targetLevel.setupScript
    : riddle.setupScript;

  const effectiveGroundTruth = (targetLevel && targetLevel.groundTruthQuery && targetLevel.groundTruthQuery.trim().length > 0)
    ? targetLevel.groundTruthQuery
    : riddle.groundTruthQuery;

  const startTime = Date.now();
  let result;
  
  try {
    result = evaluateQuery(effectiveSetupScript, effectiveGroundTruth, user_sql);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  
  const executionTimeMs = Date.now() - startTime;

  // --- Dynamic Ranking & Points Calculation ---
  // Base points: Level number and configured points
  const basePoints = targetLevel
    ? (targetLevel.points || targetLevel.levelNumber * 100)
    : (riddle.difficulty === 'Advanced' ? 300 : riddle.difficulty === 'Intermediate' ? 200 : 100);

  // Difficulty Multiplier
  const diffMultiplier = riddle.difficulty === 'Advanced' ? 1.5 : (riddle.difficulty === 'Intermediate' ? 1.25 : 1.0);

  // Speed Bonus based on execution time
  let speedBonus = 10;
  if (executionTimeMs < 80) speedBonus = 100;
  else if (executionTimeMs < 180) speedBonus = 75;
  else if (executionTimeMs < 350) speedBonus = 50;
  else if (executionTimeMs < 750) speedBonus = 25;

  const totalPoints = Math.round(basePoints * diffMultiplier + speedBonus);

  // Log attempt
  const attempt = await prisma.attempt.create({
    data: {
      userId: req.user.id,
      riddleId: riddle.id,
      levelId: targetLevel ? targetLevel.id : null,
      userQuery: user_sql,
      isSuccess: result.success,
      executionTimeMs,
      pointsAwarded: result.success ? totalPoints : 0
    }
  });
  
  let isFirstSolve = false;
  let newTotalXp = 0;

  // Award XP if success: Every successful solve increments the user's total XP!
  if (result.success) {
    const previousSuccess = await prisma.attempt.findFirst({
      where: { 
        userId: req.user.id, 
        riddleId: riddle.id,
        ...(targetLevel ? { levelId: targetLevel.id } : {}),
        isSuccess: true,
        id: { not: attempt.id }
      }
    });
    
    isFirstSolve = !previousSuccess;

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: { xp: { increment: totalPoints } },
      select: { xp: true }
    });
    newTotalXp = updatedUser.xp;
  } else {
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { xp: true }
    });
    newTotalXp = currentUser ? currentUser.xp : 0;
  }
  
  res.json({
    ...result,
    pointsAwarded: result.success ? totalPoints : 0,
    basePoints,
    speedBonus: result.success ? speedBonus : 0,
    difficultyMultiplier: diffMultiplier,
    executionTimeMs,
    isFirstSolve,
    levelNumber: targetLevel ? targetLevel.levelNumber : 1,
    levelTitle: targetLevel ? targetLevel.title : 'Level 1',
    currentXp: newTotalXp,
    rank: getRankInfo(newTotalXp)
  });
});

const PORT = process.env.PORT || 3000;

async function startServer() {
  await ensurePostgresRunning();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
