import { useEffect, useState } from "react";

import {
  Users,
  UserPlus,
  UserCheck,
  UserX,
  Layers,
  Pencil,
  Power,
  Search,
  KeyRound,
  LoaderCircle,
} from "lucide-react";

import StudentModal from "../../components/forms/StudentModal";

import {
  createStudent,
  getStudents,
  updateStudent,
  updateStudentStatus,
} from "../../services/studentService";
import PasswordModal from "../../components/forms/PasswordModal";
import { changeStudentPassword } from "../../services/studentService";
import { getLevels } from "../../services/levelService";

const Students = () => {
  const [students, setStudents] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [editingStudent, setEditingStudent] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [passwordStudent, setPasswordStudent] = useState(null);
  const handleChangePassword = async (id, password) => {
    const result = await changeStudentPassword(id, password);

    setMessage(result.message);
  };
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [studentData, levelData] = await Promise.all([getStudents(), getLevels()]);

        setStudents(studentData);
        setLevels(levelData);
      } catch (err) {
        console.error(err);
        setError("Unable to load students.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSaveStudent = async (data) => {
    const result = editingStudent
      ? await updateStudent(editingStudent.id, data)
      : await createStudent(data);

    setMessage(result.message);

    try {
      setStudents(await getStudents());
    } catch {
      setMessage("Student saved. Please reload the page.");
    }
  };
  const handleEditStudent = (student) => {
    setEditingStudent(student);
    setMessage("");
    setModalOpen(true);
  };

  const handleToggleStudent = async (student) => {
    const confirmed = window.confirm(`${student.active ? "Disable" : "Enable"} ${student.name}?`);

    if (!confirmed) return;

    try {
      setUpdatingId(student.id);
      setMessage("");

      const result = await updateStudentStatus(student.id, !student.active);

      setMessage(result.message);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to update student status.");
    } finally {
      try {
        setStudents(await getStudents());
      } catch {
        setMessage("Unable to refresh students. Reload the page.");
      }

      setUpdatingId(null);
    }
  };

  const filteredStudents = students.filter((student) => {
    const searchValue = search.trim().toLowerCase();

    const matchesSearch = [student.name, student.email, student.studentId].some((value) =>
      (value || "").toLowerCase().includes(searchValue),
    );

    const matchesLevel = levelFilter === "all" || student.levelId === levelFilter;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && student.active) ||
      (statusFilter === "inactive" && !student.active);

    return matchesSearch && matchesLevel && matchesStatus;
  });

  const stats = [
    {
      title: "Total Students",
      value: students.length,
      icon: Users,
      color: "bg-indigo-100 text-indigo-600",
    },
    {
      title: "Active Students",
      value: students.filter((s) => s.active).length,
      icon: UserCheck,
      color: "bg-green-100 text-green-600",
    },
    {
      title: "Inactive Students",
      value: students.filter((s) => !s.active).length,
      icon: UserX,
      color: "bg-red-100 text-red-600",
    },
    {
      title: "Total Levels",
      value: levels.length,
      icon: Layers,
      color: "bg-purple-100 text-purple-600",
    },
  ];

  const activeLevels = levels.filter((level) => level.active);

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center gap-3 py-20 text-indigo-600">
        <LoaderCircle className="animate-spin" />
        Loading students...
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
          <h1 className="text-2xl font-bold text-slate-900">Students</h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage student accounts and assigned levels.
          </p>
        </div>

        <button
          type="button"
          disabled={activeLevels.length === 0}
          onClick={() => {
            setEditingStudent(null);
            setMessage("");
            setModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <UserPlus size={18} />
          Add Student
        </button>
      </header>

      {message && (
        <p role="status" className="rounded-xl bg-slate-100 p-4 text-sm text-slate-700">
          {message}
        </p>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map(({ title, value, icon: Icon, color }) => (
          <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className={`inline-flex rounded-xl p-3 ${color}`}>
              <Icon size={22} />
            </div>

            <p className="mt-4 text-sm text-slate-500">{title}</p>

            <h2 className="mt-1 text-3xl font-bold text-slate-900">{value}</h2>
          </div>
        ))}
      </div>

      {/* Filters and Student List */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

            <input
              aria-label="Search students"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or student ID..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <select
            aria-label="Filter by level"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Levels</option>

            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="rounded-full bg-slate-100 p-5 text-slate-400">
              <Users size={36} />
            </div>

            <h3 className="mt-4 font-semibold text-slate-900">
              {students.length === 0 ? "No students yet" : "No matching students"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {students.length === 0
                ? "Add your first student to get started."
                : "Try changing your search or filters."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4 font-medium">Student</th>
                  <th className="p-4 font-medium">Student ID</th>
                  <th className="p-4 font-medium">Level</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-600">
                          {student.name?.charAt(0).toUpperCase() || "S"}
                        </div>

                        <div>
                          <p className="font-medium text-slate-900">{student.name}</p>

                          <p className="text-xs text-slate-500">{student.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4 text-xs text-slate-600">{student.studentId}</td>

                    <td className="p-4 text-slate-600">
                      {levels.find((level) => level.id === student.levelId)?.name || "Unassigned"}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          student.active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                        }`}
                      >
                        {student.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          title="Edit student"
                          aria-label={`Edit ${student.name}`}
                          disabled={updatingId !== null}
                          onClick={() => handleEditStudent(student)}
                          className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-100 disabled:opacity-50"
                        >
                          <Pencil size={18} />
                        </button>

                        <button
                          type="button"
                          title={student.active ? "Disable student" : "Enable student"}
                          aria-label={`${student.active ? "Disable" : "Enable"} ${student.name}`}
                          disabled={updatingId !== null}
                          onClick={() => handleToggleStudent(student)}
                          className={`rounded-lg p-2 disabled:opacity-50 ${
                            student.active
                              ? "text-red-600 hover:bg-red-100"
                              : "text-green-600 hover:bg-green-100"
                          }`}
                        >
                          {updatingId === student.id ? (
                            <LoaderCircle size={18} className="animate-spin" />
                          ) : (
                            <Power size={18} />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Change password"
                          aria-label={`Change password for ${student.name}`}
                          disabled={updatingId !== null}
                          onClick={() => {
                            setMessage("");
                            setPasswordStudent(student);
                          }}
                          className="rounded-lg p-2 text-amber-600 hover:bg-amber-100 disabled:opacity-50"
                        >
                          <KeyRound size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Student Modal */}
      {modalOpen && (
        <StudentModal
          levels={activeLevels}
          student={editingStudent}
          onClose={() => {
            setModalOpen(false);
            setEditingStudent(null);
          }}
          onSave={handleSaveStudent}
        />
      )}
      {passwordStudent && (
        <PasswordModal
          student={passwordStudent}
          onClose={() => setPasswordStudent(null)}
          onSave={handleChangePassword}
        />
      )}
    </div>
  );
};

export default Students;
