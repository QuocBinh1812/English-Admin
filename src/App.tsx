import { useSyncExternalStore, type ComponentType } from "react";
import { LEARNER } from "./lib";
import { signOut } from "./session";
import { ExamsPage } from "./pages/exams";
import { GamesPage } from "./pages/games";
import { LessonTalkPage } from "./pages/lesson-talk";
import { LessonsPage } from "./pages/lessons";
import { OverviewPage } from "./pages/overview";
import { PostsPage } from "./pages/posts";
import { ShopPage } from "./pages/shop";
import {
  CollectionsPage,
  PodcastsPage,
  StoriesPage,
  TopicsPage,
  UsersPage,
  VocabPage,
} from "./pages/simple";
import { WritingProposalsPage } from "./pages/writing-proposals";

interface Route {
  path: string;
  label: string;
  page: ComponentType;
}

const GROUPS: { title: string; routes: Route[] }[] = [
  { title: "", routes: [{ path: "overview", label: "Tổng quan", page: OverviewPage }] },
  {
    title: "Thư viện",
    routes: [
      { path: "lessons", label: "Bài học", page: LessonsPage },
      { path: "topics", label: "Chủ đề", page: TopicsPage },
      { path: "collections", label: "Bộ sưu tập", page: CollectionsPage },
    ],
  },
  {
    title: "Luyện tập",
    routes: [
      { path: "vocab", label: "Từ vựng", page: VocabPage },
      { path: "podcasts", label: "Podcast", page: PodcastsPage },
      { path: "stories", label: "Truyện", page: StoriesPage },
      { path: "exams", label: "Đề thi", page: ExamsPage },
      { path: "games", label: "Nhiệm vụ", page: GamesPage },
    ],
  },
  {
    title: "Học viên",
    routes: [
      { path: "users", label: "Người dùng", page: UsersPage },
      { path: "shop", label: "Cửa hàng", page: ShopPage },
      { path: "posts", label: "Cộng đồng", page: PostsPage },
      { path: "lesson-talk", label: "Góp ý bài học", page: LessonTalkPage },
      { path: "writing-proposals", label: "Góp ý câu dịch", page: WritingProposalsPage },
    ],
  },
];

const ROUTES = GROUPS.flatMap((group) => group.routes);

function subscribe(onChange: () => void) {
  const handle = () => {
    window.scrollTo(0, 0);
    onChange();
  };
  window.addEventListener("hashchange", handle);
  return () => window.removeEventListener("hashchange", handle);
}

function currentPath() {
  return window.location.hash.replace(/^#\/?/, "") || "overview";
}

/** `email` is null when running on the dev token, where there is nothing to sign out of. */
export function App({ email }: { email: string | null }) {
  const path = useSyncExternalStore(subscribe, currentPath);
  const route = ROUTES.find((item) => item.path === path) ?? ROUTES[0];
  const Page = route.page;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <strong>Lumen</strong>
          <span>Tài khoản quản trị</span>
        </div>
        <nav>
          {GROUPS.map((group) => (
            <div key={group.title || "top"} className="group">
              {group.title && <p>{group.title}</p>}
              {group.routes.map((item) => (
                <a key={item.path} href={`#/${item.path}`} className={item.path === route.path ? "active" : ""}>
                  {item.label}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <a className="learner" href={LEARNER} target="_blank" rel="noreferrer">
          Mở trang học viên ↗
        </a>
        {email && (
          <div className="account">
            <span title={email}>{email}</span>
            <button type="button" className="ghost" onClick={signOut}>
              Đăng xuất
            </button>
          </div>
        )}
      </aside>
      <main className="content">
        <Page key={route.path} />
      </main>
    </div>
  );
}
