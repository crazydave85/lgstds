const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database with specific compliance scenarios...");

  await prisma.detectionRule.deleteMany();
  await prisma.mitreTechnique.deleteMany();
  await prisma.mitreTactic.deleteMany();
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
  const sys1 = await prisma.system.create({ data: { name: 'Payment Gateway', expected_coverage_percent: 100, accepted_delay_seconds: 300 }});
  await prisma.systemExpectedPlatform.create({ data: { system_id: sys1.id, platform_id: splunk.id }});
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys1.id, ocsf_class_id: ocsfAuth.id }});
  for (let i = 1; i <= 20; i++) {
    const asset = await prisma.asset.create({ data: { hostname: `SYSA-HOST-${i}`, system_id: sys1.id }});
    // 100% coverage, 100% timely
    await prisma.telemetryStatus.create({ data: { asset_id: asset.id, ccds_id: winEventLog.id, platform_id: splunk.id, actual_log_count: 5000, timeliness_delay_seconds: 100 }});
  }

  // Scenario 2: Partially compliant with 1 tech (some missing coverage, but all reporting are timely)
  const sys2 = await prisma.system.create({ data: { name: 'Active Directory', expected_coverage_percent: 100, accepted_delay_seconds: 300 }});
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
  const sys3 = await prisma.system.create({ data: { name: 'Core Banking', expected_coverage_percent: 100, accepted_delay_seconds: 300 }});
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
  const sys4 = await prisma.system.create({ data: { name: 'Legacy CRM', expected_coverage_percent: 100, accepted_delay_seconds: 300 }});
  await prisma.systemExpectedPlatform.create({ data: { system_id: sys4.id, platform_id: splunk.id }});
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys4.id, ocsf_class_id: ocsfAuth.id }});
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys4.id, ocsf_class_id: ocsfProcess.id }}); // Added to trigger partial coverage
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys4.id, ocsf_class_id: ocsfNet.id }}); // Added to trigger partial coverage
  for (let i = 1; i <= 20; i++) {
    const asset = await prisma.asset.create({ data: { hostname: `SYSD-HOST-${i}`, system_id: sys4.id }});
    if (i <= 2) {
      // 10% coverage, highly delayed
      await prisma.telemetryStatus.create({ data: { asset_id: asset.id, ccds_id: winEventLog.id, platform_id: splunk.id, actual_log_count: 10, timeliness_delay_seconds: 90000 }});
    }
  }

  // Scenario 5: Web Gateway
  const sys5 = await prisma.system.create({ data: { name: 'Web Gateway', expected_coverage_percent: 80, accepted_delay_seconds: 300 }});
  await prisma.systemExpectedPlatform.create({ data: { system_id: sys5.id, platform_id: splunk.id }});
  await prisma.systemExpectedPlatform.create({ data: { system_id: sys5.id, platform_id: msXdr.id }});
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys5.id, ocsf_class_id: ocsfNet.id }});
  await prisma.systemOcsfAlignment.create({ data: { system_id: sys5.id, ocsf_class_id: ocsfProcess.id }});
  for (let i = 1; i <= 10; i++) {
    const asset = await prisma.asset.create({ data: { hostname: `WEB-GW-${i}`, system_id: sys5.id }});
    // Splunk: 8/10 devices reporting, all timely
    if (i <= 8) {
      await prisma.telemetryStatus.create({ data: { asset_id: asset.id, ccds_id: winEventLog.id, platform_id: splunk.id, actual_log_count: 5000, timeliness_delay_seconds: 100 }});
    }
    // MDE: 10/10 reporting, 3 not timely
    const mdeDelay = i <= 3 ? 90000 : 100; // 1, 2, 3 are delayed
    await prisma.telemetryStatus.create({ data: { asset_id: asset.id, ccds_id: winEventLog.id, platform_id: msXdr.id, actual_log_count: 5000, timeliness_delay_seconds: mdeDelay }});
  }

  // Generate snapshots logically based on the new math
  const systems = [
    { sys: sys1, plats: [{id: splunk.id, c: 50, t: 50}] },
    { sys: sys2, plats: [{id: splunk.id, c: 0, t: 50}] }, // c=0 means 50% coverage doesn't hit 100% threshold. t=50 because 0 delayed logs. total=50%.
    { sys: sys3, plats: [{id: splunk.id, c: 50, t: 50}, {id: msXdr.id, c: 0, t: 50}] }, // Net = (100 + 50) / 2 = 75%
    { sys: sys4, plats: [{id: splunk.id, c: 0, t: 0}] }, // Net = 0%
    { sys: sys5, plats: [{id: splunk.id, c: 50, t: 50}, {id: msXdr.id, c: 50, t: 0}] } // Net = (100 + 50) / 2 = 75%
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

  // MITRE & Detections Seed
  console.log("Seeding MITRE data...");
  const initAccess = await prisma.mitreTactic.create({ data: { tactic_id: 'TA0001', name: 'Initial Access' }});
  const execution = await prisma.mitreTactic.create({ data: { tactic_id: 'TA0002', name: 'Execution' }});
  
  const phish = await prisma.mitreTechnique.create({ data: { tactic_id: initAccess.id, technique_id: 'T1566', name: 'Phishing', associated_ocsf_class_id: ocsfNet.id }});
  const exploit = await prisma.mitreTechnique.create({ data: { tactic_id: initAccess.id, technique_id: 'T1190', name: 'Exploit Public-Facing Application', associated_ocsf_class_id: ocsfNet.id }});
  const cmd = await prisma.mitreTechnique.create({ data: { tactic_id: execution.id, technique_id: 'T1059', name: 'Command and Scripting Interpreter', associated_ocsf_class_id: ocsfProcess.id }});
  const wmi = await prisma.mitreTechnique.create({ data: { tactic_id: execution.id, technique_id: 'T1047', name: 'Windows Management Instrumentation', associated_ocsf_class_id: ocsfProcess.id }});

  // Create rules
  await prisma.detectionRule.create({ data: { name: 'Suspicious Email Attachment', description: 'Detects unusual file types (.exe, .scr, .vbs) originating from external sender emails and downloaded to disk.', technique_id: phish.id, platform_id: msXdr.id, ocsf_class_id: ocsfNet.id, system_id: sys5.id }});
  await prisma.detectionRule.create({ data: { name: 'Malicious Domain Request', description: 'Identifies DNS lookups or HTTP requests to known DGA (Domain Generation Algorithm) patterns or recent threat intel indicators.', technique_id: phish.id, platform_id: splunk.id, ocsf_class_id: ocsfNet.id, system_id: sys1.id }});
  await prisma.detectionRule.create({ data: { name: 'PowerShell Download Cradle', description: 'Flags instances of PowerShell using Net.WebClient or Invoke-WebRequest to pull payloads into memory from suspicious URLs.', technique_id: cmd.id, platform_id: msXdr.id, ocsf_class_id: ocsfProcess.id, system_id: sys5.id }});
  await prisma.detectionRule.create({ data: { name: 'WMI Lateral Movement', description: 'Monitors for WmiPrvSE.exe spawning unusual child processes, indicating potential remote WMI execution from another host.', technique_id: wmi.id, platform_id: splunk.id, ocsf_class_id: ocsfProcess.id, system_id: sys3.id }});
  await prisma.detectionRule.create({ data: { name: 'Cmd.exe spawned by Word', description: 'Detects Microsoft Word or Excel acting as the parent process for cmd.exe, a classic indicator of malicious macro execution.', technique_id: cmd.id, platform_id: splunk.id, ocsf_class_id: ocsfProcess.id, system_id: sys1.id }});
  await prisma.detectionRule.create({ data: { name: 'Suspicious WMI Execution', description: 'Identifies wmic.exe calling shadowcopy delete or querying sensitive system classes often used by ransomware.', technique_id: wmi.id, platform_id: msXdr.id, ocsf_class_id: ocsfProcess.id, system_id: sys2.id }});

  console.log("Seeding complete.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
