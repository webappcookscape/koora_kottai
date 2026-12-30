const path = require('path');
const resolvePaths = [path.resolve(__dirname, '../server'), __dirname];

require(require.resolve('dotenv', { paths: resolvePaths })).config({
  path: path.resolve(__dirname, '../.env'),
});

const { PrismaClient } = require(require.resolve('@prisma/client', {
  paths: resolvePaths,
}));
const bcrypt = require(require.resolve('bcryptjs', {
  paths: resolvePaths,
}));

const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] || 'admin@koorakittai.com').trim().toLowerCase();
  const password = process.argv[3] || 'ChangeMe@2026';
  const name = process.argv[4] || 'Koorakottai Admin';
  const role = (process.argv[5] || 'ADMIN').toUpperCase();

  if (!['OWNER', 'ADMIN', 'STAFF'].includes(role)) {
    throw new Error(`Invalid role "${role}". Use OWNER, ADMIN, or STAFF.`);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.adminUser.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role,
      isActive: true,
    },
    create: {
      name,
      email,
      passwordHash,
      role,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  console.log('Admin user created/updated successfully:');
  console.log(admin);
}

main()
  .catch((err) => {
    console.error('Failed to create admin user:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
