// prisma/seed.js
// Fills the database with REALISTIC DEMONSTRATION data.
// This is SAMPLE data for testing only — not a real company.
// Run with:  npm run seed   (or:  npx prisma db seed)

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

// ⚠️ DEMO PASSWORDS ONLY — change these before any real deployment.
const DEMO_PASSWORDS = {
  admin: 'Admin@123456',
  hr: 'Hr@123456',
  employee: 'Emp@123456',
};

const departmentsSeed = [
  { name: 'Engineering', description: 'Software development and platform engineering' },
  { name: 'Human Resources', description: 'People, hiring and company culture' },
  { name: 'Sales', description: 'Revenue generation and customer acquisition' },
  { name: 'Marketing', description: 'Brand, content and growth' },
  { name: 'Finance', description: 'Accounting and financial planning' },
  { name: 'Operations', description: 'Day-to-day business operations' },
];

// Demo employees. `department` must match a name above.
const employeesSeed = [
  { firstName: 'Aarav', lastName: 'Sharma', email: 'aarav.sharma@novynth.labs', phone: '+91 90000 10001', department: 'Engineering', jobTitle: 'Senior Software Engineer', employmentType: 'FULL_TIME', joiningDate: '2022-03-15', employmentStatus: 'ACTIVE', workLocation: 'HYBRID' },
  { firstName: 'Diya', lastName: 'Patel', email: 'diya.patel@novynth.labs', phone: '+91 90000 10002', department: 'Engineering', jobTitle: 'Software Engineer', employmentType: 'FULL_TIME', joiningDate: '2023-01-10', employmentStatus: 'ACTIVE', workLocation: 'ON_SITE' },
  { firstName: 'Rohan', lastName: 'Mehta', email: 'rohan.mehta@novynth.labs', phone: '+91 90000 10003', department: 'Human Resources', jobTitle: 'HR Specialist', employmentType: 'FULL_TIME', joiningDate: '2021-11-05', employmentStatus: 'ACTIVE', workLocation: 'ON_SITE' },
  { firstName: 'Sneha', lastName: 'Iyer', email: 'sneha.iyer@novynth.labs', phone: '+91 90000 10004', department: 'Sales', jobTitle: 'Sales Executive', employmentType: 'FULL_TIME', joiningDate: '2022-07-22', employmentStatus: 'ACTIVE', workLocation: 'REMOTE' },
  { firstName: 'Karan', lastName: 'Singh', email: 'karan.singh@novynth.labs', phone: '+91 90000 10005', department: 'Sales', jobTitle: 'Sales Manager', employmentType: 'FULL_TIME', joiningDate: '2020-05-18', employmentStatus: 'ACTIVE', workLocation: 'HYBRID' },
  { firstName: 'Anita', lastName: 'Nair', email: 'anita.nair@novynth.labs', phone: '+91 90000 10006', department: 'Marketing', jobTitle: 'Content Strategist', employmentType: 'PART_TIME', joiningDate: '2023-03-01', employmentStatus: 'ACTIVE', workLocation: 'REMOTE' },
  { firstName: 'Vikram', lastName: 'Reddy', email: 'vikram.reddy@novynth.labs', phone: '+91 90000 10007', department: 'Finance', jobTitle: 'Financial Analyst', employmentType: 'FULL_TIME', joiningDate: '2021-09-12', employmentStatus: 'ACTIVE', workLocation: 'ON_SITE' },
  { firstName: 'Priya', lastName: 'Gupta', email: 'priya.gupta@novynth.labs', phone: '+91 90000 10008', department: 'Operations', jobTitle: 'Operations Lead', employmentType: 'FULL_TIME', joiningDate: '2019-12-02', employmentStatus: 'ACTIVE', workLocation: 'HYBRID' },
  { firstName: 'Arjun', lastName: 'Das', email: 'arjun.das@novynth.labs', phone: '+91 90000 10009', department: 'Engineering', jobTitle: 'DevOps Engineer', employmentType: 'CONTRACT', joiningDate: '2024-02-19', employmentStatus: 'ACTIVE', workLocation: 'REMOTE' },
  { firstName: 'Meera', lastName: 'Joshi', email: 'meera.joshi@novynth.labs', phone: '+91 90000 10010', department: 'Marketing', jobTitle: 'Marketing Manager', employmentType: 'FULL_TIME', joiningDate: '2022-08-30', employmentStatus: 'ACTIVE', workLocation: 'HYBRID' },
  { firstName: 'Kiran', lastName: 'Kumar', email: 'kiran.kumar@novynth.labs', phone: '+91 90000 10011', department: 'Engineering', jobTitle: 'Junior Developer', employmentType: 'INTERN', joiningDate: '2025-06-15', employmentStatus: 'PROBATION', workLocation: 'ON_SITE' },
  { firstName: 'Neha', lastName: 'Verma', email: 'neha.verma@novynth.labs', phone: '+91 90000 10012', department: 'Human Resources', jobTitle: 'Recruiter', employmentType: 'FULL_TIME', joiningDate: '2023-04-25', employmentStatus: 'ACTIVE', workLocation: 'ON_SITE' },
  { firstName: 'Sahil', lastName: 'Khan', email: 'sahil.khan@novynth.labs', phone: '+91 90000 10013', department: 'Operations', jobTitle: 'Logistics Coordinator', employmentType: 'FULL_TIME', joiningDate: '2021-02-14', employmentStatus: 'ON_LEAVE', workLocation: 'ON_SITE' },
  { firstName: 'Tara', lastName: 'Bose', email: 'tara.bose@novynth.labs', phone: '+91 90000 10014', department: 'Finance', jobTitle: 'Accountant', employmentType: 'PART_TIME', joiningDate: '2022-10-03', employmentStatus: 'ACTIVE', workLocation: 'REMOTE' },
];

