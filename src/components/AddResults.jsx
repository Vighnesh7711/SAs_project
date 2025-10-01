import React, { useMemo, useState } from 'react';
import { useData } from '../contexts/DataContext';

function AddResults() {
  const { students, subjects, results, addResult, updateResult, publishResults, unpublishResults } = useData();
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [scoreMap, setScoreMap] = useState({});

  const classStudents = useMemo(() => students.filter(s => !selectedClass || s.class === selectedClass), [students, selectedClass]);
  const subject = useMemo(() => subjects.find(s => s.id === Number(selectedSubjectId)), [subjects, selectedSubjectId]);
  const classSubjectResults = useMemo(() => {
    const ids = classStudents.map(s => s.id);
    return results.filter(r => ids.includes(r.studentId) && r.subjectId === Number(selectedSubjectId));
  }, [results, classStudents, selectedSubjectId]);

  const setScore = (studentId, value) => setScoreMap(prev => ({ ...prev, [studentId]: value }));

  const saveAll = () => {
    if (!subject) return;
    classStudents.forEach(stu => {
      const entered = Number(scoreMap[stu.id]);
      if (!Number.isFinite(entered)) return;
      const existing = classSubjectResults.find(r => r.studentId === stu.id);
      if (existing) {
        updateResult(existing.id, { marksObtained: entered, maxMarks: subject.maxMarks });
      } else {
        addResult({ studentId: stu.id, subjectId: subject.id, examType: 'Midterm', marksObtained: entered, maxMarks: subject.maxMarks, grade: 'N/A', semester: 'Fall 2024' });
      }
    });
  };

  const publishAll = () => {
    const ids = classSubjectResults.map(r => r.id);
    if (ids.length) publishResults(ids);
  };

  const unpublishAll = () => {
    const ids = classSubjectResults.map(r => r.id);
    if (ids.length) unpublishResults(ids);
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>Add / View Results</h2>
      <div className="row g-2 mb-3">
        <div className="col-md-3">
          <select className="form-select" value={selectedClass} onChange={(e)=>setSelectedClass(e.target.value)}>
            <option value="">All Classes</option>
            {[...new Set(students.map(s => s.class))].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="col-md-4">
          <select className="form-select" value={selectedSubjectId} onChange={(e)=>setSelectedSubjectId(e.target.value)}>
            <option value="">Select Subject</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.class})</option>)}
          </select>
        </div>
        <div className="col-md-5 d-flex gap-2 justify-content-end">
          <button className="btn btn-outline-primary" onClick={saveAll} disabled={!subject}>Save All</button>
          <button className="btn btn-success" onClick={publishAll} disabled={!classSubjectResults.length}>Publish</button>
          <button className="btn btn-warning" onClick={unpublishAll} disabled={!classSubjectResults.length}>Unpublish</button>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h6 className="mb-0">Marks Entry</h6></div>
        <div className="card-body">
          {!subject ? (
            <div className="text-muted">Select a subject to begin.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Marks (/{subject.maxMarks})</th>
                  </tr>
                </thead>
                <tbody>
                  {classStudents.map(stu => (
                    <tr key={stu.id}>
                      <td>{stu.name}</td>
                      <td>{stu.class}</td>
                      <td style={{ maxWidth: 160 }}>
                        <input type="number" className="form-control" value={scoreMap[stu.id] || ''} onChange={(e)=>setScore(stu.id, e.target.value)} min={0} max={subject.maxMarks} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AddResults;
