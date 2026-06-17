/**
 * Database seed: creates demo accounts, the achievements catalog, and a healthy
 * volume of practice content (curated + procedurally generated, fully offline).
 *
 * Run with:  npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  generateOpenQuestions,
  generateReadingPassages,
  generateRepeatSentences,
  generateSentenceBuilds,
  generateShortAnswers,
  generateStoryPrompts,
} from "../src/lib/content/generators";
import { VOCABULARY } from "../src/lib/content/vocabulary-data";
import {
  ACHIEVEMENTS,
  CURATED_OPEN_QUESTIONS,
  CURATED_READING,
} from "../src/lib/content/seed-data";

const prisma = new PrismaClient();

// Volume seeded by default. The admin panel / content:generate script can add more.
const VOLUME = {
  repeat: 800,
  sentenceBuild: 400,
  reading: 200,
  story: 250,
};

async function seedUsers() {
  const adminPass = await bcrypt.hash("admin123", 10);
  const demoPass = await bcrypt.hash("demo1234", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@versant.local" },
    update: {},
    create: {
      email: "admin@versant.local",
      name: "Administrator",
      passwordHash: adminPass,
      role: "admin",
      targetScore: 80,
      nativeLanguage: "Tamil",
      stats: { create: {} },
      settings: { create: {} },
    },
  });

  const demo = await prisma.user.upsert({
    where: { email: "demo@versant.local" },
    update: {},
    create: {
      email: "demo@versant.local",
      name: "Demo Learner",
      passwordHash: demoPass,
      role: "user",
      targetScore: 70,
      nativeLanguage: "Hindi",
      stats: { create: {} },
      settings: { create: {} },
    },
  });

  console.log(`✓ Users: admin@versant.local / admin123  •  demo@versant.local / demo1234`);
  return { admin, demo };
}

async function seedAchievements() {
  for (const a of ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { code: a.code },
      update: {
        title: a.title,
        description: a.description,
        icon: a.icon,
        category: a.category,
        xpReward: a.xpReward,
        metric: a.metric,
        threshold: a.threshold,
      },
      create: a,
    });
  }
  console.log(`✓ Achievements: ${ACHIEVEMENTS.length}`);
}

async function seedVocabulary() {
  for (const w of VOCABULARY) {
    await prisma.vocabularyWord.upsert({
      where: { word: w.word },
      update: {},
      create: {
        word: w.word,
        meaning: w.meaning,
        partOfSpeech: w.partOfSpeech,
        synonymsJson: JSON.stringify(w.synonyms),
        antonymsJson: JSON.stringify(w.antonyms),
        exampleSentence: w.exampleSentence,
        difficulty: w.difficulty,
        category: w.category,
        source: "seed",
      },
    });
  }
  console.log(`✓ Vocabulary words: ${VOCABULARY.length}`);
}

async function seedContent() {
  // Reading: curated + generated
  const readingCount = await prisma.readingPassage.count();
  if (readingCount === 0) {
    for (const r of CURATED_READING) {
      await prisma.readingPassage.create({
        data: {
          title: r.title,
          text: r.text,
          difficulty: r.difficulty,
          category: r.category,
          wordCount: r.text.trim().split(/\s+/).length,
          source: "seed",
        },
      });
    }
    const gen = generateReadingPassages(VOLUME.reading);
    await prisma.readingPassage.createMany({ data: gen });
    console.log(`✓ Reading passages: ${CURATED_READING.length + gen.length}`);
  } else {
    console.log(`• Reading passages already present (${readingCount}); skipping.`);
  }

  // Repeat sentences
  if ((await prisma.repeatSentence.count()) === 0) {
    const gen = generateRepeatSentences(VOLUME.repeat);
    await prisma.repeatSentence.createMany({ data: gen });
    console.log(`✓ Repeat sentences: ${gen.length}`);
  } else {
    console.log(`• Repeat sentences already present; skipping.`);
  }

  // Short answers
  if ((await prisma.shortAnswerQuestion.count()) === 0) {
    const gen = generateShortAnswers(10_000); // returns all unique items available
    await prisma.shortAnswerQuestion.createMany({ data: gen });
    console.log(`✓ Short-answer questions: ${gen.length}`);
  } else {
    console.log(`• Short-answer questions already present; skipping.`);
  }

  // Sentence builds
  if ((await prisma.sentenceBuild.count()) === 0) {
    const gen = generateSentenceBuilds(VOLUME.sentenceBuild);
    await prisma.sentenceBuild.createMany({ data: gen });
    console.log(`✓ Sentence builds: ${gen.length}`);
  } else {
    console.log(`• Sentence builds already present; skipping.`);
  }

  // Story prompts
  if ((await prisma.storyPrompt.count()) === 0) {
    const gen = generateStoryPrompts(VOLUME.story);
    await prisma.storyPrompt.createMany({ data: gen });
    console.log(`✓ Story prompts: ${gen.length}`);
  } else {
    console.log(`• Story prompts already present; skipping.`);
  }

  // Open questions: curated + generated variations
  if ((await prisma.openQuestion.count()) === 0) {
    for (const q of CURATED_OPEN_QUESTIONS) {
      await prisma.openQuestion.create({
        data: {
          question: q.question,
          idealAnswer: q.idealAnswer,
          tipsJson: JSON.stringify(q.tips),
          category: q.category,
          difficulty: q.difficulty,
          source: "seed",
        },
      });
    }
    const gen = generateOpenQuestions(60);
    await prisma.openQuestion.createMany({ data: gen });
    console.log(`✓ Open questions: ${CURATED_OPEN_QUESTIONS.length + gen.length}`);
  } else {
    console.log(`• Open questions already present; skipping.`);
  }
}

async function main() {
  console.log("\n🌱 Seeding Versant Mastery AI database...\n");
  await seedUsers();
  await seedAchievements();
  await seedVocabulary();
  await seedContent();
  console.log("\n✅ Seed complete.\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
