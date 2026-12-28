import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "../api";
import { LEARNER, formatDate, messageOf } from "../lib";
import { Badge, PageHeader, QueryState } from "../ui";

interface Phrase {
  id?: string;
  en: string;
  vi: string;
}

interface Dialogue {
  id?: string;
  line: string;
  lineVi: string;
  reply: string;
  wrong: string[];
}

interface UnitStats {
  plays: number;
  players: number;
  avgAccuracy: number | null;
  avgDurationSec: number | null;
  lastAt: string | null;
  openReports: number;
}

interface Unit {
  id: string;
  title: string;
  description: string;
  emoji: string;
  topics: string[];
  phrases: Phrase[];
  dialogues: Dialogue[];
  active: boolean;
  sortOrder: number;
  vocabCount: number;
  lessonCount: number;
  stats: UnitStats;
}

interface UnitList {
  topics: { name: string; count: number }[];
  units: Unit[];
}

interface Report {
  unitId: string;
  unitTitle: string | null;
  exerciseId: string;
  exercise: { kind: keyof typeof KIND_LABEL; prompt: string; answer: string } | null;
  easy: number;
  hard: number;
  report: number;
  resolved: boolean;
  learners: string[];
  lastAt: string;
}

interface Stats {
  totals: { plays: number; players: number; xp: number; avgAccuracy: number | null; openReports: number };
  days: { day: string; plays: number; players: number; xp: number }[];
}

type Tab = "units" | "reports" | "stats";

const TABS: { value: Tab; label: string }[] = [
  { value: "units", label: "Bài học" },
  { value: "reports", label: "Báo cáo" },
  { value: "stats", label: "Thống kê" },
];

const KIND_LABEL = {
  translate: "Ghép ô chữ",
  meaning: "Chọn nghĩa",
  dialogue: "Hội thoại",
  listen: "Nghe và điền",
  match: "Chọn cặp từ",
  speak: "Đọc câu này",
  gap: "Nhập từ còn thiếu",
  dictation: "Nghe và viết lại",
} as const;

const unitsKey = ["admin", "games", "units"] as const;

function duration(sec: number | null) {
  if (sec == null) return "—";
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export function GamesPage() {
  const [tab, setTab] = useState<Tab>("units");
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <>
      <PageHeader
        title="Nhiệm vụ"
        lead="Soạn các bài trong lộ trình ở trang Nhiệm vụ: câu ghép ô chữ, hội thoại và chủ đề từ vựng cho câu chọn nghĩa. Xem báo cáo của học viên và số liệu."
      >
        <div className="tabs">
          {TABS.map((item) => (
            <button key={item.value} type="button" className={item.value === tab ? "" : "outline"} onClick={() => setTab(item.value)}>
              {item.label}
            </button>
          ))}
        </div>
      </PageHeader>
      {tab === "units" && <UnitsTab selected={selected} onSelect={setSelected} />}
      {tab === "reports" && (
        <ReportsTab
          onEdit={(unitId) => {
            setSelected(unitId);
            setTab("units");
          }}
        />
      )}
      {tab === "stats" && <StatsTab />}
    </>
  );
}

// ---- Units ----

