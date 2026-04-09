# Secure E-Learning Content Protection System

A full-stack MERN cybersecurity project that protects premium course content such as videos, PDFs, and notes from unauthorized access, piracy, replay, and misuse.

## Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB
- Auth: JWT + bcrypt + RBAC
- OTP: MongoDB-backed OTP with Nodemailer email delivery and optional Twilio SMS delivery

## Implemented Features

### Authentication and authorization
- Secure registration and login
- bcrypt password hashing
- JWT session authentication
- RBAC roles: admin, instructor, student

### OTP system
- 6-digit OTP with 5-minute expiry
- MongoDB OTP storage with max 3 verification attempts
- Email OTP using `EMAIL_USER` and `EMAIL_PASS`
- Optional SMS OTP using `TWILIO_SID`, `TWILIO_AUTH`, and `TWILIO_PHONE`
- OTP used only for registration verification and password reset
- OTP is not used for normal login or content access

### Course and content security
- Instructors can create courses and upload content
- Students can enroll in courses
- Encrypted file storage metadata and secure content records
- Short-lived signed content access tokens
- Chunk-based secure video streaming
- SHA-256 integrity checks before access

### Anti-piracy and monitoring
- Dynamic watermark in secure viewer
- Disable right-click, copy, and drag in frontend viewer
- Device tracking and device limit enforcement
- Suspicious activity logging and admin review
- Admin dashboard for users, logs, suspicious events, and blocking users

### API security
- Rate limiting
- Input sanitization
- Security headers
- Proper error handling

## OTP Endpoints

- `POST /api/auth/send-email-otp`
- `POST /api/auth/send-phone-otp`
- `POST /api/auth/verify-otp`
- `POST /api/auth/reset-password`

## OTP Request Payloads

### Send email OTP
```json
{
  "email": "user@example.com",
  "purpose": "registration"
}
```

### Send phone OTP
```json
{
  "phoneNumber": "+919876543210",
  "purpose": "password_reset"
}
```

### Verify OTP
```json
{
  "identifier": "user@example.com",
  "channel": "email",
  "purpose": "registration",
  "otp": "123456"
}
```

## Run Instructions

### Backend
```bash
cd backend
npm install
npm run seed
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Important Notes

- For Gmail, use an App Password, not your normal Gmail password.
- For Twilio, use an E.164 formatted phone number such as `+919876543210`.
- Restart the backend after editing `.env`.

## Security Explanation

- JWT + RBAC protect API routes by role and session identity.
- bcrypt prevents plaintext password storage.
- OTP in MongoDB with expiry and attempts helps prevent brute-force verification.
- Signed content tokens prevent direct file URL exposure.
- SHA-256 hashing detects tampering.
- Audit logs preserve security-relevant user actions with timestamps and IP data.
- Device tracking and suspicious activity support anti-sharing controls.
