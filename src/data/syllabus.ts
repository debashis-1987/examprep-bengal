/**
 * Official syllabus / paper pattern per exam.
 *
 * Generated from the notifications themselves (WBSSC syllabus sheets + NTS Rules 2025, RRB CENs
 * 05/2024, 08/2024 and 01/2025). `null` means the official document does not state it — the UI
 * renders "not notified" instead of guessing. Do not fill a null from a coaching site.
 */

export type SyllabusTopic = { en: string; bn: string };

export type SyllabusSection = {
  subject: string;
  subjectBn: string;
  questions: number | null;
  topics: SyllabusTopic[];
};

export type SyllabusStage = {
  name: string;
  sourceUrl: string;
  documentDate: string | null;
  verified: boolean;
  durationMinutes: number | null;
  negativeMarking: number | null;
  sections: SyllabusSection[];
  notes: string;
};

export type SyllabusSource = { exam: string; url: string; fetched: boolean; httpStatus: number };

export type ExamSyllabus = { stages: SyllabusStage[] };

export const SYLLABUS: Record<string, ExamSyllabus> = 
{
  "wbssc-ssc": {
    "stages": [
      {
        "name": "Group C (Clerk)",
        "sourceUrl": "https://old.westbengalssc.com/sscorg/wbssc/download/notice/SYLLABUS%20_GROUP-C.pdf",
        "documentDate": "2025-11-18",
        "verified": true,
        "durationMinutes": null,
        "negativeMarking": 0,
        "sections": [
          {
            "subject": "General Awareness",
            "subjectBn": "সাধারণ জ্ঞান",
            "questions": 20,
            "topics": [
              {
                "en": "Indian History and Geography",
                "bn": "ভারতের ইতিহাস ও ভূগোল"
              },
              {
                "en": "Knowledge on Indian Constitution",
                "bn": "ভারতের সংবিধান সম্পর্কে জ্ঞান"
              },
              {
                "en": "NEP at school level and school level education in West Bengal",
                "bn": "স্কুল স্তরে জাতীয় শিক্ষানীতি (NEP) ও পশ্চিমবঙ্গের স্কুল শিক্ষা"
              },
              {
                "en": "Gender awareness - Rules and Regulations",
                "bn": "লিঙ্গ সচেতনতা – নিয়ম ও বিধি"
              },
              {
                "en": "Elementary knowledge about the traditional and contemporary popular culture of India",
                "bn": "ভারতের ঐতিহ্যবাহী ও সমকালীন জনপ্রিয় সংস্কৃতি সম্পর্কে প্রাথমিক জ্ঞান"
              },
              {
                "en": "Basic Computer Knowledge",
                "bn": "মৌলিক কম্পিউটার জ্ঞান"
              },
              {
                "en": "Environment awareness",
                "bn": "পরিবেশ সচেতনতা"
              },
              {
                "en": "Current economic affairs",
                "bn": "সাম্প্রতিক অর্থনৈতিক বিষয়াবলি"
              },
              {
                "en": "Sports",
                "bn": "খেলাধুলা"
              },
              {
                "en": "Innovations and inventions in Science",
                "bn": "বিজ্ঞানের আবিষ্কার ও উদ্ভাবন"
              }
            ]
          },
          {
            "subject": "General English",
            "subjectBn": "সাধারণ ইংরেজি",
            "questions": 10,
            "topics": [
              {
                "en": "Grammar - Prepositions, singular and plural",
                "bn": "ব্যাকরণ – পদান্বয়ী অব্যয় (Preposition), একবচন ও বহুবচন"
              },
              {
                "en": "Synonyms and Antonyms",
                "bn": "সমার্থক ও বিপরীতার্থক শব্দ"
              },
              {
                "en": "Vocabulary",
                "bn": "শব্দভাণ্ডার"
              },
              {
                "en": "Spelling check",
                "bn": "বানান শুদ্ধি"
              },
              {
                "en": "Sentence Structure",
                "bn": "বাক্যগঠন"
              }
            ]
          },
          {
            "subject": "Logical Reasoning",
            "subjectBn": "যৌক্তিক যুক্তি",
            "questions": 10,
            "topics": [
              {
                "en": "Pictorial Series and Sequences",
                "bn": "চিত্রক্রম ও অনুক্রম"
              },
              {
                "en": "Classifications of similar words out of 4 options [odd one out]",
                "bn": "চারটি বিকল্প থেকে সমগোত্রীয় শব্দের শ্রেণিবিভাগ (অসদৃশটি চিহ্নিতকরণ)"
              },
              {
                "en": "Proposition - True and False",
                "bn": "বিবৃতি – সত্য ও মিথ্যা"
              },
              {
                "en": "Matching",
                "bn": "মিলকরণ"
              },
              {
                "en": "Puzzle",
                "bn": "ধাঁধা"
              }
            ]
          },
          {
            "subject": "Arithmetic",
            "subjectBn": "পাটিগণিত",
            "questions": 20,
            "topics": [
              {
                "en": "LCM, HCF",
                "bn": "ল.সা.গু. ও গ.সা.গু."
              },
              {
                "en": "Simplifications",
                "bn": "সরলীকরণ"
              },
              {
                "en": "Ratio and Proportion",
                "bn": "অনুপাত ও সমানুপাত"
              },
              {
                "en": "Time and Work",
                "bn": "সময় ও কার্য"
              },
              {
                "en": "Time and distance",
                "bn": "সময় ও দূরত্ব"
              },
              {
                "en": "Average",
                "bn": "গড়"
              },
              {
                "en": "Percentage",
                "bn": "শতকরা"
              },
              {
                "en": "Profit and Loss",
                "bn": "লাভ ও ক্ষতি"
              },
              {
                "en": "Fractions",
                "bn": "ভগ্নাংশ"
              },
              {
                "en": "Simple Interest",
                "bn": "সরল সুদ"
              }
            ]
          }
        ],
        "notes": "Read directly from the official WBSSC syllabus sheet (1 page, headed 'SYLLABUS FOR THE POST OF GROUP-C (Clerk) (WRITTEN EXAMINATION)', '[Full Marks 60]'), published by WBSSC notice Memo No. 2035/7016/CSSC/ESTT/2025 dated 18.11.2025 (that notice itself carries no pattern details; its date is used as documentDate because the syllabus sheet is undated). Section lettering and question numbers are the Commission's own: A GA 20, B General English 10, C Logical Reasoning 10, D Arithmetic 20 = 60. The sheet adds 'All questions are to be set upto Xth standard syllabus' and calls the syllabus 'indicative only'. Negative marking 0 is from the recruitment notification dated 09.10.2025, p.3: 'there will be only one correct option, carrying one mark, out of four options provided for every question. There will be no negative marking for wrong answers.' Duration is NOT stated in any official document read here (syllabus sheet, notification, NTS Rules 2025 Gazette notification No. 1127-SL/5S/241/2025 dated 04.08.2025, 18.11.2025 syllabus notice, 13.02.2026 admit-card notice, 27.02.2026 control-room notice) - hence null; the widely quoted 110 minutes could not be verified. Written exam is OMR-based, question papers in English and Bengali."
      },
      {
        "name": "Group D Staff",
        "sourceUrl": "https://old.westbengalssc.com/sscorg/wbssc/download/notice/SYLLABUS%20_GROUP-D.pdf",
        "documentDate": "2025-11-18",
        "verified": true,
        "durationMinutes": null,
        "negativeMarking": 0,
        "sections": [
          {
            "subject": "General Awareness",
            "subjectBn": "সাধারণ জ্ঞান",
            "questions": 20,
            "topics": [
              {
                "en": "Indian History and Geography",
                "bn": "ভারতের ইতিহাস ও ভূগোল"
              },
              {
                "en": "Elementary Knowledge on Indian Constitution",
                "bn": "ভারতের সংবিধান সম্পর্কে প্রাথমিক জ্ঞান"
              },
              {
                "en": "Elementary Knowledge about the traditional and contemporary popular culture of West Bengal",
                "bn": "পশ্চিমবঙ্গের ঐতিহ্যবাহী ও সমকালীন জনপ্রিয় সংস্কৃতি সম্পর্কে প্রাথমিক জ্ঞান"
              },
              {
                "en": "Sports - recent achievements in the field of sports in India",
                "bn": "খেলাধুলা – ভারতে খেলাধুলার সাম্প্রতিক সাফল্য"
              },
              {
                "en": "Elementary Computer literacy",
                "bn": "প্রাথমিক কম্পিউটার সাক্ষরতা"
              }
            ]
          },
          {
            "subject": "Logical Reasoning",
            "subjectBn": "যৌক্তিক যুক্তি",
            "questions": 10,
            "topics": [
              {
                "en": "Pictorial series and sequences",
                "bn": "চিত্রক্রম ও অনুক্রম"
              },
              {
                "en": "Classification of words in groups out of 4 answers (odd one out)",
                "bn": "চারটি উত্তর থেকে শব্দের শ্রেণিবিভাগ (অসদৃশটি চিহ্নিতকরণ)"
              },
              {
                "en": "Proposition - True and False",
                "bn": "বিবৃতি – সত্য ও মিথ্যা"
              },
              {
                "en": "Matching",
                "bn": "মিলকরণ"
              },
              {
                "en": "Blood relations",
                "bn": "রক্ত সম্পর্ক"
              }
            ]
          },
          {
            "subject": "Arithmetic",
            "subjectBn": "পাটিগণিত",
            "questions": 10,
            "topics": [
              {
                "en": "Average",
                "bn": "গড়"
              },
              {
                "en": "Percentage",
                "bn": "শতকরা"
              },
              {
                "en": "LCM & HCF (easy problems)",
                "bn": "ল.সা.গু. ও গ.সা.গু. (সহজ সমস্যা)"
              },
              {
                "en": "Ratio and Proportion",
                "bn": "অনুপাত ও সমানুপাত"
              },
              {
                "en": "Simple Interest",
                "bn": "সরল সুদ"
              }
            ]
          }
        ],
        "notes": "Read directly from the official WBSSC syllabus sheet (1 page, 'SYLLABUS FOR THE POST OF GROUP-D STAFF (WRITTEN EXAMINATION)', '[Full Marks 40]'), published by the 18.11.2025 notice. Commission's own split: A GA 20, B Logical Reasoning 10, C Arithmetic 10 = 40. The sheet says questions are to be set 'upto 8th standard syllabus' and that the syllabus is indicative only. Negative marking 0 from the 09.10.2025 notification ('no negative marking for wrong answers'). Group D differs from Group C: no General English section, 'Blood relations' appears in reasoning, and arithmetic is limited to five easy topics. Duration is not stated in any official document read here, so it is null - the commonly quoted 80 minutes is unverified."
      }
    ]
  },
  "rrb-ntpc": {
    "stages": [
      {
        "name": "CBT-1 (1st Stage Computer Based Test)",
        "sourceUrl": "https://www.rrbcdg.gov.in/uploads/202405/Detailed%20CEN%2005-2024%20NTPC.pdf",
        "documentDate": "2024-09-13",
        "verified": true,
        "durationMinutes": 90,
        "negativeMarking": 0.3333,
        "sections": [
          {
            "subject": "General Awareness",
            "subjectBn": "সাধারণ জ্ঞান",
            "questions": 40,
            "topics": [
              {
                "en": "Current Events of National and International Importance",
                "bn": "জাতীয় ও আন্তর্জাতিক গুরুত্বপূর্ণ সাম্প্রতিক ঘটনা"
              },
              {
                "en": "Games and Sports",
                "bn": "খেলা ও ক্রীড়া"
              },
              {
                "en": "Art and Culture of India",
                "bn": "ভারতের শিল্প ও সংস্কৃতি"
              },
              {
                "en": "Indian Literature",
                "bn": "ভারতীয় সাহিত্য"
              },
              {
                "en": "Monuments and Places of India",
                "bn": "ভারতের স্মৃতিসৌধ ও দর্শনীয় স্থান"
              },
              {
                "en": "General Science and Life Science (up to 10th CBSE)",
                "bn": "সাধারণ বিজ্ঞান ও জীবন বিজ্ঞান (দশম শ্রেণি CBSE পর্যন্ত)"
              },
              {
                "en": "History of India and Freedom Struggle",
                "bn": "ভারতের ইতিহাস ও স্বাধীনতা সংগ্রাম"
              },
              {
                "en": "Physical, Social and Economic Geography of India and World",
                "bn": "ভারত ও বিশ্বের প্রাকৃতিক, সামাজিক ও অর্থনৈতিক ভূগোল"
              },
              {
                "en": "Indian Polity and Governance - constitution and political system",
                "bn": "ভারতের শাসনব্যবস্থা ও রাষ্ট্রপরিচালনা – সংবিধান ও রাজনৈতিক ব্যবস্থা"
              },
              {
                "en": "General Scientific and Technological Developments including Space and Nuclear Program of India",
                "bn": "সাধারণ বৈজ্ঞানিক ও প্রযুক্তিগত উন্নয়ন (ভারতের মহাকাশ ও পারমাণবিক কর্মসূচি সহ)"
              },
              {
                "en": "UN and Other important World Organizations",
                "bn": "রাষ্ট্রসংঘ ও অন্যান্য গুরুত্বপূর্ণ আন্তর্জাতিক সংস্থা"
              },
              {
                "en": "Environmental Issues Concerning India and World at Large",
                "bn": "ভারত ও সমগ্র বিশ্বের পরিবেশগত সমস্যা"
              },
              {
                "en": "Basics of Computers and Computer Applications",
                "bn": "কম্পিউটারের মৌলিক ধারণা ও প্রয়োগ"
              },
              {
                "en": "Common Abbreviations",
                "bn": "প্রচলিত সংক্ষিপ্ত রূপ"
              },
              {
                "en": "Transport Systems in India",
                "bn": "ভারতের পরিবহণ ব্যবস্থা"
              },
              {
                "en": "Indian Economy",
                "bn": "ভারতের অর্থনীতি"
              },
              {
                "en": "Famous Personalities of India and World",
                "bn": "ভারত ও বিশ্বের বিখ্যাত ব্যক্তিত্ব"
              },
              {
                "en": "Flagship Government Programs",
                "bn": "সরকারের প্রধান প্রকল্পসমূহ"
              },
              {
                "en": "Flora and Fauna of India",
                "bn": "ভারতের উদ্ভিদ ও প্রাণিকুল"
              },
              {
                "en": "Important Government and Public Sector Organizations of India",
                "bn": "ভারতের গুরুত্বপূর্ণ সরকারি ও সরকারি ক্ষেত্রের সংস্থা"
              }
            ]
          },
          {
            "subject": "Mathematics",
            "subjectBn": "গণিত",
            "questions": 30,
            "topics": [
              {
                "en": "Number System",
                "bn": "সংখ্যা পদ্ধতি"
              },
              {
                "en": "Decimals",
                "bn": "দশমিক"
              },
              {
                "en": "Fractions",
                "bn": "ভগ্নাংশ"
              },
              {
                "en": "LCM, HCF",
                "bn": "ল.সা.গু. ও গ.সা.গু."
              },
              {
                "en": "Ratio and Proportions",
                "bn": "অনুপাত ও সমানুপাত"
              },
              {
                "en": "Percentage",
                "bn": "শতকরা"
              },
              {
                "en": "Mensuration",
                "bn": "পরিমিতি"
              },
              {
                "en": "Time and Work",
                "bn": "সময় ও কার্য"
              },
              {
                "en": "Time and Distance",
                "bn": "সময় ও দূরত্ব"
              },
              {
                "en": "Simple and Compound Interest",
                "bn": "সরল ও চক্রবৃদ্ধি সুদ"
              },
              {
                "en": "Profit and Loss",
                "bn": "লাভ ও ক্ষতি"
              },
              {
                "en": "Elementary Algebra",
                "bn": "প্রাথমিক বীজগণিত"
              },
              {
                "en": "Geometry and Trigonometry",
                "bn": "জ্যামিতি ও ত্রিকোণমিতি"
              },
              {
                "en": "Elementary Statistics",
                "bn": "প্রাথমিক পরিসংখ্যান"
              }
            ]
          },
          {
            "subject": "General Intelligence and Reasoning",
            "subjectBn": "সাধারণ বুদ্ধি ও যুক্তি",
            "questions": 30,
            "topics": [
              {
                "en": "Analogies",
                "bn": "সাদৃশ্য"
              },
              {
                "en": "Completion of Number and Alphabetical Series",
                "bn": "সংখ্যা ও বর্ণানুক্রমিক ধারা সম্পূর্ণ করা"
              },
              {
                "en": "Coding and Decoding",
                "bn": "সংকেত ও সংকেতমোচন"
              },
              {
                "en": "Mathematical Operations",
                "bn": "গাণিতিক ক্রিয়া"
              },
              {
                "en": "Similarities and Differences",
                "bn": "সাদৃশ্য ও বৈসাদৃশ্য"
              },
              {
                "en": "Relationships",
                "bn": "সম্পর্ক নির্ণয়"
              },
              {
                "en": "Analytical Reasoning",
                "bn": "বিশ্লেষণমূলক যুক্তি"
              },
              {
                "en": "Syllogism",
                "bn": "সিলজিজম (ন্যায়)"
              },
              {
                "en": "Jumbling",
                "bn": "জাম্বলিং (অক্ষর-শব্দ সাজানো)"
              },
              {
                "en": "Venn Diagrams",
                "bn": "ভেন চিত্র"
              },
              {
                "en": "Puzzle",
                "bn": "ধাঁধা"
              },
              {
                "en": "Data Sufficiency",
                "bn": "তথ্য পর্যাপ্ততা"
              },
              {
                "en": "Statement-Conclusion",
                "bn": "বিবৃতি ও সিদ্ধান্ত"
              },
              {
                "en": "Statement-Courses of Action",
                "bn": "বিবৃতি ও কার্যপন্থা"
              },
              {
                "en": "Decision Making",
                "bn": "সিদ্ধান্ত গ্রহণ"
              },
              {
                "en": "Maps",
                "bn": "মানচিত্র"
              },
              {
                "en": "Interpretation of Graphs",
                "bn": "লেখচিত্রের ব্যাখ্যা"
              }
            ]
          }
        ],
        "notes": "CEN 05/2024 (NTPC Graduate; 'Date of Publication in RRB websites 13.09.2024'), para 13.1: 90 minutes, 100 questions of 1 mark (General Awareness 40, Mathematics 30, General Intelligence and Reasoning 30); 'There will be negative marking and 1/3 mark shall be deducted for each wrong answer.' The CEN calls the section distribution 'only indicative', and allows 120 minutes for PwBD candidates with a scribe. CEN 06/2024 (Undergraduate) carries the same CBT-1 and CBT-2 tables, so one stage covers both. ACCESS NOTE: rrbcdg.gov.in refused connections from this host (TCP timeout) and the Wayback copy returned HTTP 429, so the CEN text was read from a mirror copy of the same document (sources[] below); no number here came from a coaching summary."
      },
      {
        "name": "CBT-2 (2nd Stage Computer Based Test)",
        "sourceUrl": "https://www.rrbcdg.gov.in/uploads/202405/Detailed%20CEN%2005-2024%20NTPC.pdf",
        "documentDate": "2024-09-13",
        "verified": true,
        "durationMinutes": 90,
        "negativeMarking": 0.3333,
        "sections": [
          {
            "subject": "General Awareness",
            "subjectBn": "সাধারণ জ্ঞান",
            "questions": 50,
            "topics": [
              {
                "en": "Current Events of National and International Importance",
                "bn": "জাতীয় ও আন্তর্জাতিক গুরুত্বপূর্ণ সাম্প্রতিক ঘটনা"
              },
              {
                "en": "Games and Sports",
                "bn": "খেলা ও ক্রীড়া"
              },
              {
                "en": "Art and Culture of India",
                "bn": "ভারতের শিল্প ও সংস্কৃতি"
              },
              {
                "en": "Indian Literature",
                "bn": "ভারতীয় সাহিত্য"
              },
              {
                "en": "Monuments and Places of India",
                "bn": "ভারতের স্মৃতিসৌধ ও দর্শনীয় স্থান"
              },
              {
                "en": "General Science and Life Science (up to 10th CBSE)",
                "bn": "সাধারণ বিজ্ঞান ও জীবন বিজ্ঞান (দশম শ্রেণি CBSE পর্যন্ত)"
              },
              {
                "en": "History of India and Freedom Struggle",
                "bn": "ভারতের ইতিহাস ও স্বাধীনতা সংগ্রাম"
              },
              {
                "en": "Physical, Social and Economic Geography of India and World",
                "bn": "ভারত ও বিশ্বের প্রাকৃতিক, সামাজিক ও অর্থনৈতিক ভূগোল"
              },
              {
                "en": "Indian Polity and Governance - constitution and political system",
                "bn": "ভারতের শাসনব্যবস্থা ও রাষ্ট্রপরিচালনা – সংবিধান ও রাজনৈতিক ব্যবস্থা"
              },
              {
                "en": "General Scientific and Technological Developments including Space and Nuclear Program of India",
                "bn": "সাধারণ বৈজ্ঞানিক ও প্রযুক্তিগত উন্নয়ন (ভারতের মহাকাশ ও পারমাণবিক কর্মসূচি সহ)"
              },
              {
                "en": "UN and Other important World Organizations",
                "bn": "রাষ্ট্রসংঘ ও অন্যান্য গুরুত্বপূর্ণ আন্তর্জাতিক সংস্থা"
              },
              {
                "en": "Environmental Issues Concerning India and World at Large",
                "bn": "ভারত ও সমগ্র বিশ্বের পরিবেশগত সমস্যা"
              },
              {
                "en": "Basics of Computers and Computer Applications",
                "bn": "কম্পিউটারের মৌলিক ধারণা ও প্রয়োগ"
              },
              {
                "en": "Common Abbreviations",
                "bn": "প্রচলিত সংক্ষিপ্ত রূপ"
              },
              {
                "en": "Transport Systems in India",
                "bn": "ভারতের পরিবহণ ব্যবস্থা"
              },
              {
                "en": "Indian Economy",
                "bn": "ভারতের অর্থনীতি"
              },
              {
                "en": "Famous Personalities of India and World",
                "bn": "ভারত ও বিশ্বের বিখ্যাত ব্যক্তিত্ব"
              },
              {
                "en": "Flagship Government Programs",
                "bn": "সরকারের প্রধান প্রকল্পসমূহ"
              },
              {
                "en": "Flora and Fauna of India",
                "bn": "ভারতের উদ্ভিদ ও প্রাণিকুল"
              },
              {
                "en": "Important Government and Public Sector Organizations of India",
                "bn": "ভারতের গুরুত্বপূর্ণ সরকারি ও সরকারি ক্ষেত্রের সংস্থা"
              }
            ]
          },
          {
            "subject": "Mathematics",
            "subjectBn": "গণিত",
            "questions": 35,
            "topics": [
              {
                "en": "Number System",
                "bn": "সংখ্যা পদ্ধতি"
              },
              {
                "en": "Decimals",
                "bn": "দশমিক"
              },
              {
                "en": "Fractions",
                "bn": "ভগ্নাংশ"
              },
              {
                "en": "LCM, HCF",
                "bn": "ল.সা.গু. ও গ.সা.গু."
              },
              {
                "en": "Ratio and Proportions",
                "bn": "অনুপাত ও সমানুপাত"
              },
              {
                "en": "Percentage",
                "bn": "শতকরা"
              },
              {
                "en": "Mensuration",
                "bn": "পরিমিতি"
              },
              {
                "en": "Time and Work",
                "bn": "সময় ও কার্য"
              },
              {
                "en": "Time and Distance",
                "bn": "সময় ও দূরত্ব"
              },
              {
                "en": "Simple and Compound Interest",
                "bn": "সরল ও চক্রবৃদ্ধি সুদ"
              },
              {
                "en": "Profit and Loss",
                "bn": "লাভ ও ক্ষতি"
              },
              {
                "en": "Elementary Algebra",
                "bn": "প্রাথমিক বীজগণিত"
              },
              {
                "en": "Geometry and Trigonometry",
                "bn": "জ্যামিতি ও ত্রিকোণমিতি"
              },
              {
                "en": "Elementary Statistics",
                "bn": "প্রাথমিক পরিসংখ্যান"
              }
            ]
          },
          {
            "subject": "General Intelligence and Reasoning",
            "subjectBn": "সাধারণ বুদ্ধি ও যুক্তি",
            "questions": 35,
            "topics": [
              {
                "en": "Analogies",
                "bn": "সাদৃশ্য"
              },
              {
                "en": "Completion of Number and Alphabetical Series",
                "bn": "সংখ্যা ও বর্ণানুক্রমিক ধারা সম্পূর্ণ করা"
              },
              {
                "en": "Coding and Decoding",
                "bn": "সংকেত ও সংকেতমোচন"
              },
              {
                "en": "Mathematical Operations",
                "bn": "গাণিতিক ক্রিয়া"
              },
              {
                "en": "Similarities and Differences",
                "bn": "সাদৃশ্য ও বৈসাদৃশ্য"
              },
              {
                "en": "Relationships",
                "bn": "সম্পর্ক নির্ণয়"
              },
              {
                "en": "Analytical Reasoning",
                "bn": "বিশ্লেষণমূলক যুক্তি"
              },
              {
                "en": "Syllogism",
                "bn": "সিলজিজম (ন্যায়)"
              },
              {
                "en": "Jumbling",
                "bn": "জাম্বলিং (অক্ষর-শব্দ সাজানো)"
              },
              {
                "en": "Venn Diagrams",
                "bn": "ভেন চিত্র"
              },
              {
                "en": "Puzzle",
                "bn": "ধাঁধা"
              },
              {
                "en": "Data Sufficiency",
                "bn": "তথ্য পর্যাপ্ততা"
              },
              {
                "en": "Statement-Conclusion",
                "bn": "বিবৃতি ও সিদ্ধান্ত"
              },
              {
                "en": "Statement-Courses of Action",
                "bn": "বিবৃতি ও কার্যপন্থা"
              },
              {
                "en": "Decision Making",
                "bn": "সিদ্ধান্ত গ্রহণ"
              },
              {
                "en": "Maps",
                "bn": "মানচিত্র"
              },
              {
                "en": "Interpretation of Graphs",
                "bn": "লেখচিত্রের ব্যাখ্যা"
              }
            ]
          }
        ],
        "notes": "CEN 05/2024, para 13.2.1: 90 minutes, 120 questions of 1 mark (General Awareness 50, Mathematics 35, General Intelligence and Reasoning 35), same -1/3 penalty and the same 'indicative' caveat; 120 minutes for PwBD with scribe. Shortlisting to CBT-2 is 15 times the community-wise vacancies, on normalized CBT-1 marks. Sections and topics are identical to CBT-1 - only the question counts differ. Same access note as CBT-1: official PDF unreachable, text read from a mirror copy."
      }
    ]
  },
  "rrb-group-d": {
    "stages": [
      {
        "name": "CBT (Computer Based Test) - Level 1",
        "sourceUrl": "https://www.rrbcdg.gov.in/uploads/2024/08-LVL1/CEN%202024-08%20Level-1.pdf",
        "documentDate": "2025-01-22",
        "verified": true,
        "durationMinutes": 90,
        "negativeMarking": 0.3333,
        "sections": [
          {
            "subject": "General Science",
            "subjectBn": "সাধারণ বিজ্ঞান",
            "questions": 25,
            "topics": [
              {
                "en": "Physics (10th standard, CBSE level)",
                "bn": "পদার্থবিজ্ঞান (দশম শ্রেণি, CBSE স্তর)"
              },
              {
                "en": "Chemistry (10th standard, CBSE level)",
                "bn": "রসায়ন (দশম শ্রেণি, CBSE স্তর)"
              },
              {
                "en": "Life Sciences (10th standard, CBSE level)",
                "bn": "জীবন বিজ্ঞান (দশম শ্রেণি, CBSE স্তর)"
              }
            ]
          },
          {
            "subject": "Mathematics",
            "subjectBn": "গণিত",
            "questions": 25,
            "topics": [
              {
                "en": "Number system",
                "bn": "সংখ্যা পদ্ধতি"
              },
              {
                "en": "BODMAS",
                "bn": "বোডমাস (BODMAS)"
              },
              {
                "en": "Decimals",
                "bn": "দশমিক"
              },
              {
                "en": "Fractions",
                "bn": "ভগ্নাংশ"
              },
              {
                "en": "LCM, HCF",
                "bn": "ল.সা.গু. ও গ.সা.গু."
              },
              {
                "en": "Ratio and Proportion",
                "bn": "অনুপাত ও সমানুপাত"
              },
              {
                "en": "Percentages",
                "bn": "শতকরা"
              },
              {
                "en": "Mensuration",
                "bn": "পরিমিতি"
              },
              {
                "en": "Time and Work",
                "bn": "সময় ও কার্য"
              },
              {
                "en": "Time and Distance",
                "bn": "সময় ও দূরত্ব"
              },
              {
                "en": "Simple and Compound Interest",
                "bn": "সরল ও চক্রবৃদ্ধি সুদ"
              },
              {
                "en": "Profit and Loss",
                "bn": "লাভ ও ক্ষতি"
              },
              {
                "en": "Algebra",
                "bn": "বীজগণিত"
              },
              {
                "en": "Geometry and Trigonometry",
                "bn": "জ্যামিতি ও ত্রিকোণমিতি"
              },
              {
                "en": "Elementary Statistics",
                "bn": "প্রাথমিক পরিসংখ্যান"
              },
              {
                "en": "Square root",
                "bn": "বর্গমূল"
              },
              {
                "en": "Age Calculations",
                "bn": "বয়স সংক্রান্ত গণনা"
              },
              {
                "en": "Calendar & Clock",
                "bn": "পঞ্জিকা ও ঘড়ি"
              },
              {
                "en": "Pipes & Cistern",
                "bn": "নল ও চৌবাচ্চা"
              }
            ]
          },
          {
            "subject": "General Intelligence and Reasoning",
            "subjectBn": "সাধারণ বুদ্ধি ও যুক্তি",
            "questions": 30,
            "topics": [
              {
                "en": "Analogies",
                "bn": "সাদৃশ্য"
              },
              {
                "en": "Alphabetical and Number Series",
                "bn": "বর্ণানুক্রমিক ও সংখ্যা ধারা"
              },
              {
                "en": "Coding and Decoding",
                "bn": "সংকেত ও সংকেতমোচন"
              },
              {
                "en": "Mathematical operations",
                "bn": "গাণিতিক ক্রিয়া"
              },
              {
                "en": "Relationships",
                "bn": "সম্পর্ক নির্ণয়"
              },
              {
                "en": "Syllogism",
                "bn": "সিলজিজম (ন্যায়)"
              },
              {
                "en": "Jumbling",
                "bn": "জাম্বলিং (অক্ষর-শব্দ সাজানো)"
              },
              {
                "en": "Venn Diagram",
                "bn": "ভেন চিত্র"
              },
              {
                "en": "Data Interpretation and Sufficiency",
                "bn": "তথ্য বিশ্লেষণ ও পর্যাপ্ততা"
              },
              {
                "en": "Conclusions and Decision making",
                "bn": "সিদ্ধান্ত ও সিদ্ধান্ত গ্রহণ"
              },
              {
                "en": "Similarities and Differences",
                "bn": "সাদৃশ্য ও বৈসাদৃশ্য"
              },
              {
                "en": "Analytical Reasoning",
                "bn": "বিশ্লেষণমূলক যুক্তি"
              },
              {
                "en": "Classification",
                "bn": "শ্রেণিবিভাগ"
              },
              {
                "en": "Directions",
                "bn": "দিক নির্ণয়"
              },
              {
                "en": "Statement - Arguments and Assumptions",
                "bn": "বিবৃতি, যুক্তি ও অনুমান"
              }
            ]
          },
          {
            "subject": "General Awareness and Current Affairs",
            "subjectBn": "সাধারণ জ্ঞান ও সাম্প্রতিক ঘটনা",
            "questions": 20,
            "topics": [
              {
                "en": "Current affairs in Science & Technology",
                "bn": "বিজ্ঞান ও প্রযুক্তি সংক্রান্ত সাম্প্রতিক বিষয়"
              },
              {
                "en": "Sports",
                "bn": "খেলাধুলা"
              },
              {
                "en": "Culture",
                "bn": "সংস্কৃতি"
              },
              {
                "en": "Personalities",
                "bn": "ব্যক্তিত্ব"
              },
              {
                "en": "Economics",
                "bn": "অর্থনীতি"
              },
              {
                "en": "Politics",
                "bn": "রাজনীতি"
              },
              {
                "en": "Any other subject of importance",
                "bn": "অন্যান্য গুরুত্বপূর্ণ বিষয়"
              }
            ]
          }
        ],
        "notes": "CEN 08/2024 (Level 1 posts), para 14.1: 90 minutes and 100 questions of 1 mark, split General Science 25 / Mathematics 25 / General Intelligence and Reasoning 30 / General Awareness and Current Affairs 20; 'There will be negative marking and 1/3 marks shall be deducted for each wrong answer'; 120 minutes for PwBD with scribe; the CEN again labels the split 'only indicative'. General Science is defined only as 'Physics, Chemistry and Life Sciences of 10th standard level (CBSE)' - the CEN names no chapter-level topics inside those three, so none were invented here. Publication date 22.01.2025, indicative notice 28.12.2024. ACCESS NOTE: the rrbcdg.gov.in PDF was unreachable from this host; the text was read from a mirror copy of the CEN (sources[])."
      }
    ]
  },
  "rrb-alp": {
    "stages": [
      {
        "name": "CBT-1 (First Stage Computer Based Test)",
        "sourceUrl": "https://www.rrbcdg.gov.in/uploads/2025/01-ALP/Detailed_CEN_01-2025_ALP.pdf",
        "documentDate": "2025-03-29",
        "verified": true,
        "durationMinutes": 60,
        "negativeMarking": 0.3333,
        "sections": [
          {
            "subject": "Mathematics",
            "subjectBn": "গণিত",
            "questions": null,
            "topics": [
              {
                "en": "Number system",
                "bn": "সংখ্যা পদ্ধতি"
              },
              {
                "en": "BODMAS",
                "bn": "বোডমাস (BODMAS)"
              },
              {
                "en": "Decimals",
                "bn": "দশমিক"
              },
              {
                "en": "Fractions",
                "bn": "ভগ্নাংশ"
              },
              {
                "en": "LCM, HCF",
                "bn": "ল.সা.গু. ও গ.সা.গু."
              },
              {
                "en": "Ratio and Proportion",
                "bn": "অনুপাত ও সমানুপাত"
              },
              {
                "en": "Percentages",
                "bn": "শতকরা"
              },
              {
                "en": "Mensuration",
                "bn": "পরিমিতি"
              },
              {
                "en": "Time and Work",
                "bn": "সময় ও কার্য"
              },
              {
                "en": "Time and Distance",
                "bn": "সময় ও দূরত্ব"
              },
              {
                "en": "Simple and Compound Interest",
                "bn": "সরল ও চক্রবৃদ্ধি সুদ"
              },
              {
                "en": "Profit and Loss",
                "bn": "লাভ ও ক্ষতি"
              },
              {
                "en": "Algebra",
                "bn": "বীজগণিত"
              },
              {
                "en": "Geometry and Trigonometry",
                "bn": "জ্যামিতি ও ত্রিকোণমিতি"
              },
              {
                "en": "Elementary Statistics",
                "bn": "প্রাথমিক পরিসংখ্যান"
              },
              {
                "en": "Square root",
                "bn": "বর্গমূল"
              },
              {
                "en": "Age Calculations",
                "bn": "বয়স সংক্রান্ত গণনা"
              },
              {
                "en": "Calendar & Clock",
                "bn": "পঞ্জিকা ও ঘড়ি"
              },
              {
                "en": "Pipes & Cistern",
                "bn": "নল ও চৌবাচ্চা"
              }
            ]
          },
          {
            "subject": "Mental Ability",
            "subjectBn": "মানসিক ক্ষমতা",
            "questions": null,
            "topics": [
              {
                "en": "Analogies",
                "bn": "সাদৃশ্য"
              },
              {
                "en": "Completion of Number and Alphabetical Series",
                "bn": "সংখ্যা ও বর্ণানুক্রমিক ধারা সম্পূর্ণ করা"
              },
              {
                "en": "Coding and Decoding",
                "bn": "সংকেত ও সংকেতমোচন"
              },
              {
                "en": "Mathematical Operations",
                "bn": "গাণিতিক ক্রিয়া"
              },
              {
                "en": "Similarities and Differences",
                "bn": "সাদৃশ্য ও বৈসাদৃশ্য"
              },
              {
                "en": "Relationships",
                "bn": "সম্পর্ক নির্ণয়"
              },
              {
                "en": "Analytical Reasoning",
                "bn": "বিশ্লেষণমূলক যুক্তি"
              },
              {
                "en": "Syllogism",
                "bn": "সিলজিজম (ন্যায়)"
              },
              {
                "en": "Jumbling",
                "bn": "জাম্বলিং (অক্ষর-শব্দ সাজানো)"
              },
              {
                "en": "Venn Diagrams",
                "bn": "ভেন চিত্র"
              },
              {
                "en": "Puzzle",
                "bn": "ধাঁধা"
              },
              {
                "en": "Data Sufficiency",
                "bn": "তথ্য পর্যাপ্ততা"
              },
              {
                "en": "Statement-Conclusion",
                "bn": "বিবৃতি ও সিদ্ধান্ত"
              },
              {
                "en": "Statement-Courses of Action",
                "bn": "বিবৃতি ও কার্যপন্থা"
              },
              {
                "en": "Decision Making",
                "bn": "সিদ্ধান্ত গ্রহণ"
              },
              {
                "en": "Maps",
                "bn": "মানচিত্র"
              },
              {
                "en": "Interpretation of Graphs",
                "bn": "লেখচিত্রের ব্যাখ্যা"
              }
            ]
          },
          {
            "subject": "General Science",
            "subjectBn": "সাধারণ বিজ্ঞান",
            "questions": null,
            "topics": [
              {
                "en": "Physics (10th standard level)",
                "bn": "পদার্থবিজ্ঞান (দশম শ্রেণি স্তর)"
              },
              {
                "en": "Chemistry (10th standard level)",
                "bn": "রসায়ন (দশম শ্রেণি স্তর)"
              },
              {
                "en": "Life Sciences (10th standard level)",
                "bn": "জীবন বিজ্ঞান (দশম শ্রেণি স্তর)"
              }
            ]
          },
          {
            "subject": "General Awareness",
            "subjectBn": "সাধারণ জ্ঞান",
            "questions": null,
            "topics": [
              {
                "en": "Current affairs",
                "bn": "সাম্প্রতিক ঘটনা"
              },
              {
                "en": "Science & technology",
                "bn": "বিজ্ঞান ও প্রযুক্তি"
              },
              {
                "en": "Sports",
                "bn": "খেলাধুলা"
              },
              {
                "en": "Culture",
                "bn": "সংস্কৃতি"
              },
              {
                "en": "Personalities",
                "bn": "ব্যক্তিত্ব"
              },
              {
                "en": "Economics",
                "bn": "অর্থনীতি"
              },
              {
                "en": "Politics",
                "bn": "রাজনীতি"
              },
              {
                "en": "Other subject of importance",
                "bn": "অন্যান্য গুরুত্বপূর্ণ বিষয়"
              }
            ]
          }
        ],
        "notes": "CEN 01/2025 (ALP), para 12.1(c): 'Duration: 60 minutes', 'Number of questions: 75, Maximum marks: 75 (@1 mark per question)', 'negative marking @1/3rd marks for each wrong answer'; pass marks UR/EWS 40%, OBC-NCL 30%, SC 30%, ST 25%. CONFLICT WITH THE PORTAL'S ESTABLISHED FIGURES: the CEN gives NO section-wise question split at all - it names four syllabus areas for CBT-1 (Mathematics, Mental Ability, General Science, General Awareness) and only the total of 75. The portal's 20/25/30 Maths/Reasoning/Science split is therefore unverifiable from the CEN and leaves no room for the General Awareness area the CEN does list; per-question counts are set to null here rather than copied from a coaching site. CBT-1 is only a screening test; its marks are not counted in the final panel. Section B is called 'Mental Ability' in this CEN, not 'General Intelligence and Reasoning'. documentDate is the CEN's own 'Date of Indicative Notice in Employment News' (29-03-2025); online applications ran 12-04-2025 to 11-05-2025. ACCESS NOTE: official PDF unreachable from this host; text read from a mirror copy (sources[])."
      },
      {
        "name": "CBT-2 Part-A",
        "sourceUrl": "https://www.rrbcdg.gov.in/uploads/2025/01-ALP/Detailed_CEN_01-2025_ALP.pdf",
        "documentDate": "2025-03-29",
        "verified": true,
        "durationMinutes": 90,
        "negativeMarking": 0.3333,
        "sections": [
          {
            "subject": "Mathematics",
            "subjectBn": "গণিত",
            "questions": null,
            "topics": [
              {
                "en": "Number system",
                "bn": "সংখ্যা পদ্ধতি"
              },
              {
                "en": "BODMAS",
                "bn": "বোডমাস (BODMAS)"
              },
              {
                "en": "Decimals",
                "bn": "দশমিক"
              },
              {
                "en": "Fractions",
                "bn": "ভগ্নাংশ"
              },
              {
                "en": "LCM, HCF",
                "bn": "ল.সা.গু. ও গ.সা.গু."
              },
              {
                "en": "Ratio and Proportion",
                "bn": "অনুপাত ও সমানুপাত"
              },
              {
                "en": "Percentages",
                "bn": "শতকরা"
              },
              {
                "en": "Mensuration",
                "bn": "পরিমিতি"
              },
              {
                "en": "Time and Work",
                "bn": "সময় ও কার্য"
              },
              {
                "en": "Time and Distance",
                "bn": "সময় ও দূরত্ব"
              },
              {
                "en": "Simple and Compound Interest",
                "bn": "সরল ও চক্রবৃদ্ধি সুদ"
              },
              {
                "en": "Profit and Loss",
                "bn": "লাভ ও ক্ষতি"
              },
              {
                "en": "Algebra",
                "bn": "বীজগণিত"
              },
              {
                "en": "Geometry and Trigonometry",
                "bn": "জ্যামিতি ও ত্রিকোণমিতি"
              },
              {
                "en": "Elementary Statistics",
                "bn": "প্রাথমিক পরিসংখ্যান"
              },
              {
                "en": "Square root",
                "bn": "বর্গমূল"
              },
              {
                "en": "Age Calculations",
                "bn": "বয়স সংক্রান্ত গণনা"
              },
              {
                "en": "Calendar & Clock",
                "bn": "পঞ্জিকা ও ঘড়ি"
              },
              {
                "en": "Pipes & Cistern",
                "bn": "নল ও চৌবাচ্চা"
              }
            ]
          },
          {
            "subject": "General Intelligence and Reasoning",
            "subjectBn": "সাধারণ বুদ্ধি ও যুক্তি",
            "questions": null,
            "topics": [
              {
                "en": "Analogies",
                "bn": "সাদৃশ্য"
              },
              {
                "en": "Completion of Number and Alphabetical Series",
                "bn": "সংখ্যা ও বর্ণানুক্রমিক ধারা সম্পূর্ণ করা"
              },
              {
                "en": "Coding and Decoding",
                "bn": "সংকেত ও সংকেতমোচন"
              },
              {
                "en": "Mathematical Operations",
                "bn": "গাণিতিক ক্রিয়া"
              },
              {
                "en": "Similarities and Differences",
                "bn": "সাদৃশ্য ও বৈসাদৃশ্য"
              },
              {
                "en": "Relationships",
                "bn": "সম্পর্ক নির্ণয়"
              },
              {
                "en": "Analytical Reasoning",
                "bn": "বিশ্লেষণমূলক যুক্তি"
              },
              {
                "en": "Syllogism",
                "bn": "সিলজিজম (ন্যায়)"
              },
              {
                "en": "Jumbling",
                "bn": "জাম্বলিং (অক্ষর-শব্দ সাজানো)"
              },
              {
                "en": "Venn Diagrams",
                "bn": "ভেন চিত্র"
              },
              {
                "en": "Puzzle",
                "bn": "ধাঁধা"
              },
              {
                "en": "Data Sufficiency",
                "bn": "তথ্য পর্যাপ্ততা"
              },
              {
                "en": "Statement-Conclusion",
                "bn": "বিবৃতি ও সিদ্ধান্ত"
              },
              {
                "en": "Statement-Courses of Action",
                "bn": "বিবৃতি ও কার্যপন্থা"
              },
              {
                "en": "Decision Making",
                "bn": "সিদ্ধান্ত গ্রহণ"
              },
              {
                "en": "Maps",
                "bn": "মানচিত্র"
              },
              {
                "en": "Interpretation of Graphs",
                "bn": "লেখচিত্রের ব্যাখ্যা"
              }
            ]
          },
          {
            "subject": "Basic Science and Engineering",
            "subjectBn": "মৌলিক বিজ্ঞান ও ইঞ্জিনিয়ারিং",
            "questions": null,
            "topics": [
              {
                "en": "Engineering Drawing (Projections, Views, Drawing Instruments, Lines, Geometric figures, Symbolic Representation)",
                "bn": "ইঞ্জিনিয়ারিং ড্রয়িং (প্রক্ষেপণ, দৃশ্য, ড্রয়িং যন্ত্রপাতি, রেখা, জ্যামিতিক আকৃতি, সংকেতচিহ্ন)"
              },
              {
                "en": "Units",
                "bn": "একক"
              },
              {
                "en": "Measurements",
                "bn": "পরিমাপ"
              },
              {
                "en": "Mass Weight and Density",
                "bn": "ভর, ওজন ও ঘনত্ব"
              },
              {
                "en": "Work Power and Energy",
                "bn": "কার্য, ক্ষমতা ও শক্তি"
              },
              {
                "en": "Speed and Velocity",
                "bn": "দ্রুতি ও বেগ"
              },
              {
                "en": "Heat and Temperature",
                "bn": "তাপ ও উষ্ণতা"
              },
              {
                "en": "Basic Electricity",
                "bn": "প্রাথমিক বিদ্যুৎ"
              },
              {
                "en": "Levers and Simple Machines",
                "bn": "লিভার ও সরল যন্ত্র"
              },
              {
                "en": "Occupational Safety and Health",
                "bn": "পেশাগত নিরাপত্তা ও স্বাস্থ্য"
              },
              {
                "en": "Environment Education",
                "bn": "পরিবেশ শিক্ষা"
              },
              {
                "en": "IT Literacy",
                "bn": "তথ্যপ্রযুক্তি সাক্ষরতা"
              }
            ]
          }
        ],
        "notes": "CEN 01/2025, para 12.2(g): CBT-2 has two parts - Part-A 90 minutes / 100 questions and Part-B 60 minutes / 75 questions (total 2 hours 30 minutes, 175 questions), -1/3 for wrong answers in both parts. Only Part-A marks count for shortlisting; Part-A qualifying marks UR/EWS 40%, OBC-NCL/SC 30%, ST 25%, plus 35% in Part-B. The CEN gives no section-wise split inside Part-A, so each section's question count is null. Topics are exactly the three headed lists (A Mathematics, B General Intelligence and Reasoning, C Basic Science and Engineering) printed in the CEN."
      },
      {
        "name": "CBT-2 Part-B (qualifying trade test)",
        "sourceUrl": "https://www.rrbcdg.gov.in/uploads/2025/01-ALP/Detailed_CEN_01-2025_ALP.pdf",
        "documentDate": "2025-03-29",
        "verified": true,
        "durationMinutes": 60,
        "negativeMarking": 0.3333,
        "sections": [
          {
            "subject": "Trade / technical subject (DGT trade syllabus)",
            "subjectBn": "ট্রেড / কারিগরি বিষয় (DGT ট্রেড সিলেবাস)",
            "questions": null,
            "topics": [
              {
                "en": "Trade syllabus prescribed by Directorate General of Training (dgt.gov.in), chosen from the candidate's qualification group",
                "bn": "ডিজিটিএ (DGT, dgt.gov.in) নির্ধারিত ট্রেড সিলেবাস – প্রার্থীর যোগ্যতা অনুযায়ী নির্বাচিত"
              }
            ]
          }
        ],
        "notes": "CEN 01/2025, para 12.2(g)(vi): Part-B is 'only a qualifying test', 60 minutes and 75 questions, questions from the trade syllabi prescribed by the Directorate General of Training (dgt.gov.in); qualifying 35% for all candidates; candidates with ITI/trade apprenticeship answer their own trade, degree/diploma holders pick a trade from the CEN's qualification-wise grouping table. The CEN does not print the trade syllabus itself - it points to DGT - so no topic list is invented. -1/3 applies in CBT-2 including Part-B per para 12.2(g)(iii)."
      }
    ]
  }
}
;

