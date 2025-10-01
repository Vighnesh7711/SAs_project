import React, { useMemo, useState } from "react";
import { useData } from "../contexts/DataContext";

function ManageSubjects() {
  const { subjects, teachers, classes, addSubject, updateSubject, deleteSubject, exportToCSV, importFromCSV } = useData();
  const [form, setForm] = useState({ name: "", subjectCode: "", teacherId: "", class: "", credits: 3, maxMarks: 100 });
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");
  const [csvText, setCsvText] = useState("");

  const filtered = useMemo(() => subjects.filter(s => {
    const matchQuery = query.trim() === "" || (s.name + " " + s.subjectCode).toLowerCase().includes(query.toLowerCase());
    return matchQuery;
  }), [subjects, query]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = (e) => {
    e.preventDefault();
    const payload = { ...form, teacherId: form.teacherId ? Number(form.teacherId) : undefined, credits: Number(form.credits), maxMarks: Number(form.maxMarks) };
    if (editingId) {
      updateSubject(editingId, payload);
      setEditingId(null);
    } else {
      addSubject(payload);
    }
    setForm({ name: "", subjectCode: "", teacherId: "", class: "", credits: 3, maxMarks: 100 });
  };

  const onEdit = (s) => {
    setEditingId(s.id);
    setForm({ name: s.name || "", subjectCode: s.subjectCode || "", teacherId: s.teacherId || "", class: s.class || "", credits: s.credits || 3, maxMarks: s.maxMarks || 100 });
  };

  const handleExport = () => exportToCSV(filtered, "subjects.csv");
  const handleImport = () => { if (csvText.trim()) { importFromCSV(csvText, 'subjects'); setCsvText(""); } };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Manage Subjects</h2>

      <div className="row mb-3">
        <div className="col-md-6"><input className="form-control" placeholder="Search by name/code" value={query} onChange={(e)=>setQuery(e.target.value)} /></div>
        <div className="col-md-6 d-flex justify-content-end"><button className="btn btn-outline-secondary" onClick={handleExport}>Export CSV</button></div>
      </div>

      <form onSubmit={onSubmit} className="card mb-3 p-3">
        <div className="row g-2">
          <div className="col-md-3"><input className="form-control" name="name" placeholder="Subject Name" value={form.name} onChange={handleChange} required /></div>
          <div className="col-md-2"><input className="form-control" name="subjectCode" placeholder="Code" value={form.subjectCode} onChange={handleChange} required /></div>
          <div className="col-md-3">
            <select className="form-select" name="teacherId" value={form.teacherId} onChange={handleChange}>
              <option value="">Assign Teacher</option>
              {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <select className="form-select" name="class" value={form.class} onChange={handleChange}>
              <option value="">Assign Class</option>
              {classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-1"><input className="form-control" name="credits" type="number" placeholder="Cr" value={form.credits} onChange={handleChange} /></div>
          <div className="col-md-1"><input className="form-control" name="maxMarks" type="number" placeholder="Max" value={form.maxMarks} onChange={handleChange} /></div>
          <div className="col-md-12 d-flex justify-content-end"><button className="btn btn-primary" type="submit">{editingId ? 'Update' : 'Add'}</button></div>
        </div>
      </form>

      <div className="card mb-3">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Subjects</h5>
          <small className="text-muted">{filtered.length} records</small>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Class</th>
                  <th>Teacher</th>
                  <th>Credits</th>
                  <th>Max</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => {
                  const teacher = teachers.find(t => t.id === s.teacherId);
                  return (
                    <tr key={s.id}>
                      <td>{s.subjectCode}</td>
                      <td>{s.name}</td>
                      <td>{s.class}</td>
                      <td>{teacher?.name || '-'}</td>
                      <td>{s.credits}</td>
                      <td>{s.maxMarks}</td>
                      <td>
                        <div className="btn-group btn-group-sm">
                          <button className="btn btn-outline-primary" onClick={()=>onEdit(s)}>Edit</button>
                          <button className="btn btn-outline-danger" onClick={()=>deleteSubject(s.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

export default ManageSubjects;
