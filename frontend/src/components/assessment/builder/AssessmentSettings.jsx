import { Clock, ShieldCheck, Shuffle, RefreshCw, Zap } from "lucide-react";

function SettingToggle({ icon: Icon, title, description, checked, disabled, onChange }) {
  return (
    <label
      className={`flex items-center gap-3 rounded-xl border border-slate-200 p-4 ${
        disabled ? "bg-slate-50 opacity-70" : "cursor-pointer"
      }`}
    >
      <Icon size={20} className="shrink-0 text-indigo-600" />

      <div className="flex-1">
        <p className="text-sm font-medium">{title}</p>

        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>

      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 accent-indigo-600"
      />
    </label>
  );
}

export default function AssessmentSettings({ form, onChange }) {
  const settings = form.settings;

  const isHomework = form.type === "homework";

  const isStrict = ["test", "exam"].includes(form.type);

  const isPhoto = form.submissionMode === "photo";

  const updateSettings = (patch) => {
    onChange({
      settings: {
        ...settings,
        ...patch,
      },
    });
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-white px-4 py-3 text-sm outline-none " +
    "focus:border-indigo-500 disabled:bg-slate-100";

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-4 font-semibold">Assessment Schedule</h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2">
            <span className="text-sm font-medium">Available From *</span>

            <input
              type="datetime-local"
              required
              value={form.startAt}
              onChange={(e) => onChange({ startAt: e.target.value })}
              className={inputClass}
            />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium">Deadline *</span>

            <input
              type="datetime-local"
              required
              min={form.startAt || undefined}
              value={form.endAt}
              onChange={(e) => onChange({ endAt: e.target.value })}
              className={inputClass}
            />
          </label>
        </div>

        <p className="mt-2 text-xs text-slate-500">
          Dates and times use your device's local timezone.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-medium">Total Marks</span>

          <input
            type="number"
            min={1}
            max={1000}
            value={form.totalMarks}
            readOnly={!isPhoto}
            onChange={(e) => {
              const totalMarks = Number(e.target.value);

              onChange({
                totalMarks,
                passingMarks: Math.min(form.passingMarks, totalMarks),
              });
            }}
            className={`${inputClass} ${!isPhoto ? "bg-slate-50" : ""}`}
          />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-medium">Passing Marks</span>

          <input
            type="number"
            min={0}
            max={form.totalMarks}
            value={form.passingMarks}
            onChange={(e) =>
              onChange({
                passingMarks: Number(e.target.value),
              })
            }
            className={inputClass}
          />
        </label>
      </div>

      {!isHomework && (
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <Clock size={20} className="text-indigo-600" />

            <div className="flex-1">
              <p className="text-sm font-medium">Assessment Timer</p>

              <p className="text-xs text-slate-500">Limit the time available for each attempt.</p>
            </div>

            <input
              type="checkbox"
              checked={settings.durationMinutes !== null}
              disabled={isStrict}
              onChange={(e) =>
                updateSettings({
                  durationMinutes: e.target.checked ? 30 : null,
                })
              }
              className="h-5 w-5 accent-indigo-600"
            />
          </div>

          {settings.durationMinutes !== null && (
            <label className="mt-4 block space-y-2">
              <span className="text-sm font-medium">Duration in Minutes</span>

              <input
                type="number"
                min={1}
                max={300}
                value={settings.durationMinutes}
                onChange={(e) =>
                  updateSettings({
                    durationMinutes: Number(e.target.value),
                  })
                }
                className={inputClass}
              />
            </label>
          )}
        </div>
      )}

      <label className="block space-y-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <RefreshCw size={16} />
          Maximum Attempts
        </span>

        <input
          type="number"
          min={1}
          max={10}
          disabled={isStrict}
          value={settings.maxAttempts}
          onChange={(e) =>
            updateSettings({
              maxAttempts: Number(e.target.value),
            })
          }
          className={inputClass}
        />
      </label>

      {!isPhoto && (
        <div className="space-y-3">
          <SettingToggle
            icon={Shuffle}
            title="Shuffle Questions"
            description="Change question order for each attempt."
            checked={settings.shuffleQuestions}
            onChange={(value) => updateSettings({ shuffleQuestions: value })}
          />

          <SettingToggle
            icon={Shuffle}
            title="Shuffle Answer Options"
            description="Randomize supported answer choices."
            checked={settings.shuffleOptions}
            onChange={(value) => updateSettings({ shuffleOptions: value })}
          />

          <SettingToggle
            icon={Zap}
            title="Instant Feedback"
            description="Show feedback after eligible answers."
            checked={settings.instantFeedback}
            disabled={isStrict || isHomework}
            onChange={(value) => updateSettings({ instantFeedback: value })}
          />

          <SettingToggle
            icon={ShieldCheck}
            title="Anti-Cheating Protection"
            description="Enable assessment integrity monitoring."
            checked={settings.antiCheating}
            disabled={isStrict || isHomework}
            onChange={(value) => updateSettings({ antiCheating: value })}
          />
        </div>
      )}
    </div>
  );
}
