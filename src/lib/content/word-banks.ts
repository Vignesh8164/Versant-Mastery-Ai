/**
 * Word banks for procedural content generation. These let the app synthesize
 * thousands of grammatically-valid Versant-style items fully offline, with no
 * LLM required. Ollama (when available) is used to add variety on top of these.
 */

export const SUBJECTS = [
  "the manager", "my brother", "the teacher", "our neighbor", "the student",
  "the doctor", "her friend", "the engineer", "the customer", "the visitor",
  "the children", "the company", "the committee", "the driver", "the artist",
  "my colleague", "the scientist", "the chef", "the nurse", "the pilot",
];

export const VERBS_PAST = [
  "finished", "explained", "reviewed", "completed", "discussed", "prepared",
  "delivered", "examined", "organized", "described", "presented", "arranged",
  "repaired", "designed", "measured", "recorded", "improved", "purchased",
  "received", "considered",
];

export const OBJECTS = [
  "the report", "the project", "the meeting", "the schedule", "the proposal",
  "the document", "the experiment", "the package", "the assignment", "the budget",
  "the presentation", "the agreement", "the equipment", "the application", "the survey",
  "the lecture", "the recipe", "the painting", "the machine", "the contract",
];

export const TIME_PHRASES = [
  "this morning", "last week", "yesterday afternoon", "before lunch",
  "on Tuesday", "after the meeting", "early today", "over the weekend",
  "two days ago", "later that evening", "during the holidays", "at noon",
];

export const PLACES = [
  "in the office", "at the station", "near the library", "in the kitchen",
  "at the airport", "in the laboratory", "by the river", "at the market",
  "in the classroom", "at the hospital", "in the garden", "at the factory",
];

export const ADJECTIVES = [
  "careful", "detailed", "important", "difficult", "interesting", "useful",
  "quiet", "modern", "expensive", "reliable", "creative", "efficient",
  "friendly", "complicated", "valuable", "comfortable", "popular", "successful",
];

export const NOUNS = [
  "plan", "idea", "result", "question", "answer", "design", "method", "system",
  "team", "service", "product", "decision", "problem", "solution", "process",
  "journey", "garden", "lecture", "festival", "experiment",
];

// Factual short-answer building blocks (question template -> deterministic answer).
export const COLOR_FACTS: { thing: string; color: string }[] = [
  { thing: "the sky on a clear day", color: "blue" },
  { thing: "fresh grass", color: "green" },
  { thing: "a ripe banana", color: "yellow" },
  { thing: "snow", color: "white" },
  { thing: "coal", color: "black" },
  { thing: "a ripe tomato", color: "red" },
  { thing: "an orange", color: "orange" },
  { thing: "the sun", color: "yellow" },
  { thing: "a clear ocean", color: "blue" },
  { thing: "milk", color: "white" },
];

export const COUNT_FACTS: { question: string; answer: string }[] = [
  { question: "How many days are in a week?", answer: "seven" },
  { question: "How many months are in a year?", answer: "twelve" },
  { question: "How many hours are in a day?", answer: "twenty-four" },
  { question: "How many minutes are in an hour?", answer: "sixty" },
  { question: "How many seconds are in a minute?", answer: "sixty" },
  { question: "How many legs does a spider have?", answer: "eight" },
  { question: "How many legs does a dog have?", answer: "four" },
  { question: "How many wheels does a car usually have?", answer: "four" },
  { question: "How many letters are in the English alphabet?", answer: "twenty-six" },
  { question: "How many sides does a triangle have?", answer: "three" },
  { question: "How many sides does a square have?", answer: "four" },
  { question: "How many colors are in a rainbow?", answer: "seven" },
];

