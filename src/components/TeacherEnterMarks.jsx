import React, { useMemo, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";

function TeacherEnterMarks() {
  const { user } = useAuth();
  const { subjects, getClassStudents, addResult, calculateGrade } = useData();
  const [selected, setSelected] = useState({ className: "", subjectId: "" });
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  const mySubjects = useMemo(
    () => subjects.filter(s => (user?.subjects || []).includes(s.name)),
    [subjects, user]
  );

  const onSelectSubject = (e) => {
    const subjectId = Number(e.target.value);
    const subject = subjects.find(s => s.id === subjectId);
    const className = subject?.class || "";
    const students = className ? getClassStudents(className) : [];
    setSelected({ className, subjectId });
    setRows(students.map(stu => ({ studentId: stu.id, name: stu.name, marksObtained: "" })));
  };

  const updateCell = (idx, value) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, marksObtained: value } : r));
  };

  const saveAll = async () => {
    if (!selected.subjectId) return;
    setSaving(true);
    try {
      const subject = subjects.find(s => s.id === selected.subjectId);
      for (const r of rows) {
        const numeric = Number(r.marksObtained);
        if (Number.isFinite(numeric) && numeric >= 0 && numeric <= (subject?.maxMarks || 100)) {
          const grade = calculateGrade(numeric, subject?.maxMarks || 100);
          addResult({
            studentId: r.studentId,
            subjectId: subject.id,
            examType: "Midterm",
            marksObtained: numeric,
            maxMarks: subject?.maxMarks || 100,
            grade,
            semester: "Fall 2024",
          });
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header d-flex align-items-center justify-content-between">
        <h5 className="mb-0">Enter Marks</h5>
        <div className="d-flex gap-2 align-items-center">
          <select className="form-select" value={selected.subjectId} onChange={onSelectSubject}>
            <option value="">Select Subject</option>
            {mySubjects.map(s => (
              <option key={s.id} value={s.id}>{s.name} ({s.class})</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={saveAll} disabled={saving || !selected.subjectId}>
            {saving ? "Saving..." : "Save All"}
          </button>
        </div>
      </div>
      <div className="card-body">
        {!selected.subjectId ? (
          <div className="text-muted">Select a subject to begin entering marks.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Marks</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={row.studentId}>
                    <td>{row.name}</td>
                    <td style={{ maxWidth: 160 }}>
                      <input
                        type="number"
                        className="form-control"
                        value={row.marksObtained}
                        onChange={(e) => updateCell(idx, e.target.value)}
                        min={0}
                        max={100}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default TeacherEnterMarks;


