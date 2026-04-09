import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await login(form);
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="hero-grid">
      <div className="hero-copy">
        <p className="eyebrow">Premium content defense</p>
        <h1>Deliver videos, PDFs, and notes without handing piracy an easy win.</h1>
        <p>
          ShieldStream blends RBAC, encryption, signed streaming, audit trails, and watermarking into a practical
          classroom platform.
        </p>
        <div className="hero-points">
          <span>AES-encrypted content storage</span>
          <span>Time-limited signed access tokens</span>
          <span>Suspicious activity tracking and admin response</span>
        </div>
      </div>

      <div className="panel auth-panel">
        <h2>Secure Login</h2>
        <p>Login uses password-based authentication only. OTP is reserved for registration verification and password reset.</p>
        {error ? <div className="alert danger">{error}</div> : null}

        <form className="stack-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="student@securelearn.local" />
          </label>
          <label>
            Password
            <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Enter your password" />
          </label>
          <button className="primary-button" disabled={loading} type="submit">
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="helper-text">
          Forgot your password? <Link to="/forgot-password">Reset it with OTP</Link>
        </p>
        <p className="helper-text">
          New to the platform? <Link to="/register">Create a secure account</Link>
        </p>
      </div>
    </section>
  );
}

export default Login;
