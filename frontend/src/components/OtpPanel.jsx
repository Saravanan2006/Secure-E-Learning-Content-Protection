function OtpPanel({
  title,
  description,
  identifierLabel,
  identifierValue,
  identifierName,
  otpValue,
  onIdentifierChange,
  onOtpChange,
  onSendOtp,
  onVerifyOtp,
  sending,
  verifying,
  status,
  helper,
}) {
  return (
    <div className="panel auth-panel">
      <h2>{title}</h2>
      <p>{description}</p>
      {status ? <div className={`alert ${status.type}`}>{status.message}</div> : null}
      {helper ? <div className="alert info">{helper}</div> : null}
      <div className="stack-form">
        <label>
          {identifierLabel}
          <input name={identifierName} value={identifierValue} onChange={onIdentifierChange} />
        </label>
        <button className="ghost-button" type="button" disabled={sending} onClick={onSendOtp}>
          {sending ? "Sending OTP..." : "Send OTP"}
        </button>
        <label>
          One-Time Password
          <input value={otpValue} onChange={onOtpChange} maxLength={6} placeholder="Enter 6-digit OTP" />
        </label>
        <button className="primary-button" type="button" disabled={verifying} onClick={onVerifyOtp}>
          {verifying ? "Verifying..." : "Verify OTP"}
        </button>
      </div>
    </div>
  );
}

export default OtpPanel;
