import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiGet, apiSend } from "../api";
import {
  ACCENTS,
  DIFFICULTIES,
  LEARNER,
  LEVELS,
  METHODS,
  clockToSec,
  fold,
  messageOf,
  secToClock,
  youtubeIdFromUrl,
  type Accent,
  type CefrLevel,
  type Difficulty,
  type LearningMethod,
} from "../lib";
import { assignTranslations, parseSrt, srtFileName, toSrt, type SrtCue } from "../srt";
import { Badge, PageHeader, QueryState } from "../ui";

type Origin = "admin" | "catalog";

interface LessonRow {
  slug: string;
  title: string;
  level: CefrLevel;
  difficulty: Difficulty;
  durationSec: number;
  segmentCount: number;
  thumbnailUrl: string | null;
  youtubeId: string | null;
  topicSlugs: string[];
  collectionSlug: string;
  methods: LearningMethod[];
  isPro: boolean;
  origin: Origin;
  sessions: number;
}

interface LessonLine {
  startSec: number;
  endSec: number;
  text: string;
  translationVi: string;
}

interface LessonDetail {
  slug: string;
  title: string;
  description: string;
  level: CefrLevel;
  difficulty: Difficulty;
  topicSlugs: string[];
  collectionSlug: string;
  methods: LearningMethod[];
  accent: Accent;
  isPro: boolean;
  durationSec: number;
  segmentCount: number;
  thumbnailUrl: string | null;
  youtubeId: string | null;
  origin: Origin;
  lines: LessonLine[];
}

interface TopicOption {
  slug: string;
  name: string;
}

interface CollectionOption {
  slug: string;
  name: string;
}

interface LineDraft {
  start: string;
  end: string;
  text: string;
  translationVi: string;
}

interface YoutubePreview {
  youtubeId: string;
  title: string;
  author: string;
  durationSec: number;
  captionLanguage: string | null;
  lines: { startSec: number; endSec: number; text: string }[];
}

type Kind = "all" | "video" | "text" | "admin" | "pro";

const KINDS: { value: Kind; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "video", label: "Có video" },
  { value: "text", label: "Chưa có video" },
  { value: "admin", label: "Bạn thêm" },
  { value: "pro", label: "Pro" },
];

function toDrafts(lines: YoutubePreview["lines"]): LineDraft[] {
  return lines.map((line) => ({
    start: secToClock(line.startSec),
    end: secToClock(line.endSec),
    text: line.text,
    translationVi: "",
  }));
}

function captionNotice(data: YoutubePreview) {
  if (!data.lines.length) return "Video này không có phụ đề tiếng Anh. Khi lưu, cả video là một câu.";
  const language = data.captionLanguage?.startsWith("en") ? "" : data.captionLanguage ? ` (${data.captionLanguage})` : "";
  return `Đã lấy ${data.lines.length} câu từ phụ đề${language}.`;
}

const blank = (): LineDraft => ({ start: "0:00", end: "0:08", text: "", translationVi: "" });

