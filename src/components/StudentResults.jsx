import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { resultService, subjectService } from "../services/api";

function StudentResults() {
  const { user } = useAuth();
  const [results, setResults] = useState([]);
  const [subjects, setSubjects] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Get all subjects first
        const subjectsData = await subjectService.getAll();
        const subjectsMap = {};
        subjectsData.forEach(subject => {
          subjectsMap[subject._id] = subject;
        });
        setSubjects(subjectsMap);

        // Get results for the current student
        if (user?._id) {
          const resultsData = await resultService.getByStudentId(user._id);
          setResults(resultsData);
        }
        setLoading(false);
      } catch (err) {
        console.error("Error fetching results:", err);
        setError("Failed to load results. Please try again later.");
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  // Calculate grade based on marks percentage
  const calculateGrade = (marks, maxMarks) => {
    const percentage = (marks / maxMarks) * 100;
    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B+';
    if (percentage >= 60) return 'B';
    if (percentage >= 50) return 'C';
    if (percentage >= 40) return 'D';
    return 'F';
  };

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="mb-0">Published Results</h5>
      </div>
      <div className="card-body">
        {loading ? (
          <div className="d-flex justify-content-center">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : error ? (
          <div className="alert alert-danger">{error}</div>
        ) : results.length === 0 ? (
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
                  <th>Academic Year</th>
                </tr>
              </thead>
              <tbody>
                {results.map(result => {
                  const subject = subjects[result.subject];
                  const grade = calculateGrade(result.marks, subject?.maxMarks || 100);
                  
                  return (
                    <tr key={result._id}>
                      <td>{subject?.name || 'Unknown Subject'}</td>
                      <td>{result.examType}</td>
                      <td>{result.marks}/{subject?.maxMarks || 100}</td>
                      <td>{grade}</td>
                      <td>{result.semester}</td>
                      <td>{result.academicYear}</td>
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


