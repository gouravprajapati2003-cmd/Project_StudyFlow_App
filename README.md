<div align="center">

# 🎓 StudyFlow

### Smart Study Planner

**Plan Smarter. Study Better. Achieve More.**

A complete student productivity platform to organize schedules, manage subjects, track tasks, build daily routines and monitor academic progress.

[🌐 Live Website](https://thestudyflow.vercel.app) •
[📱 Android App v1.1.0](https://github.com/gouravprajapati2003-cmd/Project_StudyFlow_App/releases/tag/v1.1.0) •
[💻 GitHub Repository](https://github.com/gouravprajapati2003-cmd/Project_StudyFlow_App)

![Version](https://img.shields.io/badge/Version-1.1.0-2C8C7F?style=for-the-badge)
![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20Android-E97860?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Live-success?style=for-the-badge)

</div>

---

## 📖 About StudyFlow

StudyFlow is a full-stack student productivity and study management application designed to help students manage their academic activities in one place.

It provides a responsive web application and an Android mobile application connected through a cloud-hosted REST API.

Whether you want to organize your study timetable, manage subjects, track assignments, maintain daily routines or analyze your productivity, StudyFlow helps you stay organized and consistent.

## ✨ Key Features

### 📊 1. Student Dashboard

- Personalized student dashboard.
- Total subjects overview.
- Weekly study hours.
- Completed task statistics.
- Daily productivity score.
- Quick access to important features.

### 📅 2. Smart Schedule

- Create and manage study schedules.
- Organize activities by categories.
- Daily, weekly and monthly planning.
- Recurring schedule support.
- Study time tracking.

### ☀️ 3. Daily Routine

- Create personalized daily routines.
- Ready-to-use routine templates.
- Track completed activities.
- Monitor daily consistency.
- Manage routine progress.

### 📚 4. Subject Management

- Add, edit and delete subjects.
- Organize academic subjects.
- Add and track chapters.
- Monitor learning progress.
- Track completed and remaining chapters.

### ✅ 5. Task Management

- Create and manage tasks.
- Edit and delete tasks.
- Track pending and completed tasks.
- Filter tasks by status.
- Manage task priorities.

### 📈 6. Study Analytics

- Weekly study hours.
- Daily performance tracking.
- Activity completion statistics.
- Productivity insights.
- Study progress monitoring.

### 🔔 7. Notifications

- In-app notifications.
- Unread notification tracking.
- Android push notification integration.
- Device push token registration.

### 👤 8. User Authentication & Profile

- User registration and login.
- JWT-based authentication.
- Secure session management.
- Email OTP password reset.
- Profile management.
- Profile photo support.
- Mobile verification support.

### 🎨 9. Modern UI & Themes

- Professional responsive interface.
- Light and Dark themes.
- Smooth animations.
- Mobile-friendly navigation.
- Consistent StudyFlow branding.

### 📱 10. Android Application

- Built using React Native and Expo.
- Secure token storage.
- API integration.
- Push notification integration.
- Android APK distribution.

### 🌐 11. Progressive Web App

- Installable web application.
- PWA manifest.
- Automatic service-worker updates.
- Supported offline read-only caching.

---

## 🛠️ Technology Stack

### Frontend — Web

- React.js
- Vite
- React Router
- Redux Toolkit
- Axios
- Framer Motion
- FullCalendar
- Bootstrap
- Lucide React
- Vite PWA

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- Cloudinary
- Twilio
- Sentry

### Android Mobile

- React Native
- Expo SDK 58
- Expo Router
- JavaScript (JSX)
- Axios
- AsyncStorage
- Expo SecureStore
- Expo Notifications
- Lucide React Native

### Deployment & Cloud Services

- Vercel
- Render
- MongoDB Atlas
- GitHub
- Expo EAS
- Firebase Cloud Messaging V1
- Sentry

---

## 🏗️ Project Architecture

StudyFlow follows a client-server architecture.

```text
                  STUDYFLOW
                      |
          +-----------+-----------+
          |                       |
     Web Application        Android Application
      React + Vite           React Native + Expo
          |                       |
          +-----------+-----------+
                      |
                  REST API
              Node.js + Express
                      |
          +-----------+-----------+
          |           |           |
       MongoDB    Cloudinary   Integrations
        Atlas                  Auth / OTP /
                               Notifications
```

---

## 📂 Project Structure

```text
Project_StudyFlow_App/
│
├── user-studyflow/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── api-studyflow/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── package.json
│   └── server.js
│
├── studyflow-mobile/
│   ├── app/
│   ├── assets/
│   ├── components/
│   ├── contexts/
│   ├── services/
│   ├── package.json
│   └── app.json
│
├── README.md
└── .gitignore
```

---

## 🌍 Live Deployment

| Service           | URL                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| Website           | https://thestudyflow.vercel.app                                                                         |
| Backend API       | https://studyflow-api-oyr2.onrender.com                                                                 |
| GitHub Repository | https://github.com/gouravprajapati2003-cmd/Project_StudyFlow_App                                        |
| Android Release   | [Download v1.1.0](https://github.com/gouravprajapati2003-cmd/Project_StudyFlow_App/releases/tag/v1.1.0) |

**Deployment Architecture:**

- Frontend hosted on Vercel.
- Backend hosted on Render.
- Database hosted on MongoDB Atlas.
- Android builds managed through Expo EAS.

---

## 📲 Download Android Application

You can download the latest Android APK from the GitHub Releases section.

**Latest Version: v1.1.0**

1. Visit the [StudyFlow v1.1.0 Release](https://github.com/gouravprajapati2003-cmd/Project_StudyFlow_App/releases/tag/v1.1.0).
2. Download the APK file.
3. Open the downloaded APK on your Android device.
4. Allow installation from the requested source if necessary.
5. Install and launch StudyFlow.
6. Register or log in to your account.

---

## 💻 Local Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- MongoDB Atlas account
- Expo CLI / Expo tooling

### 1. Clone Repository

```bash
git clone https://github.com/gouravprajapati2003-cmd/Project_StudyFlow_App.git

cd Project_StudyFlow_App
```

### 2. Backend Setup

```bash
cd api-studyflow

npm install
```

Create a `.env` file inside the backend directory.

```env
PORT=3000
CLIENT_URL=http://localhost:5173

MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_VERIFY_SERVICE_SID=your_twilio_verify_service_sid

SENTRY_DSN=your_backend_sentry_dsn
```

Start the backend using the development script configured in `package.json`.

```bash
npm run dev
```

### 3. Web Frontend Setup

Open another terminal.

```bash
cd user-studyflow

npm install
```

Create a `.env` file inside the frontend directory.

```env
VITE_API_URL=http://localhost:3000/api
VITE_SENTRY_DSN=your_frontend_sentry_dsn
```

Start the frontend:

```bash
npm run dev
```

Open the local URL provided by Vite.

### 4. Android Mobile Setup

Open another terminal.

```bash
cd studyflow-mobile

npm install
```

Create a `.env` file.

```env
EXPO_PUBLIC_API_URL=http://YOUR_LOCAL_IP:3000/api
```

Replace `YOUR_LOCAL_IP` with your computer's local network IP address when testing on a physical Android device.

Start Expo:

```bash
npx expo start
```

Follow the Expo CLI instructions to launch the application.

---

## 🔐 Security

StudyFlow uses multiple security mechanisms:

- JWT-based authentication.
- Secure token storage on Android.
- Password reset through email OTP.
- Protected backend routes.
- Environment-based configuration.
- Cloudinary for media management.
- Sentry for error monitoring.

**Important:** Never upload `.env` files, database credentials, API secrets or Firebase service-account credentials to GitHub.

---

## 🔔 Push Notification Architecture

The Android application integrates Expo Notifications with Firebase Cloud Messaging V1.

The notification workflow includes:

1. Request notification permission.
2. Register the Android device.
3. Generate an Expo push token.
4. Send the token to the backend.
5. Store the registered device token.
6. Use the notification service to deliver supported notifications.

Actual notification delivery depends on device permissions, valid push tokens and backend notification configuration.

---

## 📡 Backend API Route Groups

| API Route             | Purpose                            |
| --------------------- | ---------------------------------- |
| `/api/auth`           | Authentication and user management |
| `/api/subjects`       | Subject management                 |
| `/api/tasks`          | Task management                    |
| `/api/schedule`       | Schedule management                |
| `/api/daily-routines` | Daily routine management           |
| `/api/dashboard`      | Dashboard information              |
| `/api/notifications`  | Notification functionality         |

---

## 🔄 Future Improvements

Potential improvements for future releases:

- AI-powered study recommendations.
- Smart timetable generation.
- Advanced productivity analytics.
- Study streaks and achievements.
- Enhanced notification scheduling.
- Improved offline functionality.
- Calendar integrations.
- Additional learning insights.

---

## 🤝 Contributing

Contributions, suggestions and bug reports are welcome.

1. Fork this repository.
2. Create a new feature branch.
3. Implement your changes.
4. Test your code.
5. Commit and push your changes.
6. Submit a Pull Request.

---

## 👨‍💻 Developer

**Gourav Kumar**

MCA Student | Full Stack Developer

GitHub: [@gouravprajapati2003-cmd](https://github.com/gouravprajapati2003-cmd)

Project: [StudyFlow — Smart Study Planner](https://github.com/gouravprajapati2003-cmd/Project_StudyFlow_App)

---

## 📄 License

No open-source license has currently been specified.

---

<div align="center">

### 🎓 Study Smart. Stay Consistent. Grow Every Day.

**Made with ❤️ by Gourav Kumar**

</div>
