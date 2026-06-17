/** Hand-curated high-quality base content + the achievements catalog. */
import { OPEN_QUESTION_TOPICS } from "./word-banks";

export const CURATED_READING: { title: string; text: string; difficulty: string; category: string }[] = [
  {
    title: "A Morning Routine",
    text: "Every morning, Maria wakes up at six o'clock. She drinks a glass of water and stretches for a few minutes. Then she prepares a simple breakfast and reads the news. By seven, she is ready to start her day with energy.",
    difficulty: "beginner",
    category: "daily life",
  },
  {
    title: "The Public Library",
    text: "The public library is a quiet place where people of all ages come to read and study. Members can borrow books for two weeks and renew them online. Many libraries also offer free internet access, language classes, and reading programs for children.",
    difficulty: "beginner",
    category: "community",
  },
  {
    title: "Working From Home",
    text: "Working from home has become common in many industries. It offers flexibility and saves time that would be spent commuting. However, it also requires discipline, because the line between work and personal life can easily blur. Successful remote workers set clear schedules and create a dedicated workspace.",
    difficulty: "intermediate",
    category: "work",
  },
  {
    title: "The Water Cycle",
    text: "The water cycle describes how water moves around our planet. Heat from the sun causes water to evaporate from oceans and lakes. The vapor rises, cools, and forms clouds. Eventually it falls back to the ground as rain or snow, and the cycle begins again.",
    difficulty: "intermediate",
    category: "science",
  },
  {
    title: "The Importance of Sleep",
    text: "Sleep is essential for both physical and mental health. While we rest, the body repairs tissues and the brain consolidates memories from the day. Adults generally need between seven and nine hours each night. Consistently poor sleep can weaken the immune system and reduce concentration.",
    difficulty: "intermediate",
    category: "health",
  },
  {
    title: "Renewable Energy",
    text: "Renewable energy comes from sources that naturally replenish, such as sunlight, wind, and flowing water. Unlike fossil fuels, these resources produce little or no greenhouse gas during operation. Although the initial cost of installation can be high, the long-term benefits for the environment and energy security are significant.",
    difficulty: "advanced",
    category: "environment",
  },
  {
    title: "The Origins of Coffee",
    text: "According to legend, coffee was discovered centuries ago by a goat herder who noticed his animals became unusually energetic after eating certain berries. Whether or not the story is true, coffee cultivation eventually spread across the globe. Today it is one of the most widely traded commodities, supporting millions of farmers worldwide.",
    difficulty: "advanced",
    category: "history",
  },
  {
    title: "Artificial Intelligence in Daily Life",
    text: "Artificial intelligence has quietly woven itself into the fabric of everyday life. From the recommendations that shape what we watch to the navigation systems that guide our journeys, algorithms increasingly mediate our decisions. As these technologies grow more capable, society faces important questions about transparency, fairness, and the appropriate boundaries of automation.",
    difficulty: "native",
    category: "technology",
  },
  {
    title: "The Art of Conversation",
    text: "Good conversation is a skill that rewards practice and attention. Skilled speakers listen as carefully as they talk, asking thoughtful questions and responding to what they actually hear rather than waiting for their turn. They balance speaking and listening, adjust their tone to the situation, and are not afraid of brief, comfortable silences.",
    difficulty: "advanced",
    category: "communication",
  },
  {
    title: "Urban Green Spaces",
    text: "Parks and gardens play a vital role in the health of modern cities. They filter air, lower temperatures during heat waves, and provide habitats for birds and insects. Just as importantly, they offer residents a place to relax, exercise, and gather. Urban planners increasingly recognize that access to green space is not a luxury but a necessity.",
    difficulty: "advanced",
    category: "environment",
  },
];

export const CURATED_OPEN_QUESTIONS = OPEN_QUESTION_TOPICS.map((t) => ({
  question: t.prompt,
  idealAnswer: buildCuratedIdeal(t.topic),
  tips: [
    "Start with a clear topic sentence that directly answers the question.",
    "Support your point with two or three concrete details or examples.",
    "Use linking words such as because, for example, however, and overall.",
    "Speak for the full time and end with a short concluding sentence.",
  ],
  category: "personal",
  difficulty: "intermediate",
}));

function buildCuratedIdeal(topic: string): string {
  return (
    `I'd be happy to talk about ${topic}. ` +
    `The main thing I would highlight is that it has had a real impact on me. ` +
    `For instance, I can point to specific moments and details that make it stand out, and I can explain why they matter. ` +
    `There are also one or two challenges or contrasts worth mentioning, which add depth to the picture. ` +
    `In short, ${topic} is something I find genuinely meaningful, and these examples explain why.`
  );
}

export interface SeedAchievement {
  code: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  xpReward: number;
  metric: string;
  threshold: number;
}

export const ACHIEVEMENTS: SeedAchievement[] = [
  { code: "first_steps", title: "First Steps", description: "Complete your first practice session.", icon: "Footprints", category: "practice", xpReward: 25, metric: "totalSessions", threshold: 1 },
  { code: "getting_started", title: "Getting Started", description: "Complete 10 practice sessions.", icon: "Rocket", category: "practice", xpReward: 50, metric: "totalSessions", threshold: 10 },
  { code: "dedicated", title: "Dedicated Learner", description: "Complete 50 practice sessions.", icon: "Medal", category: "practice", xpReward: 150, metric: "totalSessions", threshold: 50 },
  { code: "centurion", title: "Centurion", description: "Complete 100 practice sessions.", icon: "Award", category: "practice", xpReward: 300, metric: "totalSessions", threshold: 100 },
  { code: "streak_3", title: "On a Roll", description: "Maintain a 3-day practice streak.", icon: "Flame", category: "streak", xpReward: 50, metric: "currentStreak", threshold: 3 },
  { code: "streak_7", title: "Week Warrior", description: "Maintain a 7-day practice streak.", icon: "Flame", category: "streak", xpReward: 120, metric: "currentStreak", threshold: 7 },
  { code: "streak_30", title: "Unstoppable", description: "Maintain a 30-day practice streak.", icon: "Flame", category: "streak", xpReward: 500, metric: "currentStreak", threshold: 30 },
  { code: "fluent_70", title: "Smooth Talker", description: "Reach an average fluency score of 70.", icon: "Waves", category: "mastery", xpReward: 150, metric: "avgFluency", threshold: 70 },
  { code: "pronounce_70", title: "Clear & Crisp", description: "Reach an average pronunciation score of 70.", icon: "Mic", category: "mastery", xpReward: 150, metric: "avgPronunciation", threshold: 70 },
  { code: "vocab_50", title: "Wordsmith", description: "Master 50 vocabulary words.", icon: "BookMarked", category: "mastery", xpReward: 200, metric: "vocabMastered", threshold: 50 },
  { code: "mock_first", title: "Test Taker", description: "Complete your first full mock test.", icon: "ClipboardCheck", category: "mock", xpReward: 100, metric: "mockCompleted", threshold: 1 },
  { code: "mock_80", title: "Top Performer", description: "Score 80+ on a full mock test.", icon: "Trophy", category: "mock", xpReward: 400, metric: "mockBestScore", threshold: 80 },
  { code: "level_5", title: "Rising Star", description: "Reach level 5.", icon: "Star", category: "practice", xpReward: 100, metric: "level", threshold: 5 },
  { code: "level_10", title: "Veteran Speaker", description: "Reach level 10.", icon: "Crown", category: "practice", xpReward: 250, metric: "level", threshold: 10 },
];