function UnitsTab({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const query = useQuery({ queryKey: unitsKey, queryFn: () => apiGet<UnitList>("/admin/games/units") });
  const [creating, setCreating] = useState(false);
  const unit = query.data?.units.find((item) => item.id === selected);

  return (
    <QueryState query={query}>
      {query.data && (
        <div className="split wide">
          <section className="panel">
            <div className="toolbar">
              <span className="muted">{query.data.units.length} bài · học viên thấy theo thứ tự này</span>
              <button
                type="button"
                className="small"
                style={{ marginLeft: "auto" }}
                onClick={() => {
                  onSelect(null);
                  setCreating(true);
                }}
              >
                + Thêm bài
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bài</th>
                    <th>Nội dung</th>
                    <th>Lượt chơi</th>
                    <th>Đúng TB</th>
                    <th>Báo cáo</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.units.map((item) => (
                    <tr
                      key={item.id}
                      className={item.id === selected ? "active" : ""}
                      onClick={() => {
                        setCreating(false);
                        onSelect(item.id);
                      }}
                    >
                      <td>
                        <strong>
                          {item.emoji} {item.title}
                        </strong>
                        <div className="row">
                          <code>{item.id}</code>
                          {!item.active && <Badge tone="amber">Đang ẩn</Badge>}
                        </div>
                      </td>
                      <td className="muted">
                        <strong>{item.lessonCount} bài</strong> · {item.phrases.length} câu · {item.dialogues.length} hội thoại · {item.vocabCount} từ
                      </td>
                      <td>
                        {item.stats.plays}
                        <div className="hint">{item.stats.players} học viên</div>
                      </td>
                      <td>{item.stats.avgAccuracy == null ? "—" : `${item.stats.avgAccuracy}%`}</td>
                      <td>{item.stats.openReports ? <Badge tone="amber">{item.stats.openReports}</Badge> : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {creating ? (
            <UnitEditor
              key="new"
              unit={null}
              topics={query.data.topics}
              nextOrder={query.data.units.length}
              onSaved={(id) => {
                setCreating(false);
                onSelect(id);
              }}
              onRemoved={() => setCreating(false)}
            />
          ) : unit ? (
            <UnitEditor
              key={unit.id}
              unit={unit}
              topics={query.data.topics}
              nextOrder={query.data.units.length}
              onSaved={onSelect}
              onRemoved={() => onSelect(null)}
            />
          ) : (
            <p className="panel pad muted">Chọn một bài để sửa, hoặc bấm “Thêm bài”.</p>
          )}
        </div>
      )}
    </QueryState>
  );
}

/** Mirrors the API: three sentences per lesson, a one-sentence tail joins the lesson before it. */
function lessonCount(phrases: number) {
  const count = Math.ceil(phrases / 3);
  return count > 1 && phrases % 3 === 1 ? count - 1 : count;
}

function readiness(phrases: Phrase[], dialogues: Dialogue[], vocab: number) {
  const notes: string[] = [];
  if (phrases.length < 3) notes.push(`Cần ít nhất 3 câu ghép chữ cho một bài học, chủ đề mới có ${phrases.length}.`);
  if (dialogues.length < 2) notes.push(`Mỗi bài học dùng 2 hội thoại, chủ đề mới có ${dialogues.length}.`);
  if (vocab < 3) notes.push("Chủ đề từ vựng cần ít nhất 3 từ thì mới có câu chọn nghĩa.");
  return notes;
}

function UnitEditor({
  unit,
  topics,
  nextOrder,
  onSaved,
  onRemoved,
}: {
  unit: Unit | null;
  topics: { name: string; count: number }[];
  nextOrder: number;
  onSaved: (id: string) => void;
  onRemoved: () => void;
}) {
  const client = useQueryClient();
  const [id, setId] = useState(unit?.id ?? "");
  const [title, setTitle] = useState(unit?.title ?? "");
  const [description, setDescription] = useState(unit?.description ?? "");
  const [emoji, setEmoji] = useState(unit?.emoji ?? "🎯");
  const [sortOrder, setSortOrder] = useState(String(unit?.sortOrder ?? nextOrder));
  const [active, setActive] = useState(unit?.active ?? false);
  const [chosen, setChosen] = useState<string[]>(unit?.topics ?? []);
  const [phrases, setPhrases] = useState<Phrase[]>(unit?.phrases ?? [{ en: "", vi: "" }]);
  const [dialogues, setDialogues] = useState<Dialogue[]>(unit?.dialogues ?? []);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const vocab = chosen.reduce((sum, name) => sum + (topics.find((topic) => topic.name === name)?.count ?? 0), 0);
  const notes = readiness(phrases, dialogues, vocab);

  const save = useMutation({
    mutationFn: () => {
      const body = {
        title,
        description,
        emoji,
        active,
        sortOrder: Number(sortOrder),
        topics: chosen,
        phrases: phrases.map((phrase) => ({ ...phrase, en: phrase.en.trim(), vi: phrase.vi.trim() })),
        dialogues: dialogues.map((item) => ({ ...item, wrong: item.wrong.map((w) => w.trim()).filter(Boolean) })),
      };
      return unit
        ? apiSend<Unit>(`/admin/games/units/${unit.id}`, "PUT", body)
        : apiSend<Unit>("/admin/games/units", "POST", { ...body, id: id.trim() });
    },
    onSuccess: async (saved) => {
      setError("");
      setNotice(unit ? "Đã lưu bài." : "Đã tạo bài.");
      await client.invalidateQueries({ queryKey: ["admin", "games"] });
      onSaved(saved.id);
    },
    onError: (err) => {
      setNotice("");
      setError(messageOf(err));
    },
  });

  const remove = useMutation({
    mutationFn: () => apiSend(`/admin/games/units/${unit?.id}`, "DELETE"),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin", "games"] });
      onRemoved();
    },
    onError: (err) => setError(messageOf(err)),
  });

  function patchPhrase(index: number, next: Partial<Phrase>) {
    setPhrases((list) => list.map((item, i) => (i === index ? { ...item, ...next } : item)));
  }

  function patchDialogue(index: number, next: Partial<Dialogue>) {
    setDialogues((list) => list.map((item, i) => (i === index ? { ...item, ...next } : item)));
  }

  return (
    <form
      className="panel form"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <div className="row between">
        <h2 style={{ margin: 0 }}>{unit ? `${unit.emoji} ${unit.title}` : "Bài mới"}</h2>
        {unit?.active && (
          <a className="outline small" href={`${LEARNER}/games?unit=${unit.id}`} target="_blank" rel="noreferrer">
            Chơi thử ↗
          </a>
        )}
      </div>

      <div className="grid3">
        <label>
          Mã bài
          <input
            value={id}
            onChange={(event) => setId(event.target.value.toLowerCase())}
            placeholder="vd. hotel"
            pattern="[a-z]{2,20}"
            title="2–20 chữ thường không dấu"
            disabled={Boolean(unit)}
            required
          />
        </label>
        <label>
          Biểu tượng
          <input value={emoji} onChange={(event) => setEmoji(event.target.value)} maxLength={8} required />
        </label>
        <label>
          Thứ tự
          <input type="number" min={0} value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} required />
        </label>
      </div>
      <label>
        Tên bài
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} required />
      </label>
      <label>
        Mô tả ngắn
        <input value={description} onChange={(event) => setDescription(event.target.value)} maxLength={200} />
      </label>
      <label className="check">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
        Hiện cho học viên
      </label>

      <div className="field">
        Chủ đề từ vựng cho câu “Chọn nghĩa đúng”
        <div className="chips">
          {topics.map((topic) => {
            const on = chosen.includes(topic.name);
            return (
              <button
                key={topic.name}
                type="button"
                className={`chip${on ? " on" : ""}`}
                aria-pressed={on}
                onClick={() =>
                  setChosen((list) => (on ? list.filter((name) => name !== topic.name) : [...list, topic.name]))
                }
              >
                {topic.name} · {topic.count}
              </button>
            );
          })}
        </div>
        <span className="hint">Từ lấy từ mục Từ vựng. Đã chọn {vocab} từ.</span>
      </div>

      <fieldset className="question">
        <legend>Câu ghép ô chữ ({phrases.length})</legend>
        <p className="hint" style={{ margin: 0 }}>
          Học viên thấy một vế và ghép lại vế kia bằng ô chữ, mỗi ô là một từ. Tối đa 12 từ mỗi câu. Cứ 3 câu
          theo thứ tự này thành một bài trên lộ trình: hiện có <strong>{lessonCount(phrases.length)} bài</strong>{" "}
          và một bài ôn tập cuối chủ đề.
        </p>
        {phrases.map((phrase, index) => (
          <div key={phrase.id ?? `new-${index}`} className="pair">
            <input
              aria-label={`Câu ${index + 1} tiếng Anh`}
              placeholder="Tiếng Anh, vd. Coffee or tea?"
              value={phrase.en}
              onChange={(event) => patchPhrase(index, { en: event.target.value })}
              required
            />
            <input
              aria-label={`Câu ${index + 1} tiếng Việt`}
              placeholder="Tiếng Việt, vd. Cà phê hay trà?"
              value={phrase.vi}
              onChange={(event) => patchPhrase(index, { vi: event.target.value })}
              required
            />
            <button
              type="button"
              className="icon"
              aria-label={`Xóa câu ${index + 1}`}
              disabled={phrases.length <= 1}
              onClick={() => setPhrases((list) => list.filter((_, i) => i !== index))}
            >
              ×
            </button>
          </div>
        ))}
        <button type="button" className="ghost" onClick={() => setPhrases((list) => [...list, { en: "", vi: "" }])}>
          + Thêm câu
        </button>
      </fieldset>

      <fieldset className="question">
        <legend>Hội thoại ({dialogues.length})</legend>
        <p className="hint" style={{ margin: 0 }}>
          Nhân vật nói một câu, học viên chọn câu đáp lại đúng trong các lựa chọn.
        </p>
        {dialogues.map((item, index) => (
          <div key={item.id ?? `new-${index}`} className="question">
            <div className="row">
              <strong style={{ fontSize: 14 }}>Hội thoại {index + 1}</strong>
              <button
                type="button"
                className="ghost small"
                style={{ marginLeft: "auto" }}
                onClick={() => setDialogues((list) => list.filter((_, i) => i !== index))}
              >
                Xóa
              </button>
            </div>
            <div className="grid2">
              <input
                aria-label={`Hội thoại ${index + 1}: câu nhân vật nói`}
                placeholder="Nhân vật nói, vd. Coffee or tea?"
                value={item.line}
                onChange={(event) => patchDialogue(index, { line: event.target.value })}
                required
              />
              <input
                aria-label={`Hội thoại ${index + 1}: nghĩa tiếng Việt`}
                placeholder="Nghĩa, hiện sau khi trả lời"
                value={item.lineVi}
                onChange={(event) => patchDialogue(index, { lineVi: event.target.value })}
                required
              />
            </div>
            <input
              aria-label={`Hội thoại ${index + 1}: câu trả lời đúng`}
              placeholder="Câu trả lời đúng, vd. Tea, please."
              value={item.reply}
              onChange={(event) => patchDialogue(index, { reply: event.target.value })}
              required
            />
            {item.wrong.map((wrong, slot) => (
              <div key={slot} className="row">
                <input
                  aria-label={`Hội thoại ${index + 1}: đáp án nhiễu ${slot + 1}`}
                  placeholder={`Đáp án sai ${slot + 1}`}
                  value={wrong}
                  onChange={(event) =>
                    patchDialogue(index, { wrong: item.wrong.map((w, i) => (i === slot ? event.target.value : w)) })
                  }
                  required
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={`Bỏ đáp án nhiễu ${slot + 1}`}
                  disabled={item.wrong.length <= 1}
                  onClick={() => patchDialogue(index, { wrong: item.wrong.filter((_, i) => i !== slot) })}
                >
                  ×
                </button>
              </div>
            ))}
            {item.wrong.length < 3 && (
              <button type="button" className="ghost" onClick={() => patchDialogue(index, { wrong: [...item.wrong, ""] })}>
                + Thêm đáp án sai
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          className="ghost"
          onClick={() => setDialogues((list) => [...list, { line: "", lineVi: "", reply: "", wrong: ["", ""] }])}
        >
          + Thêm hội thoại
        </button>
      </fieldset>

      {notes.length > 0 && (
        <div className="hint">
          <strong>Bài chưa đủ một lượt chơi chuẩn 9 câu:</strong>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}
      {unit && unit.stats.plays > 0 && (
        <p className="hint" style={{ margin: 0 }}>
          Sửa hoặc xóa câu chỉ ảnh hưởng lượt chơi mới. Học viên đang làm dở sẽ được nhắc làm lại bài.
        </p>
      )}
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="error">{error}</p>}
      <div className="actions sticky">
        <button type="submit" disabled={save.isPending}>
          {unit ? "Lưu bài" : "Tạo bài"}
        </button>
        {unit && (
          <button
            type="button"
            className="danger"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm(`Xóa bài “${unit.title}”? Lượt chơi cũ vẫn được giữ trong thống kê.`)) remove.mutate();
            }}
          >
            Xóa bài
          </button>
        )}
      </div>
    </form>
  );
}

// ---- Reports ----

function ReportsTab({ onEdit }: { onEdit: (unitId: string) => void }) {
  const client = useQueryClient();
  const [all, setAll] = useState(false);
  const query = useQuery({
    queryKey: ["admin", "games", "feedback", all],
    queryFn: () => apiGet<Report[]>(`/admin/games/feedback?all=${all ? 1 : 0}`),
  });
  const resolve = useMutation({
    mutationFn: (exerciseId: string) => apiSend("/admin/games/feedback/resolve", "POST", { exerciseId }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["admin", "games"] }),
  });

  return (
    <section className="panel">
      <div className="toolbar">
        <span className="muted">
          Học viên bấm Quá dễ, Quá khó hoặc Báo cáo sau mỗi câu. Câu bị báo cáo nhiều nhất hiện đầu tiên.
        </span>
        <label className="check" style={{ marginLeft: "auto", whiteSpace: "nowrap" }}>
          <input type="checkbox" checked={all} onChange={(event) => setAll(event.target.checked)} />
          Hiện cả mục đã xử lý
        </label>
      </div>
      <QueryState query={query}>
        {query.data?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bài</th>
                  <th>Câu hỏi</th>
                  <th>Báo cáo</th>
                  <th>Quá khó</th>
                  <th>Quá dễ</th>
                  <th>Học viên</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {query.data.map((row) => (
                  <tr key={row.exerciseId} style={{ cursor: "default" }}>
                    <td>
                      {row.unitTitle ?? <span className="muted">Bài đã xóa</span>}
                      <div className="hint">{formatDate(row.lastAt)}</div>
                    </td>
                    <td>
                      {row.exercise ? (
                        <>
                          <Badge tone="blue">{KIND_LABEL[row.exercise.kind]}</Badge> {row.exercise.prompt}
                          <div className="hint">Đáp án: {row.exercise.answer}</div>
                        </>
                      ) : (
                        <span className="muted">Câu đã bị sửa hoặc xóa ({row.exerciseId})</span>
                      )}
                    </td>
                    <td>{row.report ? <Badge tone="amber">{row.report}</Badge> : "—"}</td>
                    <td>{row.hard || "—"}</td>
                    <td>{row.easy || "—"}</td>
                    <td className="hint">{row.learners.join(", ")}</td>
                    <td>
                      <div className="row">
                        {row.unitTitle && (
                          <button type="button" className="outline small" onClick={() => onEdit(row.unitId)}>
                            Sửa bài
                          </button>
                        )}
                        {row.resolved ? (
                          <Badge tone="green">Đã xử lý</Badge>
                        ) : (
                          <button
                            type="button"
                            className="small"
                            disabled={resolve.isPending}
                            onClick={() => resolve.mutate(row.exerciseId)}
                          >
                            Đã xử lý
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">{all ? "Chưa có phản hồi nào." : "Không còn báo cáo nào cần xử lý."}</p>
        )}
      </QueryState>
    </section>
  );
}

// ---- Stats ----

function StatsTab() {
  const stats = useQuery({ queryKey: ["admin", "games", "stats"], queryFn: () => apiGet<Stats>("/admin/games/stats") });
  const units = useQuery({ queryKey: unitsKey, queryFn: () => apiGet<UnitList>("/admin/games/units") });
  const data = stats.data;
  const peak = Math.max(1, ...(data?.days.map((day) => day.plays) ?? [1]));

  return (
    <QueryState query={stats}>
      {data && (
        <>
          <div className="stats">
            <div className="stat">
              <span className="muted">Lượt chơi xong</span>
              <strong>{data.totals.plays}</strong>
            </div>
            <div className="stat">
              <span className="muted">Học viên đã chơi</span>
              <strong>{data.totals.players}</strong>
            </div>
            <div className="stat">
              <span className="muted">Độ chính xác TB</span>
              <strong>{data.totals.avgAccuracy == null ? "—" : `${data.totals.avgAccuracy}%`}</strong>
            </div>
            <div className="stat">
              <span className="muted">Tổng KN đã phát</span>
              <strong>{data.totals.xp}</strong>
            </div>
            <div className="stat">
              <span className="muted">Báo cáo chờ xử lý</span>
              <strong>{data.totals.openReports}</strong>
            </div>
          </div>

          <div className="split even">
            <section className="panel pad">
              <h2>Lượt chơi 14 ngày</h2>
              <div className="bars" role="img" aria-label="Biểu đồ lượt chơi 14 ngày">
                {data.days.map((day) => (
                  <div key={day.day} className="bar" title={`${day.day}: ${day.plays} lượt, ${day.players} học viên, ${day.xp} KN`}>
                    <span style={{ height: `${(day.plays / peak) * 100}%` }} />
                    <small>{day.day.slice(8)}</small>
                  </div>
                ))}
              </div>
              <p className="hint">
                {data.days.reduce((sum, day) => sum + day.plays, 0)} lượt ·{" "}
                {data.days.reduce((sum, day) => sum + day.xp, 0)} KN trong 14 ngày
              </p>
            </section>

            <section className="panel">
              <h2 style={{ padding: "18px 18px 0" }}>Theo bài</h2>
              <QueryState query={units}>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Bài</th>
                        <th>Lượt</th>
                        <th>Học viên</th>
                        <th>Đúng TB</th>
                        <th>Thời gian TB</th>
                        <th>Chơi gần nhất</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...(units.data?.units ?? [])]
                        .sort((a, b) => b.stats.plays - a.stats.plays)
                        .map((unit) => (
                          <tr key={unit.id} style={{ cursor: "default" }}>
                            <td>
                              {unit.emoji} {unit.title}
                            </td>
                            <td>{unit.stats.plays}</td>
                            <td>{unit.stats.players}</td>
                            <td>{unit.stats.avgAccuracy == null ? "—" : `${unit.stats.avgAccuracy}%`}</td>
                            <td>{duration(unit.stats.avgDurationSec)}</td>
                            <td className="hint">{formatDate(unit.stats.lastAt)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </QueryState>
            </section>
          </div>
        </>
      )}
    </QueryState>
  );
}
