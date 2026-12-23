import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Users,
  UserPlus,
  ClipboardList,
  Camera,
  GraduationCap,
  FileText,
  CalendarDays,
  Database,
  Clock,
  Award,
  Layers3,
  ArrowUpRight,
  ChevronRight,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Inbox,
  CheckCircle2,
  BookOpen,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";

import { getStudents } from "../../services/studentService";
import { getBatches } from "../../services/batchService";
import { getLevels, getTopics } from "../../services/levelService";
import { getQuestions } from "../../services/questionService";
import { getAssessments } from "../../services/assessmentService";
import { getSubmissions } from "../../services/submissionService";
import { getTeacherResults } from "../../services/resultService";

import { SUBMISSION_TYPES, formatSubmissionDate } from "../../constants/grading";

/* CONFIGURATION */

const ASSESSMENT_TYPES = [
  {
    type: "assignment",
    title: "Assignments",
    icon: ClipboardList,
    color: "bg-indigo-50 text-indigo-600",
    bar: "bg-indigo-500",
    path: "/admin/assignments",
  },
  {
    type: "homework",
    title: "Homework",
    icon: Camera,
    color: "bg-orange-50 text-orange-600",
    bar: "bg-orange-500",
    path: "/admin/homework",
  },
  {
    type: "test",
    title: "Tests",
    icon: FileText,
    color: "bg-cyan-50 text-cyan-600",
    bar: "bg-cyan-500",
    path: "/admin/tests",
  },
  {
    type: "exam",
    title: "Examinations",
    icon: GraduationCap,
    color: "bg-purple-50 text-purple-600",
    bar: "bg-purple-500",
    path: "/admin/exams",
  },
];

const QUICK_ACTIONS = [
  {
    title: "Students",
    description: "Manage students",
    icon: UserPlus,
    path: "/admin/students",
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    title: "Assignments",
    description: "Manage assignments",
    icon: ClipboardList,
    path: "/admin/assignments",
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "Question Bank",
    description: "Manage questions",
    icon: Database,
    path: "/admin/questions",
    color: "bg-purple-50 text-purple-600",
  },
  {
    title: "Submissions",
    description: "Review and grade",
    icon: Inbox,
    path: "/admin/submissions",
    color: "bg-emerald-50 text-emerald-600",
  },
];

const LEVEL_COLORS = [
  "bg-indigo-50 text-indigo-600",
  "bg-emerald-50 text-emerald-600",
  "bg-purple-50 text-purple-600",
  "bg-orange-50 text-orange-600",
];

const INITIAL_DATA = {
  students: null,
  batches: null,
  levels: null,
  topics: null,
  questions: null,
  assessments: null,
  submissions: null,
  results: null,
};

/* STAT CARD */

function StatCard({ title, value, description, icon: Icon, color, path, loading }) {
  return (
    <Link
      to={path}
      className="group min-w-0 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-200 hover:shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <div className={`flex size-10 items-center justify-center rounded-xl ${color}`}>
          <Icon size={21} />
        </div>

        <ArrowUpRight size={17} className="text-slate-300 transition group-hover:text-indigo-600" />
      </div>

      {loading ? (
        <div className="mt-4 h-8 w-16 animate-pulse rounded-lg bg-slate-100" />
      ) : (
        <p className="mt-4 text-3xl font-bold tabular-nums text-slate-900">{value ?? "—"}</p>
      )}

      <h2 className="mt-1 text-sm font-semibold text-slate-700">{title}</h2>

      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </Link>
  );
}

/* SECTION HEADER */