export const SIMPLE_FACTS: { question: string; answers: string[] }[] = [
  { question: "What do people wear on their feet?", answers: ["shoes", "socks", "sandals", "boots"] },
  { question: "What do you use to write on paper?", answers: ["a pen", "a pencil", "pen", "pencil"] },
  { question: "Where do fish live?", answers: ["in water", "in the sea", "in the ocean", "in rivers", "water"] },
  { question: "What do bees make?", answers: ["honey"] },
  { question: "What do cows give us to drink?", answers: ["milk"] },
  { question: "What season comes after winter?", answers: ["spring"] },
  { question: "What do you use to see in the dark?", answers: ["a light", "a torch", "a flashlight", "a lamp"] },
  { question: "What do we breathe?", answers: ["air", "oxygen"] },
  { question: "Where does the sun rise?", answers: ["in the east", "the east", "east"] },
  { question: "What do you call frozen water?", answers: ["ice"] },
  { question: "What do you read?", answers: ["a book", "books", "a newspaper", "a magazine"] },
  { question: "What do you use to cut paper?", answers: ["scissors", "a knife"] },
  { question: "What animal says 'meow'?", answers: ["a cat", "cat"] },
  { question: "What do you wear when it rains?", answers: ["a raincoat", "a coat", "a jacket"] },
  { question: "What meal do you eat in the morning?", answers: ["breakfast"] },
];

// Story-retelling scene ingredients (no remote images required — rendered as scenes).
export const STORY_CHARACTERS = [
  "a young woman", "an elderly man", "two children", "a group of friends",
  "a delivery driver", "a street musician", "a family", "a small dog and its owner",
  "a chef", "a gardener", "a teacher and her class", "a pair of tourists",
];

export const STORY_SETTINGS = [
  "a busy train station", "a quiet park at sunrise", "a crowded outdoor market",
  "a rainy city street", "a sunny beach", "a cozy coffee shop", "a school playground",
  "a mountain trail", "a library reading room", "an airport terminal",
  "a farmers' market", "a riverside path",
];

export const STORY_EVENTS = [
  "discovers a lost wallet and tries to return it",
  "helps a stranger carry heavy bags",
  "gets caught in a sudden rainstorm",
  "finds a stray animal and looks after it",
  "misses a bus and decides to walk instead",
  "celebrates an unexpected piece of good news",
  "solves a small but tricky problem",
  "shares a meal with someone they just met",
  "races to catch a departing train",
  "fixes something that had been broken for days",
];

export const STORY_EMOJI: Record<string, string> = {
  "a busy train station": "🚉",
  "a quiet park at sunrise": "🌅",
  "a crowded outdoor market": "🛍️",
  "a rainy city street": "🌧️",
  "a sunny beach": "🏖️",
  "a cozy coffee shop": "☕",
  "a school playground": "🛝",
  "a mountain trail": "⛰️",
  "a library reading room": "📚",
  "an airport terminal": "✈️",
  "a farmers' market": "🥕",
  "a riverside path": "🏞️",
};

export const OPEN_QUESTION_TOPICS = [
  { topic: "your hometown", prompt: "Describe your hometown and what makes it special." },
  { topic: "a favorite movie", prompt: "Tell me about your favorite movie and why you like it." },
  { topic: "a difficult challenge", prompt: "Describe a difficult challenge you have faced and how you handled it." },
  { topic: "a memorable trip", prompt: "Describe a memorable trip you have taken." },
  { topic: "a person you admire", prompt: "Talk about a person you admire and explain why." },
  { topic: "your ideal job", prompt: "Describe your ideal job and what you would do in it." },
  { topic: "a useful skill", prompt: "Describe a skill you would like to learn and why." },
  { topic: "your daily routine", prompt: "Describe a typical day in your life." },
  { topic: "technology in life", prompt: "Explain how technology has changed the way you live." },
  { topic: "a favorite meal", prompt: "Describe a meal you enjoy and how it is prepared." },
  { topic: "a goal for the future", prompt: "Describe a goal you want to achieve in the next five years." },
  { topic: "a book you enjoyed", prompt: "Tell me about a book that left an impression on you." },
];
