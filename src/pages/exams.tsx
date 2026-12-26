import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "../api";
import { messageOf } from "../lib";
import { PageHeader, QueryState } from "../ui";

type ExamKind = "ielts" | "toeic";

interface Question {
  id: string;
  prompt: string;
  choices: string[];
  answer: number;
}

interface Exam {
  kind: ExamKind;
  title: string;
  minutes: number;
  questions: Question[];
}

const KINDS: { value: ExamKind; label: string }[] = [
  { value: "ielts", label: "IELTS" },
  { value: "toeic", label: "TOEIC" },
];

export function ExamsPage() {
  const query = useQuery({ queryKey: ["admin", "exams"], queryFn: () => apiGet<Exam[]>("/admin/exams") });
  const [kind, setKind] = useState<ExamKind>("ielts");
  const exam = query.data?.find((item) => item.kind === kind);

  return (
    <>
      <PageHeader title="Đề thi" lead="Câu hỏi trắc nghiệm cho mục Luyện thi. Chọn đáp án đúng bằng nút tròn bên trái mỗi lựa chọn.">
        <div className="tabs">
          {KINDS.map((item) => (
            <button key={item.value} type="button" className={item.value === kind ? "" : "outline"} onClick={() => setKind(item.value)}>
              {item.label}
            </button>
          ))}
        </div>
      </PageHeader>
      <QueryState query={query}>
        <ExamEditor key={kind} kind={kind} exam={exam} />
      </QueryState>
    </>
  );
}

function ExamEditor({ kind, exam }: { kind: ExamKind; exam: Exam | undefined }) {
  const client = useQueryClient();
  const [title, setTitle] = useState(exam?.title ?? `${kind.toUpperCase()} Listening`);
  const [minutes, setMinutes] = useState(String(exam?.minutes ?? 8));
  const [questions, setQuestions] = useState<Question[]>(exam?.questions ?? []);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: () =>
      apiSend(`/admin/exams/${kind}`, "PUT", {
        title,
        minutes: Number(minutes),
        questions: questions.map((question) => ({
          ...question,
          choices: question.choices.map((choice) => choice.trim()),
        })),
      }),
    onSuccess: async () => {
      setError("");
      setNotice("Đã lưu đề.");
      await client.invalidateQueries({ queryKey: ["admin", "exams"] });
    },
    onError: (err) => {
      setNotice("");
      setError(messageOf(err));
    },
  });

  function patch(index: number, next: Partial<Question>) {
    setQuestions((current) => current.map((item, i) => (i === index ? { ...item, ...next } : item)));
  }

  return (
    <form
      className="panel form"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <div className="grid2">
        <label>
          Tên đề
          <input value={title} onChange={(event) => setTitle(event.target.value)} required />
        </label>
        <label>
          Thời gian (phút)
          <input type="number" min={1} value={minutes} onChange={(event) => setMinutes(event.target.value)} required />
        </label>
      </div>

      {questions.map((question, index) => (
        <fieldset key={index} className="question">
          <legend>Câu {index + 1}</legend>
          <div className="row">
            <input
              aria-label={`Đề bài câu ${index + 1}`}
              value={question.prompt}
              placeholder="Nội dung câu hỏi"
              onChange={(event) => patch(index, { prompt: event.target.value })}
              required
            />
            <button
              type="button"
              className="outline"
              onClick={() => setQuestions((current) => current.filter((_, i) => i !== index))}
            >
              Xóa câu
            </button>
          </div>
          {question.choices.map((choice, slot) => (
            <div key={slot} className="choice">
              <input
                type="radio"
                name={`answer-${index}`}
                aria-label={`Đáp án đúng câu ${index + 1}: lựa chọn ${slot + 1}`}
                checked={question.answer === slot}
                onChange={() => patch(index, { answer: slot })}
              />
              <input
                aria-label={`Câu ${index + 1}, lựa chọn ${slot + 1}`}
                value={choice}
                onChange={(event) =>
                  patch(index, { choices: question.choices.map((item, i) => (i === slot ? event.target.value : item)) })
                }
                required
              />
              <button
                type="button"
                className="icon"
                aria-label={`Bỏ lựa chọn ${slot + 1}`}
                disabled={question.choices.length <= 2}
                onClick={() =>
                  patch(index, {
                    choices: question.choices.filter((_, i) => i !== slot),
                    answer: question.answer === slot ? 0 : question.answer > slot ? question.answer - 1 : question.answer,
                  })
                }
              >
                ×
              </button>
            </div>
          ))}
          {question.choices.length < 6 && (
            <button type="button" className="ghost" onClick={() => patch(index, { choices: [...question.choices, ""] })}>
              + Thêm lựa chọn
            </button>
          )}
        </fieldset>
      ))}

      <button
        type="button"
        className="outline"
        onClick={() =>
          setQuestions((current) => [...current, { id: "", prompt: "", choices: ["", "", "", ""], answer: 0 }])
        }
      >
        + Thêm câu hỏi
      </button>

      {notice && <p className="notice">{notice}</p>}
      {error && <p className="error">{error}</p>}
      <div className="actions">
        <button type="submit" disabled={save.isPending || !questions.length}>
          Lưu đề
        </button>
      </div>
    </form>
  );
}
