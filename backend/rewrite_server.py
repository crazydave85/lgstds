import os

SERVER_JS_CONTENT = """const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey_replace_in_prod';
const MASTER_KEY = process.env.MASTER_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(MASTER_KEY.substring(0, 32)), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text) {
  const textParts = text.split(':');
  const iv = Buffer.from(textParts.shift(), 'hex');
  const encryptedText = Buffer.from(textParts.join(':'), 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(MASTER_KEY.substring(0, 32)), iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (token == null) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') return res.status(403).json({ error: "Admin access required" });
  next();
};

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await prisma.user.findUnique({ where: { username } });
  
  if (user && await bcrypt.compare(password, user.password_hash)) {
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET);
    res.json({ token, role: user.role, username: user.username });
  } else {
    res.status(401).json({ error: "Invalid credentials" });
  }
});

app.get('/api/dashboard/systems', authenticateToken, async (req, res) => {
  const systems = await prisma.system.findMany({
    include: {
      snapshots: {
        orderBy: { date: 'asc' },
        take: 30,
        include: { platform_snapshots: { include: { platform: true } } }
      },
      ocsf_alignments: { include: { ocsf_class: true } }
    }
  });

  let totalSystems = systems.length;
  let compliantSystems = 0;
  
  const systemData = systems.map(s => {
    const current = s.snapshots[s.snapshots.length - 1];
    
    if (current && current.compliance_score_percent === 100) {
      compliantSystems++;
    }
    
    return {
      id: s.id,
      name: s.name,
      ocsf_labels: s.ocsf_alignments.map(o => o.ocsf_class.name).join(', '),
      is_compliant: current ? current.compliance_score_percent === 100 : false,
      net_score: current ? current.compliance_score_percent : 0,
      current_snapshot: current,
      history: s.snapshots.map(sn => ({
        date: sn.date,
        score: sn.compliance_score_percent,
        is_compliant: sn.compliance_score_percent === 100
      }))
    };
  });

  res.json({
    totalSystems,
    compliantSystems,
    systemData
  });
});

app.get('/api/systems/:id/health', authenticateToken, async (req, res) => {
  const systemId = req.params.id;
  const system = await prisma.system.findUnique({
    where: { id: systemId },
    include: {
      snapshots: {
        orderBy: { date: 'asc' },
        take: 30,
        include: { platform_snapshots: { include: { platform: true } } }
      },
      assets: {
        include: { telemetry: { include: { ccds: true, platform: true } } }
      },
      expected_platforms: { include: { platform: true } }
    }
  });
  
  if (!system) return res.status(404).json({ error: "System not found" });

  const totalAssets = system.assets.length;
  const telemetry_streams = system.expected_platforms.map(ep => {
    const platformName = ep.platform.name;
    let reportingCount = 0;
    let delayedCount = 0;

    system.assets.forEach(a => {
      const t = a.telemetry.find(tel => tel.platform_id === ep.platform_id);
      if (t && t.actual_log_count > 0) {
        reportingCount++;
        if (t.timeliness_delay_seconds > system.accepted_delay_seconds) {
          delayedCount++;
        }
      }
    });

    const coveragePercent = totalAssets > 0 ? (reportingCount / totalAssets) * 100 : 0;
    const coverageScore = coveragePercent >= system.expected_coverage_percent ? 50 : 0;
    
    // Timeliness is assessed ONLY based on assets which are logging.
    const timelinessPercent = reportingCount > 0 ? ((reportingCount - delayedCount) / reportingCount) * 100 : 100;
    // Assuming 100% of reporting hosts must be timely to pass.
    const timelinessScore = timelinessPercent === 100 ? 50 : 0; 

    return {
      platform: platformName,
      total_hosts: totalAssets,
      reporting_hosts: reportingCount,
      delayed_hosts: delayedCount,
      coverage_percent: Math.round(coveragePercent * 10) / 10,
      timeliness_percent: Math.round(timelinessPercent * 10) / 10,
      coverage_score: coverageScore,
      timeliness_score: timelinessScore,
      total_score: coverageScore + timelinessScore
    };
  });

  const current = system.snapshots[system.snapshots.length - 1];
  res.json({
    id: system.id,
    name: system.name,
    accepted_delay_seconds: system.accepted_delay_seconds,
    expected_coverage_percent: system.expected_coverage_percent,
    current_health: current,
    telemetry_streams,
    history: system.snapshots.map(sn => ({
      date: sn.date.toISOString().split('T')[0],
      score: sn.compliance_score_percent,
      is_compliant: sn.compliance_score_percent === 100
    }))
  });
});

app.post('/api/cmdb/assets', authenticateToken, requireAdmin, async (req, res) => {
  const assets = req.body.assets; 
  
  if (!Array.isArray(assets)) return res.status(400).json({error: "Expected assets array"});

  for (const assetData of assets) {
    let sys = null;
    if (assetData.cmdb_system_id) {
        sys = await prisma.system.findUnique({ where: { cmdb_system_id: assetData.cmdb_system_id }});
    }
    
    if (!sys) {
      sys = await prisma.system.create({ 
        data: { 
          name: assetData.system_name || assetData.cmdb_system_id || `SYS-${Date.now()}`, 
          cmdb_system_id: assetData.cmdb_system_id 
        }
      });
    }

    if (assetData.expected_platforms) {
      for (const pName of assetData.expected_platforms) {
        const plat = await prisma.platform.upsert({ where: { name: pName }, create: { name: pName }, update: {} });
        await prisma.systemExpectedPlatform.upsert({
          where: { system_id_platform_id: { system_id: sys.id, platform_id: plat.id } },
          create: { system_id: sys.id, platform_id: plat.id },
          update: {}
        });
      }
    }

    if (assetData.ocsf_classes) {
      for (const cName of assetData.ocsf_classes) {
        const ocsf = await prisma.oCSFEventClass.upsert({ where: { name: cName }, create: { name: cName }, update: {} });
        await prisma.systemOcsfAlignment.upsert({
          where: { system_id_ocsf_class_id: { system_id: sys.id, ocsf_class_id: ocsf.id } },
          create: { system_id: sys.id, ocsf_class_id: ocsf.id },
          update: {}
        });
      }
    }

    const asset = await prisma.asset.findFirst({ where: { hostname: assetData.hostname, system_id: sys.id }});
    if (!asset) {
      await prisma.asset.create({ data: { hostname: assetData.hostname, system_id: sys.id }});
    }
  }

  res.json({ message: "Ingestion complete" });
});

app.get('/api/dashboard/ocsf', authenticateToken, async (req, res) => {
  const classes = await prisma.oCSFEventClass.findMany({
    include: {
      systems: {
        include: {
          system: {
            include: {
              snapshots: { orderBy: { date: 'desc' }, take: 1 }
            }
          }
        }
      }
    }
  });

  const result = classes.map(c => {
    let compliant = 0;
    let nonCompliant = 0;
    c.systems.forEach(sa => {
      const snap = sa.system.snapshots[0];
      if (snap && snap.compliance_score_percent === 100) compliant++;
      else nonCompliant++;
    });

    return {
      id: c.id,
      name: c.name,
      description: c.description,
      total_systems: c.systems.length,
      compliant_systems: compliant,
      non_compliant_systems: nonCompliant
    };
  });

  res.json(result);
});

// Admin, UI, CSV endpoints
app.get('/api/systems/:id/assets', authenticateToken, async (req, res) => {
  const systemId = req.params.id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const filter = req.query.filter; 

  const system = await prisma.system.findUnique({ 
    where: { id: systemId },
    include: { expected_platforms: true }
  });
  if (!system) return res.status(404).json({ error: "System not found" });

  let assets = await prisma.asset.findMany({
    where: { system_id: systemId },
    include: {
      telemetry: { include: { ccds: true, platform: true } }
    }
  });

  const expectedPlatformIds = system.expected_platforms.map(ep => ep.platform_id);

  const enhancedAssets = assets.map(a => {
    let isMissingCoverage = false;
    let isFailingTimeliness = false;

    if (a.telemetry.length === 0) {
      isMissingCoverage = true;
    } else {
      expectedPlatformIds.forEach(pId => {
        const t = a.telemetry.find(tel => tel.platform_id === pId);
        if (!t || t.actual_log_count === 0) isMissingCoverage = true;
        else if (t.timeliness_delay_seconds > system.accepted_delay_seconds) isFailingTimeliness = true;
      });
    }

    let status = 'COMPLIANT';
    if (isMissingCoverage) status = 'MISSING_COVERAGE';
    else if (isFailingTimeliness) status = 'TIMELINESS_FAIL';

    a.telemetry.forEach(t => {
      t.is_compliant = t.actual_log_count > 0 && t.timeliness_delay_seconds <= system.accepted_delay_seconds;
    });

    return { ...a, status };
  });

  let filtered = enhancedAssets;
  if (filter && filter !== 'ALL') {
    filtered = enhancedAssets.filter(a => a.status === filter);
  }

  const paginated = filtered.slice((page - 1) * limit, page * limit);

  res.json({
    total: filtered.length,
    page,
    limit,
    totalPages: Math.ceil(filtered.length / limit),
    assets: paginated
  });
});

app.get('/api/admin/systems', authenticateToken, requireAdmin, async (req, res) => {
  const systems = await prisma.system.findMany();
  res.json(systems);
});

app.put('/api/admin/systems/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { expected_coverage_percent, accepted_delay_seconds } = req.body;
  try {
    const sys = await prisma.system.update({
      where: { id: req.params.id },
      data: {
        expected_coverage_percent: parseFloat(expected_coverage_percent),
        accepted_delay_seconds: parseInt(accepted_delay_seconds)
      }
    });
    res.json(sys);
  } catch (err) {
    res.status(500).json({ error: "Failed to update system" });
  }
});

app.get('/api/admin/secrets', authenticateToken, requireAdmin, async (req, res) => {
  const secrets = await prisma.secret.findMany();
  res.json(secrets.map(s => ({ id: s.id, name: s.name }))); 
});

app.post('/api/admin/secrets', authenticateToken, requireAdmin, async (req, res) => {
  const { name, value } = req.body;
  const encrypted_value = encrypt(value);
  const secret = await prisma.secret.upsert({
    where: { name },
    update: { encrypted_value },
    create: { name, encrypted_value }
  });
  res.json({ id: secret.id, name: secret.name });
});

app.post('/api/admin/sync', authenticateToken, requireAdmin, async (req, res) => {
  res.json({ message: "Splunk sync triggered successfully. (Demo stub)" });
});

app.get('/api/export', authenticateToken, async (req, res) => {
  // export logic mostly stubbed as before
  res.header('Content-Type', 'text/csv');
  res.attachment('compliance_report.csv');
  return res.send("Hostname,System,Status\\nDemo,Demo,COMPLIANT\\n");
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
"""

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(SERVER_JS_CONTENT)
print("server.js updated.")
