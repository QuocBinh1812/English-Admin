import { CrudPage, linesToText, textToLines, type CrudConfig, type Field } from "../crud";
import { formatDate, LEVELS, type CefrLevel } from "../lib";
import { Badge } from "../ui";

const levelOptions = LEVELS.map((level) => ({ value: level, label: level }));

const ICONS = [
  "audio", "baby", "book", "briefcase", "chat", "coffee", "cpu", "film", "flag", "flask", "graduation",
  "heart", "landmark", "leaf", "lightbulb", "mic", "music", "newspaper", "paw", "plane", "radio", "tv", "utensils",
];

// ---- Topics ----

interface TopicRow {
  slug: string;
  name: string;
  icon: string;
  sortOrder: number;
  lessonCount: number;
}

const topics: CrudConfig<TopicRow> = {
  title: "Chủ đề",
  lead: "Nhóm chủ đề hiển thị ở thư viện bài học. Chủ đề đang có bài thì không xóa được.",
  queryKey: ["admin", "topics"],
  listPath: "/admin/topics",
  createPath: "/admin/topics",
  itemPath: (row) => `/admin/topics/${row.slug}`,
  rowId: (row) => row.slug,
  rowLabel: (row) => row.name,
  newLabel: "Thêm chủ đề",
  searchText: (row) => `${row.name} ${row.slug}`,
  columns: [
    { label: "#", render: (row) => row.sortOrder, width: "3rem" },
    { label: "Tên", render: (row) => <strong>{row.name}</strong> },
    { label: "Mã", render: (row) => <code>{row.slug}</code> },
    { label: "Biểu tượng", render: (row) => row.icon },
    { label: "Số bài", render: (row) => row.lessonCount, width: "5rem" },
  ],
  fields: [
    { name: "slug", label: "Mã (đường dẫn)", placeholder: "vd: travel-english", createOnly: true, required: true, hint: "Chữ thường, số, dấu gạch ngang. Không đổi được sau khi tạo." },
    { name: "name", label: "Tên", required: true },
    { name: "icon", label: "Biểu tượng", kind: "select", options: ICONS.map((icon) => ({ value: icon, label: icon })) },
    { name: "sortOrder", label: "Thứ tự", kind: "number" },
  ],
  empty: () => ({ slug: "", name: "", icon: "book", sortOrder: "" }),
  toDraft: (row) => ({ slug: row.slug, name: row.name, icon: row.icon, sortOrder: String(row.sortOrder) }),
  toBody: (draft, creating) => ({
    ...(creating ? { slug: String(draft.slug).trim() } : {}),
    name: draft.name,
    icon: draft.icon,
    ...(String(draft.sortOrder).trim() ? { sortOrder: Number(draft.sortOrder) } : {}),
  }),
  deleteBlocked: (row) => (row.lessonCount ? `Đang có ${row.lessonCount} bài dùng chủ đề này.` : null),
};

export function TopicsPage() {
  return <CrudPage config={topics} />;
}

// ---- Collections ----

interface CollectionRow {
  slug: string;
  name: string;
  description: string;
  lessonCount: number;
}

const collections: CrudConfig<CollectionRow> = {
  title: "Bộ sưu tập",
  lead: "Mỗi bài học thuộc một bộ sưu tập. Bộ đang có bài thì không xóa được.",
  queryKey: ["admin", "collections"],
  listPath: "/admin/collections",
  createPath: "/admin/collections",
  itemPath: (row) => `/admin/collections/${row.slug}`,
  rowId: (row) => row.slug,
  rowLabel: (row) => row.name,
  newLabel: "Thêm bộ sưu tập",
  searchText: (row) => `${row.name} ${row.slug} ${row.description}`,
  columns: [
    { label: "Tên", render: (row) => <strong>{row.name}</strong> },
    { label: "Mã", render: (row) => <code>{row.slug}</code> },
    { label: "Mô tả", render: (row) => row.description },
    { label: "Số bài", render: (row) => row.lessonCount, width: "5rem" },
  ],
  fields: [
    { name: "slug", label: "Mã (đường dẫn)", placeholder: "vd: kids-stories", createOnly: true, required: true },
    { name: "name", label: "Tên", required: true },
    { name: "description", label: "Mô tả", kind: "textarea" },
  ],
  empty: () => ({ slug: "", name: "", description: "" }),
  toDraft: (row) => ({ slug: row.slug, name: row.name, description: row.description }),
  toBody: (draft, creating) => ({
    ...(creating ? { slug: String(draft.slug).trim() } : {}),
    name: draft.name,
    description: draft.description,
  }),
  deleteBlocked: (row) => (row.lessonCount ? `Đang có ${row.lessonCount} bài trong bộ này.` : null),
};

export function CollectionsPage() {
  return <CrudPage config={collections} />;
}

// ---- Vocabulary ----

interface VocabRow {
  id: string;
  word: string;
  ipa: string;
  meaning: string;
  example: string;
  exampleVi: string;
  topic: string;
  level: CefrLevel;
  pos: string;
  definition: string;
  emoji: string;
  deck: string;
  group: string;
  savedBy: number;
}

