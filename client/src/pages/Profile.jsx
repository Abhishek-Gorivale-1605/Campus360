import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

function Profile() {
  const { user, updateStoredUser } = useAuth();
  const [profileDetails, setProfileDetails] = useState(null);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwErrors, setPwErrors] = useState({});

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPw, setIsChangingPw] = useState(false);
  const [profileStatus, setProfileStatus] = useState({ error: "", success: "" });
  const [pwStatus, setPwStatus] = useState({ error: "", success: "" });

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      try {
        const res = await api.get("/auth/me");
        if (cancelled) return;
        const details = res.data?.profileDetails || null;
        setProfileDetails(details);
        setPhone(details?.phone || "");
      } catch (err) {
        if (!cancelled) {
          setProfileStatus({
            error: getErrorMessage(err, "Could not load your profile details."),
            success: "",
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handlePhoneSubmit(event) {
    event.preventDefault();
    const cleanPhone = phone.trim();
    if (!/^\d{10}$/.test(cleanPhone)) {
      setPhoneError("Phone number must be exactly 10 digits.");
      return;
    }

    setPhoneError("");
    setIsSavingProfile(true);
    setProfileStatus({ error: "", success: "" });

    try {
      const res = await api.put("/auth/me", { phone: cleanPhone });
      if (res.data?.profileDetails) {
        setProfileDetails(res.data.profileDetails);
      }
      if (res.data?.user) {
        updateStoredUser(res.data.user);
      }
      setProfileStatus({
        error: "",
        success: "Phone number updated successfully.",
      });
    } catch (err) {
      setProfileStatus({
        error: getErrorMessage(err, "Failed to update phone number."),
        success: "",
      });
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!currentPassword) {
      nextErrors.currentPassword = "Enter your current password.";
    }
    if (!newPassword) {
      nextErrors.newPassword = "Enter a new password (min 6 characters).";
    } else if (newPassword.length < 6) {
      nextErrors.newPassword = "New password must be at least 6 characters.";
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setPwErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsChangingPw(true);
    setPwStatus({ error: "", success: "" });

    try {
      const res = await api.put("/auth/change-password", {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwStatus({
        error: "",
        success: res.data?.message || "Password updated successfully.",
      });
    } catch (err) {
      setPwStatus({
        error: getErrorMessage(err, "Failed to update password."),
        success: "",
      });
    } finally {
      setIsChangingPw(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>My profile</h1>
          <p>
            Review your Campus360 account details, update your phone number, or
            change your password.
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="alert alert-info">Loading profile details...</div>
      )}

      <div className="two-col-grid">
        {/* Account & Contact Card */}
        <section className="sheet sheet-official">
          <div className="sheet-header">
            <h2>Account details</h2>
            <span className="role-chip">{user?.role}</span>
          </div>

          {profileStatus.error && (
            <div className="alert alert-error">{profileStatus.error}</div>
          )}
          {profileStatus.success && (
            <div className="alert alert-success">{profileStatus.success}</div>
          )}

          <div className="document-meta-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <div className="document-meta-item">
              <span>Full name</span>
              <strong>{user?.name || "—"}</strong>
            </div>
            <div className="document-meta-item">
              <span>Email</span>
              <strong>{user?.email || "—"}</strong>
            </div>
            {user?.role === "student" && (
              <>
                <div className="document-meta-item">
                  <span>Roll number</span>
                  <strong className="col-mono">
                    {profileDetails?.rollNo || "—"}
                  </strong>
                </div>
                <div className="document-meta-item">
                  <span>Department &amp; semester</span>
                  <strong>
                    {profileDetails
                      ? `${profileDetails.department} · Sem ${profileDetails.semester}`
                      : "—"}
                  </strong>
                </div>
              </>
            )}
            {user?.role === "faculty" && profileDetails && (
              <>
                <div className="document-meta-item">
                  <span>Department</span>
                  <strong>{profileDetails.department || "—"}</strong>
                </div>
                <div className="document-meta-item">
                  <span>Designation</span>
                  <strong>{profileDetails.designation || "—"}</strong>
                </div>
              </>
            )}
          </div>

          {user?.profile ? (
            <form onSubmit={handlePhoneSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="profile-phone">Phone number (10 digits)</label>
                <input
                  id="profile-phone"
                  type="tel"
                  maxLength="10"
                  className={phoneError ? "input-invalid" : ""}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (phoneError) setPhoneError("");
                  }}
                  placeholder="9876543210"
                />
                {phoneError && <span className="field-error">{phoneError}</span>}
              </div>
              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSavingProfile}
                >
                  {isSavingProfile ? "Saving..." : "Save phone number"}
                </button>
              </div>
            </form>
          ) : (
            <p className="muted-text">
              Phone editing is linked to student and faculty profiles.
            </p>
          )}
        </section>

        {/* Change Password Card */}
        <section className="sheet sheet-official">
          <div className="sheet-header">
            <h2>Change password</h2>
          </div>

          {pwStatus.error && (
            <div className="alert alert-error">{pwStatus.error}</div>
          )}
          {pwStatus.success && (
            <div className="alert alert-success">{pwStatus.success}</div>
          )}

          <form onSubmit={handlePasswordSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="pw-current">Current password</label>
              <input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                className={pwErrors.currentPassword ? "input-invalid" : ""}
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (pwErrors.currentPassword) {
                    setPwErrors((prev) => ({ ...prev, currentPassword: "" }));
                  }
                }}
              />
              {pwErrors.currentPassword && (
                <span className="field-error">{pwErrors.currentPassword}</span>
              )}
            </div>

            <div className="form-group" style={{ marginTop: "0.85rem" }}>
              <label htmlFor="pw-new">New password (min 6 characters)</label>
              <input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                className={pwErrors.newPassword ? "input-invalid" : ""}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (pwErrors.newPassword) {
                    setPwErrors((prev) => ({ ...prev, newPassword: "" }));
                  }
                }}
              />
              {pwErrors.newPassword && (
                <span className="field-error">{pwErrors.newPassword}</span>
              )}
            </div>

            <div className="form-group" style={{ marginTop: "0.85rem" }}>
              <label htmlFor="pw-confirm">Confirm new password</label>
              <input
                id="pw-confirm"
                type="password"
                autoComplete="new-password"
                className={pwErrors.confirmPassword ? "input-invalid" : ""}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (pwErrors.confirmPassword) {
                    setPwErrors((prev) => ({ ...prev, confirmPassword: "" }));
                  }
                }}
              />
              {pwErrors.confirmPassword && (
                <span className="field-error">{pwErrors.confirmPassword}</span>
              )}
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isChangingPw}
              >
                {isChangingPw ? "Updating password..." : "Update password"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

export default Profile;