export const SYLLABUS_SOURCES: SyllabusSource[] = 
[
  {
    "exam": "wbssc-ssc",
    "url": "https://old.westbengalssc.com/sscorg/wbssc/download/notice/SYLLABUS%20_GROUP-C.pdf",
    "fetched": true,
    "httpStatus": 200
  },
  {
    "exam": "wbssc-ssc",
    "url": "https://old.westbengalssc.com/sscorg/wbssc/download/notice/SYLLABUS%20_GROUP-D.pdf",
    "fetched": true,
    "httpStatus": 200
  },
  {
    "exam": "wbssc-ssc",
    "url": "https://old.westbengalssc.com/sscorg/wbssc/download/notice/NoticeSyllabusClerk_GroupD1stSLST_NTS%202025_18_Nov_2025.pdf",
    "fetched": true,
    "httpStatus": 200
  },
  {
    "exam": "wbssc-ssc",
    "url": "https://old.westbengalssc.com/sscorg/wbssc/download/notice/Notification_1stSLST_2025_NTS_09_October_2025.pdf",
    "fetched": true,
    "httpStatus": 200
  },
  {
    "exam": "wbssc-ssc",
    "url": "https://old.westbengalssc.com/sscorg/wbssc/download/notice/WBSSC%20Rules(NT),%202025(Gr%20C,%20Gr%20D,%20Lib).pdf",
    "fetched": true,
    "httpStatus": 200
  },
  {
    "exam": "rrb-ntpc",
    "url": "https://www.rrbcdg.gov.in/uploads/202405/Detailed%20CEN%2005-2024%20NTPC.pdf",
    "fetched": false,
    "httpStatus": 0
  },
  {
    "exam": "rrb-ntpc",
    "url": "https://sarkariresult.study/media/post/documents/RRB-NTPC-CEN_05-2024-Detailed-Notification.pdf",
    "fetched": true,
    "httpStatus": 200
  },
  {
    "exam": "rrb-ntpc",
    "url": "https://www.rrbcdg.gov.in/uploads/2024/06-NTPCUG/Detailed%20CEN%2006-2024%20NTPC.pdf",
    "fetched": false,
    "httpStatus": 0
  },
  {
    "exam": "rrb-group-d",
    "url": "https://www.rrbcdg.gov.in/uploads/2024/08-LVL1/CEN%202024-08%20Level-1.pdf",
    "fetched": false,
    "httpStatus": 0
  },
  {
    "exam": "rrb-group-d",
    "url": "https://download.oliveboard.in/pdf/RRB-Group-D-Syllabus-2025.pdf",
    "fetched": true,
    "httpStatus": 200
  },
  {
    "exam": "rrb-alp",
    "url": "https://www.rrbcdg.gov.in/uploads/2025/01-ALP/Detailed_CEN_01-2025_ALP.pdf",
    "fetched": false,
    "httpStatus": 0
  },
  {
    "exam": "rrb-alp",
    "url": "https://examlover.com/wp-content/uploads/2025/04/RRB-ALP-CEN-01-2025.pdf",
    "fetched": true,
    "httpStatus": 200
  }
]
;
