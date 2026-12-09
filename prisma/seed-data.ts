export type SeedQuestion = {
  subject: string;
  body: string;
  options: [string, string, string, string];
  correct: "A" | "B" | "C" | "D";
  explanation: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  /** Optional topic path (must exist in the exam's `topics`). */
  topic?: string;
  /** Optional image shown above the options (path under /public or absolute URL). */
  imageUrl?: string;
};

export type SeedTest = {
  title: string;
  description: string;
  /** Used only when the test is not created from a stage. */
  durationMinutes?: number;
  /** Used only when the test is not created from a stage. */
  negativeMarking?: number;
  /** Stage name this test is created from; inherits duration + negative marking. */
  stage?: string;
  questionIndexes: number[];
};

export type SeedStageSection = {
  name: string;
  questions: number;
};

export type SeedStage = {
  name: string;
  durationMinutes: number;
  totalQuestions: number;
  marksPerQuestion?: number;
  negativeMarking: number;
  sections: SeedStageSection[];
};

export type SeedTopic = {
  slug: string;
  nameEn: string;
  nameBn: string;
  path: string;
  /** Parent topic path, if this is a child topic. */
  parent?: string;
  order?: number;
};

export type SeedNote = {
  subject: string;
  title: string;
  summary: string;
  content: string;
  readMinutes: number;
};

export type SeedExam = {
  slug: string;
  name: string;
  shortName: string;
  category: "PSC" | "SSC" | "BANKING" | "RAILWAY";
  description: string;
  accent: string;
  /** false keeps the exam out of the public catalogue (seeded hidden, not deleted). */
  isActive?: boolean;
  subjects: string[];
  topics?: SeedTopic[];
  stages?: SeedStage[];
  questions: SeedQuestion[];
  tests: SeedTest[];
  notes: SeedNote[];
};

