import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import useAuth from "../hooks/useAuth";
import StatCard from "../components/StatCard";
import SectionCard from "../components/SectionCard";
import FileCard from "../components/FileCard";
import ViewerModal from "../components/ViewerModal";
import { formatDateTime, formatRole } from "../utils/security";

function Dashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [contentItems, setContentItems] = useState([]);
  const [overview, setOverview] = useState(null);
  const [selectedContent, setSelectedContent] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const run = async () => {
      try {
        const [courseResponse, contentResponse, overviewResponse] = await Promise.all([
          API.get("/courses"),
          API.get("/content"),
          user?.role === "admin" ? API.get("/admin/overview") : Promise.resolve({ data: null }),
        ]);

        if (!active) {
          return;
        }

        setCourses(courseResponse.data.courses || []);
        setContentItems(contentResponse.data.contentItems || []);
        setOverview(overviewResponse.data);
      } catch (requestError) {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load dashboard");
        }
      }
    };

    run();
    return () => {
      active = false;
    };
  }, [user?.role]);

  const metrics = useMemo(() => {
    if (user?.role === "admin" && overview?.metrics) {
      return [
        { label: "Users", value: overview.metrics.users, detail: "Accounts across all roles" },
        { label: "Courses", value: overview.metrics.courses, detail: "Protected learning spaces" },
        { label: "Content Assets", value: overview.metrics.content, detail: "Encrypted videos, PDFs, and notes" },
        { label: "Suspicious Events", value: overview.metrics.suspiciousCount, detail: "Flagged for admin review" },
      ];
    }

    return [
      { label: "Your Role", value: formatRole(user?.role || "student"), detail: "RBAC drives every action" },
      { label: "Enrolled Courses", value: courses.length, detail: "Accessible through authorization checks" },
      { label: "Protected Assets", value: contentItems.length, detail: "Retrieved with signed URL access" },
      { label: "Trusted Devices", value: user?.trustedDevices?.length || 0, detail: `Device cap: ${user?.deviceLimit || 0}` },
    ];
  }, [overview, courses.length, contentItems.length, user]);

  return (
    <div className="page-stack">
      <section className="hero-banner">
        <div>
          <p className="eyebrow">Role-aware workspace</p>
          <h1>Welcome back, {user?.name}.</h1>
          <p>
            This dashboard blends content access, activity visibility, and defensive friction so premium material is
            usable without feeling wide open.
          </p>
        </div>
        <div className="hero-badge">
          <span>Signed streaming</span>
          <span>Device binding</span>
          <span>AES at rest</span>
        </div>
      </section>

      {error ? <div className="alert danger">{error}</div> : null}

      <section className="stats-grid">
        {metrics.map((item) => (
          <StatCard key={item.label} {...item} />
        ))}
      </section>

      <div className="dashboard-grid">
        <SectionCard
          title="Accessible Content"
          description="Every open action requires a fresh, time-limited signed token tied to your device and IP."
        >
          <div className="card-grid">
            {contentItems.map((item) => (
              <FileCard
                key={item._id}
                title={item.title}
                meta={`${item.contentType.toUpperCase()} | ${item.course?.title || "Unassigned course"}`}
                footer={`Uploaded ${formatDateTime(item.createdAt)} by ${item.uploadedBy?.email || "Unknown"}`}
                action={
                  <button
                    className="primary-button"
                    onClick={() => setSelectedContent({ ...item, viewerEmail: user?.email })}
                  >
                    Open Secure Viewer
                  </button>
                }
              />
            ))}
            {!contentItems.length ? <div className="empty-state">No protected content is available yet.</div> : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Course Access"
          description={
            user?.role === "student"
              ? "Students only see courses they are enrolled in."
              : "Instructors and admins can oversee protected course spaces."
          }
        >
          <div className="list-table">
            {courses.map((course) => (
              <div key={course._id} className="list-row">
                <div>
                  <strong>{course.title}</strong>
                  <p>{course.description || "No description provided."}</p>
                </div>
                <span>{course.enrolledStudents?.length || 0} enrolled</span>
              </div>
            ))}
            {!courses.length ? <div className="empty-state">No courses found for this role.</div> : null}
          </div>
        </SectionCard>
      </div>

      {user?.role === "admin" && overview ? (
        <SectionCard
          title="Recent Security Activity"
          description="High-signal events from authentication, content delivery, and admin intervention."
        >
          <div className="list-table">
            {overview.recentLogs?.map((log) => (
              <div key={log._id} className="list-row">
                <div>
                  <strong>{log.action}</strong>
                  <p>
                    {log.user?.email || "System"} | {log.category} | {formatDateTime(log.createdAt)}
                  </p>
                </div>
                <span className={`badge ${log.suspicious ? "critical" : "safe"}`}>
                  {log.suspicious ? "Flagged" : log.severity}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {selectedContent ? <ViewerModal content={selectedContent} onClose={() => setSelectedContent(null)} /> : null}
    </div>
  );
}

export default Dashboard;
