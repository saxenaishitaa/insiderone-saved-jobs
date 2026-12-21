# InsiderOne – Saved Jobs Feature

A job board application built using **Node.js, HTML, CSS and JavaScript**, featuring job search and saved-job management.

## 🚀 Project Overview

This project implements a Saved Jobs feature that allows users to browse job listings, search for relevant opportunities, save jobs for later and manage their saved jobs.

## ✨ Features

- Browse available job listings.
- Search jobs by title, company and location.
- Case-insensitive search functionality.
- Save jobs for future reference.
- View all saved jobs.
- Remove jobs from the saved list.
- Prevent duplicate saved jobs.
- Validate job IDs before saving.
- Persist saved jobs using a JSON file.
- Handle invalid and unknown job IDs.

## 🛠️ Technologies Used

- Node.js
- HTML5
- CSS3
- JavaScript
- JSON
- Node.js Built-in Test Runner

## 📁 Project Structure

```text
job-board-starter/
│
├── lib/
│   └── jobs.js
│
├── public/
│   ├── app.js
│   └── index.html
│
├── test/
│   ├── jobs.test.js
│   └── saved-jobs.test.js
│
├── jobs.json
├── saved-jobs.json
├── package.json
├── README.md
└── server.js
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/saxenishitaa/insiderone-saved-jobs.git
```

### 2. Navigate to the project directory

```bash
cd insiderone-saved-jobs
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the application

```bash
npm start
```

### 5. Open in browser

```text
http://localhost:3000
```

## 🧪 Running Tests

Run the automated test suite using:

```bash
npm test
```

### Test Results

**All 9 automated tests passed successfully.**

The tests cover:

- Loading job data.
- Searching jobs by title, company and location.
- Handling unknown job IDs.
- Retrieving saved jobs.
- Saving valid jobs.
- Preventing duplicate saved jobs.
- Rejecting invalid job IDs.
- Removing saved jobs.
- Persisting saved jobs in the JSON file.

## 💾 Data Persistence

Saved jobs are stored in `saved-jobs.json`, ensuring that saved-job information persists even after restarting the application.
## Design Decision

I used a JSON file (`saved-jobs.json`) to store saved jobs instead of introducing a database. This keeps the implementation simple, avoids unnecessary dependencies and meets the project requirement for persistent storage.

## What I Would Do Next

- Add better error messages and loading states.
- Improve the user interface for saved jobs.
- Add more automated tests for edge cases.
- Consider database storage if the application needs to support multiple users.

## 👩‍💻 Author

**Ishitaa Saxena**

GitHub: [@saxenishitaa](https://github.com/saxenishitaa)

---

*Developed as part of the InsiderOne Saved Jobs Project.*