function SectionHeader({ title, description, path, linkText = "View All" }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>

        {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
      </div>

      {path && (
        <Link
          to={path}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
        >
          {linkText}
          <ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}

/* SUBMISSION STATUS */

function SubmissionStatus({ submission }) {
  const published = submission.resultStatus === "published";

  if (published) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        <CheckCircle2 size={13} />
        Published
      </span>
    );
  }

  const statuses = {
    pending: {
      label: "Pending",
      color: "bg-amber-50 text-amber-700",
    },
    manual_review: {
      label: "Manual Review",
      color: "bg-blue-50 text-blue-700",
    },
    graded: {
      label: "Ready to Publish",
      color: "bg-purple-50 text-purple-700",
    },
  };

  const status = statuses[submission.gradingStatus];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        status?.color || "bg-slate-100 text-slate-600"
      }`}
    >
      {status?.label || "Unknown"}
    </span>
  );
}

/* MAIN DASHBOARD */

export default function Dashboard() {
  const { user, profile, loading: authLoading } = useAuth();

  const [data, setData] = useState(INITIAL_DATA);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);
  const [refresh, setRefresh] = useState(0);

  const userId = user?.uid;

  /* LOAD REAL DATABASE DATA */

  useEffect(() => {
    if (authLoading || !userId) return;

    const controller = new AbortController();

    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setErrors([]);

      const requests = [
        ["students", () => getStudents()],
        ["batches", () => getBatches()],
        ["levels", () => getLevels()],
        ["topics", () => getTopics()],
        ["questions", () => getQuestions()],
        ["assessments", () => getAssessments()],
        [
          "submissions",
          () =>
            getSubmissions({
              signal: controller.signal,
            }),
        ],
        [
          "results",
          () =>
            getTeacherResults({
              signal: controller.signal,
            }),
        ],
      ];

      const responses = await Promise.allSettled(
        requests.map(async ([, request]) => {
          const result = await request();

          if (!Array.isArray(result)) {
            throw new Error("Invalid response format.");
          }

          return result;
        }),
      );

      if (!active || controller.signal.aborted) return;

      const nextData = { ...INITIAL_DATA };
      const failedRequests = [];

      responses.forEach((result, index) => {
        const key = requests[index][0];

        if (result.status === "fulfilled") {
          nextData[key] = result.value;
        } else {
          failedRequests.push(key);

          console.error(`Dashboard: ${key} failed`, result.reason?.message);
        }
      });

      setData(nextData);
      setErrors(failedRequests);
      setLoading(false);
    }

    loadDashboard();

    return () => {
      active = false;
      controller.abort();
    };
  }, [userId, authLoading, refresh]);

  /* DERIVED STATISTICS */

  const students = data.students ?? [];
  const batches = data.batches ?? [];
  const levels = data.levels ?? [];
  const topics = data.topics ?? [];
  const questions = data.questions ?? [];
  const assessments = data.assessments ?? [];
  const submissions = data.submissions ?? [];
  const results = data.results ?? [];

  const activeStudents = students.filter((student) => student.active === true).length;

  const activeBatches = batches.filter((batch) => batch.status === "active").length;

  const activeQuestions = questions.filter((question) => question.active === true).length;

  const publishedAssessments = assessments.filter(
    (assessment) => assessment.status === "published",
  ).length;

  const pendingGrading = submissions.filter(
    (submission) => submission.gradingStatus === "pending",
  ).length;

  const manualReview = submissions.filter(
    (submission) => submission.gradingStatus === "manual_review",
  ).length;

  const readyToPublish = submissions.filter(
    (submission) =>
      submission.gradingStatus === "graded" && submission.resultStatus !== "published",
  ).length;

  const recentSubmissions = submissions.slice(0, 5);

  const stats = [
    {
      title: "Total Students",
      value: data.students ? students.length : null,
      description: data.students ? `${activeStudents} active students` : "Data unavailable",
      icon: Users,
      color: "bg-indigo-50 text-indigo-600",
      path: "/admin/students",
    },
    {
      title: "Active Batches",
      value: data.batches ? activeBatches : null,
      description: data.batches ? `${batches.length} total batches` : "Data unavailable",
      icon: CalendarDays,
      color: "bg-blue-50 text-blue-600",
      path: "/admin/batches",
    },
    {
      title: "Question Bank",
      value: data.questions ? questions.length : null,
      description: data.questions ? `${activeQuestions} active questions` : "Data unavailable",
      icon: Database,
      color: "bg-purple-50 text-purple-600",
      path: "/admin/questions",
    },
    {
      title: "Assessments",
      value: data.assessments ? assessments.length : null,
      description: data.assessments ? `${publishedAssessments} published` : "Data unavailable",
      icon: ClipboardList,
      color: "bg-cyan-50 text-cyan-600",
      path: "/admin/assignments",
    },
    {
      title: "Pending Grading",
      value: data.submissions ? pendingGrading + manualReview : null,
      description: data.submissions ? `${manualReview} require manual review` : "Data unavailable",
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
      path: "/admin/submissions",
    },
    {
      title: "Published Results",
      value: data.results ? results.length : null,
      description: "Latest published results",
      icon: Award,
      color: "bg-emerald-50 text-emerald-600",
      path: "/admin/results",
    },
  ];

  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="min-w-0 space-y-5">
      {/* WELCOME BANNER */}

      <section className="relative overflow-hidden rounded-2xl bg-linear-to-r from-indigo-700 via-indigo-600 to-violet-600 p-5 text-white sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border-40 border-white/5" />

        <div className="pointer-events-none absolute -bottom-24 right-28 size-56 rounded-full border-30 border-white/5" />

        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-xs font-medium text-indigo-100">{today}</p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome, {profile?.name || "Teacher"}!
            </h1>

            <p className="mt-2 text-sm text-indigo-100">
              Manage your students, assessments and results.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => setRefresh((value) => value + 1)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/20 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </section>

      {/* PARTIAL LOADING ERRORS */}

      {errors.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          <AlertCircle size={20} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-semibold">Some dashboard data could not be loaded.</p>

            <p className="mt-1 text-xs">
              Unavailable: {errors.join(", ")}. Click Refresh to try again.
            </p>
          </div>
        </div>
      )}

      {/* STATISTICS */}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} loading={loading} />
        ))}
      </section>

      {/* TEACHER WORKLOAD */}

      {!loading && data.submissions && pendingGrading + manualReview + readyToPublish > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Clock size={21} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-amber-900">Assessments need your attention</h2>

              <p className="mt-1 text-xs text-amber-700">
                {pendingGrading} pending grading
                {" · "}
                {manualReview} manual review
                {" · "}
                {readyToPublish} ready to publish
              </p>
            </div>
          </div>

          <Link
            to="/admin/submissions"
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Review Submissions
            <ChevronRight size={16} />
          </Link>
        </section>
      )}

      {/* QUICK ACTIONS */}

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <SectionHeader title="Quick Actions" description="Access frequently used academy tools." />

        <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.title}
                to={action.path}
                className="group flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/30 sm:flex-row sm:items-center"
              >
                <div
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${action.color}`}
                >
                  <Icon size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-slate-800">{action.title}</h3>

                  <p className="mt-0.5 text-xs text-slate-500">{action.description}</p>
                </div>

                <ChevronRight
                  size={16}
                  className="hidden shrink-0 text-slate-300 group-hover:text-indigo-600 xl:block"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* ASSESSMENTS AND LEVELS */}

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        {/* ASSESSMENT OVERVIEW */}

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <SectionHeader title="Assessment Overview" description="All assessment categories." />

          <div className="mt-5 space-y-5">
            {ASSESSMENT_TYPES.map((item) => {
              const Icon = item.icon;

              const count = assessments.filter(
                (assessment) => assessment.type === item.type,
              ).length;

              const percentage = assessments.length ? (count / assessments.length) * 100 : 0;

              return (
                <Link key={item.type} to={item.path} className="group flex items-center gap-3">
                  <div
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}
                  >
                    <Icon size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-700">{item.title}</p>

                      <span className="text-sm font-bold tabular-nums text-slate-900">
                        {loading ? "..." : data.assessments ? count : "—"}
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${item.bar}`}
                        style={{
                          width: `${percentage}%`,
                        }}
                      />
                    </div>
                  </div>

                  <ChevronRight
                    size={16}
                    className="shrink-0 text-slate-300 group-hover:text-indigo-600"
                  />
                </Link>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-between rounded-lg bg-slate-50 p-3">
            <span className="text-xs font-medium text-slate-500">Total Assessments</span>

            <span className="text-lg font-bold text-slate-900">
              {loading ? "..." : data.assessments ? assessments.length : "—"}
            </span>
          </div>
        </section>

        {/* LEVELS AND TOPICS */}

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <SectionHeader
            title="Levels & Topics"
            description="Your academy curriculum."
            path="/admin/levels"
            linkText="Manage"
          />

          {loading ? (
            <div className="flex min-h-48 items-center justify-center">
              <LoaderCircle size={26} className="animate-spin text-indigo-600" />
            </div>
          ) : !data.levels ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Curriculum data is unavailable.
            </div>
          ) : levels.length === 0 ? (
            <div className="py-12 text-center">
              <Layers3 size={36} className="mx-auto text-slate-300" />

              <p className="mt-3 text-sm text-slate-500">No levels configured yet.</p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {levels.map((level, index) => {
                const levelTopics = topics.filter((topic) => topic.levelId === level.id);

                const activeTopics = levelTopics.filter((topic) => topic.active === true).length;

                return (
                  <Link
                    key={level.id}
                    to="/admin/levels"
                    className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200"
                  >
                    <div
                      className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                        LEVEL_COLORS[index % LEVEL_COLORS.length]
                      }`}
                    >
                      <BookOpen size={21} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-800">{level.name}</h3>

                      <p className="mt-0.5 text-xs text-slate-500">{level.title}</p>

                      <p className="mt-1.5 text-xs font-medium text-indigo-600">
                        {data.topics
                          ? `${activeTopics} active / ${levelTopics.length} topics`
                          : "Topics unavailable"}
                      </p>
                    </div>

                    <ChevronRight
                      size={17}
                      className="shrink-0 text-slate-300 group-hover:text-indigo-600"
                    />
                  </Link>
                );
              })}
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-indigo-50 p-3">
              <p className="text-xs text-indigo-600">Total Levels</p>

              <p className="mt-1 text-xl font-bold text-indigo-800">
                {loading ? "..." : data.levels ? levels.length : "—"}
              </p>
            </div>

            <div className="rounded-lg bg-emerald-50 p-3">
              <p className="text-xs text-emerald-600">Total Topics</p>

              <p className="mt-1 text-xl font-bold text-emerald-800">
                {loading ? "..." : data.topics ? topics.length : "—"}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* RECENT SUBMISSIONS */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="p-4 sm:p-5">
          <SectionHeader
            title="Recent Submissions"
            description="Latest student assessment activity."
            path="/admin/submissions"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
            <LoaderCircle size={24} className="animate-spin text-indigo-600" />
            Loading submissions...
          </div>
        ) : !data.submissions ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Submission data is unavailable.
          </div>
        ) : recentSubmissions.length === 0 ? (
          <div className="py-12 text-center">
            <Inbox size={40} className="mx-auto text-slate-300" />

            <p className="mt-3 font-semibold text-slate-700">No submissions yet</p>

            <p className="mt-1 text-sm text-slate-500">Student activity will appear here.</p>
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-180 text-left text-sm">
                <thead className="border-y border-slate-100 bg-slate-50 text-xs text-slate-500">
                  <tr>
                    {["Student", "Assessment", "Marks", "Submitted", "Status"].map((heading) => (
                      <th key={heading} scope="col" className="px-5 py-3 font-semibold">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {recentSubmissions.map((submission) => (
                    <tr
                      key={submission.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {submission.studentName || "Unknown student"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Attempt {submission.attemptNumber}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">{submission.assessmentTitle}</p>

                        <p className="mt-1 text-xs text-slate-500">
                          {SUBMISSION_TYPES[submission.assessmentType] || "Assessment"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-bold tabular-nums text-slate-900">
                        {submission.obtainedMarks ?? "—"}

                        <span className="text-xs font-medium text-slate-400">
                          /{submission.totalMarks}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        {formatSubmissionDate(submission.submittedAt)}
                      </td>

                      <td className="px-5 py-4">
                        <SubmissionStatus submission={submission} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE SUBMISSION LIST */}

            <div className="divide-y divide-slate-100 border-t border-slate-100 lg:hidden">
              {recentSubmissions.map((submission) => (
                <div key={submission.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-800">
                        {submission.assessmentTitle}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">{submission.studentName}</p>
                    </div>

                    <SubmissionStatus submission={submission} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {submission.obtainedMarks ?? "—"}/{submission.totalMarks}
                    </span>

                    <span className="text-xs text-slate-500">
                      Attempt {submission.attemptNumber}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    {formatSubmissionDate(submission.submittedAt)}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* FOOTER */}

      <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-xs text-slate-400">
        <span>DeafJobs Academy · Teacher Workspace</span>

        <span>
          Submission and result statistics reflect the latest records returned by the API.
        </span>
      </footer>
    </div>
  );
}
