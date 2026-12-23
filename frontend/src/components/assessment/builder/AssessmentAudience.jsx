import { useState } from "react";

import { Users, Layers, UserRound, Search } from "lucide-react";

const audienceTypes = [
  {
    value: "all",
    label: "All Students",
    description: "All eligible students in this level",
    icon: Users,
  },
  {
    value: "batches",
    label: "Selected Batches",
    description: "Assign to specific batches",
    icon: Layers,
  },
  {
    value: "students",
    label: "Selected Students",
    description: "Assign to individual students",
    icon: UserRound,
  },
];

export default function AssessmentAudience({ form, batches, students, enrollments, onChange }) {
  const [search, setSearch] = useState("");

  const audience = form.audience;

  const eligibleBatches = batches.filter(
    (batch) => batch.levelId === form.levelId && ["active", "upcoming"].includes(batch.status),
  );

  const eligibleBatchIds = new Set(eligibleBatches.map((batch) => batch.id));

  const eligibleStudentIds = new Set(
    enrollments
      .filter(
        (enrollment) =>
          enrollment.levelId === form.levelId &&
          enrollment.status === "enrolled" &&
          eligibleBatchIds.has(enrollment.batchId),
      )
      .map((enrollment) => enrollment.studentUid),
  );

  const eligibleStudents = students.filter(
    (student) => student.active === true && eligibleStudentIds.has(student.id),
  );

  const searchText = search.trim().toLowerCase();

  const filteredBatches = eligibleBatches.filter((batch) =>
    batch.name.toLowerCase().includes(searchText),
  );

  const filteredStudents = eligibleStudents.filter((student) =>
    `${student.name} ${student.email} ${student.studentId}`.toLowerCase().includes(searchText),
  );

  const changeType = (type) => {
    setSearch("");

    onChange({
      audience: {
        type,
        batchIds: [],
        studentIds: [],
      },
    });
  };

  const toggleItem = (field, id) => {
    const selected = audience[field];

    if (!selected.includes(id) && selected.length >= 200) {
      return;
    }

    onChange({
      audience: {
        ...audience,
        [field]: selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id],
      },
    });
  };

  if (!form.levelId) {
    return (
      <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
        Select a level before choosing students or batches.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {audienceTypes.map((type) => {
          const Icon = type.icon;

          const selected = audience.type === type.value;

          return (
            <button
              key={type.value}
              type="button"
              aria-pressed={selected}
              onClick={() => changeType(type.value)}
              className={`rounded-xl border-2 p-4 text-left ${
                selected ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white"
              }`}
            >
              <Icon size={24} className="text-indigo-600" />

              <h3 className="mt-3 text-sm font-semibold">{type.label}</h3>

              <p className="mt-1 text-xs text-slate-500">{type.description}</p>
            </button>
          );
        })}
      </div>

      {audience.type === "all" ? (
        <div className="rounded-xl bg-indigo-50 p-4">
          <p className="font-medium text-indigo-800">
            {eligibleStudents.length} currently eligible students
          </p>

          <p className="mt-1 text-sm text-indigo-600">
            Includes active students enrolled in eligible batches for this level.
          </p>
        </div>
      ) : (
        <>
          <div className="relative">
            <Search size={18} className="absolute left-3 top-3 text-slate-400" />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-slate-500">
              {audience.type === "batches"
                ? `${audience.batchIds.length} batches selected`
                : `${audience.studentIds.length} students selected`}
            </span>

            <button
              type="button"
              onClick={() =>
                onChange({
                  audience: {
                    ...audience,
                    batchIds: [],
                    studentIds: [],
                  },
                })
              }
              className="text-red-600"
            >
              Clear Selection
            </button>
          </div>

          <div className="max-h-80 space-y-2 overflow-y-auto">
            {audience.type === "batches" &&
              filteredBatches.map((batch) => (
                <label
                  key={batch.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={audience.batchIds.includes(batch.id)}
                    onChange={() => toggleItem("batchIds", batch.id)}
                    className="h-4 w-4 accent-indigo-600"
                  />

                  <div>
                    <p className="text-sm font-medium">{batch.name}</p>

                    <p className="text-xs capitalize text-slate-500">{batch.status}</p>
                  </div>
                </label>
              ))}

            {audience.type === "students" &&
              filteredStudents.map((student) => (
                <label
                  key={student.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={audience.studentIds.includes(student.id)}
                    onChange={() => toggleItem("studentIds", student.id)}
                    className="h-4 w-4 accent-indigo-600"
                  />

                  <div>
                    <p className="text-sm font-medium">{student.name}</p>

                    <p className="text-xs text-slate-500">{student.email}</p>
                  </div>
                </label>
              ))}

            {audience.type === "batches" && !filteredBatches.length && (
              <p className="py-8 text-center text-sm text-slate-500">No eligible batches found.</p>
            )}

            {audience.type === "students" && !filteredStudents.length && (
              <p className="py-8 text-center text-sm text-slate-500">No eligible students found.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
