import React, { useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";

function StudentResults() {
  const { user } = useAuth();
  const { results, subjects } = useData();

  const myResults = useMemo(() => results.filter(r => r.studentId === user?.id && r.isPublished), [results, user]);

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="mb-0">Published Results</h5>
      </div>
      <div className="card-body">
        {myResults.length === 0 ? (
          <div className="text-muted">No published results yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Exam</th>
                  <th>Marks</th>
                  <th>Grade</th>
                  <th>Semester</th>
                </tr>
              </thead>
              <tbody>
                {myResults.map(r => {
                  const sub = subjects.find(s => s.id === r.subjectId);
                  return (
                    <tr key={r.id}>
                      <td>{sub?.name || r.subjectId}</td>
                      <td>{r.examType}</td>
                      <td>{r.marksObtained}/{r.maxMarks}</td>
                      <td>{r.grade}</td>
                      <td>{r.semester}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentResults;