async function main() {
  // 1. Clear old data (in dependency order) so the seed can re-run safely.
  console.log('🧹 Clearing existing data...');
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.user.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.department.deleteMany();

  // 2. Departments
  console.log('🏢 Creating departments...');
  const deptMap = {};
  for (const d of departmentsSeed) {
    const created = await prisma.department.create({ data: d });
    deptMap[d.name] = created.id;
  }

  // 3. Employees
  console.log('👥 Creating employees...');
  const employeeRecords = [];
  for (let i = 0; i < employeesSeed.length; i++) {
    const e = employeesSeed[i];
    const created = await prisma.employee.create({
      data: {
        employeeId: `EMP${String(i + 1).padStart(4, '0')}`,
        firstName: e.firstName,
        lastName: e.lastName,
        email: e.email,
        phone: e.phone,
        departmentId: deptMap[e.department],
        jobTitle: e.jobTitle,
        employmentType: e.employmentType,
        joiningDate: new Date(e.joiningDate),
        employmentStatus: e.employmentStatus,
        workLocation: e.workLocation,
        profileImage: null,
      },
    });
    employeeRecords.push(created);
  }

  // 4. Users (login accounts)
  console.log('🔐 Creating users...');
  const adminHash = await bcrypt.hash(DEMO_PASSWORDS.admin, 10);
  const hrHash = await bcrypt.hash(DEMO_PASSWORDS.hr, 10);
  const empHash = await bcrypt.hash(DEMO_PASSWORDS.employee, 10);

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@novynth.labs',
      firstName: 'Super',
      lastName: 'Admin',
      passwordHash: adminHash,
      role: 'SUPER_ADMIN',
      employeeId: employeeRecords[0].id,
    },
  });

  const hrEmployee = employeeRecords.find((e) => e.departmentId === deptMap['Human Resources']);
  const hrUser = await prisma.user.create({
    data: {
      email: 'hr@novynth.labs',
      firstName: 'HR',
      lastName: 'Manager',
      passwordHash: hrHash,
      role: 'HR_ADMIN',
      employeeId: hrEmployee ? hrEmployee.id : null,
    },
  });

  const employeeUsers = [];
    // Pick 3 employees who don't already have a login (skip the admin and HR ones)
  const linkedIds = new Set([employeeRecords[0].id, hrEmployee ? hrEmployee.id : -1]);
  const freeEmployees = employeeRecords.filter((e) => !linkedIds.has(e.id)).slice(0, 3);
  for (const emp of freeEmployees) {
    const u = await prisma.user.create({
      data: {
        email: emp.email,
        firstName: emp.firstName,
        lastName: emp.lastName,
        passwordHash: empHash,
        role: 'EMPLOYEE',
        employeeId: emp.id,
      },
    });
    employeeUsers.push(u);
  }

  // 5. Attendance for the last 30 days
  console.log('🗓️ Creating attendance (last 30 days)...');
  const today = new Date();
  for (const emp of employeeRecords) {
    for (let d = 0; d < 30; d++) {
      const day = new Date(today);
      day.setDate(today.getDate() - d);
      const dow = day.getDay(); // 0 = Sunday, 6 = Saturday
      let status = 'PRESENT';
      if (dow === 0 || dow === 6) status = 'ABSENT';
      else if ((emp.id + d) % 7 === 0) status = 'LATE';
      else if ((emp.id + d) % 11 === 0) status = 'HALF_DAY';
      await prisma.attendance.create({
        data: {
          employeeId: emp.id,
          date: new Date(day.getFullYear(), day.getMonth(), day.getDate()),
          status,
        },
      });
    }
  }

  // 6. Leave requests
  console.log('🌴 Creating leave requests...');
  await prisma.leaveRequest.create({
    data: {
      employeeId: employeeRecords[1].id,
      leaveType: 'SICK',
      startDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2),
      endDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1),
      reason: 'Fever and cold',
      status: 'PENDING',
    },
  });
  await prisma.leaveRequest.create({
    data: {
      employeeId: employeeRecords[2].id,
      leaveType: 'ANNUAL',
      startDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5),
      endDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 9),
      reason: 'Family vacation',
      status: 'APPROVED',
      approvedById: hrUser.id,
    },
  });

  // 7. Notifications
  console.log('🔔 Creating notifications...');
  const userIds = [adminUser.id, hrUser.id, ...employeeUsers.map((u) => u.id)];
  for (const uid of userIds) {
    await prisma.notification.create({
      data: {
        userId: uid,
        title: 'Welcome to NOVYNTH PEOPLE',
        message: 'Your workspace is ready. Explore the dashboard to get started.',
        type: 'INFO',
        isRead: false,
      },
    });
  }

  // 8. Audit log
  console.log('📝 Creating audit logs...');
  await prisma.auditLog.create({
    data: {
      userId: adminUser.id,
      action: 'SEED',
      entity: 'System',
      description: 'Demonstration data seeded',
      ipAddress: '127.0.0.1',
    },
  });

  console.log('\n✅ Seed complete!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('DEMO LOGIN CREDENTIALS  (change these for production)');
  console.log('  SUPER_ADMIN : admin@novynth.labs / ' + DEMO_PASSWORDS.admin);
  console.log('  HR_ADMIN    : hr@novynth.labs   / ' + DEMO_PASSWORDS.hr);
  console.log('  EMPLOYEE    : ' + employeeUsers.map((u) => u.email).join(', '));
  console.log('                password for all employees: ' + DEMO_PASSWORDS.employee);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
