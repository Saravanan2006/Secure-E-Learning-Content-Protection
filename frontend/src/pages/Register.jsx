import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import OtpPanel from "../components/OtpPanel";

function Register() {
  const navigate = useNavigate();
  const { register, validateContact, sendEmailOtp, sendPhoneOtp, verifyOtp } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phoneNumber: "+91",
    password: "",
    role: "student",
    otpChannel: "email",
  });
  const [otpCode, setOtpCode] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (name === "otpChannel") {
      setVerificationToken("");
      setOtpCode("");
    }
  };

  const activeIdentifier = form.otpChannel === "phone" ? form.phoneNumber : form.email;

  const handleSendOtp = async () => {
    setSendingOtp(true);
    setStatus(null);

    try {
      const validationResult = await validateContact({ email: form.email, phoneNumber: form.phoneNumber });
      if (!validationResult.valid) {
        setStatus({ type: "danger", message: validationResult.email.reason || validationResult.phoneNumber.reason });
        return;
      }

      const sender = form.otpChannel === "phone" ? sendPhoneOtp : sendEmailOtp;
      const payload =
        form.otpChannel === "phone"
          ? { phoneNumber: form.phoneNumber, purpose: "registration" }
          : { email: form.email, purpose: "registration" };

      const response = await sender(payload);
      setStatus({ type: "success", message: `${response.message}. Destination: ${response.destinationHint}` });
    } catch (error) {
      setStatus({ type: "danger", message: error.response?.data?.message || "Unable to send OTP" });
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setVerifyingOtp(true);
    setStatus(null);

    try {
      const response = await verifyOtp({
        purpose: "registration",
        channel: form.otpChannel,
        identifier: activeIdentifier,
        otp: otpCode,
      });
      setVerificationToken(response.verificationToken);
      setStatus({ type: "success", message: "OTP verified. You can complete registration now." });
    } catch (error) {
      setStatus({ type: "danger", message: error.response?.data?.message || "OTP verification failed" });
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setStatus(null);

    try {
      if (!verificationToken) {
        setStatus({ type: "danger", message: "Verify OTP before creating the account." });
        return;
      }

      await register({
        ...form,
        verificationToken,
      });
      navigate("/dashboard");
    } catch (error) {
      setStatus({ type: "danger", message: error.response?.data?.message || "Registration failed" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="hero-grid compact-grid">
      <div className="hero-copy">
        <p className="eyebrow">Verified onboarding</p>
        <h1>Create an account only after proving the email address or phone number belongs to you.</h1>
        <p>
          Registration OTP now lives exactly where it belongs: account creation and password recovery, not normal login.
        </p>
      </div>

      <div className="page-stack">
        <div className="panel auth-panel">
          <h2>Register</h2>
          <p>Fill your account details, choose a verification channel, then complete OTP verification.</p>
          {status ? <div className={`alert ${status.type}`}>{status.message}</div> : null}

          <form className="stack-form" onSubmit={handleSubmit}>
            <label>
              Full Name
              <input name="name" value={form.name} onChange={handleChange} placeholder="Aarav Raman" />
            </label>
            <label>
              Email
              <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" />
            </label>
            <label>
              Phone Number
              <input name="phoneNumber" value={form.phoneNumber} onChange={handleChange} placeholder="+919876543210" />
            </label>
            <label>
              Password
              <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Minimum 8 characters" />
            </label>
            <label>
              Role
              <select name="role" value={form.role} onChange={handleChange}>
                <option value="student">Student</option>
                <option value="instructor">Instructor</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <label>
              OTP Channel
              <select name="otpChannel" value={form.otpChannel} onChange={handleChange}>
                <option value="email">Email OTP</option>
                <option value="phone">Phone OTP</option>
              </select>
            </label>
            <button className="primary-button" disabled={loading || !verificationToken} type="submit">
              {loading ? "Creating account..." : "Create Verified Account"}
            </button>
          </form>

          <p className="helper-text">
            Already have an account? <Link to="/login">Back to login</Link>
          </p>
        </div>

        <OtpPanel
          title="Verify Contact"
          description="Send and verify a 6-digit OTP before final account creation."
          identifierLabel={form.otpChannel === "phone" ? "Phone Number" : "Email Address"}
          identifierName={form.otpChannel === "phone" ? "phoneNumber" : "email"}
          identifierValue={activeIdentifier}
          onIdentifierChange={handleChange}
          otpValue={otpCode}
          onOtpChange={(event) => setOtpCode(event.target.value)}
          onSendOtp={handleSendOtp}
          onVerifyOtp={handleVerifyOtp}
          sending={sendingOtp}
          verifying={verifyingOtp}
          helper={verificationToken ? "Contact verification complete." : "OTP expires in 5 minutes and allows up to 3 attempts."}
        />
      </div>
    </section>
  );
}

export default Register;
