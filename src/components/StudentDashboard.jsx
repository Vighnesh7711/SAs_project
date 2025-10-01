import React, { useState } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import PDFGenerator from "./PDFGenerator";

function StudentDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { results, subjects } = useData();

  const published = results.filter(r => r.studentId === user?.id && r.isPublished).map(r => ({
    id: r.id,
    subject: subjects.find(s => s.id === r.subjectId)?.name || r.subjectId,
    marks: r.marksObtained,
    total: r.maxMarks,
    grade: r.grade,
    semester: r.semester
  }));

  // Calculate statistics
  const totalMarks = published.reduce((sum, result) => sum + result.marks, 0);
  const averageMarks = published.length ? (totalMarks / published.length).toFixed(1) : 0;
  const totalPossible = published.reduce((sum, result) => sum + result.total, 0);
  const percentage = ((totalMarks / totalPossible) * 100).toFixed(1);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const goToPage = (path) => {
    navigate(`/student/dashboard/${path}`);
  };

  return (
    <div style={{ padding: "20px", background: "#f0f2f5", minHeight: "100vh" }}>
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "30px",
          alignItems: "center",
        }}
      >
        <div>
          <h1>Student Dashboard</h1>
          <p className="text-muted">Welcome, {user?.name}</p>
        </div>
        <button
          onClick={handleLogout}
          style={{
            padding: "8px 16px",
            background: "#e74c3c",
            color: "#fff",
            border: "none",
            borderRadius: "5px",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>

      {/* Profile Info Card */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card">
            <div className="card-body">
              <div className="row">
                <div className="col-md-8">
                  <h4 className="card-title">Student Information</h4>
                  <p><strong>Student ID:</strong> {user?.studentId}</p>
                  <p><strong>Class:</strong> {user?.class}</p>
                  <p><strong>Email:</strong> {user?.email}</p>
                </div>
                <div className="col-md-4 text-center">
                  <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center" 
                       style={{ width: "80px", height: "80px" }}>
                    <i className="fas fa-user fa-2x"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="row mb-4">
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-primary">Average Score</h5>
              <h2 className="text-primary">{averageMarks}%</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-success">Total Subjects</h5>
              <h2 className="text-success">{results.length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-info">Total Marks</h5>
              <h2 className="text-info">{totalMarks}/{totalPossible}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-warning">Overall Grade</h5>
              <h2 className="text-warning">
                {percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B+' : 'B'}
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: "20px",
          marginBottom: "30px"
        }}
      >
        <div onClick={() => goToPage("results")} style={cardStyle}>
          <div className="text-center">
            <i className="fas fa-chart-line fa-3x text-primary mb-3"></i>
            <h3>View Results</h3>
            <p>Check your academic performance and grades</p>
          </div>
        </div>

        <div onClick={() => goToPage("profile")} style={cardStyle}>
          <div className="text-center">
            <i className="fas fa-user-edit fa-3x text-success mb-3"></i>
            <h3>My Profile</h3>
            <p>View and update your personal information</p>
          </div>
        </div>

        <div onClick={() => goToPage("download")} style={cardStyle}>
          <div className="text-center">
            <i className="fas fa-download fa-3x text-info mb-3"></i>
            <h3>Download Report</h3>
            <p>Download your report card as PDF</p>
          </div>
        </div>

        <div onClick={() => goToPage("notifications")} style={cardStyle}>
          <div className="text-center">
            <i className="fas fa-bell fa-3x text-warning mb-3"></i>
            <h3>Notifications</h3>
            <p>View important updates and announcements</p>
          </div>
        </div>
      </div>

      {/* Recent Results Preview */}
      <div className="row">
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Recent Results</h5>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-striped">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Marks</th>
                      <th>Grade</th>
                      <th>Semester</th>
                    </tr>
                  </thead>
                  <tbody>
                    {published.map((result) => (
                      <tr key={result.id}>
                        <td>{result.subject}</td>
                        <td>{result.marks}/{result.total}</td>
                        <td>
                          <span className={`badge ${
                            result.grade === 'A+' ? 'bg-success' : 
                            result.grade === 'A' ? 'bg-primary' : 
                            'bg-warning'
                          }`}>
                            {result.grade}
                          </span>
                        </td>
                        <td>{result.semester}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PDF Download */}
      <div className="mt-3">
        <PDFGenerator studentData={{ name: user?.name, studentId: user?.studentId, class: user?.class, email: user?.email }} results={published} />
      </div>

      {/* Nested Routes Render Here */}
      <div style={{ marginTop: "40px" }}>
        <Outlet />
      </div>
    </div>
  );
}

// Card Styles
const cardStyle = {
  background: "#fff",
  padding: "30px",
  borderRadius: "10px",
  boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
  cursor: "pointer",
  transition: "transform 0.2s ease, box-shadow 0.2s ease",
  border: "1px solid #e9ecef",
};

export default StudentDashboard;
