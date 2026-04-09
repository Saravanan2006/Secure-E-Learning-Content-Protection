import { useEffect, useState } from "react";
import API from "../services/api";
import SectionCard from "../components/SectionCard";

function Upload() {
  const [courses, setCourses] = useState([]);
  const [courseForm, setCourseForm] = useState({ title: "", description: "", tags: "" });
  const [uploadForm, setUploadForm] = useState({ title: "", description: "", contentType: "video", courseId: "", file: null });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const run = async () => {
      const { data } = await API.get("/courses");
      if (active) {
        setCourses(data.courses || []);
      }
    };

    run().catch(() => {
      if (active) {
        setError("Unable to load courses");
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const handleCourseChange = (event) => {
    setCourseForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleUploadChange = (event) => {
    const { name, value, files } = event.target;
    setUploadForm((current) => ({
      ...current,
      [name]: files ? files[0] : value,
    }));
  };

  const createCourse = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      await API.post("/courses", {
        ...courseForm,
        tags: courseForm.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      });
      setMessage("Course created successfully.");
      setCourseForm({ title: "", description: "", tags: "" });
      const { data } = await API.get("/courses");
      setCourses(data.courses || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create course");
    }
  };

  const uploadContent = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("title", uploadForm.title);
      formData.append("description", uploadForm.description);
      formData.append("contentType", uploadForm.contentType);
      formData.append("courseId", uploadForm.courseId);
      formData.append("file", uploadForm.file);
      await API.post("/content/upload", formData);
      setMessage("Content encrypted and uploaded successfully.");
      setUploadForm({ title: "", description: "", contentType: "video", courseId: "", file: null });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Upload failed");
    }
  };

  return (
    <div className="page-stack">
      <section className="hero-banner compact-banner">
        <div>
          <p className="eyebrow">Instructor workflow</p>
          <h1>Publish protected learning assets with security built into the upload path.</h1>
        </div>
      </section>

      {message ? <div className="alert success">{message}</div> : null}
      {error ? <div className="alert danger">{error}</div> : null}

      <div className="dashboard-grid">
        <SectionCard title="Create Course" description="Spin up a course before you add protected assets.">
          <form className="stack-form" onSubmit={createCourse}>
            <label>
              Course title
              <input name="title" value={courseForm.title} onChange={handleCourseChange} />
            </label>
            <label>
              Description
              <textarea name="description" value={courseForm.description} onChange={handleCourseChange} rows="4" />
            </label>
            <label>
              Tags
              <input name="tags" value={courseForm.tags} onChange={handleCourseChange} placeholder="drm, encryption, streaming" />
            </label>
            <button className="primary-button" type="submit">Create Course</button>
          </form>
        </SectionCard>

        <SectionCard title="Upload Secure Content" description="Files are encrypted with AES before they are committed to storage.">
          <form className="stack-form" onSubmit={uploadContent}>
            <label>
              Asset title
              <input name="title" value={uploadForm.title} onChange={handleUploadChange} />
            </label>
            <label>
              Description
              <textarea name="description" value={uploadForm.description} onChange={handleUploadChange} rows="4" />
            </label>
            <label>
              Content type
              <select name="contentType" value={uploadForm.contentType} onChange={handleUploadChange}>
                <option value="video">Video</option>
                <option value="pdf">PDF</option>
                <option value="notes">Notes</option>
              </select>
            </label>
            <label>
              Course
              <select name="courseId" value={uploadForm.courseId} onChange={handleUploadChange}>
                <option value="">Select course</option>
                {courses.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Protected file
              <input name="file" type="file" onChange={handleUploadChange} />
            </label>
            <button className="primary-button" type="submit">Encrypt and Upload</button>
          </form>
        </SectionCard>
      </div>
    </div>
  );
}

export default Upload;
