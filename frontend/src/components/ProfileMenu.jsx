
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ProfileMenu.css";

function ProfileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  // Close menu when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    setIsOpen(false);
    navigate("/login", { replace: true });
  };

  return (
    <div className="profile-menu-wrapper" ref={menuRef}>
      <button
        type="button"
        className={`profile-menu-trigger ${isOpen ? "active" : ""}`}
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span className="profile-avatar">C</span>

        <span className="profile-trigger-text">
          <strong>My Account</strong>
          <small>Candidate</small>
        </span>

        <span className={`profile-chevron ${isOpen ? "rotate" : ""}`}>
          ▾
        </span>
      </button>

      {isOpen && (
        <div className="profile-dropdown">
          <div className="profile-dropdown-header">
            <span className="profile-dropdown-avatar">C</span>

            <div>
              <strong>My Account</strong>
              <p>Candidate</p>
            </div>
          </div>

          <div className="profile-dropdown-divider" />

          <div className="profile-account-info">
            <span className="profile-info-icon">👤</span>
            <div>
              <strong>Account Type</strong>
              <p>Interview Candidate</p>
            </div>
          </div>

          <div className="profile-dropdown-divider" />

          <button
            type="button"
            className="profile-logout-button"
            onClick={handleLogout}
          >
            <span>↪</span>
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default ProfileMenu;
