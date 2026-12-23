import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Layers,
  BookOpen,
  CheckCircle2,
  Archive,
  Download,
  Upload,
  Plus,
  Pencil,
  Power,
  Search,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import {
  getLevels,
  getTopics,
  createTopic,
  updateTopic,
  disableTopic,
} from "../../services/levelService";

import TopicModal from "../../components/forms/TopicModal";

import ImportTopicsModal from "../../components/levels/ImportTopicsModal";

import ExportTopicsModal from "../../components/levels/ExportTopicsModal";

/* SHARED STYLES */

const BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const SECONDARY_BUTTON = `${BUTTON} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;

const PRIMARY_BUTTON = `${BUTTON} bg-indigo-600 text-white hover:bg-indigo-700`;

const INPUT =
  "min-h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

/* STAT CARD */

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <div
        className={`flex size-10 shrink-0 items-center justify-center rounded-lg sm:size-11 ${color}`}
      >
        <Icon size={22} />
      </div>

      <div className="min-w-0">
        <p className="text-xl font-bold text-slate-900 sm:text-2xl">{value}</p>

        <p className="mt-0.5 text-xs text-slate-500">{title}</p>
      </div>
    </div>
  );
}

/* STATUS BADGE */

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${
        active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
      }`}
    >
      <span className={`size-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />

      {active ? "Active" : "Inactive"}
    </span>
  );
}

/* TOPIC ACTIONS */

function TopicActions({ topic, disabled, updating, onEdit, onToggle }) {
  return (
    <div className="flex items-center justify-end gap-1.5">
      <button
        type="button"
        title="Edit topic"
        aria-label={`Edit ${topic.title}`}
        disabled={disabled}
        onClick={() => onEdit(topic)}
        className="flex size-9 items-center justify-center rounded-lg border border-slate-200 text-indigo-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 disabled:opacity-40"
      >
        <Pencil size={16} />
      </button>

      <button
        type="button"
        title={topic.active ? "Deactivate topic" : "Activate topic"}
        aria-label={`${topic.active ? "Deactivate" : "Activate"} ${topic.title}`}
        disabled={disabled}
        onClick={() => onToggle(topic)}
        className={`flex size-9 items-center justify-center rounded-lg border transition-colors disabled:opacity-40 ${
          topic.active
            ? "border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
        }`}
      >
        {updating ? <LoaderCircle size={16} className="animate-spin" /> : <Power size={17} />}
      </button>
    </div>
  );
}

/* MAIN PAGE */

export default function Levels() {
  /* DATABASE DATA */

  const [levels, setLevels] = useState([]);
  const [topics, setTopics] = useState([]);

  /* PAGE STATES */

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(null);

  const [updatingId, setUpdatingId] = useState(null);

  const updatingRef = useRef(false);
  const requestRef = useRef(0);

  /* FILTER STATES */

  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");

  const [statusFilter, setStatusFilter] = useState("all");

  /* PAGINATION */

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  /* MODAL STATES */

  const [modalOpen, setModalOpen] = useState(false);

  const [editingTopic, setEditingTopic] = useState(null);

  const [selectedLevel, setSelectedLevel] = useState("");

  const [showImportModal, setShowImportModal] = useState(false);

  const [showExportModal, setShowExportModal] = useState(false);

  /* FETCH DATA */

  const fetchData = useCallback(async () => {
    const requestId = ++requestRef.current;

    setLoading(true);
    setError("");

    try {
      const [levelData, topicData] = await Promise.all([getLevels(), getTopics()]);

      if (requestId !== requestRef.current) {
        return;
      }

      setLevels(levelData);
      setTopics(topicData);

      setLevelFilter((previous) =>
        previous === "all" || levelData.some((level) => level.id === previous) ? previous : "all",
      );
    } catch (error) {
      if (requestId !== requestRef.current) {
        return;
      }

      console.error("Unable to load syllabus:", error);

      setError("Unable to load levels and topics.");
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchData();

    return () => {
      requestRef.current += 1;
    };
  }, [fetchData]);

  /* LEVEL LOOKUP */

  const levelMap = useMemo(() => new Map(levels.map((level) => [level.id, level])), [levels]);

  const topicCounts = useMemo(() => {
    const counts = new Map();

    topics.forEach((topic) => {
      counts.set(topic.levelId, (counts.get(topic.levelId) || 0) + 1);
    });

    return counts;
  }, [topics]);

  /* DASHBOARD STATISTICS */

  const activeTopics = topics.filter((topic) => topic.active === true).length;

  const inactiveTopics = topics.length - activeTopics;

  const stats = [
    {
      title: "Total Levels",
      value: levels.length,
      icon: Layers,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Total Topics",
      value: topics.length,
      icon: BookOpen,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Active Topics",
      value: activeTopics,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Inactive Topics",
      value: inactiveTopics,
      icon: Archive,
      color: "bg-slate-100 text-slate-600",
    },
  ];

  /* FILTER AND SORT TOPICS */

  const filteredTopics = useMemo(() => {
    const term = search.trim().toLowerCase();

    return topics
      .filter((topic) => {
        const level = levelMap.get(topic.levelId);

        const matchesSearch = [topic.title, level?.name, level?.title, topic.levelId].some(
          (value) =>
            String(value || "")
              .toLowerCase()
              .includes(term),
        );

        const matchesLevel = levelFilter === "all" || topic.levelId === levelFilter;

        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "active" && topic.active === true) ||
          (statusFilter === "inactive" && topic.active !== true);

        return matchesSearch && matchesLevel && matchesStatus;
      })
      .sort((a, b) => {
        const levelOrderA = levelMap.get(a.levelId)?.order ?? 999;

        const levelOrderB = levelMap.get(b.levelId)?.order ?? 999;

        return (
          levelOrderA - levelOrderB ||
          Number(a.order) - Number(b.order) ||
          Number(b.active === true) - Number(a.active === true) ||
          String(a.title || "").localeCompare(String(b.title || ""))
        );
      });
  }, [topics, search, levelFilter, statusFilter, levelMap]);

  /* PAGINATION CALCULATIONS */

  const totalPages = Math.max(1, Math.ceil(filteredTopics.length / pageSize));

  const currentPage = Math.min(page, totalPages);

  const startIndex = (currentPage - 1) * pageSize;

  const paginatedTopics = filteredTopics.slice(startIndex, startIndex + pageSize);

  const hasFilters = Boolean(search.trim()) || levelFilter !== "all" || statusFilter !== "all";

  /* FILTER HANDLERS */

  function changeFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setLevelFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  /* OPEN ADD TOPIC MODAL */

  function openAddModal() {
    const defaultLevel =
      levelFilter !== "all"
        ? levelFilter
        : levels.find((level) => level.active === true)?.id || levels[0]?.id || "";

    if (!defaultLevel) return;

    setEditingTopic(null);
    setSelectedLevel(defaultLevel);
    setMessage(null);
    setModalOpen(true);
  }

  /* OPEN EDIT TOPIC MODAL */

  function openEditModal(topic) {
    setEditingTopic(topic);
    setSelectedLevel(topic.levelId);
    setMessage(null);
    setModalOpen(true);
  }

  function closeTopicModal() {
    setModalOpen(false);
    setEditingTopic(null);
  }

  const closeImportModal = useCallback(() => {
    setShowImportModal(false);
  }, []);

  const closeExportModal = useCallback(() => {
    setShowExportModal(false);
  }, []);

  /* SAVE TOPIC */

  async function handleSaveTopic(data) {
    const editing = Boolean(editingTopic);

    const result = editing ? await updateTopic(editingTopic.id, data) : await createTopic(data);

    setMessage({
      type: "success",
      text: editing ? "Topic updated successfully." : "Topic created successfully.",
    });

    setLevelFilter(data.levelId || selectedLevel);

    setSearch("");
    setStatusFilter("all");
    setPage(1);

    try {
      setTopics(await getTopics());
    } catch {
      setMessage({
        type: "warning",
        text: "Topic saved, but the list could not refresh. Please refresh the page.",
      });
    }

    return result;
  }

  /* ACTIVATE / DEACTIVATE TOPIC */

  async function handleToggleTopic(topic) {
    if (updatingRef.current) return;

    const action = topic.active ? "Deactivate" : "Activate";

    const confirmed = window.confirm(`${action} "${topic.title}"?`);

    if (!confirmed) return;

    updatingRef.current = true;

    setUpdatingId(topic.id);
    setMessage(null);

    const nextActive = !topic.active;

    try {
      if (topic.active) {
        await disableTopic(topic.id);
      } else {
        await updateTopic(topic.id, {
          active: true,
        });
      }

      // Update local state after API success.

      setTopics((previous) =>
        previous.map((item) =>
          item.id === topic.id
            ? {
                ...item,
                active: nextActive,
              }
            : item,
        ),
      );

      setMessage({
        type: "success",
        text: nextActive ? "Topic activated successfully." : "Topic deactivated successfully.",
      });

      try {
        setTopics(await getTopics());
      } catch {
        setMessage({
          type: "warning",
          text: "Topic status updated. Refresh the page to sync the latest data.",
        });
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to update topic status.",
      });
    } finally {
      updatingRef.current = false;
      setUpdatingId(null);
    }
  }

  /* IMPORT SUCCESS */

  async function handleImportSuccess(result) {
    try {
      const updatedTopics = await getTopics();

      setTopics(updatedTopics);

      clearFilters();

      setMessage({
        type: "success",
        text: `${result.created ?? 0} topics imported successfully. ${result.skipped ?? 0} duplicates skipped.`,
      });
    } catch (error) {
      setMessage({
        type: "warning",
        text: "Topics were imported, but the list could not refresh. Please refresh the page.",
      });

      throw error;
    }
  }

  /* REFRESH PAGE */

  async function handleRefresh() {
    if (loading || updatingRef.current) {
      return;
    }

    setMessage(null);

    await fetchData();
  }

  /* ACTION AVAILABILITY */

  const actionsDisabled = loading || Boolean(error) || Boolean(updatingId);

  /* MAIN UI */

  return (
    <section className="min-w-0 space-y-5">
      {/* PAGE HEADER */}

      <header className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Levels & Topics</h1>

          <p className="mt-1 text-sm text-slate-500">Manage your English grammar syllabus.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* REFRESH */}

          <button
            type="button"
            title="Refresh syllabus"
            aria-label="Refresh syllabus"
            disabled={loading || Boolean(updatingId)}
            onClick={handleRefresh}
            className={`${SECONDARY_BUTTON} size-10 px-0`}
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>

          {/* EXPORT */}

          <button
            type="button"
            disabled={actionsDisabled || topics.length === 0}
            onClick={() => setShowExportModal(true)}
            className={SECONDARY_BUTTON}
          >
            <Download size={17} />
            Export
          </button>

          {/* IMPORT */}

          <button
            type="button"
            disabled={actionsDisabled || levels.length === 0}
            onClick={() => setShowImportModal(true)}
            className={SECONDARY_BUTTON}
          >
            <Upload size={17} />
            Import
          </button>

          {/* ADD TOPIC */}

          <button
            type="button"
            disabled={actionsDisabled || levels.length === 0}
            onClick={openAddModal}
            className={PRIMARY_BUTTON}
          >
            <Plus size={19} />
            Add Topic
          </button>
        </div>
      </header>

      {/* ACTION MESSAGE */}

      {message && (
        <div
          role={message.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : message.type === "warning"
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 size={20} className="shrink-0" />
          ) : (
            <AlertCircle size={20} className="shrink-0" />
          )}

          <p className="flex-1 leading-5">{message.text}</p>

          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setMessage(null)}
            className="shrink-0"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* LOADING STATE */}

      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white py-16 text-sm font-medium text-indigo-600"
        >
          <LoaderCircle size={23} className="animate-spin" />
          Loading syllabus...
        </div>
      ) : error ? (
        /* ERROR STATE */

        <div
          role="alert"
          className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 p-8 text-center"
        >
          <AlertCircle size={32} className="text-red-600" />

          <h2 className="mt-3 font-bold text-red-900">Unable to load syllabus</h2>

          <p className="mt-1 text-sm text-red-700">{error}</p>

          <button type="button" onClick={fetchData} className={`${SECONDARY_BUTTON} mt-4`}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      ) : (
        <>
          {/* STATISTICS */}

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {stats.map((stat) => (
              <StatCard key={stat.title} {...stat} />
            ))}
          </div>

          {/* SYLLABUS MANAGEMENT */}

          <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {/* LEVEL FILTERS */}

            <div className="border-b border-slate-200 p-3 sm:p-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={levelFilter === "all"}
                  onClick={() => changeFilter(setLevelFilter, "all")}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    levelFilter === "all"
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Layers size={16} />
                  All Levels
                  <span className="text-xs opacity-80">{topics.length}</span>
                </button>

                {levels.map((level) => {
                  const selected = levelFilter === level.id;

                  return (
                    <button
                      key={level.id}
                      type="button"
                      title={level.title}
                      aria-pressed={selected}
                      onClick={() => changeFilter(setLevelFilter, level.id)}
                      className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        selected
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {level.name || level.id}

                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] ${
                          selected ? "bg-white/20" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {topicCounts.get(level.id) || 0}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* SELECTED LEVEL DETAILS */}

              {levelFilter !== "all" && levelMap.has(levelFilter) && (
                <p className="mt-3 text-xs text-slate-500">
                  {levelMap.get(levelFilter)?.title || levelMap.get(levelFilter)?.name}
                </p>
              )}
            </div>

            {/* SEARCH AND FILTER TOOLBAR */}

            <div className="flex flex-col gap-3 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:p-4">
              {/* SEARCH */}

              <div className="relative min-w-0 flex-1">
                <Search
                  size={18}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  aria-label="Search topics"
                  placeholder="Search topics..."
                  value={search}
                  onChange={(event) => changeFilter(setSearch, event.target.value)}
                  className={`${INPUT} w-full pl-10`}
                />
              </div>

              {/* STATUS FILTER */}

              <select
                aria-label="Filter topic status"
                value={statusFilter}
                onChange={(event) => changeFilter(setStatusFilter, event.target.value)}
                className={INPUT}
              >
                <option value="all">All Status</option>

                <option value="active">Active</option>

                <option value="inactive">Inactive</option>
              </select>

              {/* RESET FILTERS */}

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                >
                  <X size={15} />
                  Clear Filters
                </button>
              )}
            </div>

            {/* EMPTY STATE */}

            {filteredTopics.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-14 text-center">
                <div className="flex size-14 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                  <BookOpen size={27} />
                </div>

                <h3 className="mt-4 font-bold text-slate-800">No topics found</h3>

                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  {hasFilters
                    ? "Try changing your search or filters."
                    : levels.length
                      ? "Add a topic manually or import your syllabus from Excel."
                      : "Create a level before adding or importing topics."}
                </p>

                {hasFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className={`${SECONDARY_BUTTON} mt-4`}
                  >
                    Clear Filters
                  </button>
                ) : levels.length > 0 ? (
                  <button type="button" onClick={openAddModal} className={`${PRIMARY_BUTTON} mt-4`}>
                    <Plus size={17} />
                    Add First Topic
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                {/* DESKTOP TABLE */}

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-150 text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50">
                      <tr>
                        <th
                          scope="col"
                          className="w-20 px-4 py-3 text-xs font-semibold text-slate-500"
                        >
                          Order
                        </th>

                        <th scope="col" className="px-4 py-3 text-xs font-semibold text-slate-500">
                          Topic Name
                        </th>

                        <th scope="col" className="px-4 py-3 text-xs font-semibold text-slate-500">
                          Level
                        </th>

                        <th scope="col" className="px-4 py-3 text-xs font-semibold text-slate-500">
                          Status
                        </th>

                        <th
                          scope="col"
                          className="w-28 px-4 py-3 text-right text-xs font-semibold text-slate-500"
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {paginatedTopics.map((topic) => {
                        const level = levelMap.get(topic.levelId);

                        return (
                          <tr key={topic.id} className="transition-colors hover:bg-slate-50/80">
                            {/* ORDER */}

                            <td className="px-4 py-3">
                              <span className="font-medium tabular-nums text-slate-500">
                                {String(topic.order ?? "—").padStart(2, "0")}
                              </span>
                            </td>

                            {/* TOPIC NAME */}

                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                  <BookOpen size={17} />
                                </div>

                                <p className="font-semibold text-slate-800">{topic.title}</p>
                              </div>
                            </td>

                            {/* LEVEL */}

                            <td className="px-4 py-3">
                              <span className="whitespace-nowrap text-xs font-medium text-slate-600">
                                {level?.name || topic.levelId}
                              </span>
                            </td>

                            {/* STATUS */}

                            <td className="px-4 py-3">
                              <StatusBadge active={topic.active === true} />
                            </td>

                            {/* ACTIONS */}

                            <td className="px-4 py-3">
                              <TopicActions
                                topic={topic}
                                disabled={actionsDisabled}
                                updating={updatingId === topic.id}
                                onEdit={openEditModal}
                                onToggle={handleToggleTopic}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE TOPIC LIST */}

                <div className="divide-y divide-slate-100 md:hidden">
                  {paginatedTopics.map((topic) => {
                    const level = levelMap.get(topic.levelId);

                    return (
                      <article key={topic.id} className="flex items-start gap-3 p-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-sm font-bold text-indigo-600">
                          {String(topic.order ?? "—").padStart(2, "0")}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-sm font-semibold text-slate-800">
                            {topic.title}
                          </h3>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="text-xs text-slate-500">
                              {level?.name || topic.levelId}
                            </span>

                            <StatusBadge active={topic.active === true} />
                          </div>
                        </div>

                        <TopicActions
                          topic={topic}
                          disabled={actionsDisabled}
                          updating={updatingId === topic.id}
                          onEdit={openEditModal}
                          onToggle={handleToggleTopic}
                        />
                      </article>
                    );
                  })}
                </div>

                {/* PAGINATION */}

                <footer className="flex flex-col gap-3 border-t border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                  <p className="text-xs text-slate-500">
                    Showing{" "}
                    <span className="font-semibold text-slate-700">
                      {startIndex + 1}–{Math.min(startIndex + pageSize, filteredTopics.length)}
                    </span>{" "}
                    of <span className="font-semibold text-slate-700">{filteredTopics.length}</span>{" "}
                    topics
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    {/* PAGE SIZE */}

                    <div className="flex items-center gap-2">
                      <label htmlFor="topics-page-size" className="text-xs text-slate-500">
                        Rows:
                      </label>

                      <select
                        id="topics-page-size"
                        value={pageSize}
                        onChange={(event) => {
                          setPageSize(Number(event.target.value));

                          setPage(1);
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700 outline-none"
                      >
                        <option value={10}>10</option>

                        <option value={20}>20</option>

                        <option value={50}>50</option>
                      </select>
                    </div>

                    {/* PAGE NAVIGATION */}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Previous page"
                        disabled={currentPage === 1}
                        onClick={() => setPage(currentPage - 1)}
                        className="flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft size={18} />
                      </button>

                      <span className="min-w-16 px-2 text-center text-xs font-semibold text-slate-700">
                        {currentPage} / {totalPages}
                      </span>

                      <button
                        type="button"
                        aria-label="Next page"
                        disabled={currentPage >= totalPages}
                        onClick={() => setPage(currentPage + 1)}
                        className="flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </div>
                </footer>
              </>
            )}
          </div>
        </>
      )}

      {/* ADD / EDIT TOPIC MODAL */}

      {modalOpen && (
        <TopicModal
          key={editingTopic?.id || "new-topic"}
          levels={levels}
          topic={editingTopic}
          defaultLevel={selectedLevel}
          onClose={closeTopicModal}
          onSave={handleSaveTopic}
        />
      )}

      {/* IMPORT TOPICS MODAL */}

      <ImportTopicsModal
        open={showImportModal}
        levels={levels}
        onClose={closeImportModal}
        onSuccess={handleImportSuccess}
      />

      {/* EXPORT TOPICS MODAL */}

      <ExportTopicsModal
        open={showExportModal}
        levels={levels}
        topics={topics}
        onClose={closeExportModal}
      />
    </section>
  );
}
