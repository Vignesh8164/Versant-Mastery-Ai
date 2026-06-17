/**
 * Bulk content generator (fully offline, procedural).
 *
 * Usage:
 *   npm run content:generate                       # top up ALL types to default targets
 *   npm run content:generate -- --type repeat --count 5000
 *   npm run content:generate -- --type reading --count 10000 --difficulty advanced
 *
 * Items are de-duplicated by the generators; counts are capped at the number of
 * unique combinations available for fact-based types (short_answer, open_question).
 */
import { PrismaClient } from "@prisma/client";
import {
  generateOpenQuestions,
  generateReadingPassages,
  generateRepeatSentences,
  generateSentenceBuilds,
  generateShortAnswers,
  generateStoryPrompts,
} from "../src/lib/content/generators";
import type { Difficulty } from "../src/lib/constants";

const prisma = new PrismaClient();

const DEFAULT_TARGETS: Record<string, number> = {
  reading: 10000,
  repeat: 5000,
  short_answer: 5000,
  sentence_build: 5000,
  story: 3000,
  open_question: 2000,
};

function parseArgs() {
  const args = process.argv.slice(2);
  const out: { type?: string; count?: number; difficulty?: Difficulty } = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--type") out.type = args[++i];
    else if (args[i] === "--count") out.count = Number(args[++i]);
    else if (args[i] === "--difficulty") out.difficulty = args[++i] as Difficulty;
  }
  return out;
}

async function chunkedInsert(type: string, items: any[]): Promise<number> {
  const SIZE = 500;
  let inserted = 0;
  for (let i = 0; i < items.length; i += SIZE) {
    const chunk = items.slice(i, i + SIZE);
    let res;
    switch (type) {
      case "reading": res = await prisma.readingPassage.createMany({ data: chunk }); break;
      case "repeat": res = await prisma.repeatSentence.createMany({ data: chunk }); break;
      case "short_answer": res = await prisma.shortAnswerQuestion.createMany({ data: chunk }); break;
      case "sentence_build": res = await prisma.sentenceBuild.createMany({ data: chunk }); break;
      case "story": res = await prisma.storyPrompt.createMany({ data: chunk }); break;
      case "open_question": res = await prisma.openQuestion.createMany({ data: chunk }); break;
      default: return inserted;
    }
    inserted += res.count;
  }
  return inserted;
}

function generate(type: string, count: number, difficulty?: Difficulty): any[] {
  switch (type) {
    case "reading": return generateReadingPassages(count, difficulty);
    case "repeat": return generateRepeatSentences(count, difficulty);
    case "short_answer": return generateShortAnswers(count);
    case "sentence_build": return generateSentenceBuilds(count, difficulty);
    case "story": return generateStoryPrompts(count);
    case "open_question": return generateOpenQuestions(count);
    default: return [];
  }
}

async function run(type: string, count: number, difficulty?: Difficulty) {
  process.stdout.write(`  • ${type}: generating ${count}… `);
  const items = generate(type, count, difficulty);
  const inserted = await chunkedInsert(type, items);
  console.log(`inserted ${inserted}${inserted < count ? ` (unique cap reached)` : ""}`);
}

async function main() {
  const { type, count, difficulty } = parseArgs();
  console.log("\n📚 Versant content generator\n");

  if (type) {
    await run(type, count ?? DEFAULT_TARGETS[type] ?? 100, difficulty);
  } else {
    for (const [t, target] of Object.entries(DEFAULT_TARGETS)) {
      await run(t, target);
    }
  }
  console.log("\n✅ Done.\n");
}

main()
  .catch((e) => {
    console.error("❌ Generation failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
