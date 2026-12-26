import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { PageHeader, QueryState } from "../ui";

interface Overview {
  counts: {
    lessons: number;
    videoLessons: number;
    topics: number;
    collections: number;
    users: number;
    vocab: number;
    podcasts: number;
    stories: number;
    posts: number;
    cards: number;
  };
  activity: { day: string; sessions: number; minutes: number; activeUsers: number }[];
  topLessons: { slug: string; title: string; sessions: number }[];
}

export function OverviewPage() {
  const query = useQuery({ queryKey: ["admin", "overview"], queryFn: () => apiGet<Overview>("/admin/overview") });
  const data = query.data;
  const peak = Math.max(1, ...(data?.activity.map((day) => day.minutes) ?? [1]));

  const cards = data
    ? [
        { label: "Bài học", value: data.counts.lessons, note: `${data.counts.videoLessons} bài có video`, href: "#/lessons" },
        { label: "Chủ đề", value: data.counts.topics, href: "#/topics" },
        { label: "Bộ sưu tập", value: data.counts.collections, href: "#/collections" },
        { label: "Từ vựng", value: data.counts.vocab, note: `${data.counts.cards} thẻ ôn đã lưu`, href: "#/vocab" },
        { label: "Podcast", value: data.counts.podcasts, href: "#/podcasts" },
        { label: "Truyện", value: data.counts.stories, href: "#/stories" },
        { label: "Người dùng", value: data.counts.users, href: "#/users" },
        { label: "Bài cộng đồng", value: data.counts.posts, href: "#/posts" },
      ]
    : [];

  return (
    <>
      <PageHeader title="Tổng quan" lead="Số liệu toàn bộ ứng dụng và hoạt động học 14 ngày gần nhất." />
      <QueryState query={query}>
        {data && (
          <>
            <div className="stats">
              {cards.map((card) => (
                <a key={card.label} className="stat" href={card.href}>
                  <span className="muted">{card.label}</span>
                  <strong>{card.value}</strong>
                  {card.note && <span className="hint">{card.note}</span>}
                </a>
              ))}
            </div>

            <div className="split even">
              <section className="panel pad">
                <h2>Phút học mỗi ngày</h2>
                <div className="bars" role="img" aria-label="Biểu đồ phút học 14 ngày">
                  {data.activity.map((day) => (
                    <div key={day.day} className="bar" title={`${day.day}: ${day.minutes} phút, ${day.sessions} buổi, ${day.activeUsers} người`}>
                      <span style={{ height: `${(day.minutes / peak) * 100}%` }} />
                      <small>{day.day.slice(8)}</small>
                    </div>
                  ))}
                </div>
                <p className="hint">
                  Tổng {data.activity.reduce((sum, day) => sum + day.minutes, 0)} phút ·{" "}
                  {data.activity.reduce((sum, day) => sum + day.sessions, 0)} buổi học
                </p>
              </section>

              <section className="panel pad">
                <h2>Bài được học nhiều</h2>
                {data.topLessons.length ? (
                  <ol className="top">
                    {data.topLessons.map((lesson) => (
                      <li key={lesson.slug}>
                        <span>{lesson.title}</span>
                        <span className="muted">{lesson.sessions} buổi</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="muted">Chưa có buổi học nào.</p>
                )}
              </section>
            </div>
          </>
        )}
      </QueryState>
    </>
  );
}
