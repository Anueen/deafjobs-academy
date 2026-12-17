import { useEffect, useState } from "react";
import {
  Layers,
  BookOpen,
  ChevronDown,
  Download,
  LoaderCircle,
  Plus,
  Pencil,
  Power,
} from "lucide-react";

import {
  getLevels,
  getTopics,
  importLevelOneTopics,
  createTopic,
  updateTopic,
  disableTopic,
} from "../../services/levelService";
import TopicModal from "../../components/forms/TopicModal";
const Levels = () => {
  const [levels, setLevels] = useState([]);
  const [topics, setTopics] = useState([]);
  const [expanded, setExpanded] = useState("level-1");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState("level-1");
  const [actionMessage, setActionMessage] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const openAddModal = (levelId) => {
    setEditingTopic(null);
    setSelectedLevel(levelId);
    setModalOpen(true);
  };

  const openEditModal = (topic) => {
    setEditingTopic(topic);
    setSelectedLevel(topic.levelId);
    setModalOpen(true);
  };

  const handleSaveTopic = async (data) => {
    if (editingTopic) {
      await updateTopic(editingTopic.id, data);
    } else {
      await createTopic(data);
    }

    setActionMessage(editingTopic ? "Topic updated successfully." : "Topic created successfully.");

    setExpanded(data.levelId);

    try {
      setTopics(await getTopics());
    } catch {
      setActionMessage("Topic saved, but refresh failed. Reload the page.");
    }
  };

  const handleToggleTopic = async (topic) => {
    const confirmed = window.confirm(`${topic.active ? "Disable" : "Enable"} "${topic.title}"?`);

    if (!confirmed) return;

    try {
      setUpdatingId(topic.id);
      setActionMessage("");

      if (topic.active) {
        await disableTopic(topic.id);
      } else {
        await updateTopic(topic.id, {
          active: true,
        });
      }

      setTopics(await getTopics());

      setActionMessage(
        topic.active ? "Topic disabled successfully." : "Topic enabled successfully.",
      );
    } catch (error) {
      setActionMessage(error.response?.data?.message || "Unable to update or refresh topic.");
    } finally {
      setUpdatingId(null);
    }
  };
  const handleImport = async () => {
    try {
      setImporting(true);
      setImportMessage("");

      const result = await importLevelOneTopics();

      const updatedTopics = await getTopics();

      setTopics(updatedTopics);
      setExpanded("level-1");

      setImportMessage(`${result.created} topics imported, ${result.skipped} skipped.`);
    } catch (error) {
      setImportMessage(error.response?.data?.message || "Failed to import topics.");
    } finally {
      setImporting(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [levelData, topicData] = await Promise.all([getLevels(), getTopics()]);

        setLevels(levelData);
        setTopics(topicData);
      } catch (err) {
        console.error(err);
        setError("Unable to load levels and topics.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center gap-3 py-20 text-indigo-600">
        <LoaderCircle className="animate-spin" />
        Loading levels...
      </div>
    );
  }

  if (error) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-600">
        {error}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Levels & Topics</h1>

          <p className="mt-2 text-sm text-slate-500">Organize your English grammar assessments.</p>
        </div>

        {/* Import Button */}
        <button
          type="button"
          onClick={handleImport}
          disabled={importing}
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {importing ? <LoaderCircle size={18} className="animate-spin" /> : <Download size={18} />}

          {importing ? "Importing..." : "Import Level 1 Topics"}
        </button>
      </header>

      {/* Import Message */}
      {importMessage && (
        <p
          role="status"
          className="rounded-xl border border-slate-200 bg-slate-100 p-4 text-sm text-slate-700"
        >
          {importMessage}
        </p>
      )}

      {/* Levels */}
      {levels.map((level) => {
        const levelTopics = topics
          .filter((topic) => topic.levelId === level.id)
          .sort((a, b) => a.order - b.order);
        const isExpanded = expanded === level.id;

        return (
          <section
            key={level.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
          >
            {/* Level Header */}
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={() => setExpanded(isExpanded ? null : level.id)}
              className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-slate-50"
            >
              <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
                <Layers size={24} />
              </div>

              <div className="flex-1">
                <h2 className="font-bold text-slate-900">{level.name}</h2>

                <p className="text-sm text-slate-500">{level.title}</p>

                <p className="mt-1 text-xs font-medium text-indigo-600">
                  {levelTopics.length} Topics
                </p>
              </div>

              <ChevronDown
                size={20}
                className={`shrink-0 text-slate-500 transition-transform ${
                  isExpanded ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Topic List */}
            {isExpanded && (
              <div className="space-y-3 border-t border-slate-200 p-4 sm:p-5">
                {levelTopics.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-500">No topics added yet.</p>
                )}
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-700">Syllabus Topics</h3>

                  <button
                    type="button"
                    onClick={() => openAddModal(level.id)}
                    className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    <Plus size={16} />
                    Add Topic
                  </button>
                </div>
                {levelTopics.map((topic) => (
                  <div
                    key={topic.id}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/30"
                  >
                    <BookOpen size={20} className="shrink-0 text-indigo-600" />

                    <span className="flex-1 text-sm font-medium text-slate-700">
                      {String(topic.order).padStart(2, "0")}. {topic.title}
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        topic.active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {topic.active ? "Active" : "Inactive"}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        title="Edit topic"
                        aria-label={`Edit ${topic.title}`}
                        disabled={updatingId === topic.id}
                        onClick={() => openEditModal(topic)}
                        className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-100"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        type="button"
                        title={topic.active ? "Disable topic" : "Enable topic"}
                        aria-label={`${topic.active ? "Disable" : "Enable"} ${topic.title}`}
                        disabled={updatingId !== null}
                        onClick={() => handleToggleTopic(topic)}
                        className={`rounded-lg p-2 disabled:opacity-50 ${
                          topic.active
                            ? "text-red-600 hover:bg-red-100"
                            : "text-green-600 hover:bg-green-100"
                        }`}
                      >
                        <Power size={17} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}

      {/* Action Message */}
      {actionMessage && (
        <p
          role="status"
          className="rounded-xl border border-slate-200 bg-slate-100 p-4 text-sm text-slate-700"
        >
          {actionMessage}
        </p>
      )}

      {/* Add / Edit Topic Modal */}
      {modalOpen && (
        <TopicModal
          levels={levels}
          topic={editingTopic}
          defaultLevel={selectedLevel}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveTopic}
        />
      )}
    </div>
  );
};

export default Levels;
