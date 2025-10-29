import React, { useMemo, useState } from "react";
import { useData } from "../contexts/DataContext";

function ManageTeachers() {
  const { teachers, subjects, classes, exportToCSV } = useData();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => teachers.filter(t => {
    const matchQuery = query.trim() === "" || (t.name + " " + t.email + " " + t.teacherId).toLowerCase().includes(query.toLowerCase());
    return matchQuery;
  }), [teachers, query]);

  const handleExport = () => exportToCSV(filtered, "teachers.csv");

  return (
    <div style={{ padding: "20px" }}>
      <h2>Manage Teachers</h2>

      <div className="row mb-3">
        <div className="col-md-6"><input className="form-control" placeholder="Search by name/email/id" value={query} onChange={(e)=>setQuery(e.target.value)} /></div>
        <div className="col-md-6 d-flex justify-content-end"><button className="btn btn-outline-secondary" onClick={handleExport}>Export CSV</button></div>
      </div>

      {/* Read-only: form removed per requirement to show existing data only */}

      <div className="card mb-3">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Teachers</h5>
          <small className="text-muted">{filtered.length} records</small>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Subjects</th>
                  <th>Classes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id}>
                    <td>{t.employeeId || t.teacherId || t.id}</td>
                    <td>{t.name}</td>
                    <td>{t.email}</td>
                    <td>{(t.subjects || []).join(', ')}</td>
                    <td>{(t.classes || []).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManageTeachers;
