import os

SEED_JS_CONTENT = """const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database with specific compliance scenarios...");

  await prisma.platformComplianceSnapshot.deleteMany();
  await prisma.systemComplianceSnapshot.deleteMany();
  await prisma.systemExpectedPlatform.deleteMany();
  await prisma.systemOcsfAlignment.deleteMany();
  await prisma.oCSFEventClass.deleteMany();
  await prisma.telemetryStatus.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.system.deleteMany();
  await prisma.platform.deleteMany();
  await prisma.cyberCriticalDataSource.deleteMany();

  const adminPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({ where: { username: 'admin' }, update: {}, create: { username: 'admin', password_hash: adminPassword, role: 'ADMIN' }});
  
  const splunk = await prisma.platform.create({ data: { name: 'Splunk' }});
  const msXdr = await prisma.platform.create({ data: { name: 'Microsoft XDR' }});
  const winEventLog = await prisma.cyberCriticalDataSource.create({ data: { name: 'Windows Security Event Logs', description: 'Crucial windows logs.' }});

  const ocsfAuth = await prisma.oCSFEventClass.create({ data: { name: 'Authentication' }});
  const ocsfNet = await prisma.oCSFEventClass.create({ data: { name: 'Network Activity' }});
  const ocsfProcess = await prisma.oCSFEventClass.create({ data: { name: 'Process Activity' }});

  // Scenario 1: Fully compliant with 1 data logging technology
  const sys1 = await prisma.system.create({ data: { name: 'Sys A (Perfect Single Tech)', expected_coverage_percent: 100, accepted_delay_seconds: 300 }});
  await prisma.systemExpectedPlatform.create({ data: { system_id: sys1.id, platform_id: splunk.id }});
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys1.id, ocsf_class_id: ocsfAuth.id }});
  for (let i = 1; i <= 20; i++) {
    const asset = await prisma.asset.create({ data: { hostname: `SYSA-HOST-${i}`, system_id: sys1.id }});
    // 100% coverage, 100% timely
    await prisma.telemetryStatus.create({ data: { asset_id: asset.id, ccds_id: winEventLog.id, platform_id: splunk.id, actual_log_count: 5000, timeliness_delay_seconds: 100 }});
  }

  // Scenario 2: Partially compliant with 1 tech (some missing coverage, but all reporting are timely)
  const sys2 = await prisma.system.create({ data: { name: 'Sys B (Partial Coverage, Timely)', expected_coverage_percent: 100, accepted_delay_seconds: 300 }});
  await prisma.systemExpectedPlatform.create({ data: { system_id: sys2.id, platform_id: splunk.id }});
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys2.id, ocsf_class_id: ocsfNet.id }});
  for (let i = 1; i <= 20; i++) {
    const asset = await prisma.asset.create({ data: { hostname: `SYSB-HOST-${i}`, system_id: sys2.id }});
    if (i <= 10) {
      // 50% coverage, timely
      await prisma.telemetryStatus.create({ data: { asset_id: asset.id, ccds_id: winEventLog.id, platform_id: splunk.id, actual_log_count: 2000, timeliness_delay_seconds: 150 }});
    }
  }

  // Scenario 3: 2 Techs. Tech 1 (Splunk) is 100%. Tech 2 (XDR) is missing coverage, but all reporting are timely.
  const sys3 = await prisma.system.create({ data: { name: 'Sys C (Multi-Tech Mixed)', expected_coverage_percent: 100, accepted_delay_seconds: 300 }});
  await prisma.systemExpectedPlatform.create({ data: { system_id: sys3.id, platform_id: splunk.id }});
  await prisma.systemExpectedPlatform.create({ data: { system_id: sys3.id, platform_id: msXdr.id }});
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys3.id, ocsf_class_id: ocsfProcess.id }});
  for (let i = 1; i <= 20; i++) {
    const asset = await prisma.asset.create({ data: { hostname: `SYSC-HOST-${i}`, system_id: sys3.id }});
    // Tech 1: 100% compliant
    await prisma.telemetryStatus.create({ data: { asset_id: asset.id, ccds_id: winEventLog.id, platform_id: splunk.id, actual_log_count: 5000, timeliness_delay_seconds: 100 }});
    
    // Tech 2: 50% coverage, timely
    if (i <= 10) {
      await prisma.telemetryStatus.create({ data: { asset_id: asset.id, ccds_id: winEventLog.id, platform_id: msXdr.id, actual_log_count: 5000, timeliness_delay_seconds: 100 }});
    }
  }

  // Scenario 4: Non compliant, few devices logging, those logging are delayed
  const sys4 = await prisma.system.create({ data: { name: 'Sys D (Failing Coverage & Timeliness)', expected_coverage_percent: 100, accepted_delay_seconds: 300 }});
  await prisma.systemExpectedPlatform.create({ data: { system_id: sys4.id, platform_id: splunk.id }});
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys4.id, ocsf_class_id: ocsfAuth.id }});
  for (let i = 1; i <= 20; i++) {
    const asset = await prisma.asset.create({ data: { hostname: `SYSD-HOST-${i}`, system_id: sys4.id }});
    if (i <= 2) {
      // 10% coverage, highly delayed
      await prisma.telemetryStatus.create({ data: { asset_id: asset.id, ccds_id: winEventLog.id, platform_id: splunk.id, actual_log_count: 10, timeliness_delay_seconds: 90000 }});
    }
  }

  // Generate snapshots logically based on the new math
  const systems = [
    { sys: sys1, plats: [{id: splunk.id, c: 100, t: 100}] },
    { sys: sys2, plats: [{id: splunk.id, c: 0, t: 50}] }, // c=0 means 50% coverage doesn't hit 100% threshold. t=50 because 0 delayed logs. total=50%.
    { sys: sys3, plats: [{id: splunk.id, c: 50, t: 50}, {id: msXdr.id, c: 0, t: 50}] }, // Net = (100 + 50) / 2 = 75%
    { sys: sys4, plats: [{id: splunk.id, c: 0, t: 0}] } // Net = 0%
  ];

  const now = new Date();
  
  for (const item of systems) {
    for (let dayOffset = 30; dayOffset >= 0; dayOffset--) {
      const date = new Date(now);
      date.setDate(date.getDate() - dayOffset);
      date.setHours(0,0,0,0);

      let netScore = 0;
      let platScores = [];
      item.plats.forEach(p => {
         const pScore = p.c + p.t;
         platScores.push({id: p.id, score: pScore});
         netScore += pScore;
      });
      netScore = Math.round(netScore / item.plats.length);

      const snap = await prisma.systemComplianceSnapshot.create({
        data: {
          system_id: item.sys.id,
          date,
          is_compliant: netScore === 100,
          total_assets: 20,
          failing_coverage_count: 0,
          failing_timeliness_count: 0,
          compliance_score_percent: netScore
        }
      });

      for (const p of platScores) {
        await prisma.platformComplianceSnapshot.create({
          data: { system_snapshot_id: snap.id, platform_id: p.id, score_percent: p.score }
        });
      }
    }
  }

  console.log("Seeding complete.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
"""

with open('prisma/seed.js', 'w', encoding='utf-8') as f:
    f.write(SEED_JS_CONTENT)
print("seed.js updated.")
