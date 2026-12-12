import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const ACHIEVEMENTS = [
  {
    code: "FIRST_BLOOD",
    name: "First Blood",
    description: "Complete your first verified 1v1 Push-Up Duel.",
    icon: "swords",
    threshold: 1,
    category: "MATCHES",
  },
  {
    code: "FIRST_VICTORY",
    name: "Victor",
    description: "Win your first 1v1 duel.",
    icon: "trophy",
    threshold: 1,
    category: "WINS",
  },
  {
    code: "CENTURY_CLUB",
    name: "Century Club",
    description: "Reach 100 total verified push-ups.",
    icon: "flame",
    threshold: 100,
    category: "REPS",
  },
  {
    code: "IRON_ENGINE",
    name: "Iron Engine",
    description: "Reach 500 total verified push-ups.",
    icon: "zap",
    threshold: 500,
    category: "REPS",
  },
  {
    code: "STREAK_3",
    name: "Unstoppable",
    description: "Achieve a 3-match win streak.",
    icon: "award",
    threshold: 3,
    category: "STREAK",
  },
  {
    code: "SPEED_DEMON_40",
    name: "40-Rep Blitz",
    description: "Complete 40+ verified push-ups in a single match.",
    icon: "gauge",
    threshold: 40,
    category: "SINGLE_MATCH",
  },
  {
    code: "VETERAN_10",
    name: "Arena Veteran",
    description: "Complete 10 verified duels.",
    icon: "shield",
    threshold: 10,
    category: "MATCHES",
  },
];

async function main() {
  for (const achievement of ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { code: achievement.code },
      update: achievement,
      create: achievement,
    });
  }
  console.log(`Seeded ${ACHIEVEMENTS.length} achievements.`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
