import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { formatRole } from "../utils/security";

function Navbar() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">Secure E-Learning Content Protection System</p>
        <Link to={token ? "/dashboard" : "/login"} className="brand-mark">
          ShieldStream Academy
        </Link>
      </div>

      <nav className="topbar-links">
        {token ? (
          <>
            <Link className={isActive("/dashboard") ? "nav-link active" : "nav-link"} to="/dashboard">
              Dashboard
            </Link>
            {(user?.role === "admin" || user?.role === "instructor") && (
              <Link className={isActive("/upload") ? "nav-link active" : "nav-link"} to="/upload">
                Upload Center
              </Link>
            )}
            {user?.role === "admin" && (
              <Link className={isActive("/admin") ? "nav-link active" : "nav-link"} to="/admin">
                Admin Watchtower
              </Link>
            )}
            <div className="user-chip">
              <span>{user?.email}</span>
              <strong>{user ? formatRole(user.role) : "Member"}</strong>
            </div>
            <button className="ghost-button" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link className={isActive("/login") ? "nav-link active" : "nav-link"} to="/login">
              Login
            </Link>
            <Link className={isActive("/register") ? "nav-link active" : "nav-link"} to="/register">
              Register
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

export default Navbar;