const deckOptions = [
  { value: "", label: "Không, chỉ theo chủ đề" },
  { value: "common-1000", label: "1000 từ tiếng Anh thông dụng" },
  { value: "talk", label: "Mẫu câu giao tiếp" },
  { value: "lesson", label: "Từ học viên lưu từ bài học" },
];

const posOptions = [
  { value: "", label: "Chưa ghi" },
  { value: "noun", label: "Danh từ" },
  { value: "verb", label: "Động từ" },
  { value: "adjective", label: "Tính từ" },
  { value: "adverb", label: "Trạng từ" },
  { value: "preposition", label: "Giới từ" },
  { value: "conjunction", label: "Liên từ" },
  { value: "pronoun", label: "Đại từ" },
  { value: "number", label: "Số từ" },
  { value: "phrase", label: "Mẫu câu" },
];

const vocab: CrudConfig<VocabRow> = {
  title: "Từ vựng",
  lead: "Kho từ cho mục Từ vựng, Ôn tập và trò chơi. 8 từ đầu danh sách dùng cho trò Đoán nghĩa nhanh; câu Chọn nghĩa trong Bài học tương tác lấy từ theo chủ đề.",
  queryKey: ["admin", "vocab"],
  listPath: "/admin/vocab",
  createPath: "/admin/vocab",
  itemPath: (row) => `/admin/vocab/${row.id}`,
  rowId: (row) => row.id,
  rowLabel: (row) => row.word,
  newLabel: "Thêm từ",
  searchText: (row) => `${row.word} ${row.meaning} ${row.topic} ${row.level}`,
  columns: [
    { label: "Từ", render: (row) => <strong>{row.word}</strong> },
    { label: "Phiên âm", render: (row) => <span className="muted">{row.ipa}</span> },
    { label: "Nghĩa", render: (row) => row.meaning },
    { label: "Chủ đề", render: (row) => row.topic },
    { label: "Cấp", render: (row) => row.level, width: "3.5rem" },
    { label: "Đã lưu", render: (row) => row.savedBy, width: "4.5rem" },
  ],
  fields: [
    { name: "word", label: "Từ", required: true },
    { name: "ipa", label: "Phiên âm IPA", placeholder: "/ˈwɜːd/" },
    { name: "meaning", label: "Nghĩa tiếng Việt", required: true },
    { name: "example", label: "Câu ví dụ", kind: "textarea" },
    { name: "exampleVi", label: "Dịch câu ví dụ", kind: "textarea", hint: "Có bản dịch và dài 4 đến 9 từ thì câu được dùng trong trò Mèo Qua Đầm Sen." },
    { name: "topic", label: "Chủ đề", required: true, placeholder: "vd: Du lịch" },
    { name: "level", label: "Trình độ", kind: "select", options: levelOptions },
    { name: "pos", label: "Loại từ", kind: "select", options: posOptions },
    { name: "definition", label: "Định nghĩa tiếng Anh", kind: "textarea", hint: "Viết ngắn, dễ hiểu và không dùng lại chính từ đó." },
    { name: "emoji", label: "Hình (emoji)", placeholder: "🍎", hint: "Để trống nếu không có hình hợp." },
    { name: "deck", label: "Bộ thẻ", kind: "select", options: deckOptions },
    { name: "group", label: "Nhóm trong bộ thẻ", placeholder: "vd: Ăn uống", hint: "Ghi đúng tên nhóm đang có, hoặc tên mới để tạo nhóm mới. Để trống thì dùng tên chủ đề." },
  ],
  empty: () => ({ word: "", ipa: "", meaning: "", example: "", exampleVi: "", topic: "", level: "A2", pos: "", definition: "", emoji: "", deck: "", group: "" }),
  toDraft: (row) => ({
    word: row.word,
    ipa: row.ipa,
    meaning: row.meaning,
    example: row.example,
    exampleVi: row.exampleVi,
    topic: row.topic,
    level: row.level,
    pos: row.pos,
    definition: row.definition,
    emoji: row.emoji,
    deck: row.deck,
    group: row.group,
  }),
  toBody: (draft) => ({
    word: draft.word,
    ipa: draft.ipa,
    meaning: draft.meaning,
    example: draft.example,
    exampleVi: draft.exampleVi,
    topic: draft.topic,
    level: draft.level,
    pos: draft.pos,
    definition: draft.definition,
    emoji: draft.emoji,
    deck: draft.deck,
    group: draft.group,
  }),
};

export function VocabPage() {
  return <CrudPage config={vocab} />;
}

// ---- Podcasts & stories ----

interface ListenRow {
  id: string;
  title: string;
  level: CefrLevel;
  minutes: number;
  summary: string;
  lines: string[];
}

