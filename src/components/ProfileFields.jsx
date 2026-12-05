import { DEFAULT_COLLEGE, DEPARTMENTS, SEMESTERS } from '../lib/constants.js';

export const cleanProfile = (f) => ({ name: f.name.trim().slice(0, 60), college: f.college.trim() || DEFAULT_COLLEGE, dept: f.dept, semester: f.semester, bio: f.bio.trim() });

export default function ProfileFields({ value: f, onChange }) {
  const set = (k) => (e) => onChange({ ...f, [k]: e.target.value });
  return (
    <>
      <label className="field"><span>Full name</span><input value={f.name} onChange={set('name')} placeholder="Your name" maxLength={60} required /></label>
      <label className="field"><span>College</span><input value={f.college} onChange={set('college')} maxLength={120} required /></label>
      <div className="row2">
        <label className="field"><span>Department</span><select value={f.dept} onChange={set('dept')}>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></label>
        <label className="field"><span>Semester</span><select value={f.semester} onChange={set('semester')}>{SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}</select></label>
      </div>
      <label className="field"><span>Short bio <i className="muted">(optional)</i></span><textarea rows={2} maxLength={160} value={f.bio} onChange={set('bio')} /></label>
    </>
  );
}
