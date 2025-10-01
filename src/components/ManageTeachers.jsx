import React, { useMemo, useState } from "react";
import { useData } from "../contexts/DataContext";

function ManageTeachers() {
  const { teachers, subjects, classes, addTeacher, updateTeacher, deleteTeacher, exportToCSV, importFromCSV } = useData();
  const [form, setForm] = useState({ name: "", email: "", subjects: [], classes: [] });
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");
  const [csvText, setCsvText] = useState("");

  const filtered = useMemo(() => teachers.filter(t => {
    const matchQuery = query.trim() === "" || (t.name + " " + t.email + " " + t.teacherId).toLowerCase().includes(query.toLowerCase());
    return matchQuery;
  }), [teachers, query]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const toggleArrayValue = (key, value) => {
    setForm(prev => {
      const next = new Set(prev[key] || []);
      if (next.has(value)) next.delete(value); else next.add(value);
      return { ...prev, [key]: Array.from(next) };
    });
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (editingId) {
      updateTeacher(editingId, form);
      setEditingId(null);
    } else {
      addTeacher(form);
    }
    setForm({ name: "", email: "", subjects: [], classes: [] });
  };

  const onEdit = (t) => {
    setEditingId(t.id);
    setForm({ name: t.name || "", email: t.email || "", subjects: t.subjects || [], classes: t.classes || [] });
  };

  const handleExport = () => exportToCSV(filtered, "teachers.csv");
  const handleImport = () => { if (csvText.trim()) { importFromCSV(csvText, 'teachers'); setCsvText(""); } };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Manage Teachers</h2>

      <div className="row mb-3">
        <div className="col-md-6"><input className="form-control" placeholder="Search by name/email/id" value={query} onChange={(e)=>setQuery(e.target.value)} /></div>
        <div className="col-md-6 d-flex justify-content-end"><button className="btn btn-outline-secondary" onClick={handleExport}>Export CSV</button></div>
      </div>

      <form onSubmit={onSubmit} className="card mb-3 p-3">
        <div className="row g-2">
          <div className="col-md-3"><input className="form-control" name="name" placeholder="Name" value={form.name} onChange={handleChange} required /></div>
          <div className="col-md-3"><input className="form-control" name="email" placeholder="Email" value={form.email} onChange={handleChange} /></div>
          <div className="col-md-3">
            <div className="form-control" style={{ height: '100%' }}>
              <small className="text-muted">Subjects</small>
              <div className="d-flex flex-wrap gap-2 mt-1">
                {subjects.map(s => (
                  <label key={s.id} className="form-check-label">
                    <input type="checkbox" className="form-check-input me-1" checked={form.subjects.includes(s.name)} onChange={() => toggleArrayValue('subjects', s.name)} />
                    {s.name}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="col-md-2">
            <div className="form-control" style={{ height: '100%' }}>
              <small className="text-muted">Classes</small>
              <div className="d-flex flex-wrap gap-2 mt-1">
                {classes.map(c => (
                  <label key={c.id} className="form-check-label">
                    <input type="checkbox" className="form-check-input me-1" checked={form.classes.includes(c.name)} onChange={() => toggleArrayValue('classes', c.name)} />
                    {c.name}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="col-md-1"><button className="btn btn-primary w-100" type="submit">{editingId ? 'Update' : 'Add'}</button></div>
        </div>
      </form>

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
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id}>
                    <td>{t.teacherId}</td>
                    <td>{t.name}</td>
                    <td>{t.email}</td>
                    <td>{(t.subjects || []).join(', ')}</td>
                    <td>{(t.classes || []).join(', ')}</td>
                    <td>
                      <div className="btn-group btn-group-sm">
                        <button className="btn btn-outline-primary" onClick={()=>onEdit(t)}>Edit</button>
                        <button className="btn btn-outline-danger" onClick={()=>deleteTeacher(t.id)}>Delete</button>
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

export default ManageTeachers;
