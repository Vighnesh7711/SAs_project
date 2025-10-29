import React, { useMemo, useState } from "react";
import { useData } from "../contexts/DataContext";

function ManageStudents() {
  const { students, classes, exportToCSV, updateStudent } = useData();
  const [query, setQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", class: "", section: "" });

  const filtered = useMemo(() => students.filter(s => {
    const matchQuery = query.trim() === "" || (s.name + " " + s.email + " " + s.studentId).toLowerCase().includes(query.toLowerCase());
    const matchClass = !selectedClass || s.class === selectedClass;
    return matchQuery && matchClass;
  }), [students, query, selectedClass]);

  const handleExport = () => exportToCSV(filtered, "students.csv");

  return (
    <div style={{ padding: "20px" }}>
      <h2>Manage Students</h2>

      <div className="row mb-3">
        <div className="col-md-4"><input className="form-control" placeholder="Search by name/email/id" value={query} onChange={(e)=>setQuery(e.target.value)} /></div>
        <div className="col-md-3">
          <select className="form-select" value={selectedClass} onChange={(e)=>setSelectedClass(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div className="col-md-5 d-flex gap-2 justify-content-end">
          <button className="btn btn-outline-secondary" onClick={handleExport}>Export CSV</button>
        </div>
      </div>

      {editingId && (
        <form onSubmit={(e)=>{e.preventDefault(); updateStudent(editingId, form); setEditingId(null);}} className="card mb-3 p-3">
          <div className="row g-2">
            <div className="col-md-4"><input className="form-control" name="name" placeholder="Name" value={form.name} onChange={(e)=>setForm({...form, [e.target.name]: e.target.value})} required /></div>
            <div className="col-md-3">
              <select className="form-select" name="class" value={form.class} onChange={(e)=>setForm({...form, [e.target.name]: e.target.value})} required>
                <option value="">Select Class</option>
                {classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div className="col-md-3"><input className="form-control" name="section" placeholder="Section (optional)" value={form.section} onChange={(e)=>setForm({...form, [e.target.name]: e.target.value})} /></div>
            <div className="col-md-2"><button className="btn btn-primary w-100" type="submit">Update</button></div>
          </div>
        </form>
      )}

      <div className="card mb-3">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Students</h5>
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
                  <th>Class</th>
                  <th>Roll</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s.id}>
                    <td>{s.studentId}</td>
                    <td>{s.name}</td>
                    <td>{s.email}</td>
                    <td>{s.class}</td>
                    <td>{s.rollNumber}</td>
                    <td>
                      <button className="btn btn-sm btn-outline-primary" onClick={()=>{setEditingId(s.id); setForm({ name: s.name || "", class: s.class || "", section: s.section || "" });}}>Edit</button>
                    </td>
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

export default ManageStudents;
