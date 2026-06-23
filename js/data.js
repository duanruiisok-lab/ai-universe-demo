const XP_PER_QUESTION = 10;
const STORAGE_KEY = "ai-universe-progress-v1";
const CSV_PATH = "./data/questions/ai_universe_questions.csv";
const FIRST_UNIT_ID = 1;
const FIRST_UNIT_CARDS_PATH = "./data/cards/large_model_cards.json";
const FIRST_UNIT_QUESTIONS_PATH = "./data/questions/first_unit_v2.json";
const FIRST_UNIT_TASK_PATH = "./data/tasks/large_model_task.json";
const FIRST_UNIT_PASS_SCORE = 80;
/** V2 第一章当前仅开放第一单元 */
const MAX_OPEN_UNIT_ID = 1;
const AWAKENING_UNIT_ID = 10;
const AWAKENING_SURVEY_URL = "https://wj.qq.com/s2/27088798/c5e6/";
/** 设为 true 时启动后解锁全部单元（仅本地体验用，上线前改回 false） */
const DEV_UNLOCK_ALL = false;

const UNIT_META = [
  { id: 1, csvKey: "初次链接", displayName: "初次连接" },
  { id: 2, csvKey: "AI到底是谁", displayName: "AI是谁" },
  { id: 3, csvKey: "AI超能力", displayName: "能力放大器" },
  { id: 4, csvKey: "驾驭AI", displayName: "AI会犯错" },
  { id: 5, csvKey: "第一次召唤AI", displayName: "驾驭AI" },
  { id: 6, csvKey: "和AI好好说话", displayName: "第一次召唤" },
  { id: 7, csvKey: "AI为什么听不懂你", displayName: "和AI说话" },
  { id: 8, csvKey: "让AI成为专家", displayName: "AI为什么听不懂" },
  { id: 9, csvKey: "AI协作术", displayName: "AI协作术" },
  { id: 10, csvKey: "AI觉醒", displayName: "AI觉醒" }
];

const DEFAULT_FEEDBACK = {
  correct: {
    title: "太棒了！",
    message: "太棒了！你对 AI 的理解越来越清晰了。",
    icon: "🎉"
  },
  wrong: {
    title: "没关系",
    message: "没关系，这题正好帮你补上一个认知点。",
    icon: "💡"
  }
};

const OPTION_KEYS = ["选项A", "选项B", "选项C", "选项D", "选项E", "选项F"];
const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];
