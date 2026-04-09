import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import OtpPanel from "../components/OtpPanel";

function ForgotPassword() {
  const navigate = useNavigate();
  const { sendEmailOtp, sendPhoneOtp, verifyOtp, resetPassword } = useAuth();
  const [channel, setChannel] = useState("email");
  const [identifier, setIdentifier] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resetting, setResetting] = useState(false);

  const sendOtp = async () => {
    setSending(true);
    setStatus(null);
    try {
      const sender = channel === "phone" ? sendPhoneOtp : sendEmailOtp;
      const payload = channel === "phone" ? { phoneNumber: identifier, purpose: "password_reset" } : { email: identifier, purpose: "password_reset" };
      const response = await sender(payload);
      setStatus({ type: "success", message: `${response.message}. Destination: ${response.destinationHint}` });
    } catch (error) {
      setStatus({ type: "danger", message: error.response?.data?.message || "Unable to send OTP" });
    } finally {
      setSending(false);
    }
  };

  const verify = async () => {
    setVerifying(true);
    setStatus(null);
    try {
      const response = await verifyOtp({ purpose: "password_reset", channel, identifier, otp: otpCode });
      setVerificationToken(response.verificationToken);
      setStatus({ type: "success", message: "OTP verified. You can set a new password now." });
    } catch (error) {
      setStatus({ type: "danger", message: error.response?.data?.message || "OTP verification failed" });
    } finally {
      setVerifying(false);
    }
  };

  const submitReset = async (event) => {
    event.preventDefault();
    setResetting(true);
    setStatus(null);
    try {
      await resetPassword({ verificationToken, password: newPassword });
      setStatus({ type: "success", message: "Password reset complete. Redirecting to login..." });
      setTimeout(() => navigate("/login"), 1000);
    } catch (error) {
      setStatus({ type: "danger", message: error.response?.data?.message || "Password reset failed" });
    } finally {
      setResetting(false);
    }
  };

  return (
    <section className="hero-grid compact-grid">
      <div className="hero-copy">
        <p className="eyebrow">Recover access</p>
        <h1>Reset passwords with short-lived OTP verification over email or phone.</h1>
        <p>OTP remains limited to high-trust account recovery flows, not everyday content access.</p>
      </div>

      <div className="page-stack">
        <OtpPanel
          title="Request Password Reset OTP"
          description="Send a one-time code to the email address or phone number linked to your account."
          identifierLabel={channel === "phone" ? "Phone Number" : "Email Address"}
          identifierName="identifier"
          identifierValue={identifier}
          onIdentifierChange={(event) => setIdentifier(event.target.value)}
          otpValue={otpCode}
          onOtpChange={(event) => setOtpCode(event.target.value)}
          onSendOtp={sendOtp}
          onVerifyOtp={verify}
          sending={sending}
          verifying={verifying}
          status={status}
          helper="Codes expire in 5 minutes and lock after 3 failed attempts."
        />

        <div className="panel auth-panel">
          <h2>Set New Password</h2>
          <div className="stack-form">
            <label>
              Reset Channel
              <select value={channel} onChange={(event) => setChannel(event.target.value)}>
                <option value="email">Email</option>
                <option value="phone">Phone</option>
              </select>
            </label>
            <form className="stack-form" onSubmit={submitReset}>
              <label>
                New Password
                <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="Minimum 8 characters" />
              </label>
              <button className="primary-button" disabled={resetting || !verificationToken} type="submit">
                {resetting ? "Resetting..." : "Reset Password"}
              </button>
            </form>
            <p className="helper-text">
              Back to <Link to="/login">login</Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ForgotPassword;