const listenFields: Field[] = [
  { name: "title", label: "Tên", required: true },
  { name: "summary", label: "Tóm tắt (tiếng Việt)", kind: "textarea" },
  { name: "level", label: "Trình độ", kind: "select", options: levelOptions },
  { name: "minutes", label: "Số phút", kind: "number", required: true },
  { name: "lines", label: "Nội dung", kind: "lines", required: true, hint: "Mỗi dòng là một câu. Ứng dụng đọc từng câu bằng giọng máy." },
];

function listenConfig(kind: "podcast" | "story"): CrudConfig<ListenRow> {
  const podcast = kind === "podcast";
  return {
    title: podcast ? "Podcast" : "Truyện",
    lead: podcast ? "Các bài podcast ngắn trong mục Nghe." : "Truyện ngắn đọc chậm trong mục Nghe.",
    queryKey: ["admin", "listen", kind],
    listPath: `/admin/listen/${kind}`,
    createPath: `/admin/listen/${kind}`,
    itemPath: (row) => `/admin/listen/${kind}/${row.id}`,
    rowId: (row) => row.id,
    rowLabel: (row) => row.title,
    newLabel: podcast ? "Thêm podcast" : "Thêm truyện",
    searchText: (row) => `${row.title} ${row.summary}`,
    columns: [
      { label: "Tên", render: (row) => <strong>{row.title}</strong> },
      { label: "Tóm tắt", render: (row) => row.summary },
      { label: "Cấp", render: (row) => row.level, width: "3.5rem" },
      { label: "Phút", render: (row) => row.minutes, width: "3.5rem" },
      { label: "Câu", render: (row) => row.lines.length, width: "3.5rem" },
    ],
    fields: listenFields,
    empty: () => ({ title: "", summary: "", level: "A2", minutes: "3", lines: "" }),
    toDraft: (row) => ({ title: row.title, summary: row.summary, level: row.level, minutes: String(row.minutes), lines: linesToText(row.lines) }),
    toBody: (draft) => ({
      title: draft.title,
      summary: draft.summary,
      level: draft.level,
      minutes: Number(draft.minutes),
      lines: textToLines(String(draft.lines)),
    }),
  };
}

const podcasts = listenConfig("podcast");
const stories = listenConfig("story");

export function PodcastsPage() {
  return <CrudPage key="podcast" config={podcasts} />;
}

export function StoriesPage() {
  return <CrudPage key="story" config={stories} />;
}

// ---- Users ----

interface UserRow {
  id: string;
  displayName: string;
  email: string;
  level: CefrLevel;
  dailyGoalMinutes: number;
  isPro: boolean;
  sessions: number;
  minutes: number;
  lastActiveAt: string | null;
  savedWords: number;
  posts: number;
}

const users: CrudConfig<UserRow> = {
  title: "Người dùng",
  lead: "Chỉ tài khoản học viên. Tài khoản quản trị là loại riêng, không nằm trong danh sách này. Xóa học viên sẽ xóa luôn lịch sử học, thẻ ôn và bài viết của họ.",
  queryKey: ["admin", "users"],
  listPath: "/admin/users",
  itemPath: (row) => `/admin/users/${row.id}`,
  rowId: (row) => row.id,
  rowLabel: (row) => row.displayName,
  searchText: (row) => `${row.displayName} ${row.email} ${row.id}`,
  columns: [
    {
      label: "Tên",
      render: (row) => (
        <span className="row">
          <strong>{row.displayName}</strong>
          {row.isPro && <Badge tone="amber">Pro</Badge>}
        </span>
      ),
    },
    { label: "Email", render: (row) => row.email || <span className="muted">—</span> },
    { label: "Cấp", render: (row) => row.level, width: "3.5rem" },
    { label: "Buổi học", render: (row) => row.sessions, width: "5rem" },
    { label: "Phút", render: (row) => row.minutes, width: "4rem" },
    { label: "Từ đã lưu", render: (row) => row.savedWords, width: "5rem" },
    { label: "Hoạt động gần nhất", render: (row) => formatDate(row.lastActiveAt) },
  ],
  fields: [
    { name: "displayName", label: "Tên hiển thị", required: true },
    { name: "email", label: "Email" },
    { name: "level", label: "Trình độ", kind: "select", options: levelOptions },
    { name: "dailyGoalMinutes", label: "Mục tiêu mỗi ngày (phút)", kind: "number", required: true },
    { name: "isPro", label: "Tài khoản Pro", kind: "checkbox" },
  ],
  empty: () => ({ displayName: "", email: "", level: "A2", dailyGoalMinutes: "15", isPro: false }),
  toDraft: (row) => ({
    displayName: row.displayName,
    email: row.email,
    level: row.level,
    dailyGoalMinutes: String(row.dailyGoalMinutes),
    isPro: row.isPro,
  }),
  toBody: (draft) => ({
    displayName: draft.displayName,
    email: draft.email,
    level: draft.level,
    dailyGoalMinutes: Number(draft.dailyGoalMinutes),
    isPro: draft.isPro === true,
  }),
};

export function UsersPage() {
  return <CrudPage config={users} />;
}
