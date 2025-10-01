import React from "react";
import { useAuth } from "../contexts/AuthContext";

function StudentProfile() {
  const { user } = useAuth();
  return (
    <div className="card">
      <div className="card-header">
        <h5 className="mb-0">My Profile</h5>
      </div>
      <div className="card-body">
        {!user ? (
          <div className="text-muted">No user</div>
        ) : (
          <div className="row">
            <div className="col-md-6">
              <p><strong>Name:</strong> {user.name}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Student ID:</strong> {user.studentId}</p>
              <p><strong>Class:</strong> {user.class}</p>
            </div>
            <div className="col-md-6">
              <div className="bg-primary text-white rounded d-inline-flex align-items-center justify-content-center" style={{ width: 100, height: 100 }}>
                <i className="fas fa-user fa-2x"></i>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentProfile;


