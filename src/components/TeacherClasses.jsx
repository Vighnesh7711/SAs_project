import React from "react";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";

function TeacherClasses() {
  const { user } = useAuth();
  const { classes, getClassStudents } = useData();

  const teacherClassNames = (user?.classes || []).map((c) => typeof c === 'string' ? c : (c.className || c.name)).filter(Boolean);
  const assignedClasses = classes.filter(c => teacherClassNames.includes(c.name));

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="mb-0">My Classes</h5>
      </div>
      <div className="card-body">
        {assignedClasses.length === 0 ? (
          <div className="text-muted">No classes assigned.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Description</th>
                  <th>Capacity</th>
                  <th>Students</th>
                </tr>
              </thead>
              <tbody>
                {assignedClasses.map(cls => (
                  <tr key={cls.id}>
                    <td>{cls.name}</td>
                    <td>{cls.description}</td>
                    <td>{cls.capacity}</td>
                    <td>{getClassStudents(cls.name).length}</td>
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

export default TeacherClasses;


