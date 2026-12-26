// prisma/add-people.js
// Adds real people as employees AND gives each one a login account.
// Safe to run more than once: people who already exist are updated, not duplicated.
// Run with:  node prisma/add-people.js   (from the backend folder)

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

// ⚠️ Change this before running if you want a different starting password.
// Every person below gets this password on first login.
const INITIAL_PASSWORD = 'Novynth@2026';

// role: 'HR_ADMIN' = admin access (employees, attendance, leave)
//       'SUPER_ADMIN' = admin access + audit log
//       'EMPLOYEE' = own attendance and leave only
const people = [
  {
    firstName: 'Tejas',
    lastName: 'Padaki',
    email: 'tejas.padaki@novynth.labs',
    phone: '+91 00000 00001', // placeholder, edit later in the Employees page
    department: 'Executive',
    jobTitle: 'CTO',
    role: 'HR_ADMIN',
  },
  {
    firstName: 'Tejas',
    lastName: 'Terse',
    email: 'tejas.terse@novynth.labs',
    phone: '+91 00000 00002', // placeholder
    department: 'Executive',
    jobTitle: 'CEO',
    role: 'SUPER_ADMIN', // Super Admin: admin access plus the Audit Log
  },
  {
    firstName: 'Owais',
    lastName: 'Bagban',
    email: 'owais.bagban@novynth.labs',
    phone: '+91 00000 00003', // placeholder
    department: 'Engineering',
    jobTitle: 'Employee',
    role: 'EMPLOYEE',
  },
];

async function getOrCreateDepartment(name) {
  const found = await prisma.department.findFirst({ where: { name } });
  if (found) return found;
  return prisma.department.create({
    data: { name, description: `${name} team` },
  });
}

async function main() {
  const passwordHash = await bcrypt.hash(INITIAL_PASSWORD, 10);
  const results = [];

  for (const p of people) {
    const email = p.email.toLowerCase();

    // 1. Employee record (the profile shown in the Employees page)
    let employee = await prisma.employee.findUnique({ where: { email } });
    if (!employee) {
      const count = await prisma.employee.count();
      const dept = await getOrCreateDepartment(p.department);
      employee = await prisma.employee.create({
        data: {
          employeeId: `EMP${String(count + 1).padStart(4, '0')}`,
          firstName: p.firstName,
          lastName: p.lastName,
          email,
          phone: p.phone,
          departmentId: dept.id,
          jobTitle: p.jobTitle,
          employmentType: 'FULL_TIME',
          joiningDate: new Date(),
          employmentStatus: 'ACTIVE',
          workLocation: 'ON_SITE',
        },
      });
    }

    // 2. Login account, linked to the employee record
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        firstName: p.firstName,
        lastName: p.lastName,
        role: p.role,
        passwordHash,
        employeeId: employee.id,
      },
      create: {
        email,
        firstName: p.firstName,
        lastName: p.lastName,
        role: p.role,
        passwordHash,
        employeeId: employee.id,
      },
    });

    results.push({ name: `${p.firstName} ${p.lastName}`, email, role: user.role, employeeId: employee.employeeId });
  }

  console.log('\n✅ Done. These people can now log in:\n');
  for (const r of results) {
    console.log(`  ${r.name.padEnd(16)} ${r.email.padEnd(30)} ${r.role.padEnd(12)} ${r.employeeId}`);
  }
  console.log(`\n  Password for all of them: ${INITIAL_PASSWORD}\n`);
}

main()
  .catch((err) => {
    console.error('❌ Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