export const seedExams: SeedExam[] = [
  {
    slug: "wbpsc-wbcs",
    name: "West Bengal Civil Service (WBCS)",
    shortName: "WBCS",
    category: "PSC",
    // Owner decision (2026-12-08): WBCS is out of scope. Kept in the database, hidden
    // from the catalogue, so old links and future revival do not need a rebuild.
    isActive: false,
    description:
      "West Bengal Public Service Commission's flagship examination. Prepare for Prelims GS, aptitude, reasoning and English with exam-pattern mocks.",
    accent: "brand",
    subjects: ["General Studies", "Indian Polity", "Aptitude", "Reasoning", "English"],
    topics: [
      { slug: "general-studies", nameEn: "General Studies", nameBn: "সাধারণ জ্ঞান", path: "gs" },
      { slug: "polity", nameEn: "Polity", nameBn: "রাষ্ট্রবিজ্ঞান", path: "gs.polity", parent: "gs" },
      { slug: "geography", nameEn: "Geography", nameBn: "ভূগোল", path: "gs.geography", parent: "gs" },
      { slug: "arithmetic", nameEn: "Arithmetic", nameBn: "পাটিগণিত", path: "arith" },
      { slug: "percentage", nameEn: "Percentage", nameBn: "শতকরা", path: "arith.percent", parent: "arith" },
      { slug: "reasoning", nameEn: "Reasoning", nameBn: "যুক্তি", path: "reason" },
      { slug: "english", nameEn: "English", nameBn: "ইংরেজি", path: "english" },
    ],
    stages: [
      {
        name: "WBPSC Clerkship",
        durationMinutes: 90,
        totalQuestions: 100,
        marksPerQuestion: 1,
        negativeMarking: 0.25,
        sections: [
          { name: "English", questions: 30 },
          { name: "Arithmetic", questions: 30 },
          { name: "GS", questions: 40 },
        ],
      },
    ],
    questions: [
      {
        subject: "General Studies",
        body: "The Tropic of Cancer does NOT pass through which of the following Indian states?",
        options: ["Rajasthan", "Madhya Pradesh", "Odisha", "West Bengal"],
        correct: "C",
        explanation:
          "The Tropic of Cancer passes through 8 states: Gujarat, Rajasthan, Madhya Pradesh, Chhattisgarh, Jharkhand, West Bengal, Tripura and Mizoram. Odisha is not on the list.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Indian Polity",
        body: "Which Article of the Constitution of India deals with the Right to Constitutional Remedies?",
        options: ["Article 19", "Article 21", "Article 32", "Article 44"],
        correct: "C",
        explanation:
          "Article 32 provides the right to move the Supreme Court for enforcement of Fundamental Rights. Dr. Ambedkar called it the 'heart and soul' of the Constitution.",
        difficulty: "EASY",
      },
      {
        subject: "Indian Polity",
        body: "The Governor of a state is appointed by the:",
        options: ["Chief Minister", "President", "Prime Minister", "State Legislature"],
        correct: "B",
        explanation:
          "Under Article 155, the Governor is appointed by the President and holds office during the pleasure of the President.",
        difficulty: "EASY",
      },
      {
        subject: "General Studies",
        body: "Damodar is a tributary of which river?",
        options: ["Ganga", "Hooghly", "Brahmaputra", "Mahanadi"],
        correct: "B",
        explanation:
          "The Damodar rises in Chhattisgarh and joins the Hooghly (Bhagirathi) in West Bengal. It is known as the 'Sorrow of Bengal' historically.",
        difficulty: "MEDIUM",
      },
      {
        subject: "General Studies",
        body: "Which is the largest freshwater lake in India?",
        options: ["Chilika Lake", "Wular Lake", "Loktak Lake", "Sambhar Lake"],
        correct: "B",
        explanation:
          "Wular Lake in Jammu & Kashmir is India's largest freshwater lake. Chilika is the largest brackish-water lagoon.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Aptitude",
        body: "A train 150 m long crosses a pole in 15 seconds. What is its speed in km/h?",
        options: ["32 km/h", "36 km/h", "40 km/h", "45 km/h"],
        correct: "B",
        explanation:
          "Speed = 150/15 = 10 m/s. Converting: 10 × 18/5 = 36 km/h.",
        difficulty: "MEDIUM",
        imageUrl: "/questions/train-speed.svg",
      },
      {
        subject: "Aptitude",
        body: "If a sum of ₹5,000 earns simple interest of ₹1,200 in 3 years, what is the annual rate of interest?",
        options: ["6%", "7%", "8%", "9%"],
        correct: "C",
        explanation:
          "SI = P×R×T/100 → 1200 = 5000×R×3/100 → R = 1200×100/15000 = 8%.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Aptitude",
        body: "The average of 5 consecutive odd numbers is 27. What is the largest number?",
        options: ["29", "31", "33", "35"],
        correct: "B",
        explanation:
          "For consecutive odd numbers the average is the middle number = 27. The numbers are 23, 25, 27, 29, 31. Largest is 31.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Reasoning",
        body: "If in a certain code, 'MOBILE' is written as 'NPCJMF', how is 'PHONE' written?",
        options: ["QIPOF", "QIPNF", "QHPOF", "QIPPG"],
        correct: "A",
        explanation:
          "Each letter shifts forward by one: M→N, O→P, B→C, I→J, L→M, E→F. So P→Q, H→I, O→P, N→O, E→F = QIPOF.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Reasoning",
        body: "Pointing to a photograph, Ravi said, 'She is the daughter of my grandfather's only son.' How is the girl related to Ravi?",
        options: ["Sister", "Cousin", "Aunt", "Niece"],
        correct: "A",
        explanation:
          "Grandfather's only son = Ravi's father. The daughter of Ravi's father is Ravi's sister.",
        difficulty: "MEDIUM",
      },
      {
        subject: "English",
        body: "Choose the word most similar in meaning to 'ABANDON'.",
        options: ["Retain", "Forsake", "Cherish", "Protect"],
        correct: "B",
        explanation:
          "'Abandon' means to give up or leave completely. 'Forsake' is the closest synonym.",
        difficulty: "EASY",
      },
      {
        subject: "English",
        body: "Identify the error: 'One of my friends are going to Delhi.'",
        options: ["One of", "my friends", "are going", "to Delhi"],
        correct: "C",
        explanation:
          "'One of' takes a singular verb, so 'are going' should be 'is going'.",
        difficulty: "MEDIUM",
      },
    ],
    tests: [
      {
        title: "WBCS Prelims – Full Mock 1",
        description: "Full-length practice set covering GS, polity, aptitude, reasoning and English.",
        durationMinutes: 12,
        negativeMarking: 0.3333,
        questionIndexes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      },
      {
        title: "WBCS – General Studies Sectional",
        description: "Focused sectional test on General Studies and Indian Polity.",
        durationMinutes: 6,
        negativeMarking: 0.3333,
        questionIndexes: [0, 1, 2, 3, 4],
      },
      {
        title: "WBCS – Aptitude & Reasoning Sprint",
        description: "Quick sprint on quantitative aptitude and reasoning.",
        durationMinutes: 6,
        negativeMarking: 0.3333,
        questionIndexes: [5, 6, 7, 8, 9],
      },
    ],
    notes: [
      {
        subject: "Indian Polity",
        title: "Fundamental Rights at a Glance",
        summary:
          "A compact revision sheet of Articles 12–35, including the six fundamental rights and key amendments.",
        content: `## The Six Fundamental Rights

1. **Right to Equality** (Articles 14–18) — equality before law, prohibition of discrimination, abolition of untouchability and titles.
2. **Right to Freedom** (Articles 19–22) — speech, assembly, association, movement, residence, profession, plus protection of life and personal liberty.
3. **Right against Exploitation** (Articles 23–24) — prohibits human trafficking, forced labour and child labour below 14.
4. **Right to Freedom of Religion** (Articles 25–28).
5. **Cultural and Educational Rights** (Articles 29–30).
6. **Right to Constitutional Remedies** (Article 32) — writs: habeas corpus, mandamus, prohibition, certiorari, quo warranto.

## Exam Pointers
- Article 21A (Right to Education) was inserted by the **86th Amendment (2002)**.
- The Right to Property was removed from Fundamental Rights by the **44th Amendment (1978)** and became a legal right under Article 300A.
- Article 32 is itself a Fundamental Right — the Supreme Court can issue writs.
- Fundamental Rights are **justiciable**, unlike Directive Principles.`,
        readMinutes: 6,
      },
      {
        subject: "General Studies",
        title: "Rivers of West Bengal",
        summary:
          "Key rivers, their origin and significance — a frequent area in WBCS Prelims.",
        content: `## Major Rivers

**Hooghly** — distributary of the Ganga, the lifeline of Kolkata. The Damodar joins it near Falta.

**Damodar** — rises in Chhattisgarh, flows through the Chota Nagpur plateau; historically the 'Sorrow of Bengal' before the DVC dams.

**Teesta** — rises in the Himalayas (Sikkim), a major tributary system of North Bengal.

**Mahananda** — flows from Bihar through Malda and joins the Ganga.

**Rupnarayan** — formed by the confluence of the Dwarkeswar and Silabati.

## Quick Facts
- The Sundarbans delta is formed by the Ganga–Brahmaputra–Meghna system.
- Farakka Barrage diverts Ganga water into the Hooghly to reduce siltation at Kolkata port.`,
        readMinutes: 5,
      },
      {
        subject: "Aptitude",
        title: "Speed, Time & Distance — Core Formulas",
        summary:
          "One-page formula sheet with conversion tricks and classic train problems.",
        content: `## Core Formulas

- Speed = Distance / Time
- Convert m/s → km/h: **multiply by 18/5**
- Convert km/h → m/s: **multiply by 5/18**

## Trains
- Crossing a pole/person: distance = length of train
- Crossing a platform/bridge: distance = length of train + length of platform
- Two trains moving in opposite directions: relative speed = sum of speeds
- Two trains moving in the same direction: relative speed = difference of speeds

## Boats & Streams
- Downstream speed = boat + stream
- Upstream speed = boat − stream
- Speed of boat = (down + up) / 2
- Speed of stream = (down − up) / 2

## Worked Tip
For average speed over equal distances, use the **harmonic mean**: 2xy/(x+y), never the arithmetic mean.`,
        readMinutes: 4,
      },
    ],
  },
  {
    slug: "wbssc-ssc",
    name: "WBSSC Staff Selection (Group C & D)",
    shortName: "WBSSC",
    category: "SSC",
    description:
      "West Bengal Staff Selection Commission recruitment preparation — general knowledge, mathematics, reasoning and English with SSC-style mocks.",
    accent: "emerald",
    subjects: ["General Knowledge", "Mathematics", "Reasoning", "English"],
    topics: [
      { slug: "general-knowledge", nameEn: "General Knowledge", nameBn: "সাধারণ জ্ঞান", path: "gk" },
      { slug: "mathematics", nameEn: "Mathematics", nameBn: "গণিত", path: "math" },
      { slug: "arithmetic", nameEn: "Arithmetic", nameBn: "পাটিগণিত", path: "math.arith", parent: "math" },
      { slug: "reasoning", nameEn: "Reasoning", nameBn: "যুক্তি", path: "reason" },
      { slug: "english", nameEn: "English", nameBn: "ইংরেজি", path: "english" },
    ],
    stages: [
      {
        name: "WBSSC Group C",
        durationMinutes: 110,
        totalQuestions: 60,
        marksPerQuestion: 1,
        negativeMarking: 0,
        sections: [
          { name: "GA", questions: 20 },
          { name: "Reasoning", questions: 10 },
          { name: "English", questions: 10 },
          { name: "Arithmetic", questions: 20 },
        ],
      },
      {
        name: "WBSSC Group D",
        durationMinutes: 80,
        totalQuestions: 40,
        marksPerQuestion: 1,
        negativeMarking: 0,
        sections: [
          { name: "GA", questions: 20 },
          { name: "Reasoning", questions: 10 },
          { name: "Arithmetic", questions: 10 },
        ],
      },
    ],
    questions: [
      {
        subject: "General Knowledge",
        body: "Who is known as the 'Father of the Indian Constitution'?",
        options: ["Mahatma Gandhi", "Jawaharlal Nehru", "Dr. B. R. Ambedkar", "Sardar Patel"],
        correct: "C",
        explanation:
          "Dr. B. R. Ambedkar chaired the Drafting Committee and is called the Father of the Indian Constitution.",
        difficulty: "EASY",
      },
      {
        subject: "General Knowledge",
        body: "The Battle of Plassey was fought in which year?",
        options: ["1757", "1764", "1857", "1707"],
        correct: "A",
        explanation:
          "The Battle of Plassey (1757) saw Robert Clive defeat Siraj-ud-daulah, establishing British political power in Bengal.",
        difficulty: "EASY",
      },
      {
        subject: "General Knowledge",
        body: "Which vitamin is produced in the human body on exposure to sunlight?",
        options: ["Vitamin A", "Vitamin B12", "Vitamin C", "Vitamin D"],
        correct: "D",
        explanation:
          "Ultraviolet-B rays help the skin synthesise Vitamin D, essential for calcium absorption and bone health.",
        difficulty: "EASY",
      },
      {
        subject: "Mathematics",
        body: "The LCM of 12 and 18 is:",
        options: ["24", "36", "48", "72"],
        correct: "B",
        explanation:
          "Prime factorisation: 12 = 2²×3, 18 = 2×3². LCM = 2²×3² = 36.",
        difficulty: "EASY",
      },
      {
        subject: "Mathematics",
        body: "A shopkeeper sells an article at ₹720 after a 10% discount on the marked price. What is the marked price?",
        options: ["₹780", "₹792", "₹800", "₹820"],
        correct: "C",
        explanation:
          "Selling price = MP × 0.9 = 720 → MP = 720/0.9 = ₹800.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Mathematics",
        body: "If 3x + 5 = 20, then the value of 6x − 4 is:",
        options: ["22", "24", "26", "30"],
        correct: "C",
        explanation:
          "3x = 15 → x = 5. Then 6x − 4 = 30 − 4 = 26.",
        difficulty: "EASY",
      },
      {
        subject: "Mathematics",
        body: "The area of a circle whose radius is 7 cm is (take π = 22/7):",
        options: ["154 cm²", "144 cm²", "132 cm²", "121 cm²"],
        correct: "A",
        explanation:
          "Area = πr² = (22/7) × 7 × 7 = 154 cm².",
        difficulty: "EASY",
      },
      {
        subject: "Reasoning",
        body: "Find the next number in the series: 2, 6, 12, 20, 30, ?",
        options: ["36", "40", "42", "44"],
        correct: "C",
        explanation:
          "Differences are 4, 6, 8, 10, 12 → 30 + 12 = 42. (Pattern is n² + n.)",
        difficulty: "MEDIUM",
      },
      {
        subject: "Reasoning",
        body: "In a row of boys, Arjun is 7th from the left and 5th from the right. How many boys are in the row?",
        options: ["10", "11", "12", "13"],
        correct: "B",
        explanation:
          "Total = 7 + 5 − 1 = 11 (Arjun is counted twice).",
        difficulty: "MEDIUM",
      },
      {
        subject: "Reasoning",
        body: "If A is the brother of B, B is the sister of C, and C is the father of D, how is A related to D?",
        options: ["Father", "Uncle", "Brother", "Grandfather"],
        correct: "B",
        explanation:
          "A is male (brother of B) and sibling of C. Since C is D's father, A is D's paternal uncle.",
        difficulty: "MEDIUM",
      },
      {
        subject: "English",
        body: "Choose the correctly spelled word:",
        options: ["Occassion", "Ocassion", "Occasion", "Ocasion"],
        correct: "C",
        explanation:
          "'Occasion' has double c and a single s: o-c-c-a-s-i-o-n.",
        difficulty: "EASY",
      },
      {
        subject: "English",
        body: "Fill in the blank: 'She has been living here ____ 2015.'",
        options: ["for", "since", "from", "by"],
        correct: "B",
        explanation:
          "'Since' is used with a point in time; 'for' is used with a duration. 2015 is a point in time.",
        difficulty: "EASY",
      },
    ],
    tests: [
      {
        title: "WBSSC Group C – Full Mock 1",
        description: "Complete practice set across GK, mathematics, reasoning and English.",
        stage: "WBSSC Group C",
        questionIndexes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      },
      {
        title: "WBSSC – Mathematics Sectional",
        description: "Arithmetic and mensuration practice for Group C & D.",
        durationMinutes: 6,
        questionIndexes: [3, 4, 5, 6],
      },
      {
        title: "WBSSC – Reasoning Warm-up",
        description: "Series, seating and blood-relation basics.",
        durationMinutes: 5,
        questionIndexes: [7, 8, 9],
      },
    ],
    notes: [
      {
        subject: "Mathematics",
        title: "Percentages, Profit & Loss",
        summary:
          "The most repeated arithmetic topics in SSC-style papers, with shortcuts.",
        content: `## Percentages
- x% of y = (x/100) × y
- Increase by x% → multiply by (1 + x/100)
- Decrease by x% → multiply by (1 − x/100)
- Percentage increase = (change / original) × 100

## Profit & Loss
- Profit% = (Profit / CP) × 100 (always on cost price)
- SP = CP × (100 + P%) / 100
- Discount is always calculated on the **Marked Price (MP)**.
- SP = MP × (100 − Discount%) / 100
- If two articles are sold at the same price, one at x% profit and one at x% loss, there is always a **net loss of x²/100 %**.

## Successive Discount
Two successive discounts of a% and b% equivalent to:
**a + b − ab/100** percent.

## Quick Trick
If CP : SP = 4 : 5, profit% = (5 − 4)/4 × 100 = 25%.`,
        readMinutes: 6,
      },
      {
        subject: "General Knowledge",
        title: "Modern Indian History — Key Dates",
        summary:
          "Chronology of events from Plassey to Independence that frequently appear in SSC papers.",
        content: `## Key Milestones

- **1757** — Battle of Plassey; British ascendancy in Bengal.
- **1764** — Battle of Buxar.
- **1857** — First War of Independence / Sepoy Mutiny.
- **1885** — Indian National Congress founded (A. O. Hume).
- **1905** — Partition of Bengal (Curzon); Swadeshi Movement.
- **1919** — Jallianwala Bagh massacre; Rowlatt Act.
- **1930** — Dandi March / Civil Disobedience.
- **1942** — Quit India Movement.
- **1947** — Independence and Partition.

## Personalities
- Raja Ram Mohan Roy — Brahmo Samaj (1828)
- Swami Vivekananda — Ramakrishna Mission (1897)
- V. D. Savarkar — Abhinav Bharat
- Subhas Chandra Bose — Forward Bloc (1939), INA (1943)`,
        readMinutes: 5,
      },
    ],
  },
  {
    slug: "ibps-po",
    // Owner decision (2026-12-08): IBPS is out of scope — hidden, not deleted.
    isActive: false,
    name: "IBPS PO / Clerk & Banking",
    shortName: "IBPS",
    category: "BANKING",
    description:
      "Institute of Banking Personnel Selection preparation. Quant, reasoning, English, general awareness and computer awareness with sectional and full mocks.",
    accent: "amber",
    subjects: [
      "Quantitative Aptitude",
      "Reasoning Ability",
      "English Language",
      "General Awareness",
      "Computer Awareness",
    ],
    topics: [
      { slug: "quant", nameEn: "Quantitative Aptitude", nameBn: "পরিমাণগত যোগ্যতা", path: "quant" },
      { slug: "reasoning", nameEn: "Reasoning Ability", nameBn: "যুক্তি দক্ষতা", path: "reason" },
      { slug: "english", nameEn: "English Language", nameBn: "ইংরেজি ভাষা", path: "english" },
      { slug: "general-awareness", nameEn: "General Awareness", nameBn: "সাধারণ সচেতনতা", path: "ga" },
      { slug: "computer", nameEn: "Computer Awareness", nameBn: "কম্পিউটার সচেতনতা", path: "computer" },
    ],
    stages: [
      {
        // IBPS PO Prelims: 100 MCQs, 60 minutes, 0.25 negative (bankersadda, 2026 pattern).
        name: "IBPS PO Prelims",
        durationMinutes: 60,
        totalQuestions: 100,
        marksPerQuestion: 1,
        negativeMarking: 0.25,
        sections: [
          { name: "English", questions: 30 },
          { name: "Quant", questions: 35 },
          { name: "Reasoning", questions: 35 },
        ],
      },
    ],
    questions: [
      {
        subject: "Quantitative Aptitude",
        body: "The compound interest on ₹10,000 at 10% per annum for 2 years is:",
        options: ["₹2,000", "₹2,100", "₹2,200", "₹2,310"],
        correct: "B",
        explanation:
          "Amount = 10000 × (1.1)² = 12,100. CI = 12,100 − 10,000 = ₹2,100.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Quantitative Aptitude",
        body: "A and B can complete a work in 12 and 18 days respectively. Working together, they finish it in:",
        options: ["6.2 days", "7.2 days", "7.5 days", "8 days"],
        correct: "B",
        explanation:
          "Combined rate = 1/12 + 1/18 = 5/36 per day. Time = 36/5 = 7.2 days.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Quantitative Aptitude",
        body: "The ratio of ages of A and B is 3:4. After 6 years the ratio becomes 4:5. What is B's present age?",
        options: ["24 years", "20 years", "18 years", "16 years"],
        correct: "A",
        explanation:
          "Let ages be 3x and 4x. (3x+6)/(4x+6) = 4/5 → 15x+30 = 16x+24 → x=6. B = 4x = 24 years.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Quantitative Aptitude",
        body: "A sum doubles in 8 years at simple interest. What is the rate of interest?",
        options: ["10%", "12.5%", "15%", "8%"],
        correct: "B",
        explanation:
          "Doubling means SI = P in 8 years. R = 100/8 = 12.5% per annum.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Reasoning Ability",
        body: "In a certain code, 'BANK' is written as 'CBOL'. How is 'LOAN' written in that code?",
        options: ["MPBO", "MPBN", "MPAO", "NPBO"],
        correct: "A",
        explanation:
          "Each letter moves one step forward: B→C, A→B, N→O, K→L. So L→M, O→P, A→B, N→O = MPBO.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Reasoning Ability",
        body: "Statement: All pens are books. All books are papers. Which conclusion definitely follows?",
        options: [
          "All papers are pens",
          "All pens are papers",
          "Some papers are not books",
          "No pen is a paper",
        ],
        correct: "B",
        explanation:
          "All pens → books, all books → papers, therefore all pens → papers (transitive).",
        difficulty: "MEDIUM",
      },
      {
        subject: "Reasoning Ability",
        body: "If 5 # 3 = 28 and 7 # 4 = 53, then 9 # 5 = ?",
        options: ["84", "86", "88", "90"],
        correct: "B",
        explanation:
          "The rule is a # b = a² + b. Check: 5² + 3 = 28 ✓ and 7² + 4 = 53 ✓. So 9 # 5 = 81 + 5 = 86.",
        difficulty: "MEDIUM",
      },
      {
        subject: "English Language",
        body: "Choose the word that is most nearly OPPOSITE in meaning to 'BENEVOLENT'.",
        options: ["Kind", "Malevolent", "Generous", "Cordial"],
        correct: "B",
        explanation:
          "'Benevolent' means kind and generous; its antonym is 'malevolent' (wishing harm).",
        difficulty: "MEDIUM",
      },
      {
        subject: "English Language",
        body: "Select the correct passive voice: 'The manager approved the proposal.'",
        options: [
          "The proposal was approved by the manager.",
          "The proposal is approved by the manager.",
          "The proposal has approved by the manager.",
          "The proposal approved the manager.",
        ],
        correct: "A",
        explanation:
          "Simple past active → simple past passive: was/were + past participle. 'The proposal was approved by the manager.'",
        difficulty: "MEDIUM",
      },
      {
        subject: "General Awareness",
        body: "The headquarters of the Reserve Bank of India is located in:",
        options: ["New Delhi", "Mumbai", "Kolkata", "Chennai"],
        correct: "B",
        explanation:
          "The RBI's central office is in Mumbai; it was established in 1935 and nationalised in 1949.",
        difficulty: "EASY",
      },
      {
        subject: "General Awareness",
        body: "Which of the following is NOT a function of the Reserve Bank of India?",
        options: [
          "Issuing currency notes",
          "Banker to the government",
          "Accepting deposits from the public",
          "Controlling credit",
        ],
        correct: "C",
        explanation:
          "The RBI does not accept deposits from the general public; that is done by commercial banks.",
        difficulty: "MEDIUM",
      },
      {
        subject: "Computer Awareness",
        body: "Which of the following is a volatile memory?",
        options: ["ROM", "RAM", "Hard disk", "Flash drive"],
        correct: "B",
        explanation:
          "RAM (Random Access Memory) loses its contents when power is switched off, hence it is volatile.",
        difficulty: "EASY",
      },
    ],
    tests: [
      {
        title: "IBPS PO Prelims – Full Mock 1",
        description: "Full preliminary practice set: quant, reasoning, English, GA and computers.",
        durationMinutes: 12,
        negativeMarking: 0.25,
        questionIndexes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      },
      {
        title: "IBPS – Quantitative Aptitude Sectional",
        description: "Time-bound sectional on SI, CI, time & work and ages.",
        durationMinutes: 6,
        negativeMarking: 0.25,
        questionIndexes: [0, 1, 2, 3],
      },
      {
        title: "IBPS – Reasoning Sectional",
        description: "Coding-decoding, syllogism and pattern-based reasoning.",
        durationMinutes: 5,
        negativeMarking: 0.25,
        questionIndexes: [4, 5, 6],
      },
    ],
    notes: [
      {
        subject: "Quantitative Aptitude",
        title: "Simple & Compound Interest",
        summary:
          "Formulas, yearly vs half-yearly compounding, and the difference between SI and CI.",
        content: `## Simple Interest
SI = (P × R × T) / 100

## Compound Interest
Amount A = P(1 + R/100)^T
CI = A − P

## Compounding Frequency
- Half-yearly: rate halves, time doubles → A = P(1 + R/200)^(2T)
- Quarterly: A = P(1 + R/400)^(4T)

## The Famous Difference
For 2 years, **CI − SI = P(R/100)²**.
For 3 years, CI − SI = P(R/100)² [(300 + R)/100].

## Growth Shortcut
Money doubles at 100/R years under SI. Under CI, use the Rule of 72.

## Exam Tip
If a sum becomes 'n' times in 't' years under CI, it becomes n² times in 2t years.`,
        readMinutes: 6,
      },
      {
        subject: "General Awareness",
        title: "Banking & RBI Essentials",
        summary:
          "Institutions, rates and terminology every IBPS aspirant must know.",
        content: `## Regulators & Institutions
- **RBI** — central bank, established 1935, nationalised 1949, HQ Mumbai.
- **SEBI** — securities market regulator (1988, statutory 1992).
- **NABARD** — agriculture & rural development (1982).
- **SIDBI** — small industries (1990).

## Key Rates
- **Repo Rate** — rate at which RBI lends to banks.
- **Reverse Repo** — rate at which RBI borrows from banks.
- **CRR** — cash reserve ratio, kept with RBI.
- **SLR** — statutory liquidity ratio, held in approved securities.

## Terminology
- **NEFT / RTGS / IMPS** — funds transfer mechanisms (RTGS for high-value, real-time).
- **UPI** — Unified Payments Interface by NPCI.
- **CASA** — Current Account Savings Account deposits (low-cost funds for banks).

## Types of Banks
Public sector, private sector, regional rural banks, cooperative banks, small finance banks and payment banks.`,
        readMinutes: 6,
      },
      {
        subject: "Computer Awareness",
        title: "Computer Fundamentals for Bank Exams",
        summary:
          "Hardware, memory, networks and shortcuts — the recurring computer awareness syllabus.",
        content: `## Memory
- **RAM** — volatile, primary memory.
- **ROM** — non-volatile; stores BIOS/firmware.
- **Cache** — fastest memory, between CPU and RAM.

## Units
1 KB = 1024 Bytes, 1 MB = 1024 KB, 1 GB = 1024 MB, 1 TB = 1024 GB.

## Generations of Computers
1st — vacuum tubes; 2nd — transistors; 3rd — integrated circuits; 4th — microprocessors; 5th — AI.

## Networking
- **LAN** — local; **WAN** — wide area (internet).
- **IP address** — unique address of a device on a network.
- **HTTP/HTTPS** — web protocols; HTTPS is encrypted.

## Shortcuts
- Ctrl+C copy, Ctrl+V paste, Ctrl+Z undo, Ctrl+S save, Alt+F4 close window.
- F5 refresh, F2 rename, Ctrl+Shift+Esc opens Task Manager.`,
        readMinutes: 5,
      },
    ],
  },
  {
    slug: "rrb-ntpc",
    name: "RRB NTPC (CBT-1)",
    shortName: "NTPC",
    category: "RAILWAY",
    description:
      "Railway Recruitment Board Non-Technical Popular Categories, Computer Based Test 1 — mathematics, general intelligence and reasoning with a general-awareness section.",
    accent: "sky",
    subjects: ["Mathematics", "Reasoning", "General Awareness"],
    topics: [
      { slug: "maths", nameEn: "Mathematics", nameBn: "গণিত", path: "maths" },
      { slug: "reasoning", nameEn: "Reasoning", nameBn: "যুক্তি", path: "reasoning" },
      { slug: "general-awareness", nameEn: "General Awareness", nameBn: "সাধারণ সচেতনতা", path: "ga" },
    ],
    stages: [
      {
        name: "RRB NTPC CBT-1",
        durationMinutes: 90,
        totalQuestions: 100,
        marksPerQuestion: 1,
        negativeMarking: 0.3333,
        sections: [
          { name: "Maths", questions: 30 },
          { name: "Reasoning", questions: 30 },
          { name: "GA", questions: 40 },
        ],
      },
    ],
    questions: [
      {
        subject: "Mathematics",
        body: "A train travels 120 km in 2 hours. What is its average speed?",
        options: ["50 km/h", "60 km/h", "70 km/h", "80 km/h"],
        correct: "B",
        explanation: "Speed = distance / time = 120 / 2 = 60 km/h.",
        difficulty: "EASY",
        topic: "maths",
      },
      {
        subject: "Mathematics",
        body: "What is 15% of 200?",
        options: ["20", "25", "30", "35"],
        correct: "C",
        explanation: "15% of 200 = (15/100) × 200 = 30.",
        difficulty: "EASY",
        topic: "maths",
      },
      {
        subject: "Reasoning",
        body: "Find the next number in the series: 3, 6, 11, 18, ?",
        options: ["25", "26", "27", "28"],
        correct: "C",
        explanation:
          "Differences are 3, 5, 7, 9 — increasing by 2. So 18 + 9 = 27.",
        difficulty: "MEDIUM",
        topic: "reasoning",
      },
      {
        subject: "Reasoning",
        body: "If 'CAT' is coded as 'DBU', how is 'DOG' coded?",
        options: ["EPH", "EPG", "DPH", "FQI"],
        correct: "A",
        explanation: "Each letter shifts forward by one: D→E, O→P, G→H = EPH.",
        difficulty: "EASY",
        topic: "reasoning",
      },
      {
        subject: "General Awareness",
        body: "The headquarters of the Indian Railways is located in:",
        options: ["New Delhi", "Mumbai", "Kolkata", "Chennai"],
        correct: "A",
        explanation:
          "The Railway Board, the apex body of Indian Railways, is headquartered in New Delhi.",
        difficulty: "EASY",
        topic: "ga",
      },
      {
        subject: "General Awareness",
        body: "Who is known as the 'Missile Man of India'?",
        options: ["A. P. J. Abdul Kalam", "Homi Bhabha", "Vikram Sarabhai", "C. V. Raman"],
        correct: "A",
        explanation:
          "Dr. A. P. J. Abdul Kalam led India's missile development programme and is called the Missile Man.",
        difficulty: "EASY",
        topic: "ga",
      },
    ],
    tests: [
      {
        title: "RRB NTPC CBT-1 – Full Mock 1",
        description: "Full-length practice set across maths, reasoning and general awareness.",
        stage: "RRB NTPC CBT-1",
        questionIndexes: [0, 1, 2, 3, 4, 5],
      },
    ],
    notes: [
      {
        subject: "General Awareness",
        title: "Indian Railways — Key Facts",
        summary: "High-yield facts about Indian Railways for the NTPC general-awareness section.",
        content: `## Indian Railways
- The **Railway Board** is headquartered in **New Delhi**.
- Indian Railways is one of the largest rail networks in the world.
- The first train in India ran in **1853** from Bombay (Bori Bunder) to Thane.

## Zones
- Indian Railways is divided into **zones**, each headed by a General Manager.
- **Kolkata** is home to the Eastern Railway and South Eastern Railway headquarters.

## Exam Tip
Questions on the Railway Board, first train, and zones are frequent in NTPC GA.`,
        readMinutes: 4,
      },
    ],
  },
  {
    slug: "rrb-group-d",
    name: "RRB Group D",
    shortName: "Group D",
    category: "RAILWAY",
    description:
      "Railway Recruitment Board Group D recruitment — general science, mathematics, general intelligence & reasoning and general awareness across a single CBT.",
    accent: "sky",
    subjects: ["General Science", "Mathematics", "Reasoning", "General Awareness"],
    topics: [
      { slug: "general-science", nameEn: "General Science", nameBn: "সাধারণ বিজ্ঞান", path: "science" },
      { slug: "maths", nameEn: "Mathematics", nameBn: "গণিত", path: "maths" },
      { slug: "reasoning", nameEn: "Reasoning", nameBn: "যুক্তি", path: "reasoning" },
      { slug: "general-awareness", nameEn: "General Awareness", nameBn: "সাধারণ সচেতনতা", path: "ga" },
    ],
    stages: [
      {
        name: "RRB Group D",
        durationMinutes: 90,
        totalQuestions: 100,
        marksPerQuestion: 1,
        negativeMarking: 0.3333,
        sections: [
          { name: "GenSci", questions: 25 },
          { name: "Maths", questions: 25 },
          { name: "Reasoning", questions: 30 },
          { name: "GA", questions: 20 },
        ],
      },
    ],
    questions: [
      {
        subject: "General Science",
        body: "Which gas do plants absorb from the atmosphere during photosynthesis?",
        options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"],
        correct: "C",
        explanation:
          "Plants take in carbon dioxide and release oxygen during photosynthesis.",
        difficulty: "EASY",
        topic: "science",
      },
      {
        subject: "General Science",
        body: "The SI unit of force is:",
        options: ["Joule", "Newton", "Watt", "Pascal"],
        correct: "B",
        explanation: "Force is measured in newtons (N) in the SI system.",
        difficulty: "EASY",
        topic: "science",
      },
      {
        subject: "Mathematics",
        body: "The LCM of 8 and 12 is:",
        options: ["16", "24", "36", "48"],
        correct: "B",
        explanation: "8 = 2³, 12 = 2²×3, so LCM = 2³×3 = 24.",
        difficulty: "EASY",
        topic: "maths",
      },
      {
        subject: "Mathematics",
        body: "A shopkeeper buys an item for ₹80 and sells it for ₹100. What is the profit percentage?",
        options: ["20%", "25%", "30%", "40%"],
        correct: "B",
        explanation: "Profit = 100 − 80 = 20. Profit% = (20/80) × 100 = 25%.",
        difficulty: "MEDIUM",
        topic: "maths",
      },
      {
        subject: "Reasoning",
        body: "Find the odd one out: 2, 4, 9, 10",
        options: ["2", "4", "9", "10"],
        correct: "C",
        explanation: "9 is the only odd number in the list; the others are even.",
        difficulty: "EASY",
        topic: "reasoning",
      },
      {
        subject: "General Awareness",
        body: "Which is the longest river in India?",
        options: ["Yamuna", "Ganga", "Godavari", "Brahmaputra"],
        correct: "B",
        explanation:
          "The Ganga is the longest river flowing entirely within India.",
        difficulty: "EASY",
        topic: "ga",
      },
    ],
    tests: [
      {
        title: "RRB Group D – Full Mock 1",
        description: "Full-length practice set across science, maths, reasoning and general awareness.",
        stage: "RRB Group D",
        questionIndexes: [0, 1, 2, 3, 4, 5],
      },
    ],
    notes: [
      {
        subject: "General Science",
        title: "General Science Basics",
        summary: "Core physics and biology facts frequently asked in RRB Group D.",
        content: `## Physics
- SI unit of force — **newton (N)**.
- SI unit of work/energy — **joule (J)**.
- SI unit of power — **watt (W)**.

## Biology
- Photosynthesis: plants absorb **carbon dioxide** and release **oxygen**.
- Chlorophyll is the green pigment that captures sunlight.

## Chemistry
- Water is H₂O.
- The most abundant gas in the atmosphere is **nitrogen**.`,
        readMinutes: 4,
      },
    ],
  },
  {
    slug: "rrb-alp",
    name: "RRB Assistant Loco Pilot (CBT-1)",
    shortName: "ALP",
    category: "RAILWAY",
    description:
      "Railway Recruitment Board Assistant Loco Pilot, Computer Based Test 1 — mathematics, general intelligence & reasoning, general science and general awareness.",
    accent: "sky",
    subjects: ["Mathematics", "Reasoning", "General Science"],
    topics: [
      { slug: "maths", nameEn: "Mathematics", nameBn: "গণিত", path: "maths" },
      { slug: "reasoning", nameEn: "Reasoning", nameBn: "যুক্তি", path: "reasoning" },
      { slug: "general-science", nameEn: "General Science", nameBn: "সাধারণ বিজ্ঞান", path: "science" },
    ],
    stages: [
      {
        name: "RRB ALP CBT-1",
        durationMinutes: 60,
        totalQuestions: 75,
        marksPerQuestion: 1,
        negativeMarking: 0.3333,
        // Official RRB ALP CBT-1: Maths 20, Reasoning 25, General Science 20, General Awareness
        // 10. The seed used to carry GenSci 30 and no GA section, which is the pattern this repo
        // shipped until the ALP track was corrected.
        sections: [
          { name: "Maths", questions: 20 },
          { name: "Reasoning", questions: 25 },
          { name: "GenSci", questions: 20 },
          { name: "General Awareness", questions: 10 },
        ],
      },
    ],
    questions: [
      {
        subject: "Mathematics",
        body: "If 2x + 3 = 11, what is the value of x?",
        options: ["3", "4", "5", "6"],
        correct: "B",
        explanation: "2x = 11 − 3 = 8, so x = 4.",
        difficulty: "EASY",
        topic: "maths",
      },
      {
        subject: "Mathematics",
        body: "The area of a square with side 6 cm is:",
        options: ["24 cm²", "30 cm²", "36 cm²", "42 cm²"],
        correct: "C",
        explanation: "Area of a square = side² = 6 × 6 = 36 cm².",
        difficulty: "EASY",
        topic: "maths",
      },
      {
        subject: "Reasoning",
        body: "If A = 1, B = 2, C = 3, … what is the value of C + A + T?",
        options: ["22", "23", "24", "25"],
        correct: "C",
        explanation: "C = 3, A = 1, T = 20. Sum = 3 + 1 + 20 = 24.",
        difficulty: "MEDIUM",
        topic: "reasoning",
      },
      {
        subject: "Reasoning",
        body: "Complete the series: 1, 4, 9, 16, ?",
        options: ["20", "24", "25", "36"],
        correct: "C",
        explanation: "These are perfect squares: 1², 2², 3², 4². Next is 5² = 25.",
        difficulty: "EASY",
        topic: "reasoning",
      },
      {
        subject: "General Science",
        body: "The SI unit of electric current is:",
        options: ["Volt", "Ampere", "Ohm", "Watt"],
        correct: "B",
        explanation: "Electric current is measured in amperes (A).",
        difficulty: "EASY",
        topic: "science",
      },
      {
        subject: "General Science",
        body: "Which planet is known as the 'Red Planet'?",
        options: ["Venus", "Mars", "Jupiter", "Saturn"],
        correct: "B",
        explanation:
          "Mars appears red due to iron-oxide dust on its surface, earning the name Red Planet.",
        difficulty: "EASY",
        topic: "science",
      },
    ],
    tests: [
      {
        title: "RRB ALP CBT-1 – Full Mock 1",
        description: "Full-length practice set across maths, reasoning and general science.",
        stage: "RRB ALP CBT-1",
        questionIndexes: [0, 1, 2, 3, 4, 5],
      },
    ],
    notes: [
      {
        subject: "General Science",
        title: "Units & Measurements for ALP",
        summary: "Common SI units and quick science facts for the ALP CBT-1.",
        content: `## Common SI Units
- Current — **ampere (A)**
- Voltage — **volt (V)**
- Resistance — **ohm (Ω)**
- Force — **newton (N)**
- Power — **watt (W)**

## Space
- **Mars** is the Red Planet.
- **Venus** is the hottest planet.

## Exam Tip
Unit-conversion and basic astronomy questions appear regularly in ALP CBT-1.`,
        readMinutes: 3,
      },
    ],
  },
];