export function LessonsPage() {
  const list = useQuery({ queryKey: ["admin", "lessons"], queryFn: () => apiGet<LessonRow[]>("/admin/lessons") });
  const topics = useQuery({ queryKey: ["admin", "topics"], queryFn: () => apiGet<TopicOption[]>("/admin/topics") });
  const collections = useQuery({
    queryKey: ["admin", "collections"],
    queryFn: () => apiGet<CollectionOption[]>("/admin/collections"),
  });

  const [target, setTarget] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [topic, setTopic] = useState("");
  const [kind, setKind] = useState<Kind>("all");

  const detail = useQuery({
    queryKey: ["admin", "lesson", target],
    queryFn: () => apiGet<LessonDetail>(`/admin/lessons/${target}`),
    enabled: target !== null && target !== "new",
  });

  const rows = useMemo(() => {
    const terms = fold(query).split(/\s+/).filter(Boolean);
    return (list.data ?? []).filter((row) => {
      if (level && row.level !== level) return false;
      if (topic && !row.topicSlugs.includes(topic)) return false;
      if (kind === "video" && !row.youtubeId) return false;
      if (kind === "text" && row.youtubeId) return false;
      if (kind === "admin" && row.origin !== "admin") return false;
      if (kind === "pro" && !row.isPro) return false;
      const haystack = fold(`${row.title} ${row.slug}`);
      return terms.every((term) => haystack.includes(term));
    });
  }, [list.data, query, level, topic, kind]);

  const editing = target === "new" || (target !== null && detail.data !== undefined);

  return (
    <>
      <PageHeader
        title="Bài học"
        lead="Mọi bài trong thư viện: bài có sẵn, bài VOA và video YouTube bạn thêm. Dán link YouTube rồi bấm Lấy câu để tạo bài nghe chép."
      >
        <button type="button" onClick={() => setTarget("new")}>
          Thêm video YouTube
        </button>
      </PageHeader>

      <QueryState query={list}>
        <div className={target ? "split wide" : ""}>
          <section className="panel">
            <div className="toolbar">
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm bài…" aria-label="Tìm bài" />
              <select value={level} onChange={(event) => setLevel(event.target.value)} aria-label="Lọc trình độ">
                <option value="">Mọi trình độ</option>
                {LEVELS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <select value={topic} onChange={(event) => setTopic(event.target.value)} aria-label="Lọc chủ đề">
                <option value="">Mọi chủ đề</option>
                {topics.data?.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
              <select value={kind} onChange={(event) => setKind(event.target.value as Kind)} aria-label="Lọc loại bài">
                {KINDS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <span className="muted">
                {rows.length}/{list.data?.length ?? 0}
              </span>
            </div>
            <ul className="lessons">
              {rows.map((item) => (
                <li key={item.slug}>
                  <button
                    type="button"
                    className={`lesson ${item.slug === target ? "active" : ""}`}
                    onClick={() => setTarget(item.slug)}
                  >
                    {item.thumbnailUrl ? <img src={item.thumbnailUrl} alt="" /> : <span className="thumb">Chưa có video</span>}
                    <span>
                      <strong>{item.title}</strong>
                      <span className="row">
                        <Badge tone={item.origin === "admin" ? "green" : "neutral"}>
                          {item.origin === "admin" ? "Bạn thêm" : "Có sẵn"}
                        </Badge>
                        {item.isPro && <Badge tone="amber">Pro</Badge>}
                        <span className="muted">
                          {item.level} · {item.segmentCount} câu · {item.sessions} buổi học
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {!rows.length && <p className="empty">Không có bài nào khớp bộ lọc.</p>}
          </section>

          {target && (
            <div>
              {target !== "new" && detail.isPending && <p className="muted">Đang mở bài…</p>}
              {target !== "new" && detail.isError && <p className="error">{messageOf(detail.error)}</p>}
              {editing && (
                <LessonEditor
                  key={target}
                  detail={target === "new" ? null : (detail.data ?? null)}
                  topics={topics.data ?? []}
                  collections={collections.data ?? []}
                  onSaved={(slug) => setTarget(slug)}
                  onClose={() => setTarget(null)}
                />
              )}
            </div>
          )}
        </div>
      </QueryState>
    </>
  );
}

function toLineDrafts(lines: LessonLine[]): LineDraft[] {
  return lines.map((line) => ({
    start: secToClock(line.startSec),
    end: secToClock(line.endSec),
    text: line.text,
    translationVi: line.translationVi,
  }));
}

function LessonEditor({
  detail,
  topics,
  collections,
  onSaved,
  onClose,
}: {
  detail: LessonDetail | null;
  topics: TopicOption[];
  collections: CollectionOption[];
  onSaved: (slug: string) => void;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const slug = detail?.slug ?? null;
  const [youtubeUrl, setYoutubeUrl] = useState(detail?.youtubeId ? `https://www.youtube.com/watch?v=${detail.youtubeId}` : "");
  const [title, setTitle] = useState(detail?.title ?? "");
  const [description, setDescription] = useState(detail?.description ?? "");
  const [level, setLevel] = useState<CefrLevel>(detail?.level ?? "B1");
  const [difficulty, setDifficulty] = useState<Difficulty>(detail?.difficulty ?? "medium");
  const [topicSlugs, setTopicSlugs] = useState<string[]>(detail?.topicSlugs ?? ["entertainment"]);
  const [collectionSlug, setCollectionSlug] = useState(detail?.collectionSlug ?? "everyday-english");
  const [methods, setMethods] = useState<LearningMethod[]>(detail?.methods ?? ["dictation", "shadowing"]);
  const [accent, setAccent] = useState<Accent>(detail?.accent ?? "us");
  const [isPro, setIsPro] = useState(detail?.isPro ?? false);
  const [lines, setLines] = useState<LineDraft[]>(toLineDrafts(detail?.lines ?? []));
  /** Video the sentences were taken from; they must not be saved against another one. */
  const [linesVideo, setLinesVideo] = useState<string | null>(detail?.youtubeId ?? null);
  const [notice, setNotice] = useState(
    detail && !detail.youtubeId
      ? "Bài này chưa có video, câu luyện được tạo tự động. Dán link YouTube và bấm Lấy câu để gắn video."
      : "",
  );
  const [error, setError] = useState("");
  const srtFile = useRef<HTMLInputElement>(null);

  function applyPreview(data: YoutubePreview) {
    if (!title.trim() && data.title) setTitle(data.title);
    if (!description.trim() && data.author) setDescription(data.author);
    setLines(toDrafts(data.lines));
    setLinesVideo(data.youtubeId);
    setNotice(captionNotice(data));
  }

  function cuesOf(drafts: LineDraft[]): SrtCue[] {
    const cues: SrtCue[] = [];
    for (const line of drafts) {
      const startSec = clockToSec(line.start);
      const endSec = clockToSec(line.end);
      if (startSec == null || endSec == null || endSec <= startSec || !line.text.trim()) continue;
      cues.push({ startSec, endSec, text: line.text.trim() });
    }
    return cues;
  }

  function exportSrt() {
    const cues = cuesOf(lines);
    if (!cues.length) {
      setNotice("");
      setError("Chưa có câu tiếng Anh để xuất.");
      return;
    }
    const blob = new Blob([toSrt(cues)], { type: "application/x-subrip;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = srtFileName(title);
    link.click();
    URL.revokeObjectURL(url);
    setError("");
    setNotice(`Đã tải ${cues.length} câu. Dịch phần chữ, giữ nguyên số thứ tự và mốc thời gian, rồi nhập lại.`);
  }

  async function importSrt(file: File) {
    const cues = parseSrt(await file.text());
    if (!cues.length) {
      setNotice("");
      setError("File này không đọc được. Hãy dùng file .srt.");
      return;
    }
    const starts = lines.map((line) => clockToSec(line.start));
    if (!lines.length || starts.some((start) => start == null)) {
      setNotice("");
      setError("Hãy bấm Lấy câu trước khi nhập bản dịch.");
      return;
    }
    const assigned = assignTranslations(starts as number[], cues);
    const filled = assigned.filter((item) => item != null).length;
    if (!filled) {
      setNotice("");
      setError("Không khớp câu nào. File dịch cần cùng số câu, hoặc cùng mốc bắt đầu với bài này.");
      return;
    }
    setLines((current) =>
      current.map((line, index) => (assigned[index] == null ? line : { ...line, translationVi: assigned[index] ?? "" })),
    );
    setError("");
    const missed = cues.length - filled;
    setNotice(
      missed
        ? `Đã điền ${filled} câu dịch. ${missed} câu trong file không khớp. Bấm Lưu để giữ.`
        : `Đã điền ${filled} câu dịch. Bấm Lưu để giữ.`,
    );
  }

  const preview = useMutation({
    mutationFn: (url: string) => apiSend<YoutubePreview>("/admin/youtube/preview", "POST", { url }),
    onSuccess: (data) => {
      applyPreview(data);
      setError("");
    },
    onError: (err) => setError(messageOf(err)),
  });

  const save = useMutation({
    mutationFn: async () => {
      let nextTitle = title.trim();
      let nextDescription = description.trim();
      let nextLines = lines;
      let nextLinesVideo = linesVideo;
      if (!slug && !nextLines.some((line) => line.text.trim())) {
        const data = await apiSend<YoutubePreview>("/admin/youtube/preview", "POST", { url: youtubeUrl });
        if (!nextTitle && data.title) nextTitle = data.title;
        if (!nextDescription && data.author) nextDescription = data.author;
        nextLines = toDrafts(data.lines);
        nextLinesVideo = data.youtubeId;
        setTitle(nextTitle);
        setDescription(nextDescription);
        setLines(nextLines);
        setLinesVideo(nextLinesVideo);
      }
      if (!nextTitle) {
        throw new ApiError(400, "missing_title", "Không lấy được tên video. Hãy điền tên rồi lưu lại.");
      }
      if (!methods.length) {
        throw new ApiError(400, "missing_method", "Chọn ít nhất một phương pháp học.");
      }
      const parsed = nextLines
        .filter((line) => line.text.trim())
        .map((line) => {
          const startSec = clockToSec(line.start);
          const endSec = clockToSec(line.end);
          if (startSec == null || endSec == null) {
            throw new ApiError(400, "invalid_time", "Mốc thời gian không hợp lệ. Dùng dạng 0:12.");
          }
          return { startSec, endSec, text: line.text.trim(), translationVi: line.translationVi.trim() };
        });
      const videoId = youtubeIdFromUrl(youtubeUrl);
      if (parsed.length && nextLinesVideo && videoId && videoId !== nextLinesVideo) {
        throw new ApiError(400, "stale_lines", "Bạn đã đổi video nhưng các câu vẫn của video cũ. Bấm Lấy câu rồi lưu lại.");
      }
      const body = {
        youtubeUrl: youtubeUrl.trim() || undefined,
        title: nextTitle,
        description: nextDescription,
        level,
        difficulty,
        topicSlugs,
        collectionSlug,
        methods,
        accent,
        isPro,
        // An existing lesson sends [] too, so the API can refuse it instead of silently keeping the old lines.
        lines: parsed.length || slug ? parsed : undefined,
      };
      return slug
        ? apiSend<LessonDetail>(`/admin/lessons/${slug}`, "PATCH", body)
        : apiSend<LessonDetail>("/admin/lessons", "POST", body);
    },
    onSuccess: async (saved) => {
      client.setQueryData(["admin", "lesson", saved.slug], saved);
      await client.invalidateQueries({ queryKey: ["admin", "lessons"] });
      await client.invalidateQueries({ queryKey: ["admin", "topics"] });
      if (!lines.some((line) => line.text.trim()) && saved.lines.length) {
        // The API fetched the sentences of the new video.
        setLines(toLineDrafts(saved.lines));
        setLinesVideo(saved.youtubeId);
      }
      setError("");
      setNotice("Đã lưu.");
      if (!slug) onSaved(saved.slug);
    },
    onError: (err) => {
      setNotice("");
      setError(messageOf(err));
    },
  });

  const remove = useMutation({
    mutationFn: (target: string) => apiSend(`/admin/lessons/${target}`, "DELETE"),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin", "lessons"] });
      await client.invalidateQueries({ queryKey: ["admin", "topics"] });
      onClose();
    },
    onError: (err) => setError(messageOf(err)),
  });

  function toggle<T>(list: T[], value: T) {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  return (
    <form
      className="panel form"
      onSubmit={(event) => {
        event.preventDefault();
        setError("");
        save.mutate();
      }}
    >
      <div className="row between">
        <strong>{slug ? title || slug : "Thêm video YouTube"}</strong>
        <span className="row">
          {detail && <Badge tone={detail.origin === "admin" ? "green" : "neutral"}>{detail.origin === "admin" ? "Bạn thêm" : "Có sẵn"}</Badge>}
          <button type="button" className="ghost" onClick={onClose}>
            Đóng
          </button>
        </span>
      </div>

      <label>
        Link YouTube
        <span className="row">
          <input
            value={youtubeUrl}
            onChange={(event) => setYoutubeUrl(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            required={!slug}
          />
          <button type="button" className="outline" disabled={preview.isPending || !youtubeUrl.trim()} onClick={() => preview.mutate(youtubeUrl)}>
            Lấy câu
          </button>
        </span>
      </label>
      <div className="row">
        <button type="button" className="outline" onClick={exportSrt}>
          Tải file SRT
        </button>
        <button type="button" className="outline" onClick={() => srtFile.current?.click()}>
          Nhập file SRT đã dịch
        </button>
        <input
          ref={srtFile}
          className="hidden"
          type="file"
          accept=".srt,text/plain"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importSrt(file);
          }}
        />
        <span className="hint">Lấy câu trước, rồi tải file ra dịch và nhập lại.</span>
      </div>

      <label>
        Tên bài
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} />
      </label>
      <label>
        Mô tả
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} rows={2} />
      </label>

      <div className="grid3">
        <label>
          Trình độ
          <select value={level} onChange={(event) => setLevel(event.target.value as CefrLevel)}>
            {LEVELS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label>
          Độ khó
          <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)}>
            {DIFFICULTIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Giọng
          <select value={accent} onChange={(event) => setAccent(event.target.value as Accent)}>
            {ACCENTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid2">
        <label>
          Bộ sưu tập
          <select value={collectionSlug} onChange={(event) => setCollectionSlug(event.target.value)}>
            {collections.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <span>Phương pháp</span>
          <span className="row">
            {METHODS.map((item) => (
              <label key={item.value} className="check">
                <input
                  type="checkbox"
                  checked={methods.includes(item.value)}
                  onChange={() => setMethods((current) => toggle(current, item.value))}
                />
                {item.label}
              </label>
            ))}
            <label className="check">
              <input type="checkbox" checked={isPro} onChange={(event) => setIsPro(event.target.checked)} />
              Chỉ cho Pro
            </label>
          </span>
        </div>
      </div>

      <div className="field">
        <span>Chủ đề</span>
        <div className="chips">
          {topics.map((item) => (
            <button
              key={item.slug}
              type="button"
              className={`chip ${topicSlugs.includes(item.slug) ? "on" : ""}`}
              aria-pressed={topicSlugs.includes(item.slug)}
              onClick={() => setTopicSlugs((current) => toggle(current, item.slug))}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>

      <div className="row between">
        <strong>Câu luyện ({lines.length})</strong>
        <button type="button" className="outline" onClick={() => setLines((current) => [...current, blank()])}>
          Thêm câu
        </button>
      </div>
      {lines.length === 0 && (
        <p className="hint">
          {slug
            ? "Bài chưa có câu có mốc thời gian. Gắn link YouTube và bấm Lấy câu, hoặc giữ nguyên để dùng câu tạo tự động."
            : "Bấm Lấy câu để đọc phụ đề. Nếu video không có phụ đề, cả video được lưu thành một câu."}
        </p>
      )}
      <div className="lines">
        {lines.map((line, index) => (
          <div key={index} className="line">
            <input
              aria-label={`Bắt đầu câu ${index + 1}`}
              value={line.start}
              onChange={(event) => setLines((current) => current.map((item, i) => (i === index ? { ...item, start: event.target.value } : item)))}
            />
            <input
              aria-label={`Kết thúc câu ${index + 1}`}
              value={line.end}
              onChange={(event) => setLines((current) => current.map((item, i) => (i === index ? { ...item, end: event.target.value } : item)))}
            />
            <input
              aria-label={`Lời câu ${index + 1}`}
              placeholder="Lời tiếng Anh"
              value={line.text}
              onChange={(event) => setLines((current) => current.map((item, i) => (i === index ? { ...item, text: event.target.value } : item)))}
            />
            <button type="button" className="icon" aria-label={`Xóa câu ${index + 1}`} onClick={() => setLines((current) => current.filter((_, i) => i !== index))}>
              ×
            </button>
            <input
              aria-label={`Dịch câu ${index + 1}`}
              placeholder="Nghĩa tiếng Việt, không bắt buộc"
              value={line.translationVi}
              onChange={(event) =>
                setLines((current) => current.map((item, i) => (i === index ? { ...item, translationVi: event.target.value } : item)))
              }
            />
          </div>
        ))}
      </div>

      {notice && <p className="notice">{notice}</p>}
      {error && <p className="error">{error}</p>}
      <div className="actions sticky">
        <button type="submit" disabled={save.isPending}>
          {save.isPending ? "Đang lưu…" : "Lưu"}
        </button>
        {slug && (
          <a className="outline" href={`${LEARNER}/dictation?lesson=${encodeURIComponent(slug)}`} target="_blank" rel="noreferrer">
            Mở nghe chép
          </a>
        )}
        {slug && (
          <button
            type="button"
            className="danger"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm("Xóa bài này khỏi thư viện? Học viên sẽ không thấy bài nữa.")) remove.mutate(slug);
            }}
          >
            Xóa
          </button>
        )}
      </div>
    </form>
  );
}
