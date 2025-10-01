import React, { useMemo, useState } from "react";
import { useData } from "../contexts/DataContext";

function ManageStudents() {
  const { students, classes, addStudent, updateStudent, deleteStudent, exportToCSV, importFromCSV } = useData();
  const [form, setForm] = useState({ name: "", email: "", class: "", rollNumber: "" });
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [csvText, setCsvText] = useState("");

  const filtered = useMemo(() => students.filter(s => {
    const matchQuery = query.trim() === "" || (s.name + " " + s.email + " " + s.studentId).toLowerCase().includes(query.toLowerCase());
    const matchClass = !selectedClass || s.class === selectedClass;
    return matchQuery && matchClass;
  }), [students, query, selectedClass]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = (e) => {
    e.preventDefault();
    if (editingId) {
      updateStudent(editingId, form);
      setEditingId(null);
    } else {
      addStudent(form);
    }
    setForm({ name: "", email: "", class: "", rollNumber: "" });
  };

  const onEdit = (s) => {
    setEditingId(s.id);
    setForm({ name: s.name || "", email: s.email || "", class: s.class || "", rollNumber: s.rollNumber || "" });
  };

  const onDelete = (id) => deleteStudent(id);

  const handleExport = () => exportToCSV(filtered, "students.csv");
  const handleImport = () => {
    if (!csvText.trim()) return;
    importFromCSV(csvText, 'students');
    setCsvText("");
  };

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

      <form onSubmit={onSubmit} className="card mb-3 p-3">
        <div className="row g-2">
          <div className="col-md-3"><input className="form-control" name="name" placeholder="Name" value={form.name} onChange={handleChange} required /></div>
          <div className="col-md-3"><input className="form-control" name="email" placeholder="Email" value={form.email} onChange={handleChange} /></div>
          <div className="col-md-3">
            <select className="form-select" name="class" value={form.class} onChange={handleChange} required>
              <option value="">Select Class</option>
              {classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-2"><input className="form-control" name="rollNumber" placeholder="Roll No" value={form.rollNumber} onChange={handleChange} /></div>
          <div className="col-md-1"><button className="btn btn-primary w-100" type="submit">{editingId ? 'Update' : 'Add'}</button></div>
        </div>
      </form>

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
                      <div className="btn-group btn-group-sm">
                        <button className="btn btn-outline-primary" onClick={()=>onEdit(s)}>Edit</button>
                        <button className="btn btn-outline-danger" onClick={()=>onDelete(s.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h6 className="mb-0">Import CSV</h6></div>
        <div className="card-body">
          <textarea className="form-control mb-2" rows="4" placeholder="Paste CSV here (headers required)" value={csvText} onChange={(e)=>setCsvText(e.target.value)} />
          <button className="btn btn-success" onClick={handleImport}>Import</button>
        </div>
      </div>
    </div>
  );
}

export default ManageStudents;
