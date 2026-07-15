/**
 * One-off maintenance script: promotes a user to OWNER and unblocks them.
 *
 * Usage:
 *   npm run make-owner -- your@email.com
 *
 * Safe to run any time — it only touches the one user matching the given email.
 */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];

  if (!email) {
    console.error("Usage: npm run make-owner -- <email>");
    process.exit(1);
  }

  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalized } });

  if (!user) {
    console.error(`No user found with email "${normalized}". Register that account first, then run this script again.`);
    process.exit(1);
  }

  const updated = await prisma.user.update({
    where: { email: normalized },
    data: { role: "OWNER", isBlocked: false },
  });

  console.log(`✅ ${updated.email} is now OWNER, unblocked, and has full access.`);
}

main()
  .catch((err) => {
    console.error("❌ Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
