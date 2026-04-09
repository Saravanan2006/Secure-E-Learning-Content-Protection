import { useEffect, useState } from "react";
import API from "../services/api";
import SectionCard from "../components/SectionCard";
import { formatDateTime, formatRole } from "../utils/security";

function AdminPanel() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [suspiciousEvents, setSuspiciousEvents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [enrollment, setEnrollment] = useState({ courseId: "", studentId: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const run = async () => {
      try {
        const [overviewResponse, usersResponse, logsResponse, suspiciousResponse, coursesResponse] = await Promise.all([
          API.get("/admin/overview"),
          API.get("/admin/users"),
          API.get("/admin/logs"),
          API.get("/admin/suspicious"),
          API.get("/courses"),
        ]);

        if (!active) {
          return;
        }

        setOverview(overviewResponse.data);
        setUsers(usersResponse.data.users || []);
        setLogs(logsResponse.data.logs || []);
        setSuspiciousEvents(suspiciousResponse.data.suspiciousEvents || []);
        setCourses(coursesResponse.data.courses || []);
      } catch (requestError) {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load admin data");
        }
      }
    };

    run();
    return () => {
      active = false;
    };
  }, []);

  const toggleBlock = async (userId) => {
    try {
      await API.patch(`/admin/users/${userId}/block`);
      setMessage("User access updated.");
      const { data } = await API.get("/admin/users");
      setUsers(data.users || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update user state");
    }
  };

  const enrollStudent = async (event) => {
    event.preventDefault();
    try {
      await API.post(`/courses/${enrollment.courseId}/enroll`, { studentId: enrollment.studentId });
      setMessage("Student enrolled successfully.");
      setEnrollment({ courseId: "", studentId: "" });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to enroll student");
    }
  };

  const students = users.filter((user) => user.role === "student");

  return (
    <div className="page-stack">
      <section className="hero-banner compact-banner">
        <div>
          <p className="eyebrow">Admin watchtower</p>
          <h1>Monitor risky behavior, moderate users, and verify that protected content stays under control.</h1>
        </div>
      </section>

      {message ? <div className="alert success">{message}</div> : null}
      {error ? <div className="alert danger">{error}</div> : null}

      <div className="stats-grid">
        <article className="stat-card"><span>Total users</span><strong>{overview?.metrics?.users || 0}</strong><small>Across admins, instructors, and students</small></article>
        <article className="stat-card"><span>Suspicious events</span><strong>{overview?.metrics?.suspiciousCount || 0}</strong><small>Replay, tamper, or access anomalies</small></article>
        <article className="stat-card"><span>Protected assets</span><strong>{overview?.metrics?.content || 0}</strong><small>Encrypted content records</small></article>
      </div>

      <div className="dashboard-grid">
        <SectionCard title="User Access Control" description="Block compromised accounts or review device binding.">
          <div className="list-table">
            {users.map((user) => (
              <div key={user._id} className="list-row interactive-row">
                <div>
                  <strong>{user.name}</strong>
                  <p>{user.email} | {formatRole(user.role)} | {user.trustedDevices?.length || 0} devices</p>
                </div>
                <button className="ghost-button" onClick={() => toggleBlock(user._id)}>
                  {user.isBlocked ? "Restore Access" : "Block User"}
                </button>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Enrollment Control" description="Students only receive content access after enrollment.">
          <form className="stack-form" onSubmit={enrollStudent}>
            <label>
              Course
              <select value={enrollment.courseId} onChange={(event) => setEnrollment((current) => ({ ...current, courseId: event.target.value }))}>
                <option value="">Select course</option>
                {courses.map((course) => (
                  <option key={course._id} value={course._id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label>
              Student
              <select value={enrollment.studentId} onChange={(event) => setEnrollment((current) => ({ ...current, studentId: event.target.value }))}>
                <option value="">Select student</option>
                {students.map((student) => (
                  <option key={student._id} value={student._id}>{student.email}</option>
                ))}
              </select>
            </label>
            <button className="primary-button" type="submit">Enroll Student</button>
          </form>
        </SectionCard>
      </div>

      <SectionCard title="Suspicious Activity Feed" description="Events requiring human review or incident response.">
        <div className="list-table">
          {suspiciousEvents.map((event) => (
            <div key={event._id} className="list-row">
              <div>
                <strong>{event.action}</strong>
                <p>{event.user?.email || "Unknown user"} | {event.ip || "No IP"} | {formatDateTime(event.createdAt)}</p>
              </div>
              <span className="badge critical">{event.severity}</span>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Audit Logs" description="Immutable activity history for administration, content access, and defensive controls.">
        <div className="list-table">
          {logs.map((log) => (
            <div key={log._id} className="list-row">
              <div>
                <strong>{log.action}</strong>
                <p>{log.user?.email || "System"} | {log.category} | {formatDateTime(log.createdAt)}</p>
              </div>
              <span className={`badge ${log.suspicious ? "critical" : "safe"}`}>{log.suspicious ? "Flagged" : log.severity}</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export default AdminPanel;
